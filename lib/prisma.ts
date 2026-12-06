import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
    prismaPool: Pool | undefined;
    prismaSchemaVersion: string | undefined;
};

// Version de schéma incrémentée pour forcer le rechargement immédiat du client Prisma en mémoire
const CURRENT_SCHEMA_VERSION = "2026-12-06-pg-pool-v6";

if (globalForPrisma.prismaSchemaVersion !== CURRENT_SCHEMA_VERSION) {
    if (globalForPrisma.prisma) {
        try {
            globalForPrisma.prisma.$disconnect();
        } catch {
            // Ignorer
        }
    }
    if (globalForPrisma.prismaPool) {
        try {
            globalForPrisma.prismaPool.end();
        } catch {
            // Ignorer
        }
    }
    globalForPrisma.prisma = undefined;
    globalForPrisma.prismaPool = undefined;
    globalForPrisma.prismaSchemaVersion = CURRENT_SCHEMA_VERSION;
}

const pool =
    globalForPrisma.prismaPool ??
    new Pool({
        connectionString: process.env.DATABASE_URL,
        connectionTimeoutMillis: 20000,
    });

const adapter = new PrismaPg(pool);

export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prismaPool = pool;
    globalForPrisma.prisma = prisma;
}

const PRISMA_CONNECTIVITY_CODES = new Set(["P1001", "P1002", "P1008", "P1017"]);
const NETWORK_CODES = new Set([
    "ENOTFOUND",
    "EAI_AGAIN",
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "EHOSTUNREACH",
    "ENETUNREACH",
]);
const NON_RETRYABLE_NETWORK_CODES = new Set([
    "ENOTFOUND",
    "EAI_AGAIN",
    "ETIMEDOUT",
    "EHOSTUNREACH",
    "ENETUNREACH",
]);

function collectErrorSignals(error: unknown): { codes: string[]; messages: string[] } {
    const codes: string[] = [];
    const messages: string[] = [];
    const queue: unknown[] = [error];
    const seen = new Set<unknown>();

    while (queue.length > 0 && seen.size < 12) {
        const current = queue.shift();
        if (!current || typeof current !== "object" || seen.has(current)) continue;
        seen.add(current);

        const rec = current as Record<string, unknown>;
        if (typeof rec.code === "string") codes.push(rec.code);
        if (typeof rec.message === "string") messages.push(rec.message);
        if (rec.cause) queue.push(rec.cause);
        if (rec.meta && typeof rec.meta === "object") {
            const meta = rec.meta as Record<string, unknown>;
            if (meta.driverAdapterError) queue.push(meta.driverAdapterError);
        }
    }
    return { codes, messages };
}

export function isDbConnectivityError(error: unknown): boolean {
    const { codes, messages } = collectErrorSignals(error);
    if (codes.some((c) => PRISMA_CONNECTIVITY_CODES.has(c) || NETWORK_CODES.has(c))) {
        return true;
    }
    return messages.some(
        (m) =>
            m.includes("Can't reach database server") ||
            m.includes("DatabaseNotReachable") ||
            m.includes("Connection terminated") ||
            m.includes("Connection ended unexpectedly")
    );
}

/**
 * Exécute une lecture Prisma publique avec une relance courte sur erreur transitoire
 * (réveil à froid Neon) et un repli sûr si la base reste injoignable.
 */
export async function safeDbRead<T>(
    operation: () => Promise<T>,
    fallback: T,
    label = "db-read"
): Promise<T> {
    try {
        return await operation();
    } catch (error) {
        if (!isDbConnectivityError(error)) {
            throw error;
        }

        const { codes, messages } = collectErrorSignals(error);
        const skipRetry =
            codes.some((c) => NON_RETRYABLE_NETWORK_CODES.has(c)) ||
            messages.some((m) => m.toLowerCase().includes("timeout"));

        if (!skipRetry) {
            await new Promise((resolve) => setTimeout(resolve, 250));
            try {
                return await operation();
            } catch (retryError) {
                if (!isDbConnectivityError(retryError)) {
                    throw retryError;
                }
            }
        }

        console.warn(`[Prisma offline/unreachable] Repli appliqué pour "${label}".`);
        return fallback;
    }
}
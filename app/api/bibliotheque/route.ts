import { NextResponse } from "next/server";
import type { LibraryNode, LibraryPayload } from "@/lib/bibliotheque";

const LIBRARY_API_URL = "https://acgoma.org/bibliotheque/api/bibliotheque";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

interface CachedLibraryEntry {
  data: LibraryPayload;
  expiresAt: number;
}

let cachedEntry: CachedLibraryEntry | null = null;
let inflightPromise: Promise<LibraryPayload> | null = null;

function normalizeFileUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:") {
      parsed.protocol = "https:";
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function normalizeAndSortNodes(rawNodes: any[]): {
  nodes: LibraryNode[];
  fileCount: number;
} {
  let fileCount = 0;

  const normalized: LibraryNode[] = rawNodes.map((raw) => {
    const isDir = raw.type === "directory";
    const childResult =
      isDir && Array.isArray(raw.children)
        ? normalizeAndSortNodes(raw.children)
        : { nodes: [], fileCount: 0 };

    if (isDir) {
      fileCount += childResult.fileCount;
    } else {
      fileCount += 1;
    }

    return {
      name: String(raw.name || ""),
      path: String(raw.path || raw.name || ""),
      type: isDir ? "directory" : "file",
      url: isDir ? null : normalizeFileUrl(raw.url),
      size: typeof raw.size === "number" ? raw.size : null,
      children: childResult.nodes,
    };
  });

  // Dossiers en premier puis fichiers, triés par ordre alphabétique décroissant (Z -> A)
  normalized.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === "directory" ? -1 : 1;
    }
    return b.name.localeCompare(a.name, "fr", { sensitivity: "base" });
  });

  return { nodes: normalized, fileCount };
}

async function fetchUpstreamLibrary(): Promise<LibraryPayload> {
  const response = await fetch(LIBRARY_API_URL, {
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Erreur API bibliothèque (${response.status})`);
  }

  const rawData = await response.json();
  if (!Array.isArray(rawData)) {
    throw new Error("Format de réponse bibliothèque invalide");
  }

  const { nodes, fileCount } = normalizeAndSortNodes(rawData);
  return {
    items: nodes,
    totalFiles: fileCount,
  };
}

export async function GET() {
  const now = Date.now();

  if (cachedEntry && cachedEntry.expiresAt > now) {
    return NextResponse.json(cachedEntry.data, {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  }

  try {
    if (!inflightPromise) {
      inflightPromise = fetchUpstreamLibrary().finally(() => {
        inflightPromise = null;
      });
    }

    const data = await inflightPromise;
    cachedEntry = {
      data,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("Erreur lors du chargement de la bibliothèque:", error);

    // Repli sur le cache expiré si le serveur distant est temporairement indisponible
    if (cachedEntry) {
      return NextResponse.json(cachedEntry.data, {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
        },
      });
    }

    return NextResponse.json(
      { error: "Impossible de charger la bibliothèque pour le moment." },
      { status: 502 }
    );
  }
}

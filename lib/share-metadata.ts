import type { Metadata } from "next";

export const DEFAULT_SITE_URL = "https://acgomakyeshero.org";

export interface ResolvedShareImage {
  url: string;
  width?: number;
  height?: number;
  type?: string;
}

/**
 * Retourne l'URL canonique du site sans slash final.
 */
export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_APP_URL || DEFAULT_SITE_URL).trim();
  if (!raw) return DEFAULT_SITE_URL;

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  try {
    const parsed = new URL(withProtocol);
    if (
      parsed.hostname === "kyeshero.net" ||
      parsed.hostname === "www.kyeshero.net"
    ) {
      return DEFAULT_SITE_URL;
    }
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/**
 * Normalise et optimise une image de prévisualisation pour WhatsApp, Facebook et Twitter.
 * - Garantit une URL absolue en HTTPS.
 * - Transforme les URLs ImageKit en JPEG optimisé (< 300 Ko exigés par WhatsApp).
 * - Repli propre sur le logo optimisé de l'église en cas d'absence ou format incompatible.
 */
export function resolveShareImage(rawUrl?: string | null): ResolvedShareImage {
  const siteUrl = getSiteUrl();
  const fallback: ResolvedShareImage = {
    url: `${siteUrl}/images/logo-share.jpg`,
    width: 600,
    height: 600,
    type: "image/jpeg",
  };

  if (!rawUrl || typeof rawUrl !== "string") {
    return fallback;
  }

  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.includes("/images/church.jpeg") ||
    trimmed.includes("/images/church.webp")
  ) {
    return fallback;
  }

  if (trimmed.startsWith("/")) {
    const lower = trimmed.toLowerCase();
    if (lower.endsWith(".webp")) {
      return fallback;
    }
    return {
      url: `${siteUrl}${trimmed}`,
      ...(lower.endsWith(".png")
        ? { type: "image/png" }
        : lower.endsWith(".jpg") || lower.endsWith(".jpeg")
          ? { type: "image/jpeg" }
          : {}),
    };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return fallback;
    }

    // ImageKit : conversion automatique en JPEG <= 1200px pour rester sous les 300 Ko sur WhatsApp
    if (parsed.hostname.includes("ik.imagekit.io")) {
      parsed.searchParams.set("tr", "w-1200,h-630,c-at_max,f-jpg,q-75");
      return {
        url: parsed.toString(),
        type: "image/jpeg",
      };
    }

    // Miniatures YouTube (déjà légères en JPEG ~25 Ko)
    if (parsed.hostname === "img.youtube.com" || parsed.hostname === "i.ytimg.com") {
      return {
        url: parsed.toString(),
        ...(parsed.pathname.endsWith("/hqdefault.jpg")
          ? { width: 480, height: 360 }
          : {}),
        type: "image/jpeg",
      };
    }

    return { url: parsed.toString() };
  } catch {
    return fallback;
  }
}

interface BuildDetailShareMetadataOptions {
  path: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  ogType?: "article" | "video.other" | "website";
}

/**
 * Construit les métadonnées Open Graph, Twitter et canoniques propres à une page de détail.
 */
export function buildDetailShareMetadata({
  path,
  title,
  description,
  imageUrl,
  ogType = "website",
}: BuildDetailShareMetadataOptions): Metadata {
  const siteUrl = getSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const pageUrl = `${siteUrl}${normalizedPath}`;
  const shareImage = resolveShareImage(imageUrl);
  const safeDescription = (description || "").trim().slice(0, 160) || undefined;

  return {
    title,
    description: safeDescription,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title,
      description: safeDescription,
      url: pageUrl,
      siteName: "Assemblée Chrétienne de Goma Kyeshero",
      locale: "fr_FR",
      type: ogType,
      images: [
        {
          url: shareImage.url,
          alt: title,
          ...(shareImage.width && shareImage.height
            ? { width: shareImage.width, height: shareImage.height }
            : {}),
          ...(shareImage.type ? { type: shareImage.type } : {}),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: safeDescription,
      images: [shareImage.url],
    },
  };
}

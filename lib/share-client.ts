"use client";

import { toast } from "sonner";

interface ShareLinkOptions {
  pathOrUrl: string;
  title: string;
  text?: string;
  copiedMessage?: string;
}

/**
 * Partage un lien via l'API native du téléphone (Web Share) avec repli sur le presse-papier.
 */
export async function shareLink({
  pathOrUrl,
  title,
  text,
  copiedMessage = "Lien copié dans le presse-papier !",
}: ShareLinkOptions): Promise<void> {
  const fullUrl =
    typeof window !== "undefined" && !pathOrUrl.startsWith("http")
      ? `${window.location.origin}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`
      : pathOrUrl;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title,
        text: text || title,
        url: fullUrl,
      });
      return;
    } catch (err) {
      // Ne pas copier ni afficher d'erreur si l'utilisateur ferme simplement la fenêtre de partage
      if ((err as Error)?.name === "AbortError") {
        return;
      }
    }
  }

  try {
    await navigator.clipboard.writeText(fullUrl);
    toast.success(copiedMessage);
  } catch {
    toast.error("Impossible de copier le lien.");
  }
}

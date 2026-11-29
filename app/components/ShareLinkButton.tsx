"use client";

import { Share2 } from "lucide-react";
import { shareLink } from "@/lib/share-client";

interface ShareLinkButtonProps {
  pathOrUrl: string;
  title: string;
  text?: string;
  copiedMessage?: string;
  className?: string;
  label?: string;
}

export default function ShareLinkButton({
  pathOrUrl,
  title,
  text,
  copiedMessage,
  className = "btn btn-sm btn-outline rounded-xl gap-1.5 font-bold",
  label = "Partager",
}: ShareLinkButtonProps) {
  return (
    <button
      type="button"
      onClick={() =>
        shareLink({
          pathOrUrl,
          title,
          text,
          copiedMessage,
        })
      }
      className={className}
      aria-label={`Partager ${title}`}
    >
      <Share2 className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}

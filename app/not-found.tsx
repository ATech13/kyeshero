import type { Metadata } from "next";
import Link from "next/link";
import { Home, Video, Camera, Heart, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Page introuvable",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:py-24 sm:px-6 lg:px-8 text-center space-y-8 animate-in fade-in duration-300">
      <div className="space-y-3">
        <span className="inline-flex items-center rounded-full bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary uppercase tracking-wider">
          Erreur 404
        </span>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-base-content">
          Page introuvable
        </h1>
        <p className="text-sm sm:text-base text-base-content/70 max-w-md mx-auto">
          La page demandée n&apos;existe pas ou a été déplacée. Retrouvez nos rubriques principales ci-dessous.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="btn btn-primary btn-sm rounded-xl font-bold gap-2">
          <Home className="h-4 w-4" />
          <span>Accueil</span>
        </Link>
        <Link href="/contenus" className="btn btn-outline btn-sm rounded-xl font-bold gap-2">
          <Video className="h-4 w-4" />
          <span>Contenus</span>
        </Link>
        <Link href="/evenements" className="btn btn-outline btn-sm rounded-xl font-bold gap-2">
          <Camera className="h-4 w-4" />
          <span>Événements</span>
        </Link>
        <Link href="/a-propos" className="btn btn-outline btn-sm rounded-xl font-bold gap-2">
          <Heart className="h-4 w-4" />
          <span>À-propos</span>
        </Link>
        <Link href="/contact" className="btn btn-outline btn-sm rounded-xl font-bold gap-2">
          <Phone className="h-4 w-4" />
          <span>Contact</span>
        </Link>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import HomeHeroPresentation from "./components/HomeHeroPresentation";
import HomeTransitionSection from "./components/HomeTransitionSection";
import HomeLiveOrVideoSection from "./components/HomeLiveOrVideoSection";
import JsonLdScript from "./components/JsonLdScript";
import { buildBreadcrumbJsonLd } from "@/lib/seo-jsonld";
import { getUnifiedPublications } from "@/actions/events";
import { getPublicYouTubeVideos } from "@/actions/videos";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default async function Home() {

  const [publications, videos] = await Promise.all([
    getUnifiedPublications({ limit: 1 }),
    getPublicYouTubeVideos({ limit: 10 }),
  ]);

  const featuredPublication = publications[0] || null;

  return (
    <div className="w-full min-h-screen flex flex-col justify-start animate-in fade-in duration-500 overflow-x-clip">
      <JsonLdScript data={buildBreadcrumbJsonLd([])} />
      {/* ============================================================ */}
      {/* ZONE 1 : PRÉSENTATION & ENSEIGNEMENT APOSTOLIQUE (0 -> 100vh)  */}
      {/* Carousel fluide, message principal, logo & fondements         */}
      {/* ============================================================ */}
      <HomeHeroPresentation />

      {/* ============================================================ */}
      {/* ZONE 2 : PRÉDICATION & DIRECT DU CULTE                       */}
      {/* Priorité stricte : Live si disponible, sinon dernière vidéo    */}
      {/* ============================================================ */}
      <HomeLiveOrVideoSection videos={videos as any} />

      {/* ============================================================ */}
      {/* ZONE 3 : TRANSITION & CONTENUS COMPLÉMENTAIRES                */}
      {/* Passerelle vers Contenus, Événements et À-propos             */}
      {/* ============================================================ */}
      <HomeTransitionSection featuredPublication={featuredPublication} />
    </div>
  );
}
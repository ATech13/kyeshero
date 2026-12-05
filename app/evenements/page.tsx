import { getPhotoPublications } from "@/actions/events";
import { buildBreadcrumbJsonLd } from "@/lib/seo-jsonld";
import JsonLdScript from "@/app/components/JsonLdScript";
import EventsExplorer from "./EventsExplorer";
import { Camera } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Événements en Images",
  description:
    "Retrouvez en photos la vie de l'assemblée, les cultes, réunions de serviteurs et moments bénis de la communauté à Kyeshero.",
  alternates: {
    canonical: "/evenements",
  },
  openGraph: {
    title: "Événements en Images · Assemblée Chrétienne de Goma Kyeshero",
    description:
      "Retrouvez en photos la vie de l'assemblée, les cultes, réunions de serviteurs et moments bénis de la communauté à Kyeshero.",
    url: "/evenements",
    siteName: "Assemblée Chrétienne de Goma Kyeshero",
    locale: "fr_FR",
    type: "website",
    images: [{ url: "/images/logo-share.png", width: 600, height: 600, alt: "Logo Assemblée Chrétienne de Goma Kyeshero" }],
  },
  twitter: {
    card: "summary",
    title: "Événements en Images · Assemblée Chrétienne de Goma Kyeshero",
    description:
      "Retrouvez en photos la vie de l'assemblée, les cultes, réunions de serviteurs et moments bénis de la communauté à Kyeshero.",
    images: ["/images/logo-share.png"],
  },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function EventsPage() {
  const publications = await getPhotoPublications({ limit: 50 });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-500">
      <JsonLdScript data={buildBreadcrumbJsonLd([{ name: "Événements", path: "/evenements" }])} />
      {/* Header épuré et moderne */}
      <div className="text-center max-w-2xl mx-auto space-y-3 pb-2">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-base-content tracking-tight">
          Événements
        </h1>
      </div>

      {/* Fil interactif des publications photos */}
      <EventsExplorer initialPublications={publications} />
    </div>
  );
}

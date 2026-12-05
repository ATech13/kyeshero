import { getPhotoPublicationBySlug } from "@/actions/events";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import PhotoPublicationCard from "@/app/components/PhotoPublicationCard";
import JsonLdScript from "@/app/components/JsonLdScript";
import { buildDetailShareMetadata } from "@/lib/share-metadata";
import { buildArticleJsonLd, buildBreadcrumbJsonLd } from "@/lib/seo-jsonld";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPhotoPublicationBySlug(slug);

  if (!item) {
    return { title: "Publication non trouvée" };
  }

  const firstEventImage = item.images?.[0]?.imageUrl || item.coverImageUrl;
  const description =
    item.description?.trim() ||
    item.images?.[0]?.caption?.trim() ||
    `${item.title} — Assemblée Chrétienne de Goma Kyeshero.`;

  return buildDetailShareMetadata({
    path: `/evenements/${item.slug}`,
    title: item.title,
    description,
    imageUrl: firstEventImage,
    ogType: "article",
  });
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PublicationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getPhotoPublicationBySlug(slug);

  if (!item) {
    notFound();
  }

  const firstEventImage = item.images?.[0]?.imageUrl || item.coverImageUrl;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8 space-y-6 animate-in fade-in duration-500">
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Événements", path: "/evenements" },
          { name: item.title, path: `/evenements/${item.slug}` },
        ])}
      />
      <JsonLdScript
        data={buildArticleJsonLd({
          path: `/evenements/${item.slug}`,
          title: item.title,
          description: item.description || item.images?.[0]?.caption,
          imageUrl: firstEventImage,
          datePublished: item.publishedAt,
          dateModified: item.publishedAt,
          authorName: item.authorName,
        })}
      />
      {/* Bouton retour */}
      <div>
        <Link
          href="/evenements"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour aux événements en images</span>
        </Link>
      </div>

      {/* Titre sémantique principal de la page détail */}
      <h1 className="sr-only">{item.title}</h1>

      {/* Rendu fidèle de la carte publication */}
      <PhotoPublicationCard publication={item} />
    </div>
  );
}

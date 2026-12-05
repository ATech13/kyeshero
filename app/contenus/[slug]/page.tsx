import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, ExternalLink, Youtube } from "lucide-react";
import { getPublicYouTubeVideoBySlug } from "@/actions/videos";
import { parseVideo } from "@/lib/video-platforms";
import { isYouTubeVideoLive } from "@/lib/youtube";
import { buildDetailShareMetadata } from "@/lib/share-metadata";
import { buildBreadcrumbJsonLd, buildVideoJsonLd } from "@/lib/seo-jsonld";
import JsonLdScript from "@/app/components/JsonLdScript";
import PreachingInteractionForm from "@/app/components/PreachingInteractionForm";
import ShareLinkButton from "@/app/components/ShareLinkButton";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface VideoDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: VideoDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const video = await getPublicYouTubeVideoBySlug(slug);

  if (!video) {
    return { title: "Vidéo introuvable" };
  }

  const parsed = parseVideo(
    video.youtubeUrl || video.youtubeVideoId,
    video.thumbnailUrl
  );
  const videoThumb =
    parsed.thumbnailUrl && !parsed.thumbnailUrl.includes("/images/church.")
      ? parsed.thumbnailUrl
      : null;

  const description =
    video.description?.trim().slice(0, 160) ||
    `${video.title} — ${video.channelName || "Assemblée Chrétienne de Goma Kyeshero"}.`;

  return buildDetailShareMetadata({
    path: `/contenus/${video.slug}`,
    title: video.title,
    description,
    imageUrl: videoThumb,
    ogType: "video.other",
  });
}

export default async function VideoDetailPage({ params }: VideoDetailPageProps) {
  const { slug } = await params;
  const video = await getPublicYouTubeVideoBySlug(slug);

  if (!video) {
    notFound();
  }

  const parsed = parseVideo(
    video.youtubeUrl || video.youtubeVideoId,
    video.thumbnailUrl
  );
  const isLive =
    parsed.platform === "YOUTUBE"
      ? await isYouTubeVideoLive(video.youtubeUrl || video.youtubeVideoId)
      : false;

  const dateFormatted = video.publishedAt
    ? new Date(video.publishedAt).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  const videoThumb =
    parsed.thumbnailUrl && !parsed.thumbnailUrl.includes("/images/church.")
      ? parsed.thumbnailUrl
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8 space-y-6 animate-in fade-in duration-500">
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Contenus", path: "/contenus" },
          { name: video.title, path: `/contenus/${video.slug}` },
        ])}
      />
      <JsonLdScript
        data={buildVideoJsonLd({
          slug: video.slug,
          title: video.title,
          description: video.description,
          thumbnailUrl: videoThumb,
          uploadDate: video.publishedAt || video.createdAt,
          embedUrl: parsed.embedUrl,
        })}
      />
      <div>
        <Link
          href="/contenus"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour aux contenus</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lecteur vidéo et détails */}
        <div className="lg:col-span-7 space-y-4">
          <div className="overflow-hidden rounded-2xl border border-base-300 bg-black shadow-lg">
            <div className="relative aspect-video w-full bg-black">
              {parsed.platform === "YOUTUBE" ? (
                <iframe
                  src={parsed.embedUrl}
                  title={video.title}
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : parsed.platform === "FACEBOOK" ? (
                <iframe
                  src={parsed.embedUrl}
                  title={video.title}
                  className="h-full w-full border-0"
                  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <iframe
                  src={parsed.embedUrl}
                  title={video.title}
                  className="h-full w-full border-0"
                  allowFullScreen
                />
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-base-100 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {isLive ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-error text-white px-2 py-0.5 text-[10px] font-bold uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                  <span>EN DIRECT</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-error/10 text-error px-2.5 py-0.5 font-bold">
                  {parsed.platform === "YOUTUBE" && <Youtube className="h-3.5 w-3.5" />}
                  <span>{parsed.platformLabel}</span>
                </span>
              )}

              <span className="font-semibold text-secondary uppercase tracking-wider">
                {video.channelName || "Assemblée Chrétienne de Goma Kyeshero"}
              </span>

              {dateFormatted && (
                <span className="inline-flex items-center gap-1 text-base-content/60 ml-auto">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{dateFormatted}</span>
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-base-content leading-snug">
              {video.title}
            </h1>

            {video.description && (
              <p className="text-sm text-base-content/75 leading-relaxed whitespace-pre-line">
                {video.description}
              </p>
            )}

            <div className="pt-3 border-t border-base-200 flex flex-wrap items-center justify-between gap-3">
              <ShareLinkButton
                pathOrUrl={`/contenus/${video.slug}`}
                title={video.title}
                text={`${video.title} — Assemblée Chrétienne de Goma Kyeshero`}
                copiedMessage="Lien de la vidéo copié dans le presse-papier !"
              />

              <a
                href={parsed.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                <span>Ouvrir sur {parsed.platformLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Formulaire d'interaction */}
        <div className="lg:col-span-5 rounded-2xl border border-base-300 bg-base-200/50 p-4 sm:p-5">
          <PreachingInteractionForm videoId={video.id} videoTitle={video.title} />
        </div>
      </div>
    </div>
  );
}

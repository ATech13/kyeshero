import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/share-metadata";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/contenus`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/evenements`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/a-propos`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  try {
    const [posts, videos] = await Promise.all([
      prisma.post.findMany({
        where: {
          status: "PUBLISHED",
          visibility: "PUBLIC",
        },
        select: {
          slug: true,
          updatedAt: true,
        },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        take: 300,
      }),
      prisma.youTubeVideo.findMany({
        where: {
          status: "PUBLISHED",
          visibility: "PUBLIC",
        },
        select: {
          slug: true,
          updatedAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 300,
      }),
    ]);

    const eventRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
      url: `${siteUrl}/evenements/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const videoRoutes: MetadataRoute.Sitemap = videos.map((video) => ({
      url: `${siteUrl}/contenus/${video.slug}`,
      lastModified: video.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticRoutes, ...videoRoutes, ...eventRoutes];
  } catch (error) {
    console.error("Erreur lors de la génération du sitemap:", error);
    return staticRoutes;
  }
}

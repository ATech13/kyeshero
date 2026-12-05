import { CHURCH_CONFIG } from "./church-info";
import { getSiteUrl, resolveShareImage } from "./share-metadata";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/**
 * Construit le graphe Schema.org institutionnel principal (Church/Organization, WebSite et navigation).
 */
export function buildChurchSiteGraph() {
  const siteUrl = getSiteUrl();
  const orgId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Church", "Organization"],
        "@id": orgId,
        name: CHURCH_CONFIG.name,
        alternateName: [
          "ACKyeshero",
          "Assemblée Chrétienne de Keshero",
          "Assemblée Chrétienne de Goma",
        ],
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/images/logo-share.png`,
          width: 600,
          height: 600,
        },
        image: `${siteUrl}/images/logo-share.png`,
        description:
          "Plateforme officielle de l'Assemblée Chrétienne de Goma Kyeshero. Cultes d'adoration, prédications de la parole de Dieu, chants et communion fraternelle.",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Quartier Keshero",
          addressLocality: "Goma",
          addressRegion: "Nord-Kivu",
          addressCountry: "CD",
        },
        telephone: "+243991267790",
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: "Sunday",
            opens: "09:00",
            closes: "12:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Tuesday", "Wednesday"],
            opens: "15:00",
            closes: "17:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: "Friday",
            opens: "09:00",
            closes: "14:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: "Friday",
            opens: "15:00",
            closes: "17:00",
          },
        ],
        sameAs: [
          CHURCH_CONFIG.social.youtube.url,
          CHURCH_CONFIG.social.facebook.url,
          CHURCH_CONFIG.social.tiktok.url,
        ],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl,
        name: CHURCH_CONFIG.name,
        alternateName: "ACKyeshero",
        inLanguage: "fr-FR",
        publisher: {
          "@id": orgId,
        },
      },
      {
        "@type": "SiteNavigationElement",
        name: [
          "Contenus",
          "Événements",
          "À propos",
          "Contact",
        ],
        url: [
          `${siteUrl}/contenus`,
          `${siteUrl}/evenements`,
          `${siteUrl}/a-propos`,
          `${siteUrl}/contact`,
        ],
      },
    ],
  };
}

/**
 * Construit les données structurées BreadcrumbList pour aider Google à hiérarchiser les pages.
 */
export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const siteUrl = getSiteUrl();
  const fullItems = [{ name: "Accueil", path: "/" }, ...items];

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: fullItems.map((item, index) => {
      const cleanPath = item.path === "/" ? "" : item.path.startsWith("/") ? item.path : `/${item.path}`;
      return {
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: `${siteUrl}${cleanPath}`,
      };
    }),
  };
}

/**
 * Construit les données structurées VideoObject pour les pages vidéo.
 */
export function buildVideoJsonLd({
  slug,
  title,
  description,
  thumbnailUrl,
  uploadDate,
  embedUrl,
}: {
  slug: string;
  title: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  uploadDate?: Date | string | null;
  embedUrl: string;
}) {
  const siteUrl = getSiteUrl();
  const resolvedThumb = resolveShareImage(thumbnailUrl);

  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: title,
    description:
      description?.trim() ||
      `${title} — ${CHURCH_CONFIG.name}`,
    thumbnailUrl: [resolvedThumb.url],
    uploadDate: uploadDate ? new Date(uploadDate).toISOString() : undefined,
    embedUrl,
    url: `${siteUrl}/contenus/${slug}`,
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
  };
}

/**
 * Construit les données structurées Article pour les pages d'événements et publications.
 */
export function buildArticleJsonLd({
  path,
  title,
  description,
  imageUrl,
  datePublished,
  dateModified,
  authorName,
}: {
  path: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  datePublished?: Date | string | null;
  dateModified?: Date | string | null;
  authorName?: string | null;
}) {
  const siteUrl = getSiteUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const pageUrl = `${siteUrl}${cleanPath}`;
  const resolvedImage = resolveShareImage(imageUrl);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description:
      description?.trim() || `${title} — ${CHURCH_CONFIG.name}`,
    image: [resolvedImage.url],
    datePublished: datePublished ? new Date(datePublished).toISOString() : undefined,
    dateModified: dateModified
      ? new Date(dateModified).toISOString()
      : datePublished
        ? new Date(datePublished).toISOString()
        : undefined,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    author: {
      "@type": "Organization",
      name: authorName?.trim() || CHURCH_CONFIG.name,
    },
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
  };
}

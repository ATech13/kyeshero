import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import PwaInstallBanner from "./components/PwaInstallBanner";
import JsonLdScript from "./components/JsonLdScript";
import { buildChurchSiteGraph } from "@/lib/seo-jsonld";
import { Toaster } from "sonner";
import { ClerkProvider } from "@clerk/nextjs";
import { EdgeStoreProvider } from "@/lib/edgestore";
import { Analytics } from "@vercel/analytics/next";

const montserrat = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
});

const siteUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://kyeshero.net").replace(/\/+$/, "");

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#12191f" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "ACKyeshero",
  title: {
    default: "Assemblée Chrétienne de Goma Kyeshero | Église Locale",
    template: "%s | Assemblée Chrétienne de Goma Kyeshero",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ACKyeshero",
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  description:
    "Plateforme officielle de l'Assemblée Chrétienne de Goma Kyeshero. Retrouvez les horaires des cultes, les événements à venir, les prédications audio et les vidéos officielles de notre chaîne YouTube.",
  keywords: [
    "église goma",
    "assemblée chrétienne de goma kyeshero",
    "église keshero",
    "église kyeshero",
    "culte goma",
    "prédications audio",
    "prédications bibliques",
    "pasteur bake norbert",
    "église république démocratique du congo",
    "message du temps de la fin",
    "kyeshero net",
  ],
  authors: [{ name: "Assemblée Chrétienne de Goma Kyeshero" }],
  creator: "Assemblée Chrétienne de Goma Kyeshero",
  publisher: "Assemblée Chrétienne de Goma Kyeshero",
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icons/icon-192x192.png",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "Assemblée Chrétienne de Goma Kyeshero | Église Locale",
    description: "Cultes dominicaux, prédications bibliques, chants et communion fraternelle à Goma Kyeshero.",
    url: siteUrl,
    siteName: "Assemblée Chrétienne de Goma Kyeshero",
    type: "website",
    locale: "fr_FR",
    images: [
      {
        url: "/images/logo-share.png",
        width: 600,
        height: 600,
        alt: "Logo officiel de l'Assemblée Chrétienne de Goma Kyeshero",
        type: "image/png",
      },
      {
        url: "/images/logo-share.jpg",
        width: 600,
        height: 600,
        alt: "Logo officiel de l'Assemblée Chrétienne de Goma Kyeshero",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Assemblée Chrétienne de Goma Kyeshero | Église Locale",
    description: "Cultes dominicaux, prédications bibliques, chants et communion fraternelle à Goma Kyeshero.",
    images: ["/images/logo-share.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider>
      <html lang="fr" data-theme="eglise" className={montserrat.variable}>
        <head>
          <JsonLdScript data={buildChurchSiteGraph()} />
        </head>
        <body className={`${montserrat.className} min-h-screen flex flex-col antialiased`}>
          <EdgeStoreProvider>
            <Navbar />
            <Toaster
              position="top-right"
              richColors
              duration={3500}
              visibleToasts={3}
            />
            <main className="flex-1 w-full max-w-full overflow-x-clip">{children}</main>
            <Footer />
            <PwaInstallBanner />
            <Analytics />
          </EdgeStoreProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}

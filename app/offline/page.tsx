import type { Metadata } from "next";
import OfflineActions from "./OfflineActions";

export const metadata: Metadata = {
  title: "Hors connexion",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:py-24 sm:px-6 text-center space-y-6 animate-in fade-in duration-300">
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-base-content">
          Vous êtes hors ligne
        </h1>
        <p className="text-sm sm:text-base text-base-content/70 max-w-md mx-auto">
          Vérifiez votre connexion Internet pour consulter les contenus en direct. La page s&apos;actualisera automatiquement dès que la connexion sera rétablie.
        </p>
      </div>

      <OfflineActions />
    </div>
  );
}

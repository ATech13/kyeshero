"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Home, Wifi, WifiOff } from "lucide-react";

export default function OfflineActions() {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => {
      setIsOnline(true);
      window.location.reload();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="inline-flex items-center gap-2 rounded-full bg-warning/15 px-3.5 py-1 text-xs font-bold text-warning">
        {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
        <span>{isOnline ? "Connexion détectée" : "Hors connexion"}</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn btn-primary btn-sm rounded-xl font-bold gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Réessayer</span>
        </button>

        <Link href="/" className="btn btn-outline btn-sm rounded-xl font-bold gap-2">
          <Home className="h-4 w-4" />
          <span>Accueil</span>
        </Link>
      </div>
    </div>
  );
}

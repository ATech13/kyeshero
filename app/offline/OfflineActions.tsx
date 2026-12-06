"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { RefreshCw, Home, Wifi, WifiOff } from "lucide-react";

async function checkServerReachable(): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return false;
  try {
    const res = await fetch("/manifest.webmanifest", {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export default function OfflineActions() {
  const [isOnline, setIsOnline] = useState(false);

  const navigateBackOnline = useCallback(() => {
    if (window.location.pathname === "/offline") {
      window.location.assign("/");
    } else {
      window.location.reload();
    }
  }, []);

  const handleRetry = useCallback(async () => {
    const reachable = await checkServerReachable();
    setIsOnline(reachable);
    if (reachable) {
      navigateBackOnline();
    }
  }, [navigateBackOnline]);

  useEffect(() => {
    let active = true;

    const verifyAndRecover = async () => {
      const reachable = await checkServerReachable();
      if (!active) return;
      setIsOnline(reachable);
      if (reachable && window.location.pathname !== "/offline") {
        window.location.reload();
      }
    };

    const handleOnline = () => {
      verifyAndRecover();
    };
    const handleOffline = () => {
      if (active) setIsOnline(false);
    };

    checkServerReachable().then((reachable) => {
      if (active) setIsOnline(reachable);
    });

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      active = false;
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
          onClick={handleRetry}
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

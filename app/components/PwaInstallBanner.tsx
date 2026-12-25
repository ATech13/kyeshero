"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Download, X, Share, RefreshCw, WifiOff } from "lucide-react";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_STORAGE_KEY = "ackyeshero_pwa_dismissed_at";
const INSTALLED_STORAGE_KEY = "ackyeshero_pwa_installed";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours
const UPDATE_CHECK_MIN_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isAppleTouchDevice =
    /iphone|ipad|ipod/.test(ua) ||
    (/macintosh/.test(ua) && window.navigator.maxTouchPoints > 1);
  const isSafariBrowser = /safari/.test(ua) && !/crios|fxios|edgios|opios/.test(ua);
  return isAppleTouchDevice && isSafariBrowser && !(window as { MSStream?: unknown }).MSStream;
}

export default function PwaInstallBanner() {
  const router = useRouter();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  const refreshingRef = useRef(false);
  const wasOfflineRef = useRef(false);
  const lastUpdateCheckRef = useRef(0);

  // 1. Cycle de vie du Service Worker et détection des mises à jour
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    // En développement, ne jamais enregistrer le SW (évite les chunks JS dev en cache face au HTML à jour)
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister()))
        )
        .catch(() => {});

      if ("caches" in window) {
        caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys
                .filter((key) => key.startsWith("ackyeshero-"))
                .map((key) => caches.delete(key))
            )
          )
          .catch(() => {});
      }
      return;
    }

    let registrationRef: ServiceWorkerRegistration | null = null;
    let isMounted = true;

    const handleControllerChange = () => {
      if (refreshingRef.current) {
        refreshingRef.current = false;
        window.location.reload();
      }
    };

    const monitorInstallingWorker = (worker: ServiceWorker) => {
      worker.addEventListener("statechange", () => {
        if (
          worker.state === "installed" &&
          navigator.serviceWorker.controller &&
          isMounted
        ) {
          setWaitingWorker(worker);
        }
      });
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        if (!isMounted) return;
        registrationRef = reg;
        lastUpdateCheckRef.current = Date.now();

        if (reg.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(reg.waiting);
        }

        reg.addEventListener("updatefound", () => {
          if (reg.installing) {
            monitorInstallingWorker(reg.installing);
          }
        });
      })
      .catch(() => {
        // Enregistrement silencieux si bloqué par un navigateur privé
      });

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        registrationRef &&
        navigator.onLine &&
        Date.now() - lastUpdateCheckRef.current > UPDATE_CHECK_MIN_INTERVAL_MS
      ) {
        lastUpdateCheckRef.current = Date.now();
        registrationRef.update().catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMounted = false;
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // 2. Détection connexion réseau & actualisation douce au retour en ligne
  useEffect(() => {
    if (typeof window === "undefined") return;

    const initialOffline = !navigator.onLine;
    setIsOffline(initialOffline);
    wasOfflineRef.current = initialOffline;

    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOffline(true);
    };

    const handleOnline = () => {
      setIsOffline(false);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        toast.success("Connexion Internet rétablie");
        router.refresh();
      }
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [router]);

  // 3. Détection intelligente de l'installation PWA
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isStandaloneMode()) {
      try {
        localStorage.setItem(INSTALLED_STORAGE_KEY, "true");
      } catch {}
      return;
    }

    let isRecentlyDismissed = false;
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || 0);
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS) {
        isRecentlyDismissed = true;
      }
    } catch {}

    const iosDevice = isIosSafari();
    setIsIos(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      // Si beforeinstallprompt se déclenche, l'app n'est pas installée
      try {
        localStorage.removeItem(INSTALLED_STORAGE_KEY);
      } catch {}
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!isRecentlyDismissed) {
        setShowInstallBanner(true);
      }
    };

    const handleAppInstalled = () => {
      setShowInstallBanner(false);
      setDeferredPrompt(null);
      try {
        localStorage.setItem(INSTALLED_STORAGE_KEY, "true");
      } catch {}
      toast.success("ACKyeshero a été installée sur votre appareil !");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    let iosTimer: ReturnType<typeof setTimeout> | null = null;
    if (iosDevice && !isRecentlyDismissed) {
      iosTimer = setTimeout(() => {
        setShowInstallBanner(true);
      }, 3000);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (iosTimer) clearTimeout(iosTimer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setShowInstallBanner(false);
      }
      setDeferredPrompt(null);
    } else if (isIos) {
      setShowIosGuide(true);
    }
  };

  const handleDismissInstall = () => {
    setShowInstallBanner(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {}
  };

  const handleApplyUpdate = () => {
    if (!waitingWorker) return;
    refreshingRef.current = true;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  };

  const hasBottomBanner = Boolean(waitingWorker || showInstallBanner);
  if (!isOffline && !hasBottomBanner) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex flex-col items-start gap-2.5 sm:flex-row sm:items-end sm:justify-between">
      {/* Indicateur discret hors ligne */}
      {isOffline ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-warning/40 bg-base-100/95 px-3.5 py-1.5 text-xs font-bold text-warning shadow-lg backdrop-blur-md"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Mode hors ligne</span>
        </div>
      ) : (
        <span className="hidden sm:block" aria-hidden="true" />
      )}

      {/* Notification discrète de mise à jour disponible */}
      {waitingWorker && (
        <aside
          aria-label="Mise à jour de l'application"
          className="pointer-events-auto w-full sm:w-auto sm:max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          <div className="rounded-2xl border border-primary/40 bg-base-100/95 p-3.5 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-black text-base-content">
                Mise à jour disponible
              </p>
              <p className="text-[11px] text-base-content/70 truncate">
                Une nouvelle version d&apos;ACKyeshero est prête.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleApplyUpdate}
                className="btn btn-primary btn-xs rounded-lg font-bold gap-1 px-2.5"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Actualiser</span>
              </button>
              <button
                type="button"
                onClick={() => setWaitingWorker(null)}
                className="btn btn-ghost btn-circle btn-xs text-base-content/50"
                aria-label="Ignorer la mise à jour"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Bannière d'installation PWA (masquée si une mise à jour prioritaire est affichée) */}
      {showInstallBanner && !waitingWorker && (
        <aside
          aria-label="Installation de l'application"
          className="pointer-events-auto w-full sm:w-auto sm:max-w-sm animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          <div className="rounded-2xl border border-primary/30 bg-base-100/95 p-3.5 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-base-300 bg-base-200 p-1">
                <Image
                  src="/icons/icon-192x192.png"
                  alt="ACKyeshero"
                  width={44}
                  height={44}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-black tracking-tight text-base-content uppercase">
                  ACKyeshero
                </p>
                <p className="text-[11px] text-base-content/70 truncate">
                  Installer l&apos;application sur votre appareil
                </p>
              </div>

              <button
                type="button"
                onClick={handleDismissInstall}
                className="btn btn-ghost btn-circle btn-xs text-base-content/50 hover:text-base-content"
                aria-label="Fermer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {showIosGuide ? (
              <div className="mt-3 rounded-xl bg-base-200/80 p-2.5 text-[11px] text-base-content/85 space-y-1">
                <p className="font-semibold flex items-center gap-1 text-primary">
                  <Share className="h-3.5 w-3.5" /> Sur Safari iOS / iPadOS :
                </p>
                <p>
                  1. Appuyez sur le bouton <strong>Partager</strong> dans la barre de Safari.
                </p>
                <p>
                  2. Faites défiler et appuyez sur <strong>« Sur l&apos;écran d&apos;accueil »</strong>.
                </p>
              </div>
            ) : (
              <div className="mt-2.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleDismissInstall}
                  className="px-2.5 py-1 text-xs text-base-content/60 hover:text-base-content cursor-pointer"
                >
                  Plus tard
                </button>
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="btn btn-primary btn-xs rounded-lg font-bold gap-1.5 px-3"
                >
                  <Download className="h-3 w-3" />
                  <span>Installer</span>
                </button>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}

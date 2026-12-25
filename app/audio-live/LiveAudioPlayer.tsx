"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, Play, Radio, RotateCw, Square, Volume2, VolumeX } from "lucide-react";
import { GLOBAL_AUDIO_PLAY_EVENT } from "@/app/components/AudioPlayer";

const STREAM_URL = "https://audio.acgomakyeshero.stream/stream";

type StreamStatus = "idle" | "loading" | "playing" | "error";

export default function LiveAudioPlayer() {
  const playerId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [status, setStatus] = useState<StreamStatus>("idle");
  const [isMuted, setIsMuted] = useState(false);

  const stopStream = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setStatus("idle");
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlaying = () => setStatus("playing");
    const handleWaiting = () => {
      if (audio.getAttribute("src")) {
        setStatus("loading");
      }
    };
    const handleError = () => {
      if (audio.getAttribute("src")) {
        setStatus("error");
      }
    };

    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("error", handleError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOtherAudioPlay = (e: Event) => {
      const customEvent = e as CustomEvent<{ activeId: string }>;
      if (customEvent.detail?.activeId !== playerId) {
        const audio = audioRef.current;
        if (audio && !audio.paused) {
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
        }
        setStatus("idle");
      }
    };

    window.addEventListener(GLOBAL_AUDIO_PLAY_EVENT, handleOtherAudioPlay);
    return () => {
      window.removeEventListener(GLOBAL_AUDIO_PLAY_EVENT, handleOtherAudioPlay);
    };
  }, [playerId]);

  const startStream = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (typeof document !== "undefined") {
      document.querySelectorAll("audio").forEach((el) => {
        if (el !== audio && !el.paused) {
          el.pause();
        }
      });
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(GLOBAL_AUDIO_PLAY_EVENT, { detail: { activeId: playerId } })
      );
    }

    setStatus("loading");
    audio.src = STREAM_URL;
    audio.muted = isMuted;

    audio.play().catch((err: unknown) => {
      if ((err as Error)?.name === "AbortError") return;
      setStatus("error");
    });
  };

  const handleTogglePlay = () => {
    if (status === "playing" || status === "loading") {
      stopStream();
      return;
    }
    startStream();
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
  };

  const isActive = status === "playing" || status === "loading";

  return (
    <div className="rounded-3xl border border-base-300 bg-base-100 p-6 sm:p-8 shadow-sm space-y-6">
      <audio ref={audioRef} preload="none" />

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Radio className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-base-content truncate">
              Diffusion audio en direct
            </p>
            <p className="text-xs text-base-content/65 truncate">
              Assemblée Chrétienne de Goma Kyeshero
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleMute}
          className="btn btn-ghost btn-circle h-11 w-11 shrink-0"
          aria-label={isMuted ? "Activer le son" : "Couper le son"}
          aria-pressed={isMuted}
        >
          {isMuted ? (
            <VolumeX className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2.5 rounded-2xl bg-base-200/70 px-4 py-3 text-sm font-medium text-base-content/80"
      >
        {status === "playing" && (
          <>
            <span className="h-2.5 w-2.5 rounded-full bg-error motion-safe:animate-pulse shrink-0" aria-hidden="true" />
            <span>Lecture en direct en cours</span>
          </>
        )}
        {status === "loading" && (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" aria-hidden="true" />
            <span>Connexion au flux audio en direct...</span>
          </>
        )}
        {status === "idle" && (
          <>
            <span className="h-2.5 w-2.5 rounded-full bg-base-content/30 shrink-0" aria-hidden="true" />
            <span>Appuyez sur Écouter pour démarrer le direct</span>
          </>
        )}
        {status === "error" && (
          <>
            <span className="h-2.5 w-2.5 rounded-full bg-warning shrink-0" aria-hidden="true" />
            <span>Le flux audio n&apos;est pas disponible pour le moment.</span>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleTogglePlay}
          className={`btn flex-1 min-h-12 rounded-2xl font-bold gap-2 ${
            isActive ? "btn-outline" : "btn-primary"
          }`}
        >
          {status === "loading" ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>Arrêter</span>
            </>
          ) : status === "playing" ? (
            <>
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Arrêter l&apos;écoute</span>
            </>
          ) : status === "error" ? (
            <>
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span>Réessayer</span>
            </>
          ) : (
            <>
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              <span>Écouter le direct</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

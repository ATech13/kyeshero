import type { Metadata } from "next";
import LiveAudioPlayer from "./LiveAudioPlayer";

export const metadata: Metadata = {
  title: "Audio en direct",
  description:
    "Écoutez la diffusion audio en direct de l'Assemblée Chrétienne de Goma Kyeshero.",
};

export default function AudioLivePage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6 sm:py-20 space-y-6 animate-in fade-in duration-300">
      <div className="text-center space-y-2">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-base-content">
          Audio en direct
        </h1>
        <p className="text-sm text-base-content/70">
          Écoutez le culte et les prédications en streaming audio continu.
        </p>
      </div>

      <LiveAudioPlayer />
    </div>
  );
}

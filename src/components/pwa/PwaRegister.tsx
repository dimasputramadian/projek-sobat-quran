"use client";

import React, { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// Render di root layout. Kartu instal terpisah (InstallPwaCard).
export function PwaRegister() {
  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const playReminderSound = (event: MessageEvent) => {
      if (event.data?.type !== "quran-reminder-sound" || document.visibilityState !== "visible") return;
      const audio = new Audio("/audio/suara-notif.mp3");
      void audio.play().catch(() => {
        // Browser autoplay policy or device settings may block playback.
      });
    };
    navigator.serviceWorker.addEventListener("message", playReminderSound);
    const script = process.env.NODE_ENV === "development" ? "/sw.js?dev=1" : "/sw.js";
    void navigator.serviceWorker.register(script, { scope: "/" }).catch(() => {
      // The app can still load when the service worker is unavailable.
    });
    return () => navigator.serviceWorker.removeEventListener("message", playReminderSound);
  }, []);
  return null;
}

export function InstallPwaCard() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setTimeout(() => setIsStandalone(standalone), 0);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setTimeout(() => setIsIos(iosDevice), 0);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (isStandalone || dismissed) return null;
  if (!deferredPrompt && !isIos) return null;

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-slate-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-slate-100">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            Pasang Sobat Quran di Perangkatmu
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Akses lebih cepat dari layar utama seperti aplikasi, dengan halaman
            publik siap pakai.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Tutup panduan instalasi"
          className="rounded-lg p-1 text-slate-500 hover:bg-emerald-100 dark:text-slate-400 dark:hover:bg-emerald-900/50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallClick}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            Install Aplikasi
          </button>
        )}

        {isIos && !deferredPrompt && (
          <button
            type="button"
            onClick={() => setShowIosGuide((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
          >
            <Share className="h-4 w-4" />
            Panduan Install iOS
          </button>
        )}
      </div>

      {showIosGuide && (
        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
          Di iPhone/iPad, ketuk tombol Bagikan lalu pilih &ldquo;Tambahkan ke
          Layar Utama&rdquo;.
        </p>
      )}
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { getRandomReflection, type Reflection } from "@/lib/reflections";

type AudioContextConstructor = typeof AudioContext;

const EXIT_DURATION_MS = 150;
export const RENUNGAN_SHOWN_SESSION_KEY = "sobat-quran-renungan-shown";

// Dipakai hanya kalau sessionStorage diblokir. Reset tiap reload karena modul
// dievaluasi ulang, sehingga perilaku tetap "sekali per sesi login".
let fallbackShownThisLoad = false;

/**
 * Dua nada pendek "ting-tung" dengan volume rendah dan fade-out (~300 ms).
 * Mengembalikan fungsi untuk menghentikan suara dan melepaskan resource audio.
 */
function playRenunganChime(): () => void {
  if (typeof window === "undefined") return () => {};

  const AudioContextCtor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: AudioContextConstructor })
      .webkitAudioContext;
  if (!AudioContextCtor) return () => {};

  let context: AudioContext;
  try {
    context = new AudioContextCtor();
  } catch {
    return () => {};
  }

  // Autoplay diblokir: lewati suara dan lepaskan context agar tidak tertunda.
  if (context.state !== "running") {
    void context.close().catch(() => {});
    return () => {};
  }

  const startAt = context.currentTime + 0.01;
  const tones = [
    { frequency: 880, at: startAt, duration: 0.12, volume: 0.045 },
    { frequency: 659.25, at: startAt + 0.13, duration: 0.16, volume: 0.04 },
  ];

  for (const tone of tones) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(tone.frequency, tone.at);
    gain.gain.setValueAtTime(0.0001, tone.at);
    gain.gain.linearRampToValueAtTime(tone.volume, tone.at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, tone.at + tone.duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(tone.at);
    oscillator.stop(tone.at + tone.duration + 0.01);
  }

  const closeTimer = window.setTimeout(() => {
    void context.close().catch(() => {});
  }, 340);

  return () => {
    window.clearTimeout(closeTimer);
    void context.close().catch(() => {});
  };
}

export function RenunganSejenakModal() {
  // Render awal selalu tertutup agar prerender/Cache Components tetap stabil.
  const [reflection, setReflection] = useState<Reflection | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const continueButtonRef = useRef<HTMLButtonElement>(null);

  const requestClose = useCallback(() => {
    // Reduced motion: tutup seketika, tanpa menunggu animasi keluar.
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsClosing(false);
      setReflection(null);
      return;
    }
    setIsClosing(true);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Flag ditulis sebelum memilih teks, jadi Strict Mode / remount saat
    // pindah halaman tidak memicu suara dua kali.
    let shouldShow = false;
    try {
      if (window.sessionStorage.getItem(RENUNGAN_SHOWN_SESSION_KEY) !== "1") {
        window.sessionStorage.setItem(RENUNGAN_SHOWN_SESSION_KEY, "1");
        shouldShow = true;
      }
    } catch {
      if (!fallbackShownThisLoad) {
        fallbackShownThisLoad = true;
        shouldShow = true;
      }
    }
    if (!shouldShow) return;
    // Di luar effect body supaya tidak memicu cascading render saat hydration.
    window.setTimeout(() => setReflection(getRandomReflection()), 0);
  }, []);

  // Cleanup berjalan segera saat penutupan dimulai => tetap hening saat tutup.
  useEffect(() => {
    if (!reflection || isClosing) return;
    return playRenunganChime();
  }, [reflection, isClosing]);

  useEffect(() => {
    if (!reflection) return;
    continueButtonRef.current?.focus();
  }, [reflection]);

  useEffect(() => {
    if (!reflection || isClosing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [reflection, isClosing, requestClose]);

  useEffect(() => {
    if (!isClosing) return;
    const timer = window.setTimeout(() => {
      setReflection(null);
      setIsClosing(false);
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [isClosing]);

  if (!reflection) return null;

  const backdropAnimation = isClosing
    ? "motion-safe:animate-renungan-backdrop-out"
    : "motion-safe:animate-renungan-backdrop";
  const cardAnimation = isClosing
    ? "motion-safe:animate-renungan-card-out"
    : "motion-safe:animate-renungan-card";

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 ${backdropAnimation}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="renungan-title"
      aria-describedby="renungan-text"
    >
      <div
        className={`w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-xl ${cardAnimation}`}
      >
        <h2
          id="renungan-title"
          className="text-base font-bold text-emerald-700 dark:text-emerald-400"
        >
          Renungan Sejenak
        </h2>

        <p
          id="renungan-text"
          className="mt-4 text-sm leading-relaxed text-foreground"
        >
          {reflection.text}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{reflection.source}</p>

        <button
          ref={continueButtonRef}
          type="button"
          onClick={requestClose}
          className="mt-6 w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700 dark:focus-visible:outline-emerald-400"
        >
          Lanjutkan
        </button>
      </div>
    </div>
  );
}

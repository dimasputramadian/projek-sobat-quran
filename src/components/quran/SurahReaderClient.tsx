"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpenCheck,
  BookText,
  Check,
  Loader2,
  Pause,
  Play,
  Volume2,
  X,
} from "lucide-react";
import { QARI_LABELS, type QariKey, type SurahDetail, type SurahTafsir } from "@/types/quran";
import { PaginationControls } from "@/components/ui/PaginationControls";
import type { Bookmark as BookmarkRecord, ReadingProgress } from "@/types/database";

const AYAHS_PER_PAGE = 20;

const FONT_SIZES = [
  { id: "sm", label: "Kecil", cls: "text-2xl leading-[2.2]" },
  { id: "md", label: "Sedang", cls: "text-3xl leading-[2.3]" },
  { id: "lg", label: "Besar", cls: "text-4xl leading-[2.4]" },
] as const;

type FontSizeId = (typeof FONT_SIZES)[number]["id"];

export function SurahReaderClient({
  surah,
  isAuthenticated,
  initialBookmarks,
  initialProgress,
}: {
  surah: SurahDetail;
  isAuthenticated: boolean;
  initialBookmarks: BookmarkRecord[];
  initialProgress: ReadingProgress | null;
}) {
  const availableQaris = useMemo(() => {
    const keys = Object.keys(surah.audioFull || {}) as QariKey[];
    return keys.filter((k) => Boolean(surah.audioFull[k]));
  }, [surah.audioFull]);

  const [selectedQari, setSelectedQari] = useState<QariKey>(
    availableQaris.includes("05") ? "05" : availableQaris[0] || "05"
  );
  const [fontSize, setFontSize] = useState<FontSizeId>("md");
  const [showLatin, setShowLatin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);

  // Audio state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingTarget, setPlayingTarget] = useState<
    "full" | number | null
  >(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Member state
  const [bookmarkedAyahs, setBookmarkedAyahs] = useState<Set<number>>(
    () =>
      new Set(
        initialBookmarks
          .filter((b) => b.surah_number === surah.nomor)
          .map((b) => b.ayah_number)
      )
  );
  const [lastReadAyah, setLastReadAyah] = useState<number | null>(
    initialProgress?.surah_number === surah.nomor
      ? initialProgress.ayah_number
      : null
  );
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Pagination + deep-link state. The initial render is always page 1 so the
  // server and client markup match; the hash is applied after mount.
  const [currentAyahPage, setCurrentAyahPage] = useState(1);
  const [targetAyah, setTargetAyah] = useState<number | null>(null);
  const ayahListRef = useRef<HTMLDivElement | null>(null);

  const totalAyahPages = Math.max(
    1,
    Math.ceil(surah.ayat.length / AYAHS_PER_PAGE)
  );
  const safeAyahPage = Math.min(
    Math.max(1, currentAyahPage),
    totalAyahPages
  );
  const visibleAyahs = useMemo(() => {
    const start = (safeAyahPage - 1) * AYAHS_PER_PAGE;
    return surah.ayat.slice(start, start + AYAHS_PER_PAGE);
  }, [safeAyahPage, surah.ayat]);

  useEffect(() => {
    const applyHash = () => {
      const match = window.location.hash.match(/^#ayat-(\d+)$/);
      if (!match) return;

      const ayahNumber = Number(match[1]);
      if (
        !Number.isInteger(ayahNumber) ||
        ayahNumber < 1 ||
        ayahNumber > surah.ayat.length
      ) {
        return;
      }

      const page = Math.min(
        totalAyahPages,
        Math.max(1, Math.ceil(ayahNumber / AYAHS_PER_PAGE))
      );
      setCurrentAyahPage(page);
      setTargetAyah(ayahNumber);
    };

    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [surah.ayat.length, totalAyahPages]);

  // Lanjutkan bacaan: kalau tak ada #ayat-N di URL, scroll ke ayat terakhir
  // dibaca untuk surah ini (dari reading_progress).
  useEffect(() => {
    if (/^#ayat-\d+$/.test(window.location.hash)) return;
    const lastRead =
      initialProgress?.surah_number === surah.nomor
        ? initialProgress.ayah_number
        : null;
    if (!lastRead || lastRead < 1 || lastRead > surah.ayat.length) return;

    const page = Math.min(
      totalAyahPages,
      Math.max(1, Math.ceil(lastRead / AYAHS_PER_PAGE))
    );
    // Async supaya tidak cascading render sinkron dalam effect.
    const timer = window.setTimeout(() => {
      setCurrentAyahPage(page);
      setTargetAyah(lastRead);
    }, 0);
    // Hanya sekali saat mount; jangan override navigasi hash berikutnya.
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (targetAyah === null) return;

    const element = document.getElementById(`ayat-${targetAyah}`);
    if (!element) return;

    const frame = window.requestAnimationFrame(() => {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      setTargetAyah(null);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [safeAyahPage, targetAyah]);

  const changeAyahPage = (nextPage: number) => {
    setCurrentAyahPage(
      Math.min(Math.max(1, nextPage), totalAyahPages)
    );
    setTargetAyah(null);

    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        ayahListRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  };

  // Tafsir modal state
  const [tafsirData, setTafsirData] = useState<SurahTafsir | null>(null);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);
  const [activeTafsirAyah, setActiveTafsirAyah] = useState<number | null>(null);

  useEffect(() => {
    const savedFont = localStorage.getItem("sobat-quran-font") as FontSizeId | null;
    if (savedFont && FONT_SIZES.some((f) => f.id === savedFont)) {
      setTimeout(() => setFontSize(savedFont), 0);
    }
  }, []);

  const changeFontSize = (id: FontSizeId) => {
    setFontSize(id);
    localStorage.setItem("sobat-quran-font", id);
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingTarget(null);
  };

  const playAudioUrl = async (url: string | undefined, target: "full" | number) => {
    setAudioError(null);
    if (!url) {
      setAudioError("Audio untuk qari yang dipilih tidak tersedia.");
      return;
    }

    if (playingTarget === target) {
      stopAudio();
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    try {
      audio.src = url;
      setPlayingTarget(target);
      await audio.play();
    } catch {
      setPlayingTarget(null);
      setAudioError(
        "Audio tidak dapat diputar. Periksa koneksi internet atau coba qari lain."
      );
    }
  };

  const toggleBookmark = async (ayahNumber: number, teksArab: string) => {
    if (!isAuthenticated) {
      setActionNotice("Masuk terlebih dahulu untuk menyimpan bookmark ayat.");
      return;
    }

    const exists = bookmarkedAyahs.has(ayahNumber);
    setActionNotice(null);

    try {
      if (exists) {
        const res = await fetch(
          `/api/bookmarks?surah=${surah.nomor}&ayah=${ayahNumber}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          setBookmarkedAyahs((prev) => {
            const next = new Set(prev);
            next.delete(ayahNumber);
            return next;
          });
          setActionNotice(`Bookmark Ayat ${ayahNumber} dihapus.`);
        } else {
          setActionNotice("Gagal menghapus bookmark. Coba lagi.");
        }
      } else {
        const res = await fetch("/api/bookmarks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            surah_number: surah.nomor,
            surah_name: surah.namaLatin,
            ayah_number: ayahNumber,
            ayah_text: teksArab.slice(0, 200),
          }),
        });
        if (res.ok) {
          setBookmarkedAyahs((prev) => new Set(prev).add(ayahNumber));
          setActionNotice(`Ayat ${ayahNumber} disimpan ke bookmark.`);
        } else {
          setActionNotice("Gagal menyimpan bookmark. Coba lagi.");
        }
      }
    } catch {
      setActionNotice("Tidak dapat menyimpan bookmark. Periksa koneksi.");
    }
  };

  const markLastRead = async (ayahNumber: number) => {
    if (!isAuthenticated) {
      setActionNotice("Masuk terlebih dahulu untuk menyimpan posisi baca.");
      return;
    }

    try {
      const res = await fetch("/api/reading-progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surah_number: surah.nomor,
          surah_name: surah.namaLatin,
          ayah_number: ayahNumber,
        }),
      });

      if (res.ok) {
        setLastReadAyah(ayahNumber);
        setActionNotice(`Posisi baca disimpan: ${surah.namaLatin} Ayat ${ayahNumber}.`);
      } else {
        setActionNotice("Gagal menyimpan posisi baca. Coba lagi.");
      }
    } catch {
      setActionNotice("Tidak dapat menyimpan posisi baca. Periksa koneksi.");
    }
  };

  const openTafsir = async (ayahNumber: number) => {
    setActiveTafsirAyah(ayahNumber);
    if (tafsirData) return;

    setTafsirLoading(true);
    setTafsirError(null);
    try {
      const res = await fetch(`/api/equran/tafsir/${surah.nomor}`);
      const json = (await res.json()) as { data?: SurahTafsir; error?: string };
      if (!res.ok || !json.data) {
        throw new Error(json.error || "Gagal memuat tafsir");
      }
      setTafsirData(json.data);
    } catch (err) {
      setTafsirError(
        err instanceof Error ? err.message : "Gagal memuat tafsir"
      );
    } finally {
      setTafsirLoading(false);
    }
  };

  const activeFontClass =
    FONT_SIZES.find((f) => f.id === fontSize)?.cls || FONT_SIZES[1].cls;

  const activeTafsirText = useMemo(() => {
    if (!tafsirData || activeTafsirAyah === null) return null;
    return (
      tafsirData.tafsir.find((t) => t.ayat === activeTafsirAyah)?.teks ?? null
    );
  }, [tafsirData, activeTafsirAyah]);

  return (
    <div className="space-y-6">
      <audio
        ref={audioRef}
        onEnded={() => setPlayingTarget(null)}
        onError={() => {
          setPlayingTarget(null);
          setAudioError("Gagal memutar audio dari sumber EQuran.id.");
        }}
        className="hidden"
      />

      {/* Top Navigation */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/quran"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold hover:bg-muted transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Daftar Surah
        </Link>

        <div className="flex items-center gap-2">
          {surah.suratSebelumnya && (
            <Link
              href={`/quran/${surah.suratSebelumnya.nomor}`}
              className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-muted transition"
            >
              &larr; {surah.suratSebelumnya.namaLatin}
            </Link>
          )}
          {surah.suratSelanjutnya && (
            <Link
              href={`/quran/${surah.suratSelanjutnya.nomor}`}
              className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-muted transition"
            >
              {surah.suratSelanjutnya.namaLatin} &rarr;
            </Link>
          )}
        </div>
      </div>

      {/* Surah Header Banner */}
      <section className="rounded-3xl bg-emerald-700 p-6 text-white shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              Surah ke-{surah.nomor} &middot; {surah.tempatTurun} &middot;{" "}
              {surah.jumlahAyat} Ayat
            </p>
            <h1 className="text-2xl font-extrabold sm:text-3xl mt-1">
              {surah.namaLatin}
            </h1>
            <p className="text-sm text-emerald-100">{surah.arti}</p>
          </div>
          <p className="font-arabic text-4xl sm:text-5xl text-emerald-100">
            {surah.nama}
          </p>
        </div>

        {/* Audio Full Surah & Qari Selector */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-emerald-600/60">
          <button
            type="button"
            onClick={() =>
              playAudioUrl(surah.audioFull[selectedQari], "full")
            }
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
          >
            {playingTarget === "full" ? (
              <>
                <Pause className="h-4 w-4" /> Jeda Murattal Surah
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> Putar Surah Penuh
              </>
            )}
          </button>

          {availableQaris.length > 0 && (
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-emerald-200" />
              <select
                value={selectedQari}
                onChange={(e) => {
                  stopAudio();
                  setSelectedQari(e.target.value as QariKey);
                }}
                aria-label="Pilih Qari"
                className="rounded-xl bg-emerald-800/90 px-3 py-2 text-xs font-medium text-white outline-none border border-emerald-600"
              >
                {availableQaris.map((key) => (
                  <option key={key} value={key}>
                    {QARI_LABELS[key] || `Qari ${key}`}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Reader Controls */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground mr-1">
            Ukuran Arab:
          </span>
          {FONT_SIZES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => changeFontSize(f.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                fontSize === f.id
                  ? "bg-emerald-700 text-white"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showLatin}
              onChange={(e) => setShowLatin(e.target.checked)}
              className="accent-emerald-700"
            />
            <span>Latin</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showTranslation}
              onChange={(e) => setShowTranslation(e.target.checked)}
              className="accent-emerald-700"
            />
            <span>Terjemahan</span>
          </label>
        </div>
      </section>

      {audioError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {audioError}
        </div>
      )}

      {actionNotice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span>{actionNotice}</span>
          {!isAuthenticated && (
            <Link href="/login" className="font-bold underline ml-2">
              Masuk
            </Link>
          )}
        </div>
      )}

      {/* Ayat List */}
      <PaginationControls
        page={safeAyahPage}
        totalPages={totalAyahPages}
        onPageChange={changeAyahPage}
        ariaLabel="Navigasi halaman ayat"
      />

      <div ref={ayahListRef} className="space-y-4 scroll-mt-24">
        {visibleAyahs.map((ayat) => {
          const isBookmarked = bookmarkedAyahs.has(ayat.nomorAyat);
          const isLastRead = lastReadAyah === ayat.nomorAyat;
          const isPlaying = playingTarget === ayat.nomorAyat;
          const ayahAudioUrl = ayat.audio[selectedQari];

          return (
            <article
              key={ayat.nomorAyat}
              id={`ayat-${ayat.nomorAyat}`}
              className={`rounded-2xl border p-5 transition space-y-4 ${
                isLastRead
                  ? "border-emerald-600 bg-emerald-50/50 dark:border-emerald-500 dark:bg-emerald-950/20"
                  : "border-border bg-card"
              }`}
            >
              {/* Ayat Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-xl bg-emerald-50 px-2.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {surah.nomor}:{ayat.nomorAyat}
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  {ayahAudioUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        playAudioUrl(ayahAudioUrl, ayat.nomorAyat)
                      }
                      aria-label={
                        isPlaying
                          ? `Jeda ayat ${ayat.nomorAyat}`
                          : `Putar ayat ${ayat.nomorAyat}`
                      }
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                        isPlaying
                          ? "bg-amber-500 text-slate-950"
                          : "bg-muted text-foreground hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      <span>{isPlaying ? "Jeda" : "Putar"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openTafsir(ayat.nomorAyat)}
                    className="inline-flex items-center gap-1 rounded-xl bg-muted px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition"
                  >
                    <BookText className="h-3.5 w-3.5" />
                    Tafsir
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      toggleBookmark(ayat.nomorAyat, ayat.teksArab)
                    }
                    aria-label={`Bookmark ayat ${ayat.nomorAyat}`}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                      isBookmarked
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        isBookmarked ? "fill-current" : ""
                      }`}
                    />
                    <span className="hidden sm:inline">
                      {isBookmarked ? "Tersimpan" : "Bookmark"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => markLastRead(ayat.nomorAyat)}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                      isLastRead
                        ? "bg-emerald-700 text-white"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isLastRead ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <BookOpenCheck className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {isLastRead ? "Terakhir Dibaca" : "Tandai Baca"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Teks Arab (tidak dimodifikasi) */}
              <p className={`font-arabic text-right text-foreground ${activeFontClass}`}>
                <span className="cursor-pointer">{ayat.teksArab}</span>
              </p>

              {showLatin && (
                <p className="text-xs italic text-emerald-700 dark:text-emerald-400 leading-relaxed">
                  {ayat.teksLatin}
                </p>
              )}

              {showTranslation && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {ayat.teksIndonesia}
                </p>
              )}
            </article>
          );
        })}
      </div>

      <PaginationControls
        page={safeAyahPage}
        totalPages={totalAyahPages}
        onPageChange={changeAyahPage}
        ariaLabel="Navigasi halaman ayat"
      />

      {/* Bottom Prev/Next Surah */}
      <div className="flex items-center justify-between pt-2">
        {surah.suratSebelumnya ? (
          <Link
            href={`/quran/${surah.suratSebelumnya.nomor}`}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold hover:bg-muted transition"
          >
            <ArrowLeft className="h-4 w-4" />
            {surah.suratSebelumnya.namaLatin}
          </Link>
        ) : (
          <span />
        )}

        {surah.suratSelanjutnya && (
          <Link
            href={`/quran/${surah.suratSelanjutnya.nomor}`}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
          >
            {surah.suratSelanjutnya.namaLatin}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Sumber data Al-Qur&apos;an, audio murattal, dan tafsir:{" "}
        <a
          href="https://equran.id"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          EQuran.id
        </a>
      </p>

      {/* Tafsir Modal */}
      {activeTafsirAyah !== null && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Tafsir ${surah.namaLatin} Ayat ${activeTafsirAyah}`}
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-base font-bold">
                  Tafsir {surah.namaLatin} &middot; Ayat {activeTafsirAyah}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Sumber: Kemenag RI via EQuran.id
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTafsirAyah(null)}
                aria-label="Tutup tafsir"
                className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 overflow-y-auto pr-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
              {tafsirLoading && (
                <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Memuat tafsir...</span>
                </div>
              )}
              {tafsirError && (
                <div className="space-y-3 text-red-600 dark:text-red-400">
                  <p>{tafsirError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setTafsirData(null);
                      openTafsir(activeTafsirAyah);
                    }}
                    className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}
              {!tafsirLoading && !tafsirError && activeTafsirText}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

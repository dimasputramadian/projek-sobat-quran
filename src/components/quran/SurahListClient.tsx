"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { PaginationControls } from "@/components/ui/PaginationControls";
import type { SurahSummary } from "@/types/quran";
import type { ReadingProgress } from "@/types/database";

const SURAHS_PER_PAGE = 10;

export function SurahListClient({
  surahs,
  readingProgress,
}: {
  surahs: SurahSummary[];
  readingProgress: ReadingProgress | null;
}) {
  const [query, setQuery] = useState("");
  const [revelationFilter, setRevelationFilter] = useState<
    "all" | "Mekah" | "Madinah"
  >("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      const matchesPlace =
        revelationFilter === "all" ||
        s.tempatTurun.toLowerCase() === revelationFilter.toLowerCase();
      if (!matchesPlace) return false;
      if (!q) return true;
      return (
        String(s.nomor) === q ||
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q)
      );
    });
  }, [surahs, query, revelationFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / SURAHS_PER_PAGE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const visibleSurahs = useMemo(() => {
    const start = (safePage - 1) * SURAHS_PER_PAGE;
    return filtered.slice(start, start + SURAHS_PER_PAGE);
  }, [filtered, safePage]);

  const changePage = (nextPage: number) => {
    setPage(Math.min(Math.max(1, nextPage), totalPages));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Al-Qur&apos;an Digital
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            114 Surah lengkap dengan teks Arab, latin, terjemahan, audio qari,
            dan tafsir.
          </p>
        </div>

        {readingProgress && (
          <Link
            href={`/quran/${readingProgress.surah_number}#ayat-${readingProgress.ayah_number}`}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
          >
            <BookOpen className="h-4 w-4" />
            Lanjut: {readingProgress.surah_name} ({readingProgress.ayah_number})
          </Link>
        )}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama surah, arti, atau nomor (contoh: Al-Kahfi, 18)..."
            aria-label="Cari surah"
            className="w-full rounded-xl border border-border bg-card pl-10 pr-4 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card p-1">
          {(["all", "Mekah", "Madinah"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setRevelationFilter(tab);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                revelationFilter === tab
                  ? "bg-emerald-700 text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "all" ? "Semua" : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Surah Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Surah dengan kata kunci &ldquo;{query}&rdquo; tidak ditemukan.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSurahs.map((surah) => (
            <Link
              key={surah.nomor}
              href={`/quran/${surah.nomor}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 hover:border-emerald-600/60 hover:shadow-sm transition"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-800 group-hover:bg-emerald-700 group-hover:text-white dark:bg-emerald-950/60 dark:text-emerald-300 transition">
                  {surah.nomor}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {surah.namaLatin}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {surah.arti} &middot; {surah.jumlahAyat} ayat
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="font-arabic text-xl text-emerald-700 dark:text-emerald-400">
                  {surah.nama}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {surah.tempatTurun}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <PaginationControls
          page={safePage}
          totalPages={totalPages}
          onPageChange={changePage}
          ariaLabel="Navigasi halaman daftar surah"
        />
      )}

      <p className="text-center text-xs text-muted-foreground pt-2">
        Sumber teks Al-Qur&apos;an, terjemahan, audio murattal, dan tafsir:{" "}
        <a
          href="https://equran.id"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          EQuran.id
        </a>
      </p>
    </div>
  );
}

"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function PaginationControls({
  page,
  totalPages,
  onPageChange,
  ariaLabel = "Navigasi halaman",
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  ariaLabel?: string;
}) {
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotal);

  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-border bg-card px-4 py-3"
    >
      <button
        type="button"
        onClick={() => onPageChange(safePage - 1)}
        disabled={safePage <= 1}
        className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
        Sebelumnya
      </button>

      <p
        aria-live="polite"
        className="min-w-32 text-center text-xs font-semibold text-muted-foreground"
      >
        Halaman {safePage} dari {safeTotal}
      </p>

      <button
        type="button"
        onClick={() => onPageChange(safePage + 1)}
        disabled={safePage >= safeTotal}
        className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        Berikutnya
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

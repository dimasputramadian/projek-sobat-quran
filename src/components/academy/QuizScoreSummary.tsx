"use client";

import { CheckCircle2, Trophy, XCircle } from "lucide-react";

import type { AcademyQuizScoreSummary } from "@/types/academy";

// ---------------------------------------------------------------------------
// Score visibility: Nilai terakhir + Nilai terbaik.
// Backend (`/api/academy/*`) is source of truth. No answer key. No hardcoded
// passing score. If never quizzed: "Kuis belum dikerjakan".
// Responsive + dark-mode, no new dependency.
// ---------------------------------------------------------------------------

const NOT_ATTEMPTED = "Kuis belum dikerjakan";

export function QuizScoreSummary({
  summary,
  className = "",
  showStatus = true,
  compact = false,
}: {
  summary?: AcademyQuizScoreSummary | null;
  className?: string;
  showStatus?: boolean;
  compact?: boolean;
}) {
  const hasAttempts = Boolean(summary?.hasAttempts);

  // Never quizzed (or no submitted attempts) -> explicit empty state.
  if (!hasAttempts) {
    return (
      <p className={`text-xs text-muted-foreground ${className}`}>
        {NOT_ATTEMPTED}
      </p>
    );
  }

  const passed = Boolean(summary?.passed);
  const latest = summary?.latestScore ?? null;
  const best = summary?.bestScore ?? null;
  const passing = summary?.passingScore ?? null;

  return (
    <div className={`space-y-1 ${className}`}>
      {showStatus ? (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            passed
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
          }`}
        >
          {passed ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
          Kuis: {passed ? "Lulus" : "Belum lulus"}
        </span>
      ) : null}

      <p className={`${compact ? "text-[11px]" : "text-xs"} text-muted-foreground`}>
        <span className="font-medium text-foreground">
          Nilai terakhir {latest ?? "-"}/100
        </span>
        {" • "}
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <Trophy className="h-3 w-3 text-amber-500" aria-hidden="true" />
          Nilai terbaik {best ?? "-"}/100
        </span>
        {passing != null ? ` • Nilai lulus ${passing}/100` : ""}
      </p>
    </div>
  );
}

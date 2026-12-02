"use client";

import { CheckCircle2, Loader2, XCircle } from "lucide-react";

import type { AcademyAttemptReview } from "@/types/academy";

// ---------------------------------------------------------------------------
// EVALUATION / REVIEW MODE.
// Renders a submitted, owned attempt review returned by the backend
// (`GET /api/academy/attempts/[attemptId]/review`). The correct answer is
// provided by the server; never derived in the client. No answer key before
// submit. Responsive + dark-mode. correct=emerald, incorrect=red (light).
// ---------------------------------------------------------------------------

export function EvaluationReview({
  review,
  loading = false,
  error = "",
}: {
  review: AcademyAttemptReview | null;
  loading?: boolean;
  error?: string;
}) {
  if (loading) {
    return (
      <section
        className="rounded-2xl border border-border bg-card p-5 sm:p-6"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Memuat evaluasi...
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
      >
        {error}
      </section>
    );
  }

  if (!review) return null;

  return (
    <section
      aria-label="Evaluasi kuis"
      className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <header className="space-y-1 border-b border-border pb-3">
        <h2 className="text-base font-bold tracking-tight text-foreground">
          Evaluasi Jawaban
        </h2>
        <p className="text-xs text-muted-foreground">
          {review.correctAnswers}/{review.totalQuestions} benar · Nilai{" "}
          {review.score}/100
          {review.passingScore != null ? ` · Nilai lulus ${review.passingScore}/100` : ""}
          {" · "}
          {review.passed ? (
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              Lulus
            </span>
          ) : (
            <span className="font-semibold text-amber-700 dark:text-amber-400">
              Belum lulus
            </span>
          )}
        </p>
      </header>

      <ol className="space-y-3">
        {review.questions.map((q) => {
          const correct = q.isCorrect;
          return (
            <li
              key={q.id}
              className={`rounded-xl border p-4 ${
                correct
                  ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                  : "border-red-200 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Soal {q.number}
                  </p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-foreground">
                    {q.question}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    correct
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                      : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
                  }`}
                >
                  {correct ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ✅ Benar
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      ❌ Salah
                    </>
                  )}
                </span>
              </div>

              <dl className="mt-3 space-y-2 text-sm">
                <div className="rounded-lg bg-card/60 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Jawaban kamu
                  </dt>
                  <dd className="mt-0.5 break-words text-foreground">
                    {q.userAnswer ?? (
                      <span className="italic text-muted-foreground">Tidak dijawab</span>
                    )}
                  </dd>
                </div>

                <div className="rounded-lg bg-emerald-100/60 p-3 dark:bg-emerald-900/30">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Jawaban benar
                  </dt>
                  <dd className="mt-0.5 break-words font-medium text-emerald-900 dark:text-emerald-200">
                    {q.correctAnswer ?? (
                      <span className="italic text-muted-foreground">Tidak tersedia</span>
                    )}
                  </dd>
                </div>

                {q.explanation ? (
                  <div className="rounded-lg border border-border bg-muted/40 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Penjelasan
                    </dt>
                    <dd className="mt-0.5 whitespace-pre-line break-words leading-relaxed text-muted-foreground">
                      {q.explanation}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

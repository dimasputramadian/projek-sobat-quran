"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Loader2,
  Lock,
  RotateCcw,
} from "lucide-react";

import { AcademyApiError, fetchAcademyLevels, fetchAcademyProgress } from "@/lib/academy";
import type { AcademyLevel } from "@/types/academy";
import { CelebrationModal } from "@/components/academy/CelebrationModal";

// ---------------------------------------------------------------------------
// Reusable, data-driven quiz flow for any published academy level.
// No hardcoded level count / level name / passing score / quiz id.
// Backend remains source of truth; frontend only renders state.
// ---------------------------------------------------------------------------

interface QuizOption {
  id: string;
  option_text: string;
}

interface QuizQuestion {
  id: string;
  position: number;
  prompt: string;
  options: QuizOption[];
}

interface QuizMeta {
  levelId: string;
  levelPosition: number;
  levelTitle: string;
  hasQuiz: boolean;
  quizId: string | null;
  quizTitle: string | null;
  passingScore: number | null;
  questionCount: number;
  levelUnlocked: boolean;
  allRequiredComplete: boolean;
  requiredTotal: number;
  requiredCompleted: number;
  remaining: number;
  canStart: boolean;
}

interface SubmitResult {
  success: boolean;
  alreadySubmitted: boolean;
  score: number;
  passingScore: number;
  passed: boolean;
  totalQuestions: number;
  correctAnswers: number;
  levelCompleted: boolean;
}

type Phase = "loading" | "error" | "locked" | "ready" | "taking" | "submitting" | "result";

const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-70";
const SECONDARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60";

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new AcademyApiError(body?.error || `Gagal memuat (${res.status}).`, res.status);
  }
  return (await res.json()) as T;
}

export function LevelQuiz({ levelId }: { levelId: string }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [meta, setMeta] = useState<QuizMeta | null>(null);
  const [levels, setLevels] = useState<AcademyLevel[]>([]);

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);

  const [result, setResult] = useState<SubmitResult | null>(null);
  const [celebration, setCelebration] = useState<null | {
    title: string;
    message: string;
    subMessage?: string;
    scoreLine?: string;
  }>(null);

  // ---------------------------------------------------------------- load
  const load = useCallback(async () => {
    setPhase("loading");
    setErrorMessage("");
    try {
      const [quizMeta, levelList] = await Promise.all([
        apiJson<QuizMeta>(`/api/academy/levels/${encodeURIComponent(levelId)}/quiz`),
        fetchAcademyLevels().catch(() => [] as AcademyLevel[]),
      ]);
      setMeta(quizMeta);
      setLevels(levelList);
      setPhase(quizMeta.canStart ? "ready" : "locked");
    } catch (err) {
      const message =
        err instanceof AcademyApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Gagal memuat kuis.";
      setErrorMessage(message);
      setPhase("error");
    }
  }, [levelId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  // ------------------------------------------------------------- derived
  const currentLevel = useMemo(
    () => levels.find((l) => l.id === levelId) ?? null,
    [levels, levelId]
  );
  const levelPosition = meta?.levelPosition ?? currentLevel?.position ?? 1;
  const levelTitle = meta?.levelTitle ?? currentLevel?.title ?? "";

  const nextLevel = useMemo(() => {
    const sorted = [...levels].sort((a, b) => a.position - b.position);
    const after = sorted.filter((l) => l.position > levelPosition && l.status === "published");
    return after.length > 0 ? after[0] : null;
  }, [levels, levelPosition]);

  // -------------------------------------------------------------- actions
  const startQuiz = useCallback(async () => {
    if (!meta?.quizId) return;
    setErrorMessage("");
    try {
      const data = await apiJson<{
        attemptId: string;
        questions: QuizQuestion[];
        passingScore?: number | null;
      }>(`/api/academy/quizzes/${encodeURIComponent(meta.quizId)}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId: meta.quizId }),
      });
      setAttemptId(data.attemptId);
      setQuestions(Array.isArray(data.questions) ? data.questions : []);
      setAnswers({});
      setIndex(0);
      setResult(null);
      // passing score confirmed from backend; keep meta in sync
      if (data.passingScore != null) {
        setMeta((m) => (m ? { ...m, passingScore: data.passingScore ?? m.passingScore } : m));
      }
      setPhase("taking");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal memulai kuis.";
      setErrorMessage(message);
      // refresh lock state; user may not actually be unlocked
      void load();
    }
  }, [meta, load]);

  const selectOption = useCallback((questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  }, []);

  const submit = useCallback(async () => {
    if (!attemptId) return;
    setPhase("submitting");
    setErrorMessage("");
    try {
      const selectedOptions = questions
        .filter((q) => answers[q.id])
        .map((q) => ({ questionId: q.id, optionId: answers[q.id] }));

      const res = await apiJson<SubmitResult>(
        `/api/academy/attempts/${encodeURIComponent(attemptId)}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ selectedOptions }),
        }
      );

      setResult(res);
      setPhase("result");

      // refresh Academy progress + unlock state (frontend reflects backend truth)
      try {
        const [levelList] = await Promise.all([
          fetchAcademyLevels(),
          fetchAcademyProgress().catch(() => null),
        ]);
        setLevels(levelList);
      } catch {
        // ignore; display still uses last known + result
      }

      // celebration ONLY after a successful action (not on refresh)
      if (res.passed && res.levelCompleted && !res.alreadySubmitted) {
        setCelebration({
          title: "Alhamdulillah! 🎉",
          message: `Kamu telah menyelesaikan Level ${levelPosition} — ${levelTitle}.`,
          subMessage: nextLevel
            ? "Level berikutnya telah terbuka. Semoga Allah mudahkan langkah belajarmu."
            : "Semoga Allah mudahkan langkah belajarmu.",
          scoreLine: `Nilai kamu: ${res.score}/100`,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal mengumpulkan jawaban.";
      setErrorMessage(message);
      setPhase("taking");
    }
  }, [attemptId, questions, answers, levelPosition, levelTitle, nextLevel]);

  const retryQuiz = useCallback(() => {
    setResult(null);
    setAnswers({});
    setIndex(0);
    setAttemptId(null);
    void startQuiz();
  }, [startQuiz]);

  // -------------------------------------------------------------- render
  if (phase === "loading") {
    return (
      <div className="space-y-4" role="status" aria-live="polite">
        <div className="h-8 w-2/3 animate-pulse rounded-lg bg-muted" />
        <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-8 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat kuis...
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="space-y-4">
        <BackToLevel />
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-3">
              <div>
                <h1 className="text-base font-bold">Gagal memuat kuis</h1>
                <p className="mt-1 text-sm">{errorMessage}</p>
              </div>
              <button type="button" onClick={() => void load()} className={PRIMARY_BTN}>
                Coba lagi
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const header = (
    <header className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
        Level {levelPosition}
        {levelTitle ? ` · ${levelTitle}` : ""}
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {meta?.quizTitle || "Kuis Akhir"}
      </h1>
    </header>
  );

  // --------------------------------------------------------------- locked
  if (phase === "locked") {
    const remaining = meta?.remaining ?? 0;
    const unlocked = Boolean(meta?.allRequiredComplete);
    return (
      <div className="space-y-5">
        <BackToLevel />
        {header}
        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-start gap-3">
            {unlocked ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
            )}
            <div className="space-y-2">
              {meta?.hasQuiz ? null : (
                <p className="text-sm text-muted-foreground">Kuis belum tersedia untuk level ini.</p>
              )}
              {meta?.hasQuiz ? (
                unlocked ? (
                  <p className="text-sm font-semibold text-foreground">
                    Semua materi selesai • Kuis siap dikerjakan
                  </p>
                ) : (
                  <p className="text-sm font-semibold text-foreground">
                    Selesaikan {remaining} materi lagi untuk membuka kuis
                  </p>
                )
              ) : null}
              {meta?.hasQuiz ? (
                <p className="text-sm text-muted-foreground">
                  {meta.requiredCompleted}/{meta.requiredTotal} materi wajib selesai
                  {meta.passingScore != null ? ` · Nilai lulus ${meta.passingScore}/100` : ""}
                </p>
              ) : null}
              <div className="pt-1">
                <Link href={`/academy`} className={SECONDARY_BTN}>
                  <ArrowLeft className="h-4 w-4" /> Kembali ke materi
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------- ready
  if (phase === "ready") {
    return (
      <div className="space-y-5">
        <BackToLevel />
        {header}
        <section className="rounded-2xl border border-border bg-card p-6">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Semua materi selesai • Kuis siap dikerjakan
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {meta?.questionCount ?? 0} soal
            {meta?.passingScore != null ? ` · Nilai lulus ${meta.passingScore}/100` : ""}
          </p>
          {errorMessage ? (
            <p className="mt-3 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
          ) : null}
          <button type="button" onClick={() => void startQuiz()} className={`${PRIMARY_BTN} mt-4`}>
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Mulai Kuis
          </button>
        </section>
      </div>
    );
  }

  // ---------------------------------------------------------------- result
  if (phase === "result" && result) {
    const passed = result.passed;
    const score = result.score;
    const passingScore = result.passingScore;
    return (
      <div className="space-y-5">
        <BackToLevel />
        {header}
        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="text-center">
            <p
              className={`text-3xl font-bold ${
                passed
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-amber-700 dark:text-amber-400"
              }`}
            >
              {score}
              <span className="text-lg text-muted-foreground">/100</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.correctAnswers}/{result.totalQuestions} jawaban benar · Nilai lulus{" "}
              {passingScore}/100
            </p>
            <p
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
                passed
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
              }`}
            >
              {passed ? <CheckCircle2 className="h-4 w-4" /> : null}
              {passed ? "Lulus" : "Belum lulus"}
            </p>
          </div>

          {passed ? (
            <div className="mt-5 space-y-3 text-center">
              <p className="text-sm text-muted-foreground">
                {result.levelCompleted
                  ? nextLevel
                    ? "Level berikutnya telah terbuka. Semoga Allah mudahkan langkah belajarmu."
                    : "Semoga Allah mudahkan langkah belajarmu."
                  : null}
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Link href="/academy" className={PRIMARY_BTN}>
                  Kembali ke Academy <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {nextLevel ? (
                  <Link href="/academy" className={SECONDARY_BTN}>
                    Level berikutnya
                  </Link>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-3 text-center">
              <p className="text-sm text-muted-foreground">
                Belum lulus. Level berikutnya masih terkunci. Kamu bisa mengulang kuis.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button type="button" onClick={retryQuiz} className={PRIMARY_BTN}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Ulangi Kuis
                </button>
                <Link href={`/academy`} className={SECONDARY_BTN}>
                  Tinjau materi
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* celebration — shown once, only after a successful action */}
        <CelebrationModal
          open={Boolean(celebration)}
          title={celebration?.title ?? ""}
          message={celebration?.message}
          subMessage={celebration?.subMessage}
          scoreLine={celebration?.scoreLine}
          variant="level"
          actionLabel="Kembali ke Academy"
          actionHref="/academy"
          onClose={() => setCelebration(null)}
        />
      </div>
    );
  }

  // ------------------------------------------- taking / submitting screen
  const total = questions.length;
  const q = questions[index];
  const selected = q ? answers[q.id] : undefined;
  const isLast = index === total - 1;
  const progressPercent = total > 0 ? Math.round(((index + 1) / total) * 100) : 0;
  const submitting = phase === "submitting";

  return (
    <div className="space-y-5">
      <BackToLevel />
      {header}

      {/* progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Soal {index + 1} dari {total}
          </span>
          <span>{progressPercent}%</span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          aria-label={`Soal ${index + 1} dari ${total}`}
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-400"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {q ? (
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <p className="text-base font-normal leading-relaxed text-foreground">{q.prompt}</p>

          <div className="mt-4 space-y-2.5" role="radiogroup" aria-label={`Soal ${index + 1}`}>
            {q.options.map((opt, optIdx) => {
              const isSelected = selected === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => selectOption(q.id, opt.id)}
                  disabled={submitting}
                  className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100"
                      : "border-border bg-card hover:bg-muted"
                  } disabled:cursor-not-allowed disabled:opacity-70`}
                >
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span className="font-normal leading-relaxed">{opt.option_text}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {errorMessage ? (
        <p className="text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
      ) : null}

      {/* navigation */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0 || submitting}
          className={SECONDARY_BTN}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </button>

        {isLast ? (
          <button type="button" onClick={() => void submit()} disabled={submitting} className={PRIMARY_BTN}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Kumpulkan Jawaban
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
            disabled={submitting}
            className={PRIMARY_BTN}
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

    </div>
  );
}

function BackToLevel() {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/academy" className="hover:text-foreground">
            Quran Academy
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li className="text-foreground">Kuis</li>
      </ol>
    </nav>
  );
}

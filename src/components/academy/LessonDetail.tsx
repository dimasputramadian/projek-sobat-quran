"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Loader2,
  LogIn,
  Tag,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { AcademyApiError, fetchAcademyLesson, fetchAcademyLevels } from "@/lib/academy";
import type { AcademyLevel, AcademyLessonSummary, AcademyLessonResponse } from "@/types/academy";
import { InlineText, LessonContent } from "@/components/academy/LessonContent";
import { CelebrationModal } from "@/components/academy/CelebrationModal";

type LoadState = "loading" | "ready" | "empty" | "error" | "guest";

const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-70";
const SECONDARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-muted";

function sortByPosition(lessons: AcademyLessonSummary[]): AcademyLessonSummary[] {
  return [...lessons].sort((a, b) => a.position - b.position);
}

export function LessonDetail({ lessonId }: { lessonId: string }) {
  const [state, setState] = useState<LoadState>("loading");
  const [data, setData] = useState<AcademyLessonResponse | null>(null);
  const [levels, setLevels] = useState<AcademyLevel[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState("");
  const [celebration, setCelebration] = useState<null | {
    variant: "lesson" | "materi" | "level";
    title: string;
    message?: string;
    subMessage?: string;
    actionLabel?: string;
    actionHref?: string;
  }>(null);

  const load = useCallback(async () => {
    try {
      const supabase = createClient();
      let authed = false;
      if (supabase) {
        const { data: authData } = await supabase.auth.getUser();
        authed = Boolean(authData.user);
      }
      setIsAuthenticated(authed);

      if (!authed) {
        setState("guest");
        return;
      }

      // Materi detail + level/lesson structure (for navigation) from real API data.
      const [lessonResult, levelsResult] = await Promise.allSettled([
        fetchAcademyLesson(lessonId),
        fetchAcademyLevels(), // GET /api/academy/levels
      ]);

      if (lessonResult.status === "rejected") {
        throw lessonResult.reason;
      }

      const lesson = lessonResult.value;
      setData(lesson);
      setIsCompleted(Boolean(lesson.isCompleted));
      setLevels(levelsResult.status === "fulfilled" ? levelsResult.value : []);
      setState("ready");
    } catch (err) {
      // Not found / not published / draft level -> empty/not-found, not active materi.
      if (err instanceof AcademyApiError && err.status === 404) {
        setState("empty");
        return;
      }
      if (err instanceof AcademyApiError && err.status === 401) {
        setState("guest");
        return;
      }
      const message =
        err instanceof AcademyApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Gagal memuat materi.";
      setErrorMessage(message);
      setState("error");
    }
  }, [lessonId]);

  useEffect(() => {
    // Defer to a callback so setState isn't called synchronously in the effect.
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const retry = useCallback(() => {
    setState("loading");
    setErrorMessage("");
    setCompleteError("");
    void load();
  }, [load]);

  const markComplete = useCallback(async () => {
    if (!isAuthenticated) return;
    setCompleting(true);
    setCompleteError("");
    try {
      const res = await fetch(`/api/academy/lessons/${encodeURIComponent(lessonId)}/complete`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ lessonId }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body?.error || `Gagal menyelesaikan materi (${res.status}).`);
      }
      const body = (await res.json().catch(() => ({}))) as {
        alreadyCompleted?: boolean;
        allRequiredComplete?: boolean;
        lessonPosition?: number | null;
        levelId?: string | null;
        levelPosition?: number | null;
        levelTitle?: string | null;
      };
      setIsCompleted(true);

      // refresh Academy progress (nav + locks) from backend truth
      try {
        setLevels(await fetchAcademyLevels());
      } catch {
        // keep last known levels
      }

      // celebration ONLY after a successful action, not on refresh
      if (!body.alreadyCompleted) {
        const lessonNumber = body.lessonPosition ?? data?.lesson?.position ?? "";
        const lvlNumber = body.levelPosition ?? "";
        const lvlId = body.levelId ?? data?.lesson?.levelId ?? null;

        if (body.allRequiredComplete) {
          setCelebration({
            variant: "materi",
            title: `Alhamdulillah, semua materi Level ${lvlNumber} telah selesai!`,
            subMessage: "Kuis akhir sekarang sudah terbuka.",
            actionLabel: "Kerjakan Kuis",
            actionHref: lvlId ? `/academy/levels/${lvlId}/quiz` : undefined,
          });
        } else {
          setCelebration({
            variant: "lesson",
            title: "Alhamdulillah!",
            message: `Materi ${lessonNumber} telah kamu selesai.`,
          });
        }
      }
    } catch (err) {
      setCompleteError(err instanceof Error ? err.message : "Gagal menyelesaikan materi.");
    } finally {
      setCompleting(false);
    }
  }, [isAuthenticated, lessonId, data]);

  if (state === "loading") {
    return (
      <div className="space-y-4" role="status" aria-live="polite">
        <div className="h-6 w-32 animate-pulse rounded-lg bg-muted" />
        <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
        <div className="h-8 w-2/3 animate-pulse rounded-lg bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-8 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat materi...
        </div>
      </div>
    );
  }

  // Breadcrumb shared
  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href="/academy" className="hover:text-foreground">
            Quran Academy
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li className="text-foreground">Materi</li>
      </ol>
    </nav>
  );

  if (state === "guest") {
    return (
      <div className="space-y-4">
        {breadcrumb}
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <div className="flex items-start gap-3">
            <LogIn className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-2">
              <h1 className="text-base font-bold">Masuk untuk membuka materi</h1>
              <p className="text-sm">
                Kamu sedang mode tamu. Materi published tersedia untuk member;
                progres, XP, streak, dan achievement disimpan setelah masuk.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <LogIn className="h-4 w-4" /> Masuk
                </Link>
                <Link
                  href="/academy"
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-xs font-semibold hover:bg-muted"
                >
                  <ArrowLeft className="h-4 w-4" /> Kembali ke Academy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (state === "empty") {
    return (
      <div className="space-y-4">
        {breadcrumb}
        <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-8 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-muted-foreground" />
          <h1 className="mt-3 text-base font-bold">Materi tidak ditemukan</h1>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Materi tidak tersedia atau belum dipublikasikan. Materi draft tidak
            ditampilkan sebagai materi aktif.
          </p>
          <Link
            href="/academy"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke Academy
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="space-y-4">
        {breadcrumb}
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-3">
              <div>
                <h1 className="text-base font-bold">Gagal memuat materi</h1>
                <p className="mt-1 text-sm">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Coba lagi
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const lesson = data?.lesson;
  const levelTitle = data?.level?.title ?? "Quran Academy";
  const content = lesson?.content ?? "";

  // ----- Navigation from real /api/academy/levels data, ordered by `position`.
  const level = levels.find((l) => l.id === lesson?.levelId) ?? null;
  const lessons = sortByPosition(level?.lessons ?? []);
  const totalLessons = lessons.length;
  const currentIndex = lessons.findIndex((l) => l.id === lesson?.id);

  const hasList = totalLessons > 0 && currentIndex >= 0;
  const currentPosition =
    lesson?.position ?? (hasList ? currentIndex + 1 : 1);
  const totalCount = totalLessons > 0 ? totalLessons : currentPosition;

  const currentTitle =
    (hasList ? lessons[currentIndex]?.title?.trim() : undefined) ||
    `Materi ${currentPosition}`;

  const prevLesson = hasList && currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const nextLesson =
    hasList && currentIndex < totalLessons - 1 ? lessons[currentIndex + 1] : null;

  const isLastLesson = hasList && currentIndex === totalLessons - 1;
  const nextTitle = nextLesson?.title?.trim() || `Materi ${nextLesson?.position ?? currentPosition + 1}`;
  const levelNumber = level?.position ?? 1;

  const progressPercent =
    totalCount > 0 ? Math.round((currentPosition / totalCount) * 100) : 0;

  return (
    <article className="space-y-6">
      {breadcrumb}

      {/* Header: progress + title */}
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          {levelTitle}
        </p>

        {/* Small progress indicator */}
        <div className="mt-3 space-y-2">
          <p className="text-sm text-muted-foreground">
            Materi {currentPosition} dari {totalCount}
          </p>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={`Progress materi ${currentPosition} dari ${totalCount}`}
            aria-valuemin={1}
            aria-valuemax={totalCount}
            aria-valuenow={currentPosition}
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-400"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {currentTitle}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5">
            <BookOpen className="h-3.5 w-3.5" />
            {lesson?.status === "published" ? "Published" : lesson?.status ?? ""}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5">
            <Tag className="h-3.5 w-3.5" />
            {lesson?.required ? "Wajib" : "Opsional"}
          </span>
          {isCompleted ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Selesai
            </span>
          ) : null}
        </div>
      </header>

      {/* Materi */}
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h2 className="sr-only">Isi materi</h2>
        {content.trim().length === 0 ? (
          <p className="text-sm text-muted-foreground">Materi kosong.</p>
        ) : (
          <LessonContent content={content} />
        )}
      </section>

      {/* Referensi sumber — separate card at bottom */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold tracking-wide text-foreground">
          Referensi sumber
        </h2>
        {lesson?.source ? (
          <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            <InlineText text={lesson.source} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Sumber tidak tersedia.
          </p>
        )}
      </section>

      {/* Tandai selesai */}
      {isAuthenticated ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void markComplete()}
            disabled={completing || isCompleted}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isCompleted
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                : "bg-emerald-700 text-white hover:bg-emerald-800"
            } disabled:cursor-not-allowed disabled:opacity-70`}
          >
            {completing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {isCompleted ? "Materi selesai" : "Tandai selesai"}
          </button>
          <Link href="/academy" className={SECONDARY_BTN}>
            <ArrowLeft className="h-4 w-4" /> Kembali ke Academy
          </Link>
          {completeError ? (
            <p className="w-full text-[11px] text-red-600 dark:text-red-400">{completeError}</p>
          ) : null}
        </div>
      ) : (
        <div>
          <Link href="/academy" className={SECONDARY_BTN}>
            <ArrowLeft className="h-4 w-4" /> Kembali ke Academy
          </Link>
        </div>
      )}

      {/* Navigasi materi */}
      <nav aria-label="Navigasi materi" className="space-y-3 border-t border-border pt-5">
        {prevLesson ? (
          <Link
            href={`/academy/lessons/${prevLesson.id}`}
            className={`${SECONDARY_BTN} text-muted-foreground hover:text-foreground`}
          >
            <span aria-hidden="true">←</span>
            Materi sebelumnya
          </Link>
        ) : null}

        {nextLesson ? (
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <p className="text-sm font-semibold text-foreground">
              Selanjutnya: {nextTitle}
            </p>
            <Link
              href={`/academy/lessons/${nextLesson.id}`}
              className={`${PRIMARY_BTN} mt-3 w-full sm:w-auto`}
            >
              Lanjut ke Materi {nextLesson.position || currentPosition + 1}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : null}

        {isLastLesson ? (
          <Link
            href={`/academy/levels/${lesson?.levelId}/quiz`}
            className={`${PRIMARY_BTN} w-full sm:w-auto`}
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Kerjakan Kuis Level {levelNumber}
          </Link>
        ) : null}
      </nav>

      <CelebrationModal
        open={Boolean(celebration)}
        variant={celebration?.variant ?? "lesson"}
        title={celebration?.title ?? ""}
        message={celebration?.message}
        subMessage={celebration?.subMessage}
        actionLabel={celebration?.actionLabel}
        actionHref={celebration?.actionHref}
        onClose={() => setCelebration(null)}
      />
    </article>
  );
}

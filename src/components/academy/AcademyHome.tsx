"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Flame,
  GraduationCap,
  Loader2,
  Lock,
  LogIn,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import {
  AcademyApiError,
  buildLearningPath,
  computeOverallProgress,
  fetchAcademyLevels,
  fetchAcademyProgress,
} from "@/lib/academy";
import type { AcademyProgress, LearningPathLevel } from "@/types/academy";
import { QuizScoreSummary } from "@/components/academy/QuizScoreSummary";

type LoadState = "loading" | "ready" | "empty" | "error";

export function AcademyHome() {
  const [state, setState] = useState<LoadState>("loading");
  const [levels, setLevels] = useState<LearningPathLevel[]>([]);
  const [progress, setProgress] = useState<AcademyProgress | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const load = useCallback(async () => {
    try {
      // Auth detection (client) + data always from existing Academy API.
      const supabase = createClient();
      let authed = false;
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        authed = Boolean(data.user);
      }
      setIsAuthenticated(authed);

      // Levels (published only) + personal progress are independent.
      const [levelsData, progressData] = await Promise.all([
        fetchAcademyLevels(),
        authed ? fetchAcademyProgress() : Promise.resolve(null),
      ]);

      const path = buildLearningPath(levelsData, progressData, authed);
      setLevels(path);
      setProgress(progressData);
      setState(path.length === 0 ? "empty" : "ready");
    } catch (err) {
      const message =
        err instanceof AcademyApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Gagal memuat Quran Academy.";
      setErrorMessage(message);
      setState("error");
    }
  }, []);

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
    void load();
  }, [load]);

  if (state === "loading") return <AcademyLoading />;

  if (state === "error") {
    return (
      <AcademyError
        message={errorMessage || "Gagal memuat Quran Academy."}
        onRetry={retry}
      />
    );
  }

  const overall = computeOverallProgress(levels, progress);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Quran Academy
              </p>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Belajar Al-Qur&apos;an bertahap
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Learning path 8 level: hijaiyah, makharijul huruf, sifat huruf,
                tajwid, dan praktik membaca. Materi yang tampil hanya yang sudah
                dipublikasikan.
              </p>
            </div>
          </div>

          {!isAuthenticated ? (
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
            >
              <LogIn className="h-4 w-4" />
              Masuk untuk menyimpan progres
            </Link>
          ) : null}
        </div>

        {!isAuthenticated ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Kamu melihat preview tamu. Progress, XP, streak, dan achievement
              hanya tampil setelah masuk. Level terkunci tidak menampilkan materi
              aktif.
            </span>
          </div>
        ) : null}
      </section>

      {/* Progress summary: only for logged-in users, real API data */}
      {isAuthenticated ? (
        <ProgressSummary progress={progress} overall={overall} />
      ) : null}

      {/* Learning path */}
      {state === "empty" ? (
        <AcademyEmpty />
      ) : (
        <section aria-label="Learning path 8 level" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Learning path
            </h2>
            <span className="text-xs text-muted-foreground">
              {levels.length} level
            </span>
          </div>

          <ol className="space-y-3">
            {levels.map((level, index) => (
              <li key={level.id}>
                <LevelCard
                  level={level}
                  index={index}
                  isAuthenticated={isAuthenticated}
                />
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function ProgressSummary({
  progress,
  overall,
}: {
  progress: AcademyProgress | null;
  overall: { completedLevels: number; totalLevels: number; percentage: number };
}) {
  const totalXp = progress?.totalXp ?? 0;
  const currentStreak = progress?.currentStreak ?? 0;
  const longestStreak = progress?.longestStreak ?? 0;
  const achievements = progress?.earnedAchievementCodes ?? [];

  return (
    <section className="space-y-4" aria-label="Progres Academy">
      {/* Overall progress */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Progres keseluruhan
            </p>
            <p className="mt-1 text-2xl font-extrabold">
              {overall.completedLevels}/{overall.totalLevels}
              <span className="text-sm font-semibold text-muted-foreground">
                {" "}level selesai
              </span>
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
            {overall.percentage}%
          </span>
        </div>
        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={overall.percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progres ${overall.percentage}%`}
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-500"
            style={{ width: `${Math.min(100, Math.max(0, overall.percentage))}%` }}
          />
        </div>
      </div>

      {/* Three stat cards: XP / streak / achievement */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          icon={<Zap className="h-5 w-5 text-amber-500" />}
          label="XP"
          value={String(totalXp)}
          hint="Akumulasi reward sah"
        />
        <StatCard
          icon={<Flame className="h-5 w-5 text-amber-500" />}
          label="Streak"
          value={`${currentStreak} hari`}
          hint={`Terpanjang ${longestStreak} hari`}
        />
        <StatCard
          icon={<Trophy className="h-5 w-5 text-amber-500" />}
          label="Achievement"
          value={String(achievements.length)}
          hint={achievements.length === 0 ? "Belum ada achievement" : "Badge diperoleh"}
        />
      </div>

      {/* Achievement list */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-bold">Achievement</h3>
        </div>
        {achievements.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Belum ada achievement. Selesaikan materi & level untuk membukanya.
          </p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {achievements.map((code) => (
              <li
                key={code}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
              >
                <Trophy className="h-3.5 w-3.5" />
                {code}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-extrabold">{value}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
    </div>
  );
}

function LevelCard({
  level,
  index,
  isAuthenticated,
}: {
  level: LearningPathLevel;
  index: number;
  isAuthenticated: boolean;
}) {
  const { learningStatus } = level;
  const isLocked = learningStatus === "locked";
  const isCompleted = learningStatus === "completed";

  const statusMeta = isCompleted
    ? {
        label: "Selesai",
        icon: <CheckCircle2 className="h-4 w-4" />,
        cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
        border: "border-emerald-200 dark:border-emerald-900/50",
      }
    : isLocked
      ? {
          label: "Terkunci",
          icon: <Lock className="h-4 w-4" />,
          cls: "bg-muted text-muted-foreground",
          border: "border-border",
        }
      : {
          label: "Tersedia",
          icon: <Circle className="h-4 w-4" />,
          cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
          border: "border-amber-200 dark:border-amber-900/50",
        };

  const publishedLessons = level.lessons.filter((l) => isPublishedLesson(l.status));
  const totalRequired = level.totalRequired;
  const progressPct = isAuthenticated ? level.progressPercentage : 0;

  const inner = (
    <div
      className={`flex flex-col gap-3 rounded-2xl border bg-card p-4 transition sm:flex-row sm:items-center sm:justify-between ${statusMeta.border} ${
        isLocked ? "opacity-70" : "hover:border-emerald-300 dark:hover:border-emerald-800"
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
            isCompleted
              ? "bg-emerald-700 text-white"
              : isLocked
                ? "bg-muted text-muted-foreground"
                : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
          }`}
          aria-hidden="true"
        >
          {index + 1}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold sm:text-base">{level.title}</h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.cls}`}
            >
              {statusMeta.icon}
              {statusMeta.label}
            </span>
            {!isAuthenticated ? (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                Preview
              </span>
            ) : null}
          </div>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground sm:text-sm">
            {level.description}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {publishedLessons.length} materi
            {totalRequired > 0 ? ` · ${totalRequired} wajib` : ""}
            {publishedLessons.length === 0 ? " · materi belum tersedia" : ""}
          </p>

          {/* Quiz score visibility: Nilai terakhir + Nilai terbaik (backend truth) */}
          <div className="mt-2 rounded-lg border border-border bg-muted/30 p-2.5">
            <QuizScoreSummary summary={level.quizSummary ?? null} compact />
          </div>
        </div>
      </div>

      <div className="w-full shrink-0 sm:w-44">
        {isAuthenticated ? (
          <div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Progres materi</span>
              <span>{progressPct}%</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
              />
            </div>
          </div>
        ) : null}

        <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          {isLocked ? (
            <span className="text-muted-foreground">Selesaikan level sebelumnya</span>
          ) : (
            <>
              {isCompleted ? "Lihat materi" : "Mulai"}
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </div>
      </div>
    </div>
  );

  if (isLocked) {
    return (
      <div aria-label={`Level ${index + 1}: ${level.title} (terkunci)`}>
        {inner}
      </div>
    );
  }

  // Link to first published lesson if any; else level still preview but no active materi.
  const firstLesson = publishedLessons[0];
  const href = firstLesson ? `/academy/lessons/${firstLesson.id}` : `/academy`;

  return (
    <Link href={href} className="block" aria-label={`Level ${index + 1}: ${level.title}`}>
      {inner}
    </Link>
  );
}

function isPublishedLesson(status?: string | null): boolean {
  return status == null || status === "published";
}

function AcademyLoading() {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div className="h-28 animate-pulse rounded-3xl bg-muted" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      </div>
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-8 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Memuat Quran Academy...
      </div>
    </div>
  );
}

function AcademyEmpty() {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-8 text-center">
      <GraduationCap className="mx-auto h-8 w-8 text-muted-foreground" />
      <h2 className="mt-3 text-base font-bold">Belum ada materi aktif</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        Level yang ditampilkan hanya yang sudah dipublikasikan. Materi draft
        atau sedang ditinjau tidak ditampilkan sebagai materi aktif. Silakan
        kembali lagi nanti.
      </p>
    </div>
  );
}

function AcademyError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold">Gagal memuat Quran Academy</h2>
            <p className="mt-1 text-sm">{message}</p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
          >
            Coba lagi
          </button>
        </div>
      </div>
    </div>
  );
}

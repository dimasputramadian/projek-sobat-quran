// Server-only helpers for Quran Academy quiz access. Backend = source of truth.
import type { SupabaseClient } from "@supabase/supabase-js";

export interface QuizLockStatus {
  /** All required, published lessons in the level are completed by this user. */
  allRequiredComplete: boolean;
  /** Number of required published lessons in the level. */
  requiredTotal: number;
  /** Number of those required lessons completed by this user. */
  requiredCompleted: number;
  /** max(0, requiredTotal - requiredCompleted). */
  remaining: number;
}

/** Compute quiz lock from real data. No XP / no dummy progress. */
export async function getQuizLockStatus(
  supabase: SupabaseClient,
  userId: string,
  levelId: string
): Promise<QuizLockStatus> {
  const { data: requiredLessons } = await supabase
    .from("academy_lessons")
    .select("id")
    .eq("level_id", levelId)
    .eq("required", true)
    .eq("status", "published");

  const requiredIds = (requiredLessons ?? []).map((l: { id: string }) => l.id);
  const requiredTotal = requiredIds.length;

  let requiredCompleted = 0;
  if (requiredTotal > 0) {
    const { data: progress } = await supabase
      .from("user_academy_lesson_progress")
      .select("lesson_id")
      .eq("user_id", userId)
      .in("lesson_id", requiredIds);

    const requiredIdSet = new Set(requiredIds);
    requiredCompleted = new Set(
      (progress ?? [])
        .map((p: { lesson_id: string }) => p.lesson_id)
        .filter((id) => requiredIdSet.has(id))
    ).size;
  }

  return {
    requiredTotal,
    requiredCompleted,
    remaining: Math.max(0, requiredTotal - requiredCompleted),
    allRequiredComplete: requiredTotal > 0 && requiredCompleted >= requiredTotal,
  };
}

export interface QuizScoreSummary {
  /** Number of submitted (completed) attempts considered. */
  attemptCount: number;
  /** True when there is at least one submitted attempt. */
  hasAttempts: boolean;
  /** Score of the most recently submitted attempt; null when none. */
  latestScore: number | null;
  /** Highest score across all submitted attempts; null when none. */
  bestScore: number | null;
  /** ISO timestamp of the latest submitted attempt; null when none. */
  latestSubmittedAt: string | null;
  /** bestScore >= passingScore (passing score from DB; never hardcoded). */
  passed: boolean;
  /** Passing score considered (from `quizzes.passing_score`); null when unknown. */
  passingScore: number | null;
}

interface CompletedAttemptRow {
  score: number | null;
  submitted_at: string | null;
  quiz_id: string;
}

function emptyScoreSummary(passingScore: number | null): QuizScoreSummary {
  return {
    attemptCount: 0,
    hasAttempts: false,
    latestScore: null,
    bestScore: null,
    latestSubmittedAt: null,
    passed: false,
    passingScore,
  };
}

/**
 * Compute latest/best score summary from the user's SUBMITTED attempts.
 * Reuses `quiz_attempts` (status = 'completed'). No answer key involved.
 * - bestScore  = highest score among submitted attempts
 * - latestScore = score of the submitted attempt with the newest `submitted_at`
 * - passed     = bestScore >= passingScore (passing score read from DB by caller)
 */
export async function getQuizScoreSummary(
  supabase: SupabaseClient,
  userId: string,
  params: { quizIds: string[]; passingScore?: number | null }
): Promise<QuizScoreSummary> {
  const passingScore =
    typeof params.passingScore === "number" ? params.passingScore : null;
  const quizIds = (params.quizIds ?? []).filter(Boolean);

  if (!userId || quizIds.length === 0) {
    return emptyScoreSummary(passingScore);
  }

  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("score, submitted_at, quiz_id")
    .eq("user_id", userId)
    .eq("status", "completed")
    .in("quiz_id", quizIds);

  if (error || !data) {
    return emptyScoreSummary(passingScore);
  }

  return computeQuizScoreSummary(data as CompletedAttemptRow[], passingScore);
}

/**
 * Pure scoring computation over already-fetched submitted attempts.
 * `passingScore` comes from DB; never hardcoded.
 */
export function computeQuizScoreSummary(
  rows: CompletedAttemptRow[],
  passingScore: number | null
): QuizScoreSummary {
  const safePassing = typeof passingScore === "number" ? passingScore : null;
  const valid = (rows ?? []).filter(
    (r) => typeof r.score === "number" && Number.isFinite(r.score as number)
  );

  if (valid.length === 0) return emptyScoreSummary(safePassing);

  // Sort by submission time ascending; stable for ties.
  const sorted = [...valid].sort((a, b) => {
    const ta = a.submitted_at ? Date.parse(a.submitted_at) : 0;
    const tb = b.submitted_at ? Date.parse(b.submitted_at) : 0;
    if (Number.isNaN(ta) && Number.isNaN(tb)) return 0;
    if (Number.isNaN(ta)) return -1;
    if (Number.isNaN(tb)) return 1;
    return ta - tb;
  });

  const scores = sorted.map((r) => r.score as number);
  const bestScore = Math.max(...scores);
  const latest = sorted[sorted.length - 1];

  return {
    attemptCount: valid.length,
    hasAttempts: true,
    latestScore: latest.score as number,
    bestScore,
    latestSubmittedAt: latest.submitted_at ?? null,
    passed: safePassing != null && bestScore >= safePassing,
    passingScore: safePassing,
  };
}

export type { CompletedAttemptRow };

/** Server-side check mirroring `academy_level_unlocked` (never trust client). */
export async function isLevelUnlocked(
  supabase: SupabaseClient,
  userId: string,
  levelId: string
): Promise<boolean> {
  const { data } = await supabase.rpc("academy_level_unlocked", {
    p_user_id: userId,
    p_level_id: levelId,
  });
  return Boolean(data);
}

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

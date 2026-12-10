import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type LevelProgress = {
  level_id: string;
  unlocked_at: string;
  completed_at: string | null;
  academy_levels: { title: string; position: number; status: string } | null;
};

type LessonProgress = {
  lesson_id: string;
  completed_at: string | null;
  academy_lessons: { level_id: string; position?: number; required: boolean } | null;
};

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Ambil progres level user
  const { data: levelProgress, error: levelProgressError } = await supabase
    .from("user_level_progress")
    .select(`
      *,
      academy_levels (title, position, description, status)
    `)
    .eq("user_id", user.id)
    .overrideTypes<LevelProgress[], { merge: false }>();

  if (levelProgressError) {
    return NextResponse.json({ error: levelProgressError.message }, { status: 500 });
  }

  // Ambil progres materi user
  const { data: lessonProgress, error: lessonProgressError } = await supabase
    .from("user_academy_lesson_progress")
    .select(`
      *,
      academy_lessons (level_id, required, academy_levels!inner (position, title, status))
    `)
    .eq("user_id", user.id)
    .overrideTypes<LessonProgress[], { merge: false }>();

  if (lessonProgressError) {
    return NextResponse.json({ error: lessonProgressError.message }, { status: 500 });
  }

  // Hitung statistik
  const totalLevels = levelProgress.length;
  const completedLevels = levelProgress.filter((level) => level.completed_at !== null).length;
  const overallProgress = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;

  // Hitung total XP dari ledger
  const { data: xpTransactions, error: xpError } = await supabase
    .from("xp_transactions")
    .select("amount")
    .eq("user_id", user.id)
    .overrideTypes<{ amount: number }[], { merge: false }>();

  let totalXp = 0;
  if (xpError) {
    console.error("Error fetching XP transactions:", xpError);
  } else {
    totalXp = xpTransactions.reduce((sum, transaction) => sum + transaction.amount, 0);
  }

  // Hitung streak dari user_streaks
  const { data: streakData } = await supabase
    .from("user_streaks")
    .select("*")
    .eq("user_id", user.id)
    .single<{ current_streak: number; longest_streak: number }>();

  const currentStreak = streakData?.current_streak || 0;
  const longestStreak = streakData?.longest_streak || 0;

  // Hitung achievement yang sudah didapat
  const { data: achievements, error: achievementsError } = await supabase
    .from("user_achievements")
    .select(`
      achievement_id,
      achievements (code, title, rule)
    `)
    .eq("user_id", user.id)
    .overrideTypes<{ achievements: { code: string } | null }[], { merge: false }>();

  let earnedAchievementCodes: string[] = [];
  if (achievementsError) {
    console.error("Error fetching achievements:", achievementsError);
  } else {
    earnedAchievementCodes = achievements.map((achievement) => achievement.achievements?.code || "");
  }

  return NextResponse.json({
    progress: {
      overallProgress, // persen level selesai dari 8
      totalLevels,
      completedLevels,
      totalXp,
      currentStreak,
      longestStreak,
      earnedAchievementCodes,
      // Detail per level
      levelDetails: levelProgress.map((lp) => ({
        levelId: lp.level_id,
        levelTitle: lp.academy_levels?.title,
        position: lp.academy_levels?.position,
        unlockedAt: lp.unlocked_at,
        completedAt: lp.completed_at,
        status: lp.academy_levels?.status,
      })),
      // Detail progres materi
      lessonProgress: lessonProgress.map((lp) => ({
        lessonId: lp.lesson_id,
        levelId: lp.academy_lessons?.level_id,
        lessonPosition: lp.academy_lessons?.position,
        required: lp.academy_lessons?.required,
        completedAt: lp.completed_at,
      })),
    },
    userId: user.id,
  });
}

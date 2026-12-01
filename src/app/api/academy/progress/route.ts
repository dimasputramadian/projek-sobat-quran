import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
    .eq("user_id", user.id);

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
    .eq("user_id", user.id);

  if (lessonProgressError) {
    return NextResponse.json({ error: lessonProgressError.message }, { status: 500 });
  }

  // Hitung statistik
  const totalLevels = (levelProgress as any[] | []).length || 0;
  const completedLevels = (levelProgress as any[] | []).filter((lp: any) => lp.completed_at !== null).length || 0;
  const overallProgress = totalLevels > 0 ? Math.round((completedLevels / totalLevels) * 100) : 0;

  // Hitung total XP dari ledger
  const { data: xpTransactions, error: xpError } = await supabase
    .from("xp_transactions")
    .select("amount")
    .eq("user_id", user.id);

  let totalXp = 0;
  if (xpError) {
    console.error("Error fetching XP transactions:", xpError);
  } else if (xpTransactions as any[] | []) {
    totalXp = (xpTransactions as any[] | []).reduce((sum: number, tx: any) => sum + tx.amount, 0);
  }

  // Hitung streak dari user_streaks
  const { data: streakData, error: streakError } = await supabase
    .from("user_streaks")
    .select("*")
    .eq("user_id", user.id)
    .single();

  let currentStreak = 0;
  let longestStreak = 0;
  if (streakData) {
    currentStreak = (streakData as any).current_streak || 0;
    longestStreak = (streakData as any).longest_streak || 0;
  }

  // Hitung achievement yang sudah didapat
  const { data: achievements, error: achievementsError } = await supabase
    .from("user_achievements")
    .select(`
      achievement_id,
      achievements (code, title, rule)
    `)
    .eq("user_id", user.id);

  let earnedAchievementCodes: string[] = [];
  if (achievementsError) {
    console.error("Error fetching achievements:", achievementsError);
  } else if (achievements as any[] | []) {
    earnedAchievementCodes = (achievements as any[] | []).map((ua: any) => ua.achievements?.code || "");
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
      levelDetails: (levelProgress as any[] | []).map((lp: any) => ({
        levelId: lp.level_id,
        levelTitle: lp.academy_levels?.title,
        position: lp.academy_levels?.position,
        unlockedAt: lp.unlocked_at,
        completedAt: lp.completed_at,
        status: lp.academy_levels?.status,
      })) || [],
      // Detail progres materi
      lessonProgress: (lessonProgress as any[] | []).map((lp: any) => ({
        lessonId: lp.lesson_id,
        levelId: lp.academy_lessons?.level_id,
        lessonPosition: lp.academy_lessons?.position,
        required: lp.academy_lessons?.required,
        completedAt: lp.completed_at,
      })) || [],
    },
    userId: user.id,
  });
}
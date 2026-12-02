import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getQuizLockStatus, getQuizScoreSummary, isLevelUnlocked } from "@/lib/academy-server";

// GET /api/academy/levels/[levelId]/quiz
// Member-safe quiz metadata + lock state. Never returns the answer key.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ levelId: string }> }
) {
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

  const { levelId } = await params;

  // Level must be a published academy level.
  const { data: level, error: levelError } = await supabase
    .from("academy_levels")
    .select("id, position, title, status")
    .eq("id", levelId)
    .single();

  if (levelError || !level || level.status !== "published") {
    return NextResponse.json({ error: "Level tidak ditemukan" }, { status: 404 });
  }

  // Published quiz for this level (highest version first).
  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .select("id, title, level_id, version, passing_score, status")
    .eq("level_id", levelId)
    .eq("status", "published")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (quizError) {
    return NextResponse.json({ error: quizError.message }, { status: 500 });
  }

  // Lock state: level unlocked + all required published lessons completed.
  const [lock, levelUnlocked] = await Promise.all([
    getQuizLockStatus(supabase, user.id, levelId),
    isLevelUnlocked(supabase, user.id, levelId),
  ]);

  // Valid-question count (member-safe; never expose is_correct).
  let questionCount = 0;
  if (quiz) {
    const { count } = await supabase
      .from("quiz_questions")
      .select("id", { count: "exact", head: true })
      .eq("quiz_id", quiz.id);
    questionCount = count ?? 0;
  }

  const hasQuiz = Boolean(quiz) && questionCount > 0;
  const canStart = Boolean(hasQuiz && levelUnlocked && lock.allRequiredComplete);

  // Latest/best score from the user's own submitted attempts (no answer key).
  // Passing score read from DB (`quizzes.passing_score`); never hardcoded.
  const scoreSummary = quiz
    ? await getQuizScoreSummary(supabase, user.id, {
        quizIds: [quiz.id],
        passingScore: quiz.passing_score ?? null,
      })
    : null;

  return NextResponse.json({
    levelId: level.id,
    levelPosition: level.position,
    levelTitle: level.title,
    hasQuiz,
    quizId: quiz?.id ?? null,
    quizTitle: quiz?.title ?? null,
    quizVersion: quiz?.version ?? null,
    // Passing score comes from the database, not hardcoded.
    passingScore: quiz?.passing_score ?? null,
    questionCount,
    levelUnlocked,
    allRequiredComplete: lock.allRequiredComplete,
    requiredTotal: lock.requiredTotal,
    requiredCompleted: lock.requiredCompleted,
    remaining: lock.remaining,
    canStart,
    // ---- Score visibility (existing attempts; no answer key) ----
    hasAttempts: scoreSummary?.hasAttempts ?? false,
    attemptCount: scoreSummary?.attemptCount ?? 0,
    latestScore: scoreSummary?.latestScore ?? null,
    bestScore: scoreSummary?.bestScore ?? null,
    latestSubmittedAt: scoreSummary?.latestSubmittedAt ?? null,
    passed: scoreSummary?.passed ?? false,
    // Summary object (same data, convenient shape)
    scoreSummary,
  });
}

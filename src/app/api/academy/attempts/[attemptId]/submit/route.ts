import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getQuizLockStatus, getQuizScoreSummary } from "@/lib/academy-server";
import { z } from "zod";

const submitAttemptSchema = z.object({
  selectedOptions: z.array(z.object({
    questionId: z.string(),
    optionId: z.string(),
  })),
  // NOTE: score, XP, role, user_id are intentionally NOT accepted from client.
  // They are computed/enforced server-side inside public.submit_quiz_attempt.
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> }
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

  const body = await request.json().catch(() => null);
  const parsed = submitAttemptSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input tidak valid", details: parsed.error.format() },
      { status: 400 }
    );
  }

  const { selectedOptions } = parsed.data;

  const { attemptId } = await params;

  // Server-enforced quiz lock (cannot bypass via URL/API): require a valid
  // owned attempt and all required published lessons completed in the level.
  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("id, quiz_id, user_id, status")
    .eq("id", attemptId)
    .maybeSingle();

  if (attemptError) {
    return NextResponse.json({ error: "Gagal memuat attempt" }, { status: 500 });
  }
  if (!attempt) {
    return NextResponse.json({ error: "Attempt tidak ditemukan" }, { status: 404 });
  }
  if (attempt.user_id !== user.id) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id, level_id")
    .eq("id", attempt.quiz_id)
    .maybeSingle();

  if (quiz) {
    const lock = await getQuizLockStatus(supabase, user.id, quiz.level_id);
    if (!lock.allRequiredComplete) {
      return NextResponse.json(
        {
          error: `Selesaikan ${lock.remaining} materi lagi untuk membuka kuis`,
          remaining: lock.remaining,
        },
        { status: 403 }
      );
    }
  }

  // Server-side scoring + rewards: SECURITY DEFINER, transactional, idempotent.
  const { data, error } = await supabase.rpc("submit_quiz_attempt", {
    p_attempt_id: attemptId,
    p_selected_options: selectedOptions.map((s) => ({
      questionId: s.questionId,
      optionId: s.optionId,
    })),
  });

  if (error) {
    const msg = error.message || "";
    // PostgreSQL error codes surfaced by PostgREST
    if (error.code === "42501" || msg.includes("forbidden") || msg.includes("level locked")) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }
    if (error.code === "P0002" || msg.includes("not found") || msg.includes("not published")) {
      return NextResponse.json({ error: "Attempt tidak ditemukan" }, { status: 404 });
    }
    if (error.code === "22023" || msg.includes("not authenticated")) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }
    if (msg.includes("not authenticated")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memproses attempt" }, { status: 500 });
  }

  const result = (data ?? {}) as {
    success?: boolean;
    alreadySubmitted?: boolean;
    score?: number;
    passingScore?: number;
    passed?: boolean;
    totalQuestions?: number;
    correctAnswers?: number;
    explanationAvailable?: boolean;
    levelCompleted?: boolean;
  };

  // Reconcile progression server-side for THIS user + quiz's level. `submit_quiz_attempt`
  // calls `academy_try_complete_level` on fresh submit; its `alreadySubmitted` replay
  // returns early, and pre-existing data may lack persisted `user_level_progress`.
  // `academy_reconcile_level` RE-RUNS the SAME `academy_try_complete_level` (single
  // source of truth; monotonic; no 2nd formula; no access weakening). Not frontend-only.
  // `quiz` is loaded above. `submit_quiz_attempt` returns no error here.
  const reconcileLevelId = quiz?.level_id ?? null;
  if (reconcileLevelId) {
    await supabase.rpc("academy_reconcile_level", { p_level_id: reconcileLevelId });
  }

  // Backend-truth level completion after reconciliation (no UI inference).
  let levelCompleted = result.levelCompleted ?? false;
  if (reconcileLevelId) {
    const { data: lp } = await supabase
      .from("user_level_progress")
      .select("completed_at")
      .eq("user_id", user.id)
      .eq("level_id", reconcileLevelId)
      .maybeSingle();
    levelCompleted = Boolean(lp?.completed_at);
  }

  // Score visibility: latest/best across this user's own submitted attempts.
  // Passing score comes from DB (returned by server-side scoring); never hardcoded.
  const passingScore = result.passingScore ?? 0;
  let latestScore: number | null = result.score ?? null;
  let bestScore: number | null = result.score ?? null;
  let attemptCount = 1;
  if (quiz) {
    const summary = await getQuizScoreSummary(supabase, user.id, {
      quizIds: [quiz.id],
      passingScore,
    });
    if (summary.hasAttempts) {
      latestScore = summary.latestScore;
      bestScore = summary.bestScore;
      attemptCount = summary.attemptCount;
    }
  }

  return NextResponse.json({
    success: true,
    alreadySubmitted: result.alreadySubmitted ?? false,
    score: result.score ?? 0,
    passingScore,
    passed: result.passed ?? false,
    totalQuestions: result.totalQuestions ?? 0,
    correctAnswers: result.correctAnswers ?? 0,
    explanationAvailable: result.explanationAvailable ?? true,
    levelCompleted,
    // ---- Score visibility (own submitted attempts; no answer key) ----
    latestScore,
    bestScore,
    attemptCount,
    // review is available for this owned, submitted attempt
    attemptId,
    reviewAvailable: true,
  });
}

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { AcademyAttemptReview, AcademyAttemptReviewQuestion } from "@/types/academy";

// ---------------------------------------------------------------------------
// GET /api/academy/attempts/[attemptId]/review
//
// EVALUATION / REVIEW MODE. Backend = source of truth.
// - Requires authentication.
// - Review is ONLY available for an attempt OWNED BY THE USER that is already
//   SUBMITTED (status = 'completed'). In-progress attempts -> 403. Others -> 404/403.
// - Answer key / `is_correct` is NEVER exposed before submit. We only read the
//   immutable snapshot stored at submit time (`quiz_attempt_answers.snapshot_json`,
//   written server-side by `submit_quiz_attempt`) + public `quiz_options.option_text`.
//   We never read `quiz_options.is_correct`, and never fabricate a correct answer.
// - Reuses existing schema; no DB changes.
// ---------------------------------------------------------------------------

interface AttemptRow {
  id: string;
  user_id: string;
  quiz_id: string;
  status: string;
  score: number | null;
  submitted_at: string | null;
  quiz_version: number;
}

interface QuizRow {
  id: string;
  title: string | null;
  level_id: string | null;
  passing_score: number | null;
}

interface QuestionRow {
  id: string;
  position: number;
  prompt: string;
  explanation: string | null;
}

interface AnswerRow {
  question_id: string;
  selected_option_id: string | null;
  snapshot_json: Record<string, unknown> | null;
}

interface OptionRow {
  id: string;
  question_id: string;
  option_text: string;
}

function asString(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

export async function GET(
  _request: Request,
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

  const { attemptId } = await params;

  // ---- Attempt must exist, be owned by this user, and be SUBMITTED ----
  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("id, user_id, quiz_id, status, score, submitted_at, quiz_version")
    .eq("id", attemptId)
    .maybeSingle();

  if (attemptError) {
    return NextResponse.json({ error: "Gagal memuat attempt" }, { status: 500 });
  }
  if (!attempt) {
    return NextResponse.json({ error: "Attempt tidak ditemukan" }, { status: 404 });
  }

  const attemptRow = attempt as AttemptRow;

  // Ownership: review only for attempts belonging to the current user.
  if (attemptRow.user_id !== user.id) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  // Review mode only for submitted attempts. No answer key before submit.
  if (attemptRow.status !== "completed") {
    return NextResponse.json(
      { error: "Review hanya tersedia setelah attempt disubmit" },
      { status: 403 }
    );
  }

  // ---- Quiz + level (member-safe; no key) ----
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id, title, level_id, passing_score")
    .eq("id", attemptRow.quiz_id)
    .maybeSingle();

  const quizRow = (quiz as QuizRow | null) ?? null;

  let levelTitle: string | null = null;
  let levelPosition: number | null = null;
  if (quizRow?.level_id) {
    const { data: level } = await supabase
      .from("academy_levels")
      .select("id, title, position")
      .eq("id", quizRow.level_id)
      .maybeSingle();
    levelTitle = (level as { title?: string | null } | null)?.title ?? null;
    levelPosition = (level as { position?: number | null } | null)?.position ?? null;
  }

  // ---- Questions (ordered by quiz position; member-safe; no key) ----
  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("id, position, prompt, explanation")
    .eq("quiz_id", attemptRow.quiz_id)
    .order("position", { ascending: true });

  if (questionsError) {
    return NextResponse.json({ error: questionsError.message }, { status: 500 });
  }

  const questionRows = ((questions as QuestionRow[] | null) ?? [])
    .slice()
    .sort((a, b) => a.position - b.position);

  // ---- Stored answers for THIS submitted attempt (own row; immutable snapshot) ----
  const { data: answers, error: answersError } = await supabase
    .from("quiz_attempt_answers")
    .select("question_id, selected_option_id, snapshot_json")
    .eq("attempt_id", attemptId);

  if (answersError) {
    return NextResponse.json({ error: answersError.message }, { status: 500 });
  }

  const answerByQuestion = new Map<string, AnswerRow>();
  for (const a of (answers as AnswerRow[] | null) ?? []) {
    answerByQuestion.set(a.question_id, a);
  }

  // ---- Options for text only. `is_correct` is NOT selected and NOT granted. ----
  const questionIds = questionRows.map((q) => q.id);
  const optionById = new Map<string, OptionRow>();
  if (questionIds.length > 0) {
    const { data: options } = await supabase
      .from("quiz_options")
      .select("id, question_id, option_text") // never `is_correct`
      .in("question_id", questionIds);
    for (const o of (options as OptionRow[] | null) ?? []) {
      optionById.set(o.id, o);
    }
  }

  // ---- Build review (server-computed correctness from snapshot; no client key) ----
  let correctAnswers = 0;
  const reviewQuestions: AcademyAttemptReviewQuestion[] = questionRows.map((q, idx) => {
    const ans = answerByQuestion.get(q.id);
    const snapshot = (ans?.snapshot_json ?? {}) as Record<string, unknown>;

    // Prefer immutable snapshot captured at submit time; fall back safely.
    const selectedOptionId =
      asString(snapshot.selected_option_id) ?? ans?.selected_option_id ?? null;
    const correctOptionId = asString(snapshot.correct_option_id) ?? null;
    const isCorrect = snapshot.is_correct === true;

    const questionText = asString(snapshot.question_text) ?? q.prompt;
    const explanation = asString(snapshot.explanation) ?? q.explanation ?? null;

    // Option text comes from backend `quiz_options`, not from the client.
    const userAnswer = selectedOptionId ? optionById.get(selectedOptionId)?.option_text ?? null : null;
    const correctAnswer = correctOptionId ? optionById.get(correctOptionId)?.option_text ?? null : null;

    if (isCorrect) correctAnswers += 1;

    return {
      id: q.id,
      number: idx + 1,
      position: q.position,
      question: questionText,
      selectedOptionId,
      userAnswer,
      correctOptionId,
      correctAnswer,
      isCorrect,
      explanation,
    } satisfies AcademyAttemptReviewQuestion;
  });

  const totalQuestions = reviewQuestions.length;
  const score = typeof attemptRow.score === "number" ? attemptRow.score : 0;
  const passingScore =
    typeof quizRow?.passing_score === "number" ? quizRow.passing_score : null;
  const passed = passingScore != null ? score >= passingScore : false;

  const review: AcademyAttemptReview = {
    attemptId: attemptRow.id,
    quizId: attemptRow.quiz_id,
    quizTitle: quizRow?.title ?? null,
    levelId: quizRow?.level_id ?? null,
    levelTitle,
    levelPosition,
    status: "completed",
    submittedAt: attemptRow.submitted_at ?? null,
    score,
    passingScore,
    passed,
    totalQuestions,
    correctAnswers,
    questions: reviewQuestions,
  };

  return NextResponse.json(review);
}

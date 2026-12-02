import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getQuizLockStatus } from "@/lib/academy-server";
import { shuffleOptionsDeterministic } from "@/lib/quiz-shuffle";
import { z } from "zod";

const createAttemptSchema = z.object({
  quizId: z.string(),
  // NOTE: no score/XP/role/user_id accepted from client.
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ quizId: string }> }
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
  const parsed = createAttemptSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input tidak valid", details: parsed.error.format() },
      { status: 400 }
    );
  }

  const { quizId } = parsed.data;
  const routeParams = await params;
  const quizIdParam = routeParams.quizId || quizId;

  // Server-enforced quiz lock (cannot bypass via URL/API):
  // every required published lesson in this level must be completed first.
  const { data: quizRow, error: quizRowError } = await supabase
    .from("quizzes")
    .select("id, level_id, status")
    .eq("id", quizIdParam)
    .maybeSingle();

  if (quizRowError) {
    return NextResponse.json({ error: "Gagal memuat kuis" }, { status: 500 });
  }
  if (!quizRow) {
    return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
  }

  const lock = await getQuizLockStatus(supabase, user.id, quizRow.level_id);
  if (!lock.allRequiredComplete) {
    return NextResponse.json(
      {
        error: `Selesaikan ${lock.remaining} materi lagi untuk membuka kuis`,
        remaining: lock.remaining,
        requiredTotal: lock.requiredTotal,
        requiredCompleted: lock.requiredCompleted,
      },
      { status: 403 }
    );
  }

  // Server-enforced unlock + published checks; creates/reuses in-progress attempt.
  const { data: attemptId, error: startError } = await supabase.rpc("start_quiz_attempt", {
    p_quiz_id: quizIdParam,
  });

  if (startError || !attemptId) {
    const msg = startError?.message || "";
    if (startError?.code === "42501" || msg.includes("level locked") || msg.includes("forbidden")) {
      return NextResponse.json({ error: "Level terkunci" }, { status: 403 });
    }
    if (startError?.code === "P0002" || msg.includes("not found") || msg.includes("not published")) {
      return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
    }
    if (msg.includes("not authenticated")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal membuat attempt" }, { status: 500 });
  }

  // Fetch quiz metadata (title/level/passing) — member-safe; never the answer key.
  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .select(`id, title, level_id, version, status, passing_score`)
    .eq("id", quizIdParam)
    .single();

  if (quizError) {
    return NextResponse.json({ error: "Kuis tidak ditemukan" }, { status: 404 });
  }

  // Attempt row for started_at (own row; RLS).
  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("id, status, started_at, quiz_version")
    .eq("id", attemptId as string)
    .single();

  // Questions + options WITHOUT `is_correct` (key never leaves DB for members).
  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select(`
      id,
      position,
      prompt,
      quiz_options (
        id,
        option_text
      )
    `)
    .eq("quiz_id", quizIdParam)
    .order("position", { ascending: true });

  if (questionsError) {
    return NextResponse.json({ error: questionsError.message }, { status: 500 });
  }

  interface QuestionOption { id: string; option_text: string }
  interface QuestionRow { id: string; position: number; prompt: string; quiz_options?: QuestionOption[] | null }

  // Generic deterministic answer-option shuffle (DISPLAY ORDER ONLY).
  // Seed = quiz attempt + question. `is_correct` is NOT read/emitted; grading
  // remains server-side by `option_id`. Question order is NOT shuffled.
  // Source order normalized inside shuffleOptionsDeterministic (sorted by id).
  const attemptSeed = attemptId as string;
  const formattedQuestions = (questions as QuestionRow[] | []).map((q: QuestionRow) => {
    const rawOptions: QuestionOption[] = q.quiz_options ?? [];
    const options = shuffleOptionsDeterministic(
      rawOptions.map((opt: QuestionOption) => ({
        id: opt.id,
        option_text: opt.option_text,
        // is_correct intentionally omitted; server scores on submit.
      })),
      `${attemptSeed}:${q.id}`
    );
    return {
      id: q.id,
      position: q.position,
      prompt: q.prompt,
      options,
    };
  });

  return NextResponse.json({
    attemptId: attemptId as string,
    status: attempt?.status ?? "in_progress",
    quizTitle: quiz.title,
    levelId: quiz.level_id,
    // Passing score from database, not hardcoded.
    passingScore: quiz.passing_score ?? null,
    questions: formattedQuestions,
    startedAt: attempt?.started_at ?? null,
  });
}

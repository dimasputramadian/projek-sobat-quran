import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminErrorResponse, requireAdmin } from "@/lib/admin-auth";

const statusSchema = z.object({
  // true = publish, false = unpublish
  publish: z.boolean(),
});

type LevelRow = { id: string; title: string; status: string };
type LessonRow = { id: string; position: number; title: string; required: boolean };
type QuizRow = { id: string; title: string; status: string; version: number };
type QuestionRow = { id: string; position: number; prompt: string };
type OptionRow = { question_id: string };

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ levelId: string }> }
) {
  let supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"];
  try {
    ({ supabase } = await requireAdmin());
  } catch (error) {
    return adminErrorResponse(error);
  }

  const body = await request.json().catch(() => null);
  const parsed = statusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input status tidak valid." },
      { status: 400 }
    );
  }

  const { levelId } = await params;

  if (!levelId) {
    return NextResponse.json({ error: "Level tidak valid." }, { status: 400 });
  }

  const { data: levelData, error: levelError } = await supabase
    .from("academy_levels")
    .select("id, title, status")
    .eq("id", levelId)
    .maybeSingle();

  if (levelError) {
    console.error("Error fetching academy level:", levelError);
    return NextResponse.json(
      { error: "Gagal memuat level academy." },
      { status: 500 }
    );
  }

  if (!levelData) {
    return NextResponse.json(
      { error: "Level academy tidak ditemukan." },
      { status: 404 }
    );
  }

  const level = levelData as LevelRow;

  if (parsed.data.publish) {
    return publishLevel(supabase, level);
  }

  return unpublishLevel(supabase, level);
}

async function publishLevel(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  level: LevelRow
) {
  // Only draft | in_review may move to published.
  if (level.status === "published") {
    return NextResponse.json(
      { error: "Level sudah berstatus published." },
      { status: 409 }
    );
  }

  if (level.status !== "draft" && level.status !== "in_review") {
    return NextResponse.json(
      { error: "Status level tidak dapat dipublikasikan." },
      { status: 409 }
    );
  }

  // Validation 1: the level must have lessons, including at least one
  // required lesson (otherwise members would see an empty required path).
  const { data: lessonsData, error: lessonsError } = await supabase
    .from("academy_lessons")
    .select("id, position, title, required")
    .eq("level_id", level.id)
    .order("position", { ascending: true });

  if (lessonsError) {
    console.error("Error fetching lessons for publish:", lessonsError);
    return NextResponse.json(
      { error: "Gagal memvalidasi materi level." },
      { status: 500 }
    );
  }

  const lessons = (lessonsData ?? []) as LessonRow[];

  if (lessons.length === 0) {
    return NextResponse.json(
      { error: "Level harus memiliki minimal 1 materi sebelum dipublikasikan." },
      { status: 400 }
    );
  }

  if (!lessons.some((lesson) => lesson.required)) {
    return NextResponse.json(
      { error: "Level harus memiliki minimal 1 materi wajib sebelum dipublikasikan." },
      { status: 400 }
    );
  }

  // Validation 2: a quiz must exist for this level.
  const { data: quizzesData, error: quizzesError } = await supabase
    .from("quizzes")
    .select("id, title, status, version")
    .eq("level_id", level.id)
    .order("version", { ascending: false });

  if (quizzesError) {
    console.error("Error fetching quizzes for publish:", quizzesError);
    return NextResponse.json(
      { error: "Gagal memvalidasi kuis level." },
      { status: 500 }
    );
  }

  const quizzes = (quizzesData ?? []) as QuizRow[];

  if (quizzes.length === 0) {
    return NextResponse.json(
      { error: "Level harus memiliki kuis sebelum dipublikasikan." },
      { status: 400 }
    );
  }

  // Use the newest quiz version for validation.
  const quiz = quizzes[0];

  // Validation 3: the quiz must have questions.
  const { data: questionsData, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("id, position, prompt")
    .eq("quiz_id", quiz.id)
    .order("position", { ascending: true });

  if (questionsError) {
    console.error("Error fetching quiz questions for publish:", questionsError);
    return NextResponse.json(
      { error: "Gagal memvalidasi soal kuis." },
      { status: 500 }
    );
  }

  const questions = (questionsData ?? []) as QuestionRow[];

  if (questions.length === 0) {
    return NextResponse.json(
      { error: "Kuis harus memiliki minimal 1 soal sebelum level dipublikasikan." },
      { status: 400 }
    );
  }

  // Validation 4: every question must have at least one option.
  const questionIds = questions.map((question) => question.id);
  const { data: optionsData, error: optionsError } = await supabase
    .from("quiz_options")
    .select("question_id")
    .in("question_id", questionIds);

  if (optionsError) {
    console.error("Error fetching quiz options for publish:", optionsError);
    return NextResponse.json(
      { error: "Gagal memvalidasi opsi jawaban." },
      { status: 500 }
    );
  }

  const optionCountByQuestion = new Map<string, number>();
  for (const option of (optionsData ?? []) as OptionRow[]) {
    optionCountByQuestion.set(
      option.question_id,
      (optionCountByQuestion.get(option.question_id) ?? 0) + 1
    );
  }

  const questionWithoutOptions = questions.find(
    (question) => (optionCountByQuestion.get(question.id) ?? 0) === 0
  );

  if (questionWithoutOptions) {
    return NextResponse.json(
      {
        error: `Soal posisi ${questionWithoutOptions.position} belum memiliki opsi jawaban.`,
      },
      { status: 400 }
    );
  }

  // All validation passed. Optimistic guard prevents publishing a level whose
  // status changed between read and write.
  const { data: updatedRows, error: updateError } = await supabase
    .from("academy_levels")
    .update({ status: "published" })
    .eq("id", level.id)
    .eq("status", level.status)
    .select("id");

  if (updateError) {
    console.error("Error publishing academy level:", updateError);
    return NextResponse.json(
      { error: "Gagal mempublikasikan level." },
      { status: 500 }
    );
  }

  if (!updatedRows || updatedRows.length === 0) {
    return NextResponse.json(
      { error: "Status level berubah. Muat ulang halaman lalu coba lagi." },
      { status: 409 }
    );
  }

  revalidatePath("/admin/academy");
  revalidatePath("/admin");
  revalidatePath("/academy");

  return NextResponse.json({ ok: true, status: "published" });
}

async function unpublishLevel(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  level: LevelRow
) {
  // Published → in_review only (never back to draft).
  if (level.status !== "published") {
    return NextResponse.json(
      { error: "Hanya level berstatus published yang dapat di-unpublish." },
      { status: 409 }
    );
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from("academy_levels")
    .update({ status: "in_review" })
    .eq("id", level.id)
    .eq("status", "published")
    .select("id");

  if (updateError) {
    console.error("Error unpublishing academy level:", updateError);
    return NextResponse.json(
      { error: "Gagal meng-unpublish level." },
      { status: 500 }
    );
  }

  if (!updatedRows || updatedRows.length === 0) {
    return NextResponse.json(
      { error: "Status level berubah. Muat ulang halaman lalu coba lagi." },
      { status: 409 }
    );
  }

  revalidatePath("/admin/academy");
  revalidatePath("/admin");
  revalidatePath("/academy");

  return NextResponse.json({ ok: true, status: "in_review" });
}

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { computeQuizScoreSummary, type CompletedAttemptRow } from "@/lib/academy-server";
import type { AcademyQuizScoreSummary } from "@/types/academy";
import type { Database } from "@/types/database";

type LevelRow = Database["public"]["Tables"]["academy_levels"]["Row"];
type LessonRow = Database["public"]["Tables"]["academy_lessons"]["Row"];
type ProgressRow = Database["public"]["Tables"]["user_academy_lesson_progress"]["Row"];

interface QuizRow {
  id: string;
  level_id: string;
  version: number;
  passing_score: number | null;
  status: string;
}

const EMPTY_QUIZ_SUMMARY: AcademyQuizScoreSummary = {
  hasQuiz: false,
  quizId: null,
  passingScore: null,
  attemptCount: 0,
  hasAttempts: false,
  latestScore: null,
  bestScore: null,
  latestSubmittedAt: null,
  passed: false,
  statusLabel: "Belum dikerjakan",
};

/**
 * Build per-level quiz score summary from published quizzes + own submitted
 * attempts. Passing score read from DB (`quizzes.passing_score`); never
 * hardcoded. No answer key. Reuses existing tables; no schema changes.
 */
async function buildLevelQuizSummaries(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  levelIds: string[],
  userId: string | null
): Promise<Record<string, AcademyQuizScoreSummary>> {
  const result: Record<string, AcademyQuizScoreSummary> = {};
  for (const id of levelIds) result[id] = { ...EMPTY_QUIZ_SUMMARY };

  if (levelIds.length === 0) return result;

  // Published quizzes for these levels (highest version wins per level).
  const { data: quizRows } = await supabase
    .from("quizzes")
    .select("id, level_id, version, passing_score, status")
    .eq("status", "published")
    .in("level_id", levelIds)
    .order("version", { ascending: true });

  const quizzes = (quizRows as QuizRow[] | null) ?? [];
  const bestQuizByLevel: Record<string, QuizRow> = {};
  for (const q of quizzes) {
    const current = bestQuizByLevel[q.level_id];
    if (!current || q.version > current.version) bestQuizByLevel[q.level_id] = q;
  }

  const chosenQuizzes = Object.values(bestQuizByLevel);
  const chosenQuizIds = chosenQuizzes.map((q) => q.id);

  // Valid-question counts per quiz (member-safe; never expose is_correct).
  const questionCountByQuiz: Record<string, number> = {};
  if (chosenQuizIds.length > 0) {
    const { data: questionRows } = await supabase
      .from("quiz_questions")
      .select("id, quiz_id")
      .in("quiz_id", chosenQuizIds);
    for (const row of (questionRows as { id: string; quiz_id: string }[] | null) ?? []) {
      questionCountByQuiz[row.quiz_id] = (questionCountByQuiz[row.quiz_id] ?? 0) + 1;
    }
  }

  // Own submitted attempts across chosen quizzes (single query).
  const attemptsByQuiz: Record<string, CompletedAttemptRow[]> = {};
  if (userId && chosenQuizIds.length > 0) {
    const { data: attemptRows } = await supabase
      .from("quiz_attempts")
      .select("score, submitted_at, quiz_id")
      .eq("user_id", userId)
      .eq("status", "completed")
      .in("quiz_id", chosenQuizIds);
    for (const row of (attemptRows as CompletedAttemptRow[] | null) ?? []) {
      (attemptsByQuiz[row.quiz_id] = attemptsByQuiz[row.quiz_id] ?? []).push(row);
    }
  }

  for (const quiz of chosenQuizzes) {
    const hasQuiz = (questionCountByQuiz[quiz.id] ?? 0) > 0;
    const passingScore = typeof quiz.passing_score === "number" ? quiz.passing_score : null;
    const score = computeQuizScoreSummary(attemptsByQuiz[quiz.id] ?? [], passingScore);

    const hasAttempts = score.hasAttempts;
    const passed = score.passed;
    result[quiz.level_id] = {
      hasQuiz,
      quizId: quiz.id,
      passingScore,
      attemptCount: score.attemptCount,
      hasAttempts,
      latestScore: score.latestScore,
      bestScore: score.bestScore,
      latestSubmittedAt: score.latestSubmittedAt,
      passed,
      statusLabel: !hasAttempts ? "Belum dikerjakan" : passed ? "Lulus" : "Belum lulus",
    };
  }

  return result;
}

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
    // Guest: only show published levels, no user progress
    const { data: levels, error } = await supabase
      .from("academy_levels")
      .select("*")
      .eq("status", "published")
      .order("position", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get all lessons for guest levels in one query
    const levelIds: string[] = (levels as LevelRow[] | null)?.map((l: LevelRow) => l.id) || [];
    let allLessons: LessonRow[] = [];
    if (levelIds.length > 0) {
      const { data: lessons, error: lessonsError } = await supabase
        .from("academy_lessons")
        .select("*")
        .in("level_id", levelIds)
        .order("position", { ascending: true });

      if (lessonsError) {
        return NextResponse.json({ error: lessonsError.message }, { status: 500 });
      }
      allLessons = lessons || [];
    }

    // Group lessons by level
    const lessonsByLevel: Record<string, LessonRow[]> = allLessons.reduce(
      (acc: Record<string, LessonRow[]>, curr: LessonRow) => {
        (acc[curr.level_id] = acc[curr.level_id] || []).push(curr);
        return acc;
      },
      {}
    );

    const quizSummaries = await buildLevelQuizSummaries(supabase, levelIds, null);

    const formattedLevels = (levels as LevelRow[] | [])?.map((level: LevelRow) => {
      const lessons = lessonsByLevel[level.id] || [];
      return {
        id: level.id,
        position: level.position,
        title: level.title,
        description: level.description,
        status: level.status,
        // `published` != `unlocked`: locked levels stay visible, but never
        // expose lesson content/source here; content only via unlocked
        // GET /api/academy/lessons/[id]. Shape = AcademyLessonSummary.
        lessons: [...lessons]
          .sort((a, b) => a.position - b.position)
          .map((lesson: LessonRow) => ({
            id: lesson.id,
            position: lesson.position,
            required: lesson.required === true,
            completed: false,
            title: lesson.title ?? null,
            status: lesson.status ?? null,
          })),
        quizSummary: quizSummaries[level.id] ?? { ...EMPTY_QUIZ_SUMMARY },
      };
    }) || [];

    return NextResponse.json({ levels: formattedLevels, user: null, userProgress: {} });
  }

  // Reconcile progression server-side for THIS user before reading progress.
  // Reuses `academy_try_complete_level` (single unlock source of truth); no 2nd
  // formula; monotonic; no access weakening; `academy_level_unlocked` still gates
  // lesson/quiz. Makes `/api/academy/levels` immediately reflect Level N+1 unlock
  // once Level N required lessons + published quiz `passing_score` are satisfied,
  // incl. existing test data missing persisted `user_level_progress`. `quizzes.passing_score`.
  await supabase.rpc("academy_reconcile_progress");

  // Member: show published levels + own progress
  const { data: levels, error: levelsError } = await supabase
    .from("academy_levels")
    .select("*")
    .eq("status", "published")
    .order("position", { ascending: true });

  if (levelsError) {
    return NextResponse.json({ error: levelsError.message }, { status: 500 });
  }

  // Get user's lesson progress in one query
  const { data: progress, error: progressError } = await supabase
    .from("user_academy_lesson_progress")
    .select("*")
    .eq("user_id", user.id);

  if (progressError) {
    return NextResponse.json({ error: progressError.message }, { status: 500 });
  }

  // Build progress map: lesson_id -> completed_at
  const progressMap: Record<string, string> = (progress as ProgressRow[] || []).reduce(
    (acc: Record<string, string>, curr: ProgressRow) => {
      acc[curr.lesson_id] = curr.completed_at?.toString() || "";
      return acc;
    },
    {}
  );

  // Get all lessons for member levels in one query
  const levelIds: string[] = (levels as LevelRow[] | [])?.map((l: LevelRow) => l.id) || [];
  let allLessons: LessonRow[] = [];
  if (levelIds.length > 0) {
    const { data: lessons, error: lessonsError } = await supabase
      .from("academy_lessons")
      .select("*")
      .in("level_id", levelIds)
      .order("position", { ascending: true });

    if (lessonsError) {
      return NextResponse.json({ error: lessonsError.message }, { status: 500 });
    }
    allLessons = lessons || [];
  }

  // Group lessons by level
  const lessonsByLevel: Record<string, LessonRow[]> = allLessons.reduce(
    (acc: Record<string, LessonRow[]>, curr: LessonRow) => {
      (acc[curr.level_id] = acc[curr.level_id] || []).push(curr);
      return acc;
    },
    {}
  );

  const quizSummaries = await buildLevelQuizSummaries(supabase, levelIds, user.id);

  // Persisted level progress (after reconciliation). Single unlock source of truth.
  const { data: levelProgress } = await supabase
    .from("user_level_progress")
    .select("level_id, unlocked_at, completed_at")
    .eq("user_id", user.id);
  const levelProgressMap: Record<string, { unlocked_at: string | null; completed_at: string | null }> =
    (levelProgress as { level_id: string; unlocked_at: string | null; completed_at: string | null }[] | null ?? []).reduce(
      (acc, curr) => {
        acc[curr.level_id] = { unlocked_at: curr.unlocked_at ?? null, completed_at: curr.completed_at ?? null };
        return acc;
      },
      {} as Record<string, { unlocked_at: string | null; completed_at: string | null }>
    );

  // `unlocked` from shared `academy_level_unlocked` (not a 2nd formula); published-locked stays visible.
  const unlockedByLevel: Record<string, boolean> = {};
  await Promise.all(
    levelIds.map(async (id) => {
      const { data } = await supabase.rpc("academy_level_unlocked", { p_user_id: user.id, p_level_id: id });
      unlockedByLevel[id] = Boolean(data);
    })
  );

  const formattedLevels = (levels as LevelRow[] | [])?.map((level: LevelRow) => {
    const lessons = lessonsByLevel[level.id] || [];

    // Count required lessons and completed ones
    const requiredLessons = lessons?.filter((l: LessonRow) => l.required === true) || [];
    const totalRequired = requiredLessons.length;
    const completedCount = requiredLessons?.reduce(
      (count: number, lesson: LessonRow) =>
        progressMap[lesson.id] ? count + 1 : count,
      0
    ) || 0;

    return {
      id: level.id,
      position: level.position,
      title: level.title,
      description: level.description,
      status: level.status, // `published` => visible; `unlocked` => accessible
      unlocked: unlockedByLevel[level.id] ?? false,
      unlockedAt: levelProgressMap[level.id]?.unlocked_at ?? null,
      completedAt: levelProgressMap[level.id]?.completed_at ?? null,
      completed: Boolean(levelProgressMap[level.id]?.completed_at),
      lessons: [...lessons]
        .sort((a, b) => a.position - b.position)
        .map((lesson: LessonRow) => ({
          id: lesson.id,
          position: lesson.position,
          required: lesson.required,
          completed: !!progressMap[lesson.id],
          title: lesson.title ?? null,
        })),
      progressSummary: {
        totalRequired,
        completedCount,
        percentage: totalRequired > 0 ? Math.round((completedCount / totalRequired) * 100) : 0,
      },
      quizSummary: quizSummaries[level.id] ?? { ...EMPTY_QUIZ_SUMMARY },
    };
  }) || [];

  return NextResponse.json({ levels: formattedLevels, userProgress: progressMap || {} });
}

import React, { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { LevelStatusButton } from "./LevelStatusButton";

type AcademyLevel = {
  id: string;
  title: string;
  description: string;
  position: number;
  status: string;
  passing_score: number;
};

type AcademyLesson = {
  id: string;
  level_id: string;
  position: number;
  title: string;
  required: boolean;
  status: string;
};

type Quiz = {
  id: string;
  level_id: string;
  title: string;
  status: string;
  passing_score: number;
  version: number;
};

export default function AdminAcademy() {
  return (
    <Suspense fallback={<AcademySkeleton />}>
      <AdminAcademyContent />
    </Suspense>
  );
}

async function AdminAcademyContent() {
  await requireAdmin();

  const supa = (await createClient()) as NonNullable<
    Awaited<ReturnType<typeof createClient>>
  >;

  if (!supa) {
    return <p className="text-red-600">Supabase belum dikonfigurasi.</p>;
  }

  // Fetch levels, lessons and quizzes in parallel (no per-level N+1 queries).
  const [levelsResult, lessonsResult, quizzesResult] = await Promise.all([
    supa
      .from("academy_levels")
      .select("id, title, description, position, status, passing_score")
      .order("position", { ascending: true }),
    supa
      .from("academy_lessons")
      .select("id, level_id, position, title, required, status")
      .order("position", { ascending: true }),
    supa
      .from("quizzes")
      .select("id, level_id, title, status, passing_score, version")
      .order("version", { ascending: false }),
  ]);

  const dataError =
    levelsResult.error ?? lessonsResult.error ?? quizzesResult.error;

  if (dataError) {
    console.error("Error fetching academy data:", dataError);
    return (
      <main className="p-4 md:p-6 max-w-7xl mx-auto">
        <p className="text-red-600">
          Gagal memuat data academy: {dataError.message}
        </p>
      </main>
    );
  }

  const levels = (levelsResult.data ?? []) as AcademyLevel[];
  const lessons = (lessonsResult.data ?? []) as AcademyLesson[];
  const quizzes = (quizzesResult.data ?? []) as Quiz[];

  // Count questions per quiz in a single query.
  const questionCountByQuiz = new Map<string, number>();
  if (quizzes.length > 0) {
    const { data: questionsData, error: questionsError } = await supa
      .from("quiz_questions")
      .select("id, quiz_id")
      .in(
        "quiz_id",
        quizzes.map((quiz) => quiz.id)
      );

    if (questionsError) {
      console.error("Error fetching quiz question counts:", questionsError);
      return (
        <main className="p-4 md:p-6 max-w-7xl mx-auto">
          <p className="text-red-600">
            Gagal memuat data kuis: {questionsError.message}
          </p>
        </main>
      );
    }

    for (const question of (questionsData ?? []) as {
      id: string;
      quiz_id: string;
    }[]) {
      questionCountByQuiz.set(
        question.quiz_id,
        (questionCountByQuiz.get(question.quiz_id) ?? 0) + 1
      );
    }
  }

  // Group lessons and quizzes by level id.
  const lessonsByLevel = new Map<string, AcademyLesson[]>();
  for (const lesson of lessons) {
    const current = lessonsByLevel.get(lesson.level_id) ?? [];
    current.push(lesson);
    lessonsByLevel.set(lesson.level_id, current);
  }

  const quizzesByLevel = new Map<string, Quiz[]>();
  for (const quiz of quizzes) {
    const current = quizzesByLevel.get(quiz.level_id) ?? [];
    current.push(quiz);
    quizzesByLevel.set(quiz.level_id, current);
  }

  // Render table rows.
  const tableRows = levels.map((level) => {
    const levelLessons = lessonsByLevel.get(level.id) ?? [];
    const latestQuiz = quizzesByLevel.get(level.id)?.[0];

    return (
      <tr
        key={level.id}
        className="border-b transition-colors hover:bg-muted/50 dark:hover:bg-dark-muted/50"
      >
        <td className="font-medium text-sm">{level.position}</td>
        <td className="font-medium">{level.title}</td>
        <td>{StatusBadge(level.status)}</td>
        <td className="text-sm">{level.passing_score}</td>
        <td className="text-sm">{levelLessons.length}</td>
        <td className="text-sm">
          {latestQuiz ? (
            <span>
              {latestQuiz.title || "Kuis"} (v{latestQuiz.version}) &middot;{" "}
              {questionCountByQuiz.get(latestQuiz.id) ?? 0} soal &middot;{" "}
              {latestQuiz.status}
            </span>
          ) : (
            <span className="text-muted-foreground">Belum ada kuis</span>
          )}
        </td>
        <td className="text-center">
          <LevelStatusButton
            levelId={level.id}
            levelTitle={level.title}
            status={level.status}
            className="inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-emerald-400 dark:focus:ring-emerald-500"
          />
        </td>
      </tr>
    );
  });

  const emptyRow =
    levels.length === 0 ? (
      <tr>
        <td colSpan={7} className="text-center py-8 text-muted-foreground">
          Tidak ada level academy yang terdaftar
        </td>
      </tr>
    ) : null;

  return (
    <main className="p-4 md:p-6 max-w-7xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          Pengelolaan Academy
        </h1>
        <p className="text-muted-foreground mt-1">
          Kelola status publikasi level, materi, dan kuis academy
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border divide-gray-200 dark:divide-gray-700">
          <thead>
            <tr>
              <th className="text-left">Posisi</th>
              <th className="text-left">Title</th>
              <th className="text-left">Status</th>
              <th className="text-left">Passing Score</th>
              <th className="text-left">Lessons</th>
              <th className="text-left">Kuis</th>
              <th className="text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {tableRows}
            {emptyRow}
          </tbody>
        </table>
      </div>

      {/* Level Detail Section */}
      {levels.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-emerald-700 dark:text-emerald-400 mb-4">
            Detail Level
          </h2>

          {levels.map((level) => {
            const levelLessons = lessonsByLevel.get(level.id) ?? [];
            const levelQuizzes = quizzesByLevel.get(level.id) ?? [];
            const latestQuiz = levelQuizzes[0];

            return (
              <div
                key={level.id}
                className="rounded-lg border border-border bg-card p-4 shadow-sm dark:bg-dark-dark dark:border-dark-border mb-4"
              >
                <h3 className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mb-3">
                  Level {level.position}: {level.title}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    {StatusBadge(level.status)}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Passing Score
                    </p>
                    <p className="font-medium">{level.passing_score}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Materi</p>
                    <p className="font-medium">
                      {levelLessons.length} materi
                    </p>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-3">
                  Deskripsi: {level.description}
                </p>

                <div className="mb-3 rounded-md border border-border p-3">
                  <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-1">
                    Kuis
                  </p>
                  {latestQuiz ? (
                    <p className="text-sm">
                      {latestQuiz.title || "Kuis"} (versi{" "}
                      {latestQuiz.version}) &middot; status{" "}
                      {latestQuiz.status} &middot;{" "}
                      {questionCountByQuiz.get(latestQuiz.id) ?? 0} soal &middot;
                      passing score {latestQuiz.passing_score}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Belum ada kuis untuk level ini.
                    </p>
                  )}
                </div>

                <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-2">
                  Materi ({levelLessons.length})
                </p>

                <div className="space-y-2">
                  {levelLessons.length > 0 ? (
                    levelLessons.map((lesson) => {
                      const statusMap: Record<string, string> = {
                        published: "published",
                        draft: "draft",
                        in_review: "in review",
                      };
                      const statusLabel =
                        statusMap[lesson.status] ?? lesson.status;

                      return (
                        <div
                          key={lesson.id}
                          className="flex items-center justify-between py-1"
                        >
                          <span className="text-sm">{lesson.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {statusLabel}{" "}
                            {lesson.required ? "wajib" : "opsional"}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Belum ada materi untuk level ini.
                    </p>
                  )}
                </div>

                <div className="mt-3">
                  <LevelStatusButton
                    levelId={level.id}
                    levelTitle={level.title}
                    status={level.status}
                    publishLabel="Publish Level"
                    unpublishLabel="Unpublish Level"
                    className={
                      level.status === "published"
                        ? "inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-medium text-red-600 focus:outline-none focus:ring-2 focus:ring-emerald-400 dark:focus:ring-emerald-500"
                        : "inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-medium text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-400 dark:focus:ring-emerald-500"
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

function StatusBadge(status: string) {
  const statusMap: Record<string, string> = {
    published:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300 inline-flex items-center gap-2 px-2 rounded text-xs font-medium",
    draft:
      "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-slate-300 inline-flex items-center gap-2 px-2 rounded text-xs font-medium",
    in_review:
      "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300 inline-flex items-center gap-2 px-2 rounded text-xs font-medium",
  };

  const className =
    statusMap[status] ??
    "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-slate-300 inline-flex items-center gap-2 px-2 rounded text-xs font-medium";

  return <span className={className}>{status}</span>;
}

function AcademySkeleton() {
  return <div className="p-8 text-center">Loading...</div>;
}

import React, { Suspense } from "react";
import { connection } from "next/server";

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

type QuizQuestionRow = {
  id: string;
  quiz_id: string;
};

export default function AdminAcademy() {
  return (
    <Suspense fallback={<AcademySkeleton />}>
      <AdminAcademyContent />
    </Suspense>
  );
}

async function AdminAcademyContent() {
  /**
   * Next.js 16 + cacheComponents:
   * auth dan database access harus berjalan request-time.
   */
  await connection();

  /**
   * Server-side authorization.
   */
  await requireAdmin();

  const supa = (await createClient()) as NonNullable<
    Awaited<ReturnType<typeof createClient>>
  >;

  if (!supa) {
    return (
      <main className="mx-auto max-w-7xl p-4 md:p-6">
        <p className="text-red-600">
          Supabase belum dikonfigurasi.
        </p>
      </main>
    );
  }

  /**
   * ============================================================
   * Fetch level, lesson, dan quiz
   * ============================================================
   */

  const [levelsResult, lessonsResult, quizzesResult] =
    await Promise.all([
      supa
        .from("academy_levels")
        .select(
          "id, title, description, position, status, passing_score"
        )
        .order("position", {
          ascending: true,
        }),

      supa
        .from("academy_lessons")
        .select(
          "id, level_id, position, title, required, status"
        )
        .order("position", {
          ascending: true,
        }),

      supa
        .from("quizzes")
        .select(
          "id, level_id, title, status, passing_score, version"
        )
        .order("version", {
          ascending: false,
        }),
    ]);

  const dataError =
    levelsResult.error ??
    lessonsResult.error ??
    quizzesResult.error;

  if (dataError) {
    console.error(
      "Error fetching academy data:",
      dataError
    );

    return (
      <main className="mx-auto max-w-7xl p-4 md:p-6">
        <p className="text-red-600">
          Gagal memuat data Academy:{" "}
          {dataError.message}
        </p>
      </main>
    );
  }

  const levels =
    (levelsResult.data ?? []) as AcademyLevel[];

  const lessons =
    (lessonsResult.data ?? []) as AcademyLesson[];

  const quizzes =
    (quizzesResult.data ?? []) as Quiz[];

  /**
   * ============================================================
   * Count questions per quiz
   * ============================================================
   */

  const questionCountByQuiz =
    new Map<string, number>();

  if (quizzes.length > 0) {
    const quizIds = quizzes.map(
      (quiz) => quiz.id
    );

    const {
      data: questionsData,
      error: questionsError,
    } = await supa
      .from("quiz_questions")
      .select("id, quiz_id")
      .in("quiz_id", quizIds);

    if (questionsError) {
      console.error(
        "Error fetching quiz question counts:",
        questionsError
      );

      return (
        <main className="mx-auto max-w-7xl p-4 md:p-6">
          <p className="text-red-600">
            Gagal memuat data kuis:{" "}
            {questionsError.message}
          </p>
        </main>
      );
    }

    for (const question of (questionsData ??
      []) as QuizQuestionRow[]) {
      questionCountByQuiz.set(
        question.quiz_id,
        (questionCountByQuiz.get(
          question.quiz_id
        ) ?? 0) + 1
      );
    }
  }

  /**
   * ============================================================
   * Group lessons dan quizzes per level
   * ============================================================
   */

  const lessonsByLevel =
    new Map<string, AcademyLesson[]>();

  for (const lesson of lessons) {
    const current =
      lessonsByLevel.get(lesson.level_id) ??
      [];

    current.push(lesson);

    lessonsByLevel.set(
      lesson.level_id,
      current
    );
  }

  const quizzesByLevel =
    new Map<string, Quiz[]>();

  for (const quiz of quizzes) {
    const current =
      quizzesByLevel.get(quiz.level_id) ??
      [];

    current.push(quiz);

    quizzesByLevel.set(
      quiz.level_id,
      current
    );
  }

  return (
    <main className="mx-auto max-w-7xl p-4 md:p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          Pengelolaan Academy
        </h1>

        <p className="mt-1 text-muted-foreground">
          Kelola status publikasi level, materi,
          dan kuis Academy
        </p>
      </header>

      {/* ===================================================== */}
      {/* Level Table */}
      {/* ===================================================== */}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-muted/40">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">
                Posisi
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Level
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Status
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Passing Score
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Materi
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Kuis
              </th>

              <th className="px-4 py-3 text-center text-sm font-medium">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {levels.length > 0 ? (
              levels.map((level) => {
                const levelLessons =
                  lessonsByLevel.get(level.id) ??
                  [];

                const latestQuiz =
                  quizzesByLevel.get(level.id)?.[0];

                return (
                  <tr
                    key={level.id}
                    className="transition-colors hover:bg-muted/50"
                  >
                    <td className="px-4 py-3 text-sm font-medium">
                      {level.position}
                    </td>

                    <td className="px-4 py-3 font-medium">
                      {level.title}
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge
                        status={level.status}
                      />
                    </td>

                    <td className="px-4 py-3 text-sm">
                      {level.passing_score}
                    </td>

                    <td className="px-4 py-3 text-sm">
                      {levelLessons.length}
                    </td>

                    <td className="px-4 py-3 text-sm">
                      {latestQuiz ? (
                        <span>
                          {latestQuiz.title ||
                            "Kuis"}{" "}
                          (v{latestQuiz.version})
                          {" · "}
                          {questionCountByQuiz.get(
                            latestQuiz.id
                          ) ?? 0}{" "}
                          soal
                          {" · "}
                          {latestQuiz.status}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          Belum ada kuis
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-center">
                      <LevelStatusButton
                        levelId={level.id}
                        levelTitle={level.title}
                        status={level.status}
                        className={[
                          "inline-flex items-center gap-2",
                          "rounded-md px-3.5 py-2.5",
                          "text-xs font-medium transition",
                          "focus:outline-none",
                          "focus:ring-2",
                          "focus:ring-emerald-400",
                          "dark:focus:ring-emerald-500",
                        ].join(" ")}
                      />
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Tidak ada level Academy yang
                  terdaftar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ===================================================== */}
      {/* Level Detail */}
      {/* ===================================================== */}

      {levels.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 text-xl font-semibold text-emerald-700 dark:text-emerald-400">
            Detail Level
          </h2>

          <div className="space-y-4">
            {levels.map((level) => {
              const levelLessons =
                lessonsByLevel.get(level.id) ??
                [];

              const levelQuizzes =
                quizzesByLevel.get(level.id) ??
                [];

              const latestQuiz =
                levelQuizzes[0];

              return (
                <article
                  key={level.id}
                  className="rounded-lg border border-border bg-card p-4 shadow-sm"
                >
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                        Level {level.position}:{" "}
                        {level.title}
                      </h3>

                      {level.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {level.description}
                        </p>
                      )}
                    </div>

                    <StatusBadge
                      status={level.status}
                    />
                  </div>

                  <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-md border border-border p-3">
                      <p className="text-sm text-muted-foreground">
                        Passing Score
                      </p>

                      <p className="mt-1 font-medium">
                        {level.passing_score}
                      </p>
                    </div>

                    <div className="rounded-md border border-border p-3">
                      <p className="text-sm text-muted-foreground">
                        Materi
                      </p>

                      <p className="mt-1 font-medium">
                        {levelLessons.length} materi
                      </p>
                    </div>

                    <div className="rounded-md border border-border p-3">
                      <p className="text-sm text-muted-foreground">
                        Status Level
                      </p>

                      <div className="mt-1">
                        <StatusBadge
                          status={level.status}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quiz */}

                  <div className="mb-4 rounded-md border border-border p-3">
                    <p className="mb-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      Kuis
                    </p>

                    {latestQuiz ? (
                      <div className="text-sm">
                        <p className="font-medium">
                          {latestQuiz.title ||
                            "Kuis"}
                        </p>

                        <p className="mt-1 text-muted-foreground">
                          Versi{" "}
                          {latestQuiz.version}
                          {" · "}
                          Status{" "}
                          {latestQuiz.status}
                          {" · "}
                          {questionCountByQuiz.get(
                            latestQuiz.id
                          ) ?? 0}{" "}
                          soal
                          {" · "}
                          Passing score{" "}
                          {
                            latestQuiz.passing_score
                          }
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Belum ada kuis untuk level
                        ini.
                      </p>
                    )}
                  </div>

                  {/* Lessons */}

                  <div>
                    <p className="mb-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      Materi (
                      {levelLessons.length})
                    </p>

                    {levelLessons.length > 0 ? (
                      <div className="divide-y divide-border rounded-md border border-border">
                        {levelLessons.map(
                          (lesson) => (
                            <div
                              key={lesson.id}
                              className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <p className="text-sm font-medium">
                                  {lesson.position}.{" "}
                                  {lesson.title}
                                </p>

                                <p className="text-xs text-muted-foreground">
                                  {lesson.required
                                    ? "Materi wajib"
                                    : "Materi opsional"}
                                </p>
                              </div>

                              <StatusBadge
                                status={
                                  lesson.status
                                }
                              />
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Belum ada materi untuk
                        level ini.
                      </p>
                    )}
                  </div>

                  {/* Publish / Unpublish */}

                  <div className="mt-4 flex justify-end">
                    <LevelStatusButton
                      levelId={level.id}
                      levelTitle={level.title}
                      status={level.status}
                      publishLabel="Publish Level"
                      unpublishLabel="Unpublish Level"
                      className={
                        level.status ===
                        "published"
                          ? [
                              "inline-flex items-center gap-2",
                              "rounded-md border border-red-200",
                              "px-3.5 py-2.5",
                              "text-xs font-medium text-red-600",
                              "transition",
                              "hover:bg-red-50",
                              "dark:border-red-900",
                              "dark:hover:bg-red-950/30",
                            ].join(" ")
                          : [
                              "inline-flex items-center gap-2",
                              "rounded-md border border-emerald-200",
                              "px-3.5 py-2.5",
                              "text-xs font-medium text-emerald-600",
                              "transition",
                              "hover:bg-emerald-50",
                              "dark:border-emerald-900",
                              "dark:hover:bg-emerald-950/30",
                            ].join(" ")
                      }
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const statusMap: Record<
    string,
    {
      label: string;
      className: string;
    }
  > = {
    published: {
      label: "Published",
      className:
        "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300",
    },

    draft: {
      label: "Draft",
      className:
        "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-slate-300",
    },

    in_review: {
      label: "In Review",
      className:
        "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300",
    },
  };

  const config =
    statusMap[status] ?? {
      label: status,
      className:
        "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-slate-300",
    };

  return (
    <span
      className={[
        "inline-flex items-center rounded",
        "px-2 py-1 text-xs font-medium",
        config.className,
      ].join(" ")}
    >
      {config.label}
    </span>
  );
}

function AcademySkeleton() {
  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6">
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-56 rounded bg-muted" />
        <div className="h-4 w-80 rounded bg-muted" />

        <div className="mt-6 h-72 rounded-lg bg-muted" />

        <div className="mt-8 space-y-4">
          <div className="h-40 rounded-lg bg-muted" />
          <div className="h-40 rounded-lg bg-muted" />
        </div>
      </div>
    </div>
  );
}
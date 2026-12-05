import React, { Suspense } from "react";
import { connection } from "next/server";

import { requireAdmin } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";

import RecentActivity from "@/components/admin/RecentActivity";
import AdminDashboardSkeleton from "@/components/admin/AdminDashboardSkeleton";

type RecentAttempt = {
  id: string;
  userName: string;
  quizTitle: string;
  score: number | null;
  submittedAt: string | null;
};

type RecentProfile = {
  id: string;
  full_name: string | null;
  username: string | null;
};

type RecentQuiz = {
  id: string;
  title: string | null;
};

export default function AdminDashboard() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  // Next.js cacheComponents:
  // tandai subtree ini sebagai request-time karena memakai auth + database.
  await connection();

  // Server-side authorization.
  await requireAdmin();

  const supa = (await createClient()) as NonNullable<
    Awaited<ReturnType<typeof createClient>>
  >;

  if (!supa) {
    return (
      <main className="mx-auto max-w-7xl p-4 md:p-6">
        <p className="text-red-600">Supabase belum dikonfigurasi.</p>
      </main>
    );
  }

  /*
   * ============================================================
   * Dashboard metrics
   * ============================================================
   */

  const { count: totalUsers, error: usersError } = await supa
    .from("profiles")
    .select("id", {
      count: "exact",
      head: true,
    });

  if (usersError) {
    console.error("Error counting users:", usersError);
  }

  const { data: publishedLevels, error: levelsError } = await supa
    .from("academy_levels")
    .select("id, status, position")
    .eq("status", "published")
    .order("position", { ascending: true });

  if (levelsError) {
    console.error("Error fetching published levels:", levelsError);
  }

  const publishedLevelCount = publishedLevels?.length ?? 0;

  let totalLessons = 0;

  if (publishedLevels && publishedLevels.length > 0) {
    const levelIds = publishedLevels.map((level) => level.id);

    const { count: lessonCount, error: lessonError } = await supa
      .from("academy_lessons")
      .select("id", {
        count: "exact",
        head: true,
      })
      .in("level_id", levelIds);

    if (lessonError) {
      console.error("Error counting lessons:", lessonError);
    } else {
      totalLessons = lessonCount ?? 0;
    }
  }

  const { count: attemptCount, error: attemptError } = await supa
    .from("quiz_attempts")
    .select("id", {
      count: "exact",
      head: true,
    });

  if (attemptError) {
    console.error("Error counting quiz attempts:", attemptError);
  }

  const totalQuizAttempts = attemptCount ?? 0;

  /*
   * ============================================================
   * Recent quiz activity
   * ============================================================
   */

  const { data: recentAttemptsData, error: recentAttemptsError } = await supa
    .from("quiz_attempts")
    .select("id, user_id, quiz_id, score, submitted_at")
    .eq("status", "completed")
    .order("submitted_at", {
      ascending: false,
    })
    .limit(5);

  if (recentAttemptsError) {
    console.error(
      "Error fetching recent quiz attempts:",
      recentAttemptsError
    );
  }

  const recentAttemptRows = recentAttemptsData ?? [];

  const recentUserIds = [
    ...new Set(
      recentAttemptRows
        .map((attempt) => attempt.user_id)
        .filter((id): id is string => typeof id === "string")
    ),
  ];

  const recentQuizIds = [
    ...new Set(
      recentAttemptRows
        .map((attempt) => attempt.quiz_id)
        .filter((id): id is string => typeof id === "string")
    ),
  ];

  const [recentProfilesResult, recentQuizzesResult] = await Promise.all([
    recentUserIds.length > 0
      ? supa
          .from("profiles")
          .select("id, full_name, username")
          .in("id", recentUserIds)
      : Promise.resolve({
          data: [] as RecentProfile[],
          error: null,
        }),

    recentQuizIds.length > 0
      ? supa
          .from("quizzes")
          .select("id, title")
          .in("id", recentQuizIds)
      : Promise.resolve({
          data: [] as RecentQuiz[],
          error: null,
        }),
  ]);

  if (recentProfilesResult.error) {
    console.error(
      "Error fetching recent attempt profiles:",
      recentProfilesResult.error
    );
  }

  if (recentQuizzesResult.error) {
    console.error(
      "Error fetching recent attempt quizzes:",
      recentQuizzesResult.error
    );
  }

  const profileNameById = new Map<string, string>();

  for (const profile of (recentProfilesResult.data ??
    []) as RecentProfile[]) {
    profileNameById.set(
      profile.id,
      profile.full_name || profile.username || "User"
    );
  }

  const quizTitleById = new Map<string, string>();

  for (const quiz of (recentQuizzesResult.data ?? []) as RecentQuiz[]) {
    quizTitleById.set(quiz.id, quiz.title || "Kuis");
  }

  const recentAttempts: RecentAttempt[] = recentAttemptRows.map((attempt) => ({
    id: attempt.id,
    userName:
      typeof attempt.user_id === "string"
        ? profileNameById.get(attempt.user_id) ?? "User"
        : "User",

    quizTitle:
      typeof attempt.quiz_id === "string"
        ? quizTitleById.get(attempt.quiz_id) ?? "Kuis"
        : "Kuis",

    score: attempt.score ?? null,
    submittedAt: attempt.submitted_at ?? null,
  }));

  return (
    <main className="mx-auto max-w-7xl p-4 md:p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          Admin Panel
        </h1>

        <p className="mt-1 text-muted-foreground">
          Selamat datang, Admin
        </p>
      </header>

      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          value={totalUsers ?? 0}
          label="Total Users"
          iconId="Users"
        />

        <DashboardCard
          value={publishedLevelCount}
          label="Total Level Terbit"
          iconId="Layout"
        />

        <DashboardCard
          value={totalLessons}
          label="Total Materi"
          iconId="Globe"
        />

        <DashboardCard
          value={totalQuizAttempts}
          label="Total Percobaan Kuis"
          iconId="Clipboard"
        />
      </div>

      <section className="mt-8">
        <h2 className="mb-4 text-xl font-semibold text-emerald-700 dark:text-emerald-400">
          Aktivitas Terbaru
        </h2>

        <RecentActivity recentAttempts={recentAttempts} />
      </section>
    </main>
  );
}

function DashboardCard({
  value,
  label,
  iconId,
}: {
  value: number;
  label: string;
  iconId: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/50 dark:hover:bg-dark-muted/50">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
            {value}
          </div>

          <div className="mt-1 text-sm text-muted-foreground">
            {label}
          </div>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <use href={`#${iconId}`} />
          </svg>
        </div>
      </div>
    </div>
  );
}
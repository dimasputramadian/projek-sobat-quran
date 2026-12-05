import React, { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";

export default function AdminDashboard() {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  await requireAdmin();

  const supa = (await createClient()) as NonNullable<Awaited<ReturnType<typeof createClient>>>;

  if (!supa) {
    return <p className="text-red-600">Supabase belum dikonfigurasi.</p>;
  }

  // Fetch profiles count
  const { count: totalUsers, error: usersError } = await supa
    .from("profiles")
    .select("*", { count: "exact", head: true });

  if (usersError) {
    console.error("Error counting users:", usersError);
  }

  // Fetch published levels
  const {
    data: publishedLevels,
    error: levelsError,
  } = await supa
    .from("academy_levels")
    .select("id, status, position")
    .eq("status", "published");

  if (levelsError) {
    console.error("Error fetching levels:", levelsError);
  }

  // Count published levels
  const publishedLevelCount = publishedLevels?.length || 0;

  // Count total lessons for published levels
  let totalLessons = 0;
  if (publishedLevels && publishedLevels.length > 0) {
    const levelIds = publishedLevels.map((l) => l.id);

    const { count: lessonCount, error: lessonError } = await supa
      .from("academy_lessons")
      .select("id", { count: "exact", head: true })
      .in("level_id", levelIds);

    if (lessonError) {
      console.error("Error counting lessons:", lessonError);
    } else {
      totalLessons = lessonCount || 0;
    }
  }

  // Count quiz attempts
  const { count: attemptCount, error: attemptError } = await supa
    .from("quiz_attempts")
    .select("id", { count: "exact", head: true });

  if (attemptError) {
    console.error("Error counting quiz attempts:", attemptError);
  }
  const totalQuizAttempts = attemptCount || 0;

  // Recent completed quiz attempts (real data, no placeholder).
  const { data: recentAttemptsData, error: recentAttemptsError } = await supa
    .from("quiz_attempts")
    .select("id, user_id, quiz_id, score, submitted_at")
    .eq("status", "completed")
    .order("submitted_at", { ascending: false })
    .limit(5);

  if (recentAttemptsError) {
    console.error("Error fetching recent quiz attempts:", recentAttemptsError);
  }

  const recentAttemptRows = recentAttemptsData ?? [];
  const recentUserIds = [
    ...new Set(recentAttemptRows.map((attempt) => attempt.user_id)),
  ];
  const recentQuizIds = [
    ...new Set(recentAttemptRows.map((attempt) => attempt.quiz_id)),
  ];

  const [recentProfilesResult, recentQuizzesResult] = await Promise.all([
    recentUserIds.length > 0
      ? supa
          .from("profiles")
          .select("id, full_name, username")
          .in("id", recentUserIds)
      : Promise.resolve({ data: [], error: null }),
    recentQuizIds.length > 0
      ? supa.from("quizzes").select("id, title").in("id", recentQuizIds)
      : Promise.resolve({ data: [], error: null }),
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
  for (const profile of (recentProfilesResult.data ?? []) as {
    id: string;
    full_name: string | null;
    username: string | null;
  }[]) {
    profileNameById.set(
      profile.id,
      profile.full_name || profile.username || "User"
    );
  }

  const quizTitleById = new Map<string, string>();
  for (const quiz of (recentQuizzesResult.data ?? []) as {
    id: string;
    title: string | null;
  }[]) {
    quizTitleById.set(quiz.id, quiz.title || "Kuis");
  }

  const recentAttempts = recentAttemptRows.map((attempt) => ({
    id: attempt.id as string,
    userName: profileNameById.get(attempt.user_id as string) ?? "User",
    quizTitle: quizTitleById.get(attempt.quiz_id as string) ?? "Kuis",
    score: (attempt.score as number | null) ?? null,
    submittedAt: (attempt.submitted_at as string | null) ?? null,
  }));


  return (
    <main className="p-4 md:p-6 max-w-7xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          Admin Panel
        </h1>
        <p className="text-muted-foreground mt-1">Selamat datang, Admin</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Summary card: Total Users */}
        <div
          className={[
            "p-4 rounded-lg border border-border bg-card",
            "hover:bg-muted/50",
            "dark:hover:bg-dark-muted/50",
            "transition-colors",
          ].join(" ")}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                {totalUsers || 0}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Total Users</div>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <use href="#Users" />
              </svg>
            </div>
          </div>
        </div>

        {/* Summary card: Total Level Terbit */}
        <div
          className={[
            "p-4 rounded-lg border border-border bg-card",
            "hover:bg-muted/50",
            "dark:hover:bg-dark-muted/50",
            "transition-colors",
          ].join(" ")}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                {publishedLevelCount}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Total Level Terbit</div>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <use href="#Layout" />
              </svg>
            </div>
          </div>
        </div>

        {/* Summary card: Total Materi */}
        <div
          className={[
            "p-4 rounded-lg border border-border bg-card",
            "hover:bg-muted/50",
            "dark:hover:bg-dark-muted/50",
            "transition-colors",
          ].join(" ")}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                {totalLessons}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Total Materi</div>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <use href="#Globe" />
              </svg>
            </div>
          </div>
        </div>

        {/* Summary card: Total Percobaan Kuis */}
        <div
          className={[
            "p-4 rounded-lg border border-border bg-card",
            "hover:bg-muted/50",
            "dark:hover:bg-dark-muted/50",
            "transition-colors",
          ].join(" ")}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">
                {totalQuizAttempts}
              </div>
              <div className="text-sm text-muted-foreground mt-1">Total Percobaan Kuis</div>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-emerald-100 dark:bg-emerald-900 dark:text-emerald-300">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <use href="#Clipboard" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold text-emerald-700 dark:text-emerald-400 mb-4">
          Aktivitas Terbaru
        </h2>
        {recentAttempts.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {recentAttempts.map((attempt) => (
              <li
                key={attempt.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium">{attempt.userName}</p>
                  <p className="text-xs text-muted-foreground">
                    {attempt.quizTitle}
                  </p>
                </div>
                <div className="text-sm sm:text-right">
                  <p className="font-medium">
                    Skor: {attempt.score ?? "-"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(attempt.submittedAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Belum ada percobaan kuis yang selesai.
          </p>
        )}
      </div>
    </main>
  );
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}


function AdminDashboardSkeleton() {
  return <div className="p-8 text-center">Loading...</div>;
}
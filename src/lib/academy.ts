import type {
  AcademyLevel,
  AcademyLevelsResponse,
  AcademyLessonResponse,
  AcademyLessonSummary,
  AcademyProgress,
  AcademyProgressResponse,
  LearningPathLevel,
  AcademyLevelStatus,
} from "@/types/academy";
import { TOTAL_ACADEMY_LEVELS } from "@/types/academy";

export class AcademyApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "AcademyApiError";
    this.status = status;
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new AcademyApiError("Tidak dapat terhubung ke server Academy.", 0);
  }

  if (!response.ok) {
    let message = `Gagal memuat data Academy (${response.status}).`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // keep default message
    }
    throw new AcademyApiError(message, response.status);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new AcademyApiError("Respons Academy tidak valid.", response.status);
  }
}

function isPublished(value: unknown): boolean {
  // Draft / in_review content must never render as active materi.
  return value == null || value === "published";
}

function normalizeLesson(lesson: AcademyLessonSummary): AcademyLessonSummary {
  return {
    id: lesson.id,
    position: lesson.position,
    required: Boolean(lesson.required),
    completed: Boolean(lesson.completed),
    title: lesson.title ?? null,
    status: lesson.status ?? null,
  };
}

function normalizeLevel(level: AcademyLevel): AcademyLevel {
  return {
    id: level.id,
    position: level.position,
    title: level.title,
    description: level.description ?? "",
    status: level.status ?? "published",
    lessons: Array.isArray(level.lessons)
      ? level.lessons
          .map(normalizeLesson)
          .filter((l) => isPublished(l.status))
          .sort((a, b) => a.position - b.position)
      : [],
    progressSummary: level.progressSummary,
    quizSummary: level.quizSummary ?? null,
  };
}

/** GET /api/academy/levels — published levels + own progress when logged in. */
export async function fetchAcademyLevels(): Promise<AcademyLevel[]> {
  const data = await apiFetch<AcademyLevelsResponse>("/api/academy/levels");
  const levels = Array.isArray(data.levels) ? data.levels : [];
  return levels
    .map(normalizeLevel)
    .filter((level) => level.status === "published") // draft/in_review never active
    .sort((a, b) => a.position - b.position);
}

/** GET /api/academy/progress — own XP/streak/achievement/progress. Member only. */
export async function fetchAcademyProgress(): Promise<AcademyProgress | null> {
  try {
    const data = await apiFetch<AcademyProgressResponse>("/api/academy/progress");
    return data.progress ?? null;
  } catch (err) {
    if (err instanceof AcademyApiError && (err.status === 401 || err.status === 403)) {
      return null; // guest / not allowed -> no personal progress
    }
    throw err;
  }
}

/** GET /api/academy/lessons/[lessonId] — published materi detail. */
export async function fetchAcademyLesson(lessonId: string): Promise<AcademyLessonResponse> {
  return apiFetch<AcademyLessonResponse>(
    `/api/academy/lessons/${encodeURIComponent(lessonId)}`
  );
}

/**
 * Compute learning-path statuses from actual API data. No dummy progress.
 * - completed: user_level_progress.completed_at set (or reported completed)
 * - available: first published level, or unlocked, or previous published completed
 * - locked: otherwise. Guests have no progress -> only first preview available.
 */
export function buildLearningPath(
  levels: AcademyLevel[],
  progress: AcademyProgress | null,
  isAuthenticated: boolean
): LearningPathLevel[] {
  const completedSet = new Set<string>();
  const unlockedSet = new Set<string>();

  if (isAuthenticated && progress) {
    for (const lp of progress.levelDetails ?? []) {
      if (lp.completedAt) completedSet.add(lp.levelId);
      if (lp.unlockedAt) unlockedSet.add(lp.levelId);
    }
  }

  const published = levels.filter((l) => l.status === "published");
  const firstPosition = published.length > 0 ? published[0].position : 1;

  return published.map((level, index) => {
    const lessons = level.lessons ?? [];
    const totalRequired = lessons.filter((l) => l.required).length;

    // Per-level progress from actual API data. No dummy values.
    let completedRequired: number;
    let progressPercentage: number;
    if (level.progressSummary && isAuthenticated) {
      completedRequired = level.progressSummary.completedCount;
      progressPercentage =
        level.progressSummary.totalRequired > 0
          ? Math.round((level.progressSummary.completedCount / level.progressSummary.totalRequired) * 100)
          : 0;
    } else {
      completedRequired = lessons.filter((l) => l.required && l.completed).length;
      progressPercentage = totalRequired > 0 ? Math.round((completedRequired / totalRequired) * 100) : 0;
    }

    const isCompleted = isAuthenticated && completedSet.has(level.id);
    const previousCompleted = index > 0 && completedSet.has(published[index - 1].id);

    let learningStatus: AcademyLevelStatus;
    if (isCompleted) {
      learningStatus = "completed";
    } else if (
      level.position === firstPosition ||
      (isAuthenticated && unlockedSet.has(level.id)) ||
      previousCompleted
    ) {
      learningStatus = "available";
    } else {
      learningStatus = "locked";
    }

    // Guests can only preview published content; no completion/progress.
    if (!isAuthenticated) {
      learningStatus = index === 0 ? "available" : "locked";
    }

    return {
      ...level,
      lessons,
      learningStatus,
      progressPercentage: isAuthenticated ? progressPercentage : 0,
      completedRequired: isAuthenticated ? completedRequired : 0,
      totalRequired,
    };
  });
}

export function computeOverallProgress(
  levels: LearningPathLevel[],
  progress: AcademyProgress | null
): { completedLevels: number; totalLevels: number; percentage: number } {
  const totalLevels = levels.length > 0 ? levels.length : TOTAL_ACADEMY_LEVELS;
  const completedFromApi = progress?.completedLevels;
  const completedLevels =
    typeof completedFromApi === "number"
      ? completedFromApi
      : levels.filter((l) => l.learningStatus === "completed").length;
  // PRD: overall = completed levels / 8. Use actual total when available.
  const denominator = Math.max(totalLevels, 1);
  const percentage = Math.round((completedLevels / denominator) * 100);
  return { completedLevels, totalLevels, percentage };
}

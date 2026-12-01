// Frontend types for Quran Academy (Day 2). Data sourced from existing
// /api/academy/* endpoints; no dummy progress is created client-side.

export type AcademyPublicationStatus = "draft" | "in_review" | "published";

/** Learning-path status shown to the user (not the DB publication status). */
export type AcademyLevelStatus = "locked" | "available" | "completed";

export interface AcademyLessonSummary {
  id: string;
  position: number;
  required: boolean;
  completed: boolean;
  title?: string | null;
  status?: string | null;
}

export interface AcademyLevel {
  id: string;
  position: number;
  title: string;
  description: string;
  /** DB publication status; only "published" is active materi. */
  status: string;
  lessons: AcademyLessonSummary[];
  progressSummary?: {
    totalRequired: number;
    completedCount: number;
    percentage: number;
  };
}

export interface AcademyLevelProgress {
  levelId: string;
  levelTitle?: string;
  position?: number;
  unlockedAt: string | null;
  completedAt: string | null;
  status?: string;
}

export interface AcademyLessonProgress {
  lessonId: string;
  levelId?: string;
  lessonPosition?: number;
  required?: boolean;
  completedAt: string | null;
}

export interface AcademyProgress {
  overallProgress: number;
  totalLevels: number;
  completedLevels: number;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  earnedAchievementCodes: string[];
  levelDetails: AcademyLevelProgress[];
  lessonProgress: AcademyLessonProgress[];
}

/** Shape returned by GET /api/academy/levels. */
export interface AcademyLevelsResponse {
  levels: AcademyLevel[];
  user?: null;
  userProgress?: Record<string, string>;
  userProgressMap?: Record<string, string>;
}

/** Shape returned by GET /api/academy/progress. */
export interface AcademyProgressResponse {
  progress: AcademyProgress;
  userId?: string;
}

/** Shape returned by GET /api/academy/lessons/[lessonId]. */
export interface AcademyLessonDetail {
  id: string;
  levelId: string;
  position: number;
  required: boolean;
  content: string;
  source: string | null;
  status: string;
}

export interface AcademyLessonResponse {
  lesson: AcademyLessonDetail;
  level: {
    title: string;
    description: string;
  };
  isCompleted: boolean;
  userProgress: string | null;
}

/** Computed learning-path level for rendering. */
export interface LearningPathLevel extends AcademyLevel {
  status: string;
  learningStatus: AcademyLevelStatus;
  lessons: AcademyLessonSummary[];
  progressPercentage: number;
  completedRequired: number;
  totalRequired: number;
}

export const TOTAL_ACADEMY_LEVELS = 8;

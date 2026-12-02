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
  /** Quiz score summary for this level (server-computed from own attempts). */
  quizSummary?: AcademyQuizScoreSummary | null;
}

/**
 * Score summary from a user's SUBMITTED quiz attempts (backend source of truth).
 * No answer key is included. `null` scores = never submitted ("Kuis belum dikerjakan").
 */
export interface AcademyQuizScoreSummary {
  /** Published quiz exists for this level/quiz. */
  hasQuiz: boolean;
  /** A published quiz id (when `hasQuiz`). */
  quizId?: string | null;
  /** Passing score from DB (`quizzes.passing_score`); never hardcoded. */
  passingScore: number | null;
  /** Number of submitted (completed) attempts. */
  attemptCount: number;
  /** No submitted attempts yet -> render "Kuis belum dikerjakan". */
  hasAttempts: boolean;
  /** Score of the most recently submitted attempt. */
  latestScore: number | null;
  /** Highest score across all submitted attempts. */
  bestScore: number | null;
  /** ISO timestamp of the latest submitted attempt. */
  latestSubmittedAt: string | null;
  /** bestScore >= passingScore (from DB). */
  passed: boolean;
  /** Human-readable status label: "Lulus" | "Belum lulus" | "Belum dikerjakan". */
  statusLabel: "Lulus" | "Belum lulus" | "Belum dikerjakan";
}

/** One question in a submitted-attempt review (no key before submit; owned attempt). */
export interface AcademyAttemptReviewQuestion {
  id: string;
  /** 1-based number in quiz order. */
  number: number;
  /** Original `quiz_questions.position`. */
  position: number;
  question: string;
  /** Option id chosen by the user; null = unanswered. */
  selectedOptionId: string | null;
  /** Text of the user's answer; null = unanswered. */
  userAnswer: string | null;
  /** Backend-provided correct option id (from immutable snapshot). */
  correctOptionId: string | null;
  /** Backend-provided correct answer text. */
  correctAnswer: string | null;
  /** Whether the user's answer was correct (server-computed). */
  isCorrect: boolean;
  /** Explanation when available. */
  explanation: string | null;
}

/** Review payload for an owned, submitted attempt. */
export interface AcademyAttemptReview {
  attemptId: string;
  quizId: string;
  quizTitle: string | null;
  levelId: string | null;
  levelTitle: string | null;
  levelPosition: number | null;
  status: "completed";
  submittedAt: string | null;
  score: number;
  passingScore: number | null;
  passed: boolean;
  totalQuestions: number;
  correctAnswers: number;
  questions: AcademyAttemptReviewQuestion[];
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

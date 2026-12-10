export type UserRole = "member" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  username: string | null;
  avatar_id: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  surah_number: number;
  surah_name: string;
  ayah_number: number;
  ayah_text: string | null;
  created_at: string;
}

export interface ReadingProgress {
  user_id: string;
  surah_number: number;
  surah_name: string;
  ayah_number: number;
  updated_at: string;
}

export interface PrayerPreference {
  user_id: string;
  provinsi: string;
  kabkota: string;
  reminder_minutes: number;
  prayer_reminder_enabled: boolean;
  dhuha_reminder_enabled: boolean;
  updated_at: string;
}

// ---------------------------------------------------------------------------
// Supabase `Database` shape (subset; additive Day-2 tables included).
// App uses own `any` casts heavily; keep Row types permissive but typed.
// ---------------------------------------------------------------------------
export interface DatabaseTable<TRow = Record<string, unknown>> {
  Row: TRow;
  Insert: Partial<TRow>;
  Update: Partial<TRow>;
  Relationships: unknown[];
}

export interface Database {
  public: {
    Tables: {
      // Day 1
      profiles: DatabaseTable<Profile>;
      bookmarks: DatabaseTable<Bookmark>;
      reading_progress: DatabaseTable<ReadingProgress>;
      prayer_preferences: DatabaseTable<PrayerPreference>;
      // Day 2 academy_levels
      academy_levels: DatabaseTable<AcademyLevelRow>;
      academy_lessons: DatabaseTable<AcademyLessonRow>;
      user_academy_lesson_progress: DatabaseTable<UserLessonProgressRow>;
      [table: string]: DatabaseTable<unknown>;
    };
    Views: Record<string, unknown>;
    Functions: Record<string, unknown>;
    Enums: Record<string, unknown>;
  };
}

export interface AcademyLevelRow {
  id: string;
  position: number;
  title: string;
  description: string;
  passing_score: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface AcademyLessonRow {
  id: string;
  level_id: string;
  position: number;
  title: string;
  required: boolean;
  content: string;
  source: string | null;
  teacher_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface UserLessonProgressRow {
  id: string;
  user_id: string;
  lesson_id: string;
  completed_at: string | null;
}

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
  updated_at: string;
}

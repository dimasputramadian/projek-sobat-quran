import { cache } from "react";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/env";
import type {
  Bookmark,
  PrayerPreference,
  Profile,
  ReadingProgress,
} from "@/types/database";

export interface SessionUser {
  id: string;
  email: string | null;
}

export interface CurrentUserContext {
  user: SessionUser | null;
  profile: Profile | null;
  readingProgress: ReadingProgress | null;
  prayerPreference: PrayerPreference | null;
  bookmarks: Bookmark[];
  supabaseConfigured: boolean;
}

// PostgREST mengembalikan kode ini saat `.single()`/`.maybeSingle()` tidak
// menemukan baris. Dengan `.maybeSingle()` error ini tak muncul, tapi kita
// tetap cek supaya aman.
const PGRST116 = "PGRST116";

function emptyContext(supabaseConfigured: boolean): CurrentUserContext {
  return {
    user: null,
    profile: null,
    readingProgress: null,
    prayerPreference: null,
    bookmarks: [],
    supabaseConfigured,
  };
}

function resolveSupabase(supabaseClient?: unknown): SupabaseClient | null {
  if (supabaseClient) return supabaseClient as SupabaseClient;

  // Browser fallback (Client Components). Server Components sebaiknya
  // meneruskan klien dari createClient() "@/lib/supabase/server".
  if (typeof window !== "undefined" && isSupabaseConfigured()) {
    const { url, anonKey } = getSupabaseConfig();
    return createBrowserClient(url, anonKey);
  }

  return null;
}

// `getUser()` sekali per request (React.cache) dan dibungkus try supaya
// network error tidak menjatuhkan render; caller dapat user null.
export const getSessionUser = cache(
  async (supabase: SupabaseClient): Promise<SessionUser | null> => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      return { id: user.id, email: user.email ?? null };
    } catch {
      return null;
    }
  }
);

export interface ShellContext {
  user: SessionUser | null;
  profile: Profile | null;
}

// Versi ringan untuk shell: hanya user + profile, tidak ambil
// reading_progress / prayer_preferences / bookmarks.
export async function getShellUser(
  supabaseClient?: unknown
): Promise<ShellContext> {
  if (!isSupabaseConfigured()) return { user: null, profile: null };

  const supabase = resolveSupabase(supabaseClient);
  if (!supabase) return { user: null, profile: null };

  const user = await getSessionUser(supabase);
  if (!user) return { user: null, profile: null };

  const profile = await getProfile(supabase, user.id).catch(() => null);
  return { user, profile };
}

export async function getProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id,full_name,username,avatar_id,role,created_at,updated_at")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as Profile;
}

export async function getReadingProgress(
  supabase: SupabaseClient,
  userId: string
): Promise<ReadingProgress | null> {
  const { data, error } = await supabase
    .from("reading_progress")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as ReadingProgress;
}

export async function getPrayerPreference(
  supabase: SupabaseClient,
  userId: string
): Promise<PrayerPreference | null> {
  const { data, error } = await supabase
    .from("prayer_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as PrayerPreference;
}

export async function getBookmarks(
  supabase: SupabaseClient,
  userId: string,
  limit = 50
): Promise<Bookmark[]> {
  const { data, error } = await supabase
    .from("bookmarks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as Bookmark[];
}

// Profil belum ada -> buat otomatis (belt-and-braces; DB juga punya trigger
// on_auth_user_created). Sebelumnya kondisi `!error && !data` tak pernah true
// karena `.single()` pada 0 row memberi error PGRST116.
async function ensureProfile(
  supabase: SupabaseClient,
  user: SessionUser
): Promise<Profile | null> {
  const existing = await supabase
    .from("profiles")
    .select("id,full_name,username,avatar_id,role,created_at,updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (existing.data) return existing.data as Profile;
  // Bedakan "tidak ada baris" dari error DB.
  if (existing.error && existing.error.code !== PGRST116) return null;

  try {
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          full_name: user.email ?? "",
          avatar_id: "avatar-1",
          role: "member",
        },
        { onConflict: "id" }
      )
      .select()
      .single();

    if (error || !data) return null;
    return data as Profile;
  } catch {
    return null;
  }
}

/**
 * Konteks user. Sekarang `React.cache` per request: aman dipanggil >1x.
 *
 * Untuk Server Components, teruskan klien dari createClient()
 * "@/lib/supabase/server". Client Components bisa panggil tanpa argumen
 * (klien browser). Meminimalkan query: hanya `getCurrentUserContext` yang
 * butuh semua; kalau halaman cuma butuh sebagian pakai helper spesifik di
 * atas (`getSessionUser`, `getProfile`, `getPrayerPreference`, dll.).
 */
export const getCurrentUserContext = cache(
  async (supabaseClient?: unknown): Promise<CurrentUserContext> => {
    if (!isSupabaseConfigured()) return emptyContext(false);

    const supabase = resolveSupabase(supabaseClient);
    if (!supabase) return emptyContext(true);

    const user = await getSessionUser(supabase);
    if (!user) return emptyContext(true);

    // Semua query independent -> paralel. Kegagalan satu query tidak
    // menjatuhkan sisanya; `allSettled` + fallback null/[].
    const settled = await Promise.allSettled([
      ensureProfile(supabase, user),
      getReadingProgress(supabase, user.id),
      getPrayerPreference(supabase, user.id),
      getBookmarks(supabase, user.id),
    ]);

    const value = <T>(i: number, fallback: T): T =>
      settled[i]?.status === "fulfilled"
        ? ((settled[i] as PromiseFulfilledResult<T>).value ?? fallback)
        : fallback;

    return {
      user,
      profile: value<Profile | null>(0, null),
      readingProgress: value<ReadingProgress | null>(1, null),
      prayerPreference: value<PrayerPreference | null>(2, null),
      bookmarks: value<Bookmark[]>(3, []),
      supabaseConfigured: true,
    };
  }
);

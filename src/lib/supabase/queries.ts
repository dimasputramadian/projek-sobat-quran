import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/env";
import type { Profile, ReadingProgress, PrayerPreference, Bookmark } from "@/types/database";

export interface CurrentUserContext {
  user: {
    id: string;
    email: string | null;
  } | null;
  profile: Profile | null;
  readingProgress: ReadingProgress | null;
  prayerPreference: PrayerPreference | null;
  bookmarks: Bookmark[];
  supabaseConfigured: boolean;
}

/**
 * Get current user context.
 * @param supabaseClient - Optional Supabase client. If provided, uses the given client
 *   (e.g., created with createClient() from "@/lib/supabase/server" in Server Components).
 *   If not provided, creates a browser client (safe for Client Components).
 *
 * For Server Components, pass a client created with createClient() from "@/lib/supabase/server".
 * Client Components can call without arguments to use the browser client.
 */
export async function getCurrentUserContext(
  supabaseClient?: unknown
): Promise<CurrentUserContext> {
  if (!isSupabaseConfigured()) {
    return {
      user: null,
      profile: null,
      readingProgress: null,
      prayerPreference: null,
      bookmarks: [],
      supabaseConfigured: false,
    };
  }

  // Use provided client (e.g., from Server Component) or fall back to browser client
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const supabase = supabaseClient
    ? (supabaseClient as any)
    : typeof window !== "undefined"
      ? createBrowserClient(getSupabaseConfig().url, getSupabaseConfig().anonKey)
      : null;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      profile: null,
      readingProgress: null,
      prayerPreference: null,
      bookmarks: [],
      supabaseConfigured: true,
    };
  }

  // Fetch profile, reading progress, prayer preferences, and bookmarks
  // using the browser client. These are async operations that work in
  // Client Components with useEffect or async/await.
  try {
    const [profileRes, progressRes, prefRes, bookmarksRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("reading_progress")
        .select("*")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("prayer_preferences")
        .select("*")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("bookmarks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    // Handle profile - if profile doesn't exist, create it
    let finalProfile: Profile | null = null;

    if (!profileRes.error && profileRes.data) {
      finalProfile = profileRes.data as Profile;
    } else if (!profileRes.error && !profileRes.data) {
      // Profile doesn't exist yet; create it
      try {
        const { error: upsertError, data: upsertData } = await supabase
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

        if (!upsertError && upsertData) {
          finalProfile = upsertData as Profile;
        }
      } catch {
        // Ignore upsert errors; keep profile as null
      }
    }

    // Fetch reading progress
    const readingProgress =
      !progressRes.error && progressRes.data
        ? (progressRes.data as ReadingProgress)
        : null;

    // Fetch prayer preferences
    const prayerPreference =
      !prefRes.error && prefRes.data
        ? (prefRes.data as PrayerPreference)
        : null;

    // Fetch bookmarks
    const bookmarks = !bookmarksRes.error
      ? (bookmarksRes.data as Bookmark[])
      : [];

    return {
      user: {
        id: user.id,
        email: user.email ?? null,
      },
      profile: finalProfile,
      readingProgress,
      prayerPreference,
      bookmarks,
      supabaseConfigured: true,
    };
  } catch {
    // Jika gagal memuat data tambahan, tetap kembalikan user minimal
    return {
      user: {
        id: user.id,
        email: user.email ?? null,
      },
      profile: null,
      readingProgress: null,
      prayerPreference: null,
      bookmarks: [],
      supabaseConfigured: true,
    };
  }
}
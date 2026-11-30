"use client";

import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { useState, useEffect } from "react";
import { AppShell, type ShellUser } from "@/components/layout/AppShell";
import { AvatarSvg } from "@/components/brand/Avatars";
import { useTheme } from "@/components/theme/ThemeProvider";
import { getCurrentUserContext, type CurrentUserContext } from "@/lib/supabase/queries";
import { profileUpdateSchema } from "@/lib/validators/schemas";
import { createClient } from "@/lib/supabase/client";

type ProfileFormState = {
  full_name: string;
  username: string | null;
  avatar_id: string;

  // For type narrowing
  _username_string: string;
};

export default function SettingsPage() {
  "use client";

  // Initialize ctx state with defaults
  const [ctx, setCtx] = useState<CurrentUserContext>({
    user: null,
    profile: null,
    readingProgress: null,
    prayerPreference: null,
    bookmarks: [],
    supabaseConfigured: false,
  });

  // Fetch user context when component mounts
  useEffect(() => {
    let active = true;
    getCurrentUserContext().then((next) => {
      if (!active) return;
      // Async boundary avoids a synchronous setState inside the effect body.
      window.setTimeout(() => {
        if (active) setCtx(next);
      }, 0);
    });
    return () => {
      active = false;
    };
  }, []);

  // Read ctx directly - no ref needed
  const { user, profile } = ctx;

  const shellUser: ShellUser | null = user
    ? {
        id: user.id,
        email: user.email,
        fullName: profile?.full_name || "Sobat Quran",
        avatarId: profile?.avatar_id || "avatar-1",
      }
    : null;

  // Initialize form from context or defaults
  const [form, setForm] = useState<ProfileFormState>({
    full_name: profile?.full_name || "",
    username: profile?.username || null,
    avatar_id: profile?.avatar_id || "avatar-1",
    _username_string: profile?.username || "",
  });

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const { theme, toggleTheme } = useTheme();
  const supabase = createClient();

  // Sync form from context profile when it changes
  useEffect(() => {
    if (!profile) return;
    const timer = window.setTimeout(() => {
      setForm({
        full_name: profile.full_name || "",
        username: profile.username || null,
        avatar_id: profile.avatar_id || "avatar-1",
        _username_string: profile.username || "",
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = profileUpdateSchema.safeParse({
      full_name: form.full_name,
      username: form.username,
      avatar_id: form.avatar_id,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Input tidak valid");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Supabase belum dikonfigurasi.");
        setSaving(false);
        return;
      }

            if (!user) {
        setError("Sesi login tidak ditemukan. Silakan masuk kembali.");
        return;
      }

      const { data: savedProfile, error: supaError } = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.full_name,
          username: parsed.data.username || null,
          avatar_id: parsed.data.avatar_id,
        })
        .eq("id", user.id)
        .select("id")
        .maybeSingle();

      if (!supaError && !savedProfile) {
        setError("Tidak ada profil yang diperbarui. Periksa data profil dan izin akses akun.");
        return;
      }

      if (supaError) {
        setError(supaError.message || "Gagal menyimpan profil");
      } else {
        setSuccess("Profil berhasil diperbarui!");
        setForm({
          full_name: parsed.data.full_name,
          username: parsed.data.username || "",
          avatar_id: parsed.data.avatar_id,
          _username_string: parsed.data.username || "",
        });
      }
    } catch {
      setError("Terjadi kesalahan saat menyimpan profil");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) {
      setLogoutError("Supabase belum dikonfigurasi.");
      return;
    }

    setLogoutError(null);
    setLoggingOut(true);
    try {
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });

      if (signOutError) {
        setLogoutError(signOutError.message || "Gagal keluar. Silakan coba lagi.");
        return;
      }

      window.location.replace("/login");
    } catch {
      setLogoutError("Terjadi kesalahan saat keluar.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <AppShell user={shellUser}>
      <div className="min-h-screen bg-background text-foreground">
        {/* Header */}
        <header className="border-b border-border bg-card/80 backdrop-blur px-4 py-3 sm:px-6">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <svg className="h-6 w-6 text-emerald-600" fill="none" stroke="currentColor">
                <path className="stroke-width-2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm0 0v2m0-3a3 3 0 013-3h2a3 3 0 013 3v6a3 3 0 01-3 3h-2a3 3 0 01-3-3zm0 0v2m-6.3-3.7a2.6 2.6 0 113.8-1.7 2.6 2.6 0 01-3.8 1.7zM9.8 9.6a3.2 3.2 0 006.4 0 3.2 3.2 0 00-6.4 0z"/>
              </svg>
              <span className="text-xl font-bold text-emerald-700 dark:text-emerald-400">Sobat Quran</span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleTheme}
                aria-label="Ubah tema"
                className="rounded-xl border border-border p-2 text-muted-foreground hover:bg-muted"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-700" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="py-6">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Profile Summary Card */}
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="text-center space-y-4">
                <div className="flex items-center justify-center gap-3">
                  <AvatarSvg
                    avatarId={shellUser?.avatarId || "avatar-1"}
                    className="h-20 w-20 rounded-full object-cover border border-emerald-200"
                  />
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-tight">
                      {shellUser?.fullName || "Sobat Quran"}
                    </h1>
                    <p className="text-muted-foreground">{user?.email || ""}</p>
                  </div>
                </div>

                {/* Edit Button */}
                <div className="mt-2">
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-800 transition">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M15.56 5.43a.75.75 0 0 0-1.06 0L8.25 10.43l-1.6-1.6a.75.75 0 0 0-1.06.03L5.5 9.28l5.17 5.17a.75.75 0 0 0 .64.06l1.43-1.43a.75.75 0 0 0 0-1.06zM12 3.58l3.09 3.09a.75.75 0 0 0 .1-.63l-1.45-1.45a.75.75 0 0 0-.63-.1l-3.09 3.09a.75.75 0 0 0-.1.62l1.45 1.45a.75.75 0 0 0 .63.1zM6.59 15.56l2.08 2.08a.75.75 0 0 0 .67-.66l-2.16-2.16a.75.75 0 0 0-.67-.66l2.08-2.08a/.75.75 0 0 0 0-1.06l-2.08 2.08zM15.56 18.56l2.08 2.08a.75.75 0 0 0 .67-.66l-2.16-2.16a.75.75 0 0 0-.67-.66l2.08-2.08a/.75.75 0 0 0 0-1.06l-2.08 2.08zM9.28 15.56l2.08 2.08a.75.75 0 0 0.67-.66l-2.16-2.16a.75.75 0 0 0-.67-.66l2.08-2.08a/.75.75 0 0 0 0-1.06l-2.08 2.08z"/>
                    </svg>
                    Edit Profil
                  </Link>
                </div>
              </div>
            </div>

            {/* Edit Profile Form */}
            {user ? (
              <div className="rounded-2xl border border-border bg-card p-6">
                {success && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {success}
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="full_name" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Nama Lengkap
                    </label>
                    <input
                      id="full_name"
                      type="text"
                      value={form.full_name}
                      onChange={(e) =>
                        setForm({ ...form, full_name: e.target.value })
                      }
                      required
                      className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="username" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Username
                    </label>
                    <input
                      id="username"
                      type="text"
                      value={form._username_string}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          username: e.target.value || null,
                          _username_string: e.target.value || "",
                        })
                      }
                      placeholder="Contoh: dimasmadian7"
                      className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="avatar_id" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Avatar
                    </label>
                    <select
                      id="avatar_id"
                      value={form.avatar_id}
                      onChange={(e) =>
                        setForm({ ...form, avatar_id: e.target.value })
                      }
                      className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                    >
                      <option value="avatar-1">Avatar 1</option>
                      <option value="avatar-2">Avatar 2</option>
                      <option value="avatar-3">Avatar 3</option>
                      <option value="avatar-4">Avatar 4</option>
                      <option value="avatar-5">Avatar 5</option>
                      <option value="avatar-6">Avatar 6</option>
                    </select>
                  </div>

                  <div className="space-y-3">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex w-full items-center justify-center cursor-pointer gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50">
                      {saving ? (
                        <svg
                          className="h-4 w-4 animate-spin text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <circle className="opacity-25" cx="12" cy="12" r="10" strokeWidth={8}></circle>
                          <path className="opacity-8" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 00-4 4H4z"></path>
                        </svg>
                      ) : (
                        "Simpan Perubahan"
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold">Username:</span>
                    <span className="break-all">{profile?.username || "belum diatur"}</span>
                  </div>
                </form>

                <div className="space-y-2">
                  {logoutError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                      {logoutError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="w-full bg-red-700 cursor-pointer text-white rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-red-900 disabled:opacity-50"
                  >
                    {loggingOut ? "Sedang keluar…" : "Keluar"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  Masuk untuk mengedit profilmu
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </AppShell>
  );
}
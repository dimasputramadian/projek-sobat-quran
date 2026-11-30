"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  GraduationCap,
  Home,
  LogIn,
  Moon,
  Settings,
} from "lucide-react";
import { AvatarSvg } from "@/components/brand/Avatars";
import { useTheme } from "@/components/theme/ThemeProvider";
import { profileUpdateSchema } from "@/lib/validators/schemas";
import { createClient } from "@/lib/supabase/client";

type UserProps = {
  id: string;
  email: string | null;
  fullName: string;
  avatarId: string;
  username: string | null;
};

type ProfileProps = {
  full_name: string;
  username: string | null;
  avatar_id: string;
};

type Props = {
  user: UserProps | null;
  profile: ProfileProps | null;
  onProfileUpdate: () => void;
};

export default function SettingsForm({ user, profile, onProfileUpdate }: Props) {
  // Derive username from profile or email
  const derivedUsername = profile?.username ?? user?.username ?? (user?.email ? user.email.split("@")[0] : "");

  const [form, setForm] = useState<{
    full_name: string;
    username: string | null;
    _username_string: string;
    avatar_id: string;
  }>({
    full_name: profile?.full_name ?? user?.fullName ?? "",
    username: profile?.username ?? user?.username ?? null,
    _username_string: profile?.username ?? user?.username ?? "",
    avatar_id: profile?.avatar_id ?? user?.avatarId ?? "avatar-1",
  });

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const supabase = createClient();

  // Update form state when props change
  useEffect(() => {
    setForm({
      full_name: profile?.full_name ?? user?.fullName ?? "",
      username: profile?.username ?? user?.username ?? null,
      _username_string: profile?.username ?? user?.username ?? "",
      avatar_id: profile?.avatar_id ?? user?.avatarId ?? "avatar-1",
    });
  }, [profile, user]);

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
        setError(
          "Profil belum bisa diperbarui. Periksa apakah profil akun ini sudah ada dan dapat diakses."
        );
        return;
      }

      if (supaError) {
        setError(supaError.message || "Gagal menyimpan profil");
      } else {
        setSuccess("Profil berhasil diperbarui!");
        setForm({
          full_name: parsed.data.full_name,
          username: parsed.data.username || "",
          _username_string: parsed.data.username || "",
          avatar_id: parsed.data.avatar_id,
        });
        onProfileUpdate();
      }
    } catch (err) {
      setError("Terjadi kesalahan saat menyimpan profil");
    } finally {
      setSaving(false);
    }
  };

  return (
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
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
          <span className="break-all">
            {profile?.username ?? user?.username ?? (user?.email && user.email.split("@")[0]) ?? "belum diatur"}
          </span>
        </div>
      </form>
    </div>
  );
}
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AvatarSvg, AVATAR_OPTIONS } from "@/components/brand/Avatars";
import { profileUpdateSchema } from "@/lib/validators/schemas";

export interface SettingsFormProfile {
  full_name: string;
  username: string | null;
  avatar_id: string;
}

export interface SettingsFormUser {
  id: string;
  email: string | null;
}

export default function SettingsForm({
  user,
  profile,
}: {
  user: SettingsFormUser | null;
  profile: SettingsFormProfile | null;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [avatarId, setAvatarId] = useState(profile?.avatar_id ?? "avatar-1");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!user) {
      setError("Sesi login tidak ditemukan. Silakan masuk kembali.");
      return;
    }

    // Kirim `null`/`""` untuk username kosong; schema menerima keduanya.
    const usernameValue = username.trim() === "" ? null : username.trim();

    const parsed = profileUpdateSchema.safeParse({
      full_name: fullName,
      username: usernameValue,
      avatar_id: avatarId,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Input tidak valid");
      return;
    }

    setSaving(true);
    try {
      // Lewat API route (bukan supabase langsung): validasi + duplicate +
      // `role` sengaja tidak dikirim. Lihat src/app/api/profile/route.ts.
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const json = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setError(json.error || "Gagal menyimpan profil");
        return;
      }

      setSuccess("Profil berhasil diperbarui!");
      setFullName(parsed.data.full_name);
      setUsername(usernameValue ?? "");
      setAvatarId(parsed.data.avatar_id);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat menyimpan profil");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      {success && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {success}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label
            htmlFor="full_name"
            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Nama Lengkap
          </label>
          <input
            id="full_name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            minLength={2}
            maxLength={80}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="username"
            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Username <span className="normal-case text-muted-foreground">(opsional)</span>
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Contoh: dimasmadian7"
            pattern="^[a-zA-Z0-9_]{3,24}$"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
          />
          <p className="text-[11px] text-muted-foreground">
            Kosongkan kalau tidak ingin memakai username. 3-24 karakter (huruf,
            angka, _).
          </p>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Avatar
          </span>
          <div className="grid grid-cols-6 gap-2">
            {AVATAR_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setAvatarId(option.id)}
                aria-label={option.label}
                aria-pressed={avatarId === option.id}
                className={`rounded-xl border p-1.5 transition ${
                  avatarId === option.id
                    ? "border-emerald-600 ring-2 ring-emerald-600/30"
                    : "border-border hover:border-emerald-600/50"
                }`}
              >
                <AvatarSvg avatarId={option.id} className="h-10 w-10" />
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
        >
          {saving ? "Menyimpan…" : "Simpan Perubahan"}
        </button>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-semibold">Username:</span>
          <span className="break-all">{profile?.username || "belum diatur"}</span>
        </div>
      </form>
    </div>
  );
}

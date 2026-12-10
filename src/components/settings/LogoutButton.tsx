"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { disablePrayerPush } from "@/lib/push-device";
import { createClient } from "@/lib/supabase/client";
import { RENUNGAN_SHOWN_SESSION_KEY } from "@/components/reflection/RenunganSejenakModal";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = async () => {
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase belum dikonfigurasi.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await disablePrayerPush().catch(() => undefined);
      const { error: signOutError } = await supabase.auth.signOut({
        scope: "local",
      });
      if (signOutError) {
        setError(signOutError.message || "Gagal keluar. Silakan coba lagi.");
        return;
      }

      // Sesi baru setelah login berikutnya boleh melihat renungan lagi.
      try {
        window.sessionStorage.removeItem(RENUNGAN_SHOWN_SESSION_KEY);
      } catch {
        // Abaikan kalau sessionStorage tidak tersedia.
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat keluar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="w-full cursor-pointer rounded-xl border border-border bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-900 disabled:opacity-50"
      >
        {loading ? "Sedang keluar…" : "Keluar"}
      </button>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { SobatQuranLogo } from "@/components/brand/Logo";

export function AuthFormShell({
  title,
  subtitle,
  children,
  supabaseConfigured = true,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  supabaseConfigured?: boolean;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-center px-4 py-10">
      <div className="page-enter mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <SobatQuranLogo className="h-10 w-10" />
            <span className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
              Sobat Quran
            </span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight pt-2">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {!supabaseConfigured && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200 space-y-1">
            <p className="font-semibold">Konfigurasi Supabase Diperlukan</p>
            <p>
              Variabel <code>NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> belum diisi di{" "}
              <code>.env.local</code>. Kamu tetap bisa menggunakan Quran Reader
              dan Jadwal Salat sebagai tamu.
            </p>
          </div>
        )}

        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          {children}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          <Link href="/quran" className="hover:underline text-emerald-700 dark:text-emerald-400 font-medium">
            Lanjut membaca sebagai tamu &rarr;
          </Link>
        </p>
      </div>
    </div>
  );
}

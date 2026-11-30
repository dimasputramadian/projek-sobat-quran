"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SobatQuranLogo } from "@/components/brand/Logo";
import { AvatarSvg } from "@/components/brand/Avatars";
import { InstallPwaCard } from "@/components/pwa/PwaRegister";
import { getCurrentUserContext } from "@/lib/supabase/queries";
import { useState, useEffect } from "react";

type UserContext = {
  user: {
    id: string;
    email: string | null;
  } | null;
  profile: {
    avatar_id: string;
    full_name: string;
    username: string | null;
    role: "member" | "admin";
  } | null;
  readingProgress: {
    surah_number: number;
    surah_name: string;
    ayah_number: number;
  } | null;
  prayerPreference: {
    provinsi: string;
    kabkota: string;
    reminder_minutes: number;
  } | null;
  bookmarks: {
    id: string;
    surah_number: number;
    surah_name: string;
    ayah_number: number;
    ayah_text: string | null;
    created_at: string;
  }[];
  supabaseConfigured: boolean;
};

export default function LandingPage() {
  const [ctx, setCtx] = useState<UserContext | null>(null);

  useEffect(() => {
    getCurrentUserContext().then(setCtx);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navbar */}
      <header className="border-b border-border bg-card/80 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <SobatQuranLogo className="h-9 w-9" />
            <span className="text-lg font-bold tracking-tight text-emerald-700 dark:text-emerald-400">
              Sobat Quran
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/quran"
              className="hidden sm:inline-flex rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
            >
              Al-Qur&apos;an
            </Link>
            <Link
              href="/prayer"
              className="hidden sm:inline-flex rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
            >
              Jadwal Salat
            </Link>
            {ctx?.user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
              >
                <AvatarSvg
                  avatarId={ctx.profile?.avatar_id}
                  className="h-5 w-5"
                />
                <span>Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl border border-border px-3.5 py-2 text-sm font-semibold text-foreground hover:bg-muted transition"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                >
                  Daftar
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Pendamping Ibadah &amp; Al-Qur&apos;an Remaja Indonesia
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl leading-tight">
                Baca Al-Qur&apos;an lebih nyaman,{" "}
                <span className="text-emerald-700 dark:text-emerald-400">
                  tepat waktu
                </span>{" "}
                setiap hari.
              </h1>

              <p className="max-w-xl text-base text-slate-600 dark:text-slate-300 sm:text-lg leading-relaxed">
                Nikmati mushaf digital yang bersih, murattal qari pilihan,
                tafsir ringkas, dan pengingat jadwal salat sesuai kota kamu.
                Gratis dipakai langsung atau masuk untuk sinkronisasi progres.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/quran"
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 transition"
                >
                  <BookOpen className="h-4 w-4" />
                  Mulai Baca Al-Qur&apos;an
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted transition"
                >
                  Buka Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="pt-2">
                <InstallPwaCard />
              </div>
            </div>

            {/* Feature Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Siap Digunakan Hari Ini
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    PWA Ready
                  </span>
                </div>

                <div className="rounded-2xl bg-emerald-700 p-5 text-white space-y-2">
                  <p className="text-xs text-emerald-100">Surah Al-Fatihah : 1</p>
                  <p className="font-arabic text-2xl leading-loose text-right">
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                  </p>
                  <p className="text-xs text-emerald-50">
                    Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/prayer"
                    className="rounded-2xl border border-border bg-muted/50 p-4 hover:bg-muted transition"
                  >
                    <Clock className="h-5 w-5 text-amber-500 mb-2" />
                    <p className="text-sm font-semibold">Jadwal Salat</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Countdown real-time per kota
                    </p>
                  </Link>
                  <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-4">
                    <GraduationCap className="h-5 w-5 text-slate-400 mb-2" />
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      Quran Academy
                    </p>
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                      Segera hadir
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section className="border-t border-border bg-muted/40 py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-6 sm:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <BookOpen className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold">114 Surah &amp; Tafsir</h2>
              <p className="text-sm text-muted-foreground">
                Teks Arab RTL yang jelas dengan ukuran font fleksibel, latin,
                terjemahan Indonesia, audio qari, dan tafsir.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <Clock className="h-6 w-6 text-amber-500" />
              <h2 className="text-base font-bold">Smart Prayer Reminder</h2>
              <p className="text-sm text-muted-foreground">
                Jadwal 5 waktu salat resmi per kabupaten/kota Indonesia lengkap
                dengan hitung mundur menuju waktu salat berikutnya.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 space-y-2">
              <ShieldCheck className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold">Aman &amp; Terpersonalisasi</h2>
              <p className="text-sm text-muted-foreground">
                Bisa langsung dipakai sebagai tamu, atau daftar akun untuk
                menyimpan bookmark, posisi baca, avatar, dan kota salat.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card py-6 text-center text-xs text-muted-foreground px-4">
        <p>
          Sobat Quran &copy; 2026 &middot; Data Al-Qur&apos;an,
          Audio, Tafsir, dan Jadwal Salat bersumber dari{" "}
          <a
            href="https://equran.id"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-emerald-700 dark:text-emerald-400 underline-offset-4 hover:underline"
          >
            EQuran.id
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
    import { Suspense } from "react";
    import BookmarkPagination from "@/components/bookmarks/BookmarkPagination";
    import Link from "next/link";
    import { connection } from "next/server";
    import {
    ArrowRight,
    Bookmark,
    BookOpen,
    GraduationCap,
    LogIn,
    Settings,
    } from "lucide-react";
    import { type ShellUser } from "@/components/layout/AppShell";
    import { AvatarSvg } from "@/components/brand/Avatars";
    import { PrayerReminderWidget } from "@/components/prayer/PrayerReminderWidget";
    import { InstallPwaCard } from "@/components/pwa/PwaRegister";
    import { createClient } from "@/lib/supabase/server";
    import { getCurrentUserContext } from "@/lib/supabase/queries";

    export default function DashboardPage() {
    return (
    <Suspense fallback={<p role="status">Memuat dashboard…</p>}>
    <DashboardPageContent />
    </Suspense>
    );
    }

    async function DashboardPageContent() {
    await connection();

    const supabase = await createClient();
    const ctx = await getCurrentUserContext(supabase);
    const shellUser: ShellUser | null = ctx.user
    ? {
    id: ctx.user.id,
    email: ctx.user.email,
    fullName: ctx.profile?.full_name || "Sobat Quran",
    avatarId: ctx.profile?.avatar_id || "avatar-1",
    // Role dari database (profiles.role), bukan localStorage/user_metadata.
    role: ctx.profile?.role === "admin" ? "admin" : "member",
    }
    : null;

    const greetingName = shellUser ? shellUser.fullName : "Tamu";

    return (
    <div className="space-y-6">
    {/* Header Sapaan + Avatar */}
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
    <div className="flex items-center gap-4">
      <AvatarSvg
        avatarId={shellUser?.avatarId || "avatar-1"}
        className="h-14 w-14 shrink-0"
      />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
          Assalamu&apos;alaikum
        </p>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
          Halo, {greetingName}!
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {shellUser
            ? "Semoga hari ini penuh keberkahan bersama Al-Qur'an."
            : "Kamu sedang menggunakan mode tamu. Masuk untuk menyimpan bookmark & posisi baca."}
        </p>
      </div>
    </div>

    {!shellUser ? (
      <Link
        href="/login"
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
      >
        <LogIn className="h-4 w-4" />
        Masuk / Daftar
      </Link>
    ) : (
      <Link
        href="/settings"
        className="inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold hover:bg-muted transition"
      >
        <Settings className="h-4 w-4" />
        Atur Profil
      </Link>
    )}
    </section>

    {/* Smart Prayer Reminder Widget */}
    <section aria-label="Pengingat Waktu Salat">
    <PrayerReminderWidget
      isAuthenticated={Boolean(ctx.user)}
      initialPref={
        ctx.prayerPreference
          ? {
              provinsi: ctx.prayerPreference.provinsi,
              kabkota: ctx.prayerPreference.kabkota,
              reminderMinutes: ctx.prayerPreference.reminder_minutes,
            }
          : undefined
      }
    />
    </section>

    {/* Grid: Lanjutkan Bacaan + Akses Cepat Quran Reader */}
    <div className="grid gap-5 md:grid-cols-2">
    {/* Lanjutkan Bacaan */}
    <section className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Lanjutkan Bacaan
          </span>
          <BookOpen className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
        </div>

        {ctx.readingProgress ? (
          <div>
            <h2 className="text-lg font-bold">
              Surah {ctx.readingProgress.surah_name}
            </h2>
            <p className="text-sm text-muted-foreground">
              Terakhir dibaca: Ayat {ctx.readingProgress.ayah_number}
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-base font-bold">
              Belum ada riwayat bacaan
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              {ctx.user
                ? "Buka salah satu surah dan tandai ayat terakhir yang kamu baca."
                : "Masuk sebagai member untuk menyimpan posisi bacaan terakhir secara otomatis."}
            </p>
          </div>
        )}
      </div>

      {ctx.readingProgress ? (
        <Link
          href={`/quran/${ctx.readingProgress.surah_number}#ayat-${ctx.readingProgress.ayah_number}`}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
        >
          Lanjut ke Ayat {ctx.readingProgress.ayah_number}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <Link
          href="/quran"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
        >
          Buka Quran Reader
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </section>

    {/* Bookmark Ayat */}
    <section className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Bookmark Ayat
          </span>
          <Bookmark className="h-4 w-4 text-amber-500" />
        </div>

        {ctx.bookmarks.length > 0 ? (
              <BookmarkPagination>
              {ctx.bookmarks.map((bm) => (
              <li key={bm.id}>
              <Link
              href={`/quran/${bm.surah_number}#ayat-${bm.ayah_number}`}
              className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-xs hover:bg-muted transition"
              >
              <span className="font-semibold">
              {bm.surah_name} : Ayat {bm.ayah_number}
              </span>

              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Link>
              </li>
              ))}
              </BookmarkPagination>

        ) : (
          <div>
            <h2 className="text-base font-bold">Belum ada bookmark</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {ctx.user
                ? "Tandai ayat favoritmu di Quran Reader agar mudah dibuka kembali."
                : "Masuk sebagai member untuk menyimpan daftar ayat favoritmu."}
            </p>
          </div>
        )}
      </div>

      <Link
        href="/quran"
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-xs font-semibold  bg-emerald-700 hover:bg-emereld-900 text-white transition"
      >
        Jelajahi 114 Surah
      </Link>
    </section>
    </div>

    {/* Quran Academy — active link (Day 2) */}
    <section className="rounded-2xl border border-border bg-card p-5 flex flex-wrap items-center justify-between gap-4">
    <div className="flex items-center gap-3.5">
      <div className="rounded-xl bg-amber-100 p-2.5 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
        <GraduationCap className="h-5 w-5" />
      </div>
      <div>
        <h2 className="text-sm font-bold">Quran Academy</h2>
        <p className="text-xs text-muted-foreground">
          Belajar Hijaiyah, Makharijul Huruf, dan Tajwid bertahap. Lihat
          learning path 8 level dan progresmu.
        </p>
      </div>
    </div>
    <Link
      href="/academy"
      className="shrink-0 w-full justify-center inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
    >
      Buka Quran Academy
      <ArrowRight className="h-4 w-4" />
    </Link>
    </section>

    <InstallPwaCard />
    </div>
    );
    }

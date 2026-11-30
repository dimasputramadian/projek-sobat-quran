import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell, type ShellUser } from "@/components/layout/AppShell";
import { PrayerScheduleClient } from "@/components/prayer/PrayerScheduleClient";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/supabase/queries";

export const metadata = {
  title: "Jadwal Salat",
};

export default function PrayerPage() {
  return (
    <Suspense fallback={<p role="status">Memuat jadwal salat…</p>}>
      <PrayerPageContent />
    </Suspense>
  );
}

async function PrayerPageContent() {
  await connection();

  const supabase = await createClient();
  const ctx = await getCurrentUserContext(supabase);

  const shellUser: ShellUser | null = ctx.user
    ? {
        id: ctx.user.id,
        email: ctx.user.email,
        fullName: ctx.profile?.full_name || "Sobat Quran",
        avatarId: ctx.profile?.avatar_id || "avatar-1",
      }
    : null;

  const initialPref = ctx.prayerPreference
    ? {
        provinsi: ctx.prayerPreference.provinsi,
        kabkota: ctx.prayerPreference.kabkota,
        reminderMinutes: ctx.prayerPreference.reminder_minutes,
      }
    : undefined;

  return (
    <AppShell user={shellUser}>
      <PrayerScheduleClient
        isAuthenticated={Boolean(ctx.user)}
        initialPref={initialPref}
      />
    </AppShell>
  );
}
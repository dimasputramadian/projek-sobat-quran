import { Suspense } from "react";
import { connection } from "next/server";

import { PrayerScheduleClient } from "@/components/prayer/PrayerScheduleClient";
import { createClient } from "@/lib/supabase/server";
import { getPrayerPreference, getShellUser } from "@/lib/supabase/queries";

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
  const shell = await getShellUser(supabase);

  // Hanya preferensi salat; tidak ambil bookmark/reading_progress.
  const prayerPreference =
    shell.user && supabase
      ? await getPrayerPreference(supabase, shell.user.id).catch(() => null)
      : null;

  const initialPref = prayerPreference
    ? {
        provinsi: prayerPreference.provinsi,
        kabkota: prayerPreference.kabkota,
        reminderMinutes: prayerPreference.reminder_minutes,
      }
    : undefined;

  return (
    <>
      <PrayerScheduleClient
        isAuthenticated={Boolean(shell.user)}
        initialPref={initialPref}
      />
    </>
  );
}

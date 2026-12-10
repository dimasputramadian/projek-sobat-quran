import { fetchCurrentPrayerSchedule } from "@/lib/equran";
import { findDayScheduleByKey } from "@/lib/prayer";
import {
  buildPrayerReminders, getReminderDates, isReminderEligible, matchesCurrentPreference, prayerPushSchema,
  type ReminderPreference,
} from "@/lib/prayer-reminders";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const parsed = prayerPushSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isReminderEligible(parsed.data, Date.now())) {
    return new Response(null, { status: 400 });
  }

  const reminder = parsed.data;
  const now = new Date();
  const db = await createClient();
  if (!db) return new Response(null, { status: 503 });
  const { data: { user } } = await db.auth.getUser();
  if (user?.id !== reminder.userId) return new Response(null, { status: 401 });

  const loadPreference = () => db.from("push_subscriptions")
    .select("prayer_preferences!inner(user_id,provinsi,kabkota,prayer_reminder_enabled,dhuha_reminder_enabled)")
    .eq("id", reminder.subscriptionId).eq("user_id", user.id)
    .maybeSingle<{ prayer_preferences: ReminderPreference }>();
  const { data, error } = await loadPreference();
  if (error || !data || !matchesCurrentPreference(reminder, data.prayer_preferences)) {
    return new Response(null, { status: 409 });
  }

  try {
    if (!getReminderDates(now, reminder.timezone).includes(reminder.date)) {
      return new Response(null, { status: 409 });
    }
    const [tahun, bulan] = reminder.date.split("-").map(Number);
    const { jadwal } = await fetchCurrentPrayerSchedule({
      provinsi: reminder.provinsi, kabkota: reminder.kabkota, tahun, bulan,
    });
    const day = findDayScheduleByKey(jadwal, reminder.date);
    if (!day) return new Response(null, { status: 409 });

    const latest = await loadPreference();
    if (latest.error || !latest.data || !matchesCurrentPreference(reminder, latest.data.prayer_preferences)) {
      return new Response(null, { status: 409 });
    }
    const current = buildPrayerReminders(latest.data.prayer_preferences, reminder.subscriptionId, day)
      .find((item) => item.key === reminder.key && item.prayer === reminder.prayer &&
        item.date === reminder.date && item.at === reminder.at && item.interval === reminder.interval);
    return current && isReminderEligible(current, Date.now())
      ? Response.json(current)
      : new Response(null, { status: 409 });
  } catch {
    return new Response(null, { status: 503 });
  }
}

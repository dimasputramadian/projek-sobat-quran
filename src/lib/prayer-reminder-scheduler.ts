import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import webPush from "web-push";
import { fetchCurrentPrayerSchedule } from "./equran";
import { findDayScheduleByKey, getTimezoneForProvinsi } from "./prayer";
import {
  buildPrayerReminders, getReminderDates, isReminderEligible, matchesCurrentPreference,
  type PrayerPush, type ReminderPreference,
} from "./prayer-reminders";
import { pushSubscriptionSchema } from "./push-subscriptions";

type Device = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  prayer_preferences: ReminderPreference;
};

type VapidDetails = { subject: string; publicKey: string; privateKey: string };
const preferenceColumns = "user_id,provinsi,kabkota,prayer_reminder_enabled,dhuha_reminder_enabled";

function deliveryKey(reminder: PrayerPush) {
  return {
    user_id: reminder.userId,
    subscription_id: reminder.subscriptionId,
    prayer: reminder.prayer,
    prayer_date: reminder.date,
    prayer_at: new Date(reminder.at).toISOString(),
    reminder_type: reminder.interval,
  };
}

export function pushFailureAction(status: number | undefined) {
  if (status === 404 || status === 410) return "remove";
  if (status === 408 || status === 429 || (status !== undefined && status >= 500)) return "retry";
  return "keep";
}

async function removeDevice(db: SupabaseClient, id: string) {
  const { error } = await db.from("push_subscriptions").delete().eq("id", id);
  if (error) throw error;
}

async function deliver(db: SupabaseClient, device: Device, reminder: PrayerPush, vapidDetails: VapidDetails) {
  const subscription = pushSubscriptionSchema.safeParse({
    endpoint: device.endpoint,
    keys: { p256dh: device.p256dh, auth: device.auth },
  });
  if (!subscription.success) {
    await removeDevice(db, device.id);
    return false;
  }

  // The unique insert is the concurrency gate across overlapping Cron runs.
  const key = deliveryKey(reminder);
  const { error: claimError } = await db.from("prayer_reminder_deliveries").insert({
    ...key, expires_at: new Date(reminder.expiresAt).toISOString(),
  });
  if (claimError?.code === "23505") return false;
  if (claimError) throw claimError;

  const release = async () => {
    const { error } = await db.from("prayer_reminder_deliveries").delete().match(key);
    if (error) throw error;
  };

  const { data: current, error } = await db.from("push_subscriptions")
    .select("prayer_preferences!inner(" + preferenceColumns + ")")
    .eq("id", device.id).maybeSingle<{ prayer_preferences: ReminderPreference }>();
  if (error) {
    await release();
    throw error;
  }

  const now = Date.now();
  const ttl = Math.floor((reminder.expiresAt - now) / 1000);
  if (!current || !matchesCurrentPreference(reminder, current.prayer_preferences) ||
      !isReminderEligible(reminder, now)) {
    await release();
    return false;
  }

  try {
    await webPush.sendNotification(subscription.data, JSON.stringify(reminder), {
      vapidDetails,
      timeout: 8000,
      TTL: ttl,
      topic: createHash("sha256").update(reminder.key).digest("base64url").slice(0, 32),
    });
    return true;
  } catch (error) {
    const status = typeof error === "object" && error && "statusCode" in error &&
      typeof error.statusCode === "number" ? error.statusCode : undefined;
    const action = pushFailureAction(status);
    if (action === "remove") {
      await removeDevice(db, device.id);
      return false;
    }
    // A timeout/disconnect could occur after acceptance, so retain that claim.
    if (action === "retry") await release();
    throw new Error("Prayer push could not be confirmed");
  }
}

export async function runPrayerReminderScheduler(db: SupabaseClient, vapidDetails: VapidDetails) {
  const schedules = new Map<string, ReturnType<typeof fetchCurrentPrayerSchedule>>();
  const stats = { sent: 0, errors: 0 };

  async function processDevice(device: Device) {
    const pref = device.prayer_preferences;
    const now = new Date();
    const timezone = getTimezoneForProvinsi(pref.provinsi);
    for (const date of getReminderDates(now, timezone)) {
      const [tahun, bulan] = date.split("-").map(Number);
      const key = JSON.stringify([pref.provinsi, pref.kabkota, tahun, bulan]);
      let schedule = schedules.get(key);
      if (!schedule) {
        schedule = fetchCurrentPrayerSchedule({ provinsi: pref.provinsi, kabkota: pref.kabkota, tahun, bulan });
        schedules.set(key, schedule);
      }
      const day = findDayScheduleByKey((await schedule).jadwal, date);
      if (!day) continue;
      for (const reminder of buildPrayerReminders(pref, device.id, day)) {
        if (!isReminderEligible(reminder, Date.now())) continue;
        try {
          if (await deliver(db, device, reminder, vapidDetails)) stats.sent++;
        } catch {
          stats.errors++;
        }
      }
    }
  }

  // Keyset pagination avoids skipping subsequent devices after a 404/410 deletion.
  let cursor: string | undefined;
  const pageSize = 100;
  for (;;) {
    let query = db.from("push_subscriptions")
      .select("id,endpoint,p256dh,auth,prayer_preferences!inner(" + preferenceColumns + ")")
      .or("prayer_reminder_enabled.eq.true,dhuha_reminder_enabled.eq.true", { referencedTable: "prayer_preferences" })
      .order("id").limit(pageSize);
    if (cursor) query = query.gt("id", cursor);
    const { data, error } = await query.returns<Device[]>();
    if (error) throw error;
    if (!data.length) break;

    for (let start = 0; start < data.length; start += 10) {
      const results = await Promise.allSettled(data.slice(start, start + 10).map(processDevice));
      stats.errors += results.filter(({ status }) => status === "rejected").length;
    }
    cursor = data.at(-1)?.id;
    if (data.length < pageSize) break;
  }

  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60_000).toISOString();
  const { error } = await db.from("prayer_reminder_deliveries").delete().lt("expires_at", cutoff);
  if (error) stats.errors++;

  return stats;
}

import type { SupabaseClient } from "@supabase/supabase-js";
import webPush from "web-push";
import {
  getQuranPushFailureAction,
  getQuranReminderWindow,
  QURAN_REMINDER_TABLE,
  quranSubscriptionSchema,
} from "./quran-reminder";

type Device = { id: string; endpoint: string; p256dh: string; auth: string };
type Vapid = { publicKey: string; privateKey: string; subject: string };
type ReminderWindow = NonNullable<ReturnType<typeof getQuranReminderWindow>>;

function availableOn(date: string) {
  return "last_attempted_on.is.null,last_attempted_on.lt." + date;
}

async function sendToDevice(db: SupabaseClient, device: Device, window: ReminderWindow, vapid: Vapid) {
  const { id, endpoint, p256dh, auth } = device;
  const subscription = quranSubscriptionSchema.safeParse({ endpoint, keys: { p256dh, auth } });
  if (!subscription.success) {
    const { error } = await db.from(QURAN_REMINDER_TABLE).delete().eq("id", id);
    if (error) throw error;
    return false;
  }

  // A single conditional update prevents overlapping cron runs from both sending.
  const { data: claimed, error: claimError } = await db.from(QURAN_REMINDER_TABLE)
    .update({ last_attempted_on: window.date }).eq("id", id)
    .or(availableOn(window.date)).select("id").maybeSingle();
  if (claimError) throw claimError;
  if (!claimed) return false;

  const ttl = Math.floor((window.expiresAt - Date.now()) / 1000);
  if (ttl <= 0) return false;

  try {
    await webPush.sendNotification(subscription.data, JSON.stringify({
      type: "quran-daily-reminder",
      date: window.date,
      expiresAt: window.expiresAt,
    }), {
      vapidDetails: vapid,
      timeout: 6000,
      TTL: ttl,
      topic: "quran-" + window.date,
    });
    return true;
  } catch (error) {
    const status = typeof error === "object" && error && "statusCode" in error &&
      typeof error.statusCode === "number" ? error.statusCode : undefined;
    const action = getQuranPushFailureAction(status);
    const devices = db.from(QURAN_REMINDER_TABLE);

    if (action === "remove") {
      const { error: deleteError } = await devices.delete().eq("id", id);
      if (deleteError) throw deleteError;
      return false;
    }
    if (action === "retry") {
      const { error: releaseError } = await devices.update({ last_attempted_on: null })
        .eq("id", id).eq("last_attempted_on", window.date);
      if (releaseError) throw releaseError;
    }
    // Keep the claim when the push service may have accepted a timed-out request.
    throw new Error("Quran push failed");
  }
}

export async function runQuranReminderScheduler(db: SupabaseClient, vapid: Vapid, window: ReminderWindow) {
  const result = { sent: 0, errors: 0, paused: false };
  const stopAt = Math.min(Date.now() + 48_000, window.expiresAt);
  const batchSize = 20;
  let cursor: string | undefined;

  while (Date.now() < stopAt) {
    let query = db.from(QURAN_REMINDER_TABLE).select("id,endpoint,p256dh,auth")
      .or(availableOn(window.date)).order("id").limit(batchSize);
    if (cursor) query = query.gt("id", cursor);

    const { data, error } = await query.returns<Device[]>();
    if (error) throw error;
    const outcomes = await Promise.allSettled(data.map((device) => sendToDevice(db, device, window, vapid)));
    for (const outcome of outcomes) {
      if (outcome.status === "rejected") result.errors++;
      else if (outcome.value) result.sent++;
    }
    if (data.length < batchSize) return result;

    cursor = data.at(-1)?.id;
  }

  return { ...result, paused: true };
}

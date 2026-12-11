import type { SupabaseClient } from "@supabase/supabase-js";
import webPush from "web-push";
import {
  getQuranPushFailureAction,
  getQuranReminderWindows,
  QURAN_REMINDER_TABLE,
  quranSubscriptionSchema,
} from "./quran-reminder";

type Device = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  first_reminder_minute: number;
  second_reminder_minute: number;
  last_attempted_on: string | null;
  second_last_attempted_on: string | null;
};
type Vapid = { publicKey: string; privateKey: string; subject: string };
type ReminderWindow = ReturnType<typeof getQuranReminderWindows>[number];
type Schedule = Pick<Device, "first_reminder_minute" | "second_reminder_minute" |
  "last_attempted_on" | "second_last_attempted_on">;

const slots = [
  { number: 1, minuteColumn: "first_reminder_minute", claimColumn: "last_attempted_on" },
  { number: 2, minuteColumn: "second_reminder_minute", claimColumn: "second_last_attempted_on" },
] as const;
type Slot = (typeof slots)[number];

async function inspectReminders(db: SupabaseClient, windows: ReminderWindow[]) {
  const result = {
    subscriptionsFound: 0,
    enabledReminders: 0,
    eligibleNow: 0,
    skippedByTime: 0,
    alreadySent: 0,
  };
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    // Read only schedule metadata; endpoints and push keys never enter diagnostics.
    const { data, error } = await db.from(QURAN_REMINDER_TABLE)
      .select("first_reminder_minute,second_reminder_minute,last_attempted_on,second_last_attempted_on")
      .order("id").range(offset, offset + pageSize - 1).returns<Schedule[]>();
    if (error) throw error;
    for (const device of data) {
      result.subscriptionsFound++;
      // A row exists only while the reminder is enabled on that device.
      result.enabledReminders++;
      let due = false;
      for (const slot of slots) {
        const window = windows.find(({ minute }) => minute === device[slot.minuteColumn]);
        if (!window) continue;
        due = true;
        const attempted = device[slot.claimColumn];
        if (attempted && attempted >= window.date) result.alreadySent++;
        else result.eligibleNow++;
      }
      if (!due) result.skippedByTime++;
    }
    if (data.length < pageSize) break;
  }
  return result;
}

async function sendToDevice(db: SupabaseClient, device: Device, slot: Slot, window: ReminderWindow, vapid: Vapid) {
  if (window.expiresAt - Date.now() < 1000) return false;
  const { id, endpoint, p256dh, auth } = device;
  const subscription = quranSubscriptionSchema.safeParse({ endpoint, keys: { p256dh, auth } });
  if (!subscription.success) {
    const { error } = await db.from(QURAN_REMINDER_TABLE).delete().eq("id", id);
    if (error) throw error;
    return false;
  }

  // A single conditional update prevents overlapping cron runs from both sending.
  const previousClaim = device[slot.claimColumn];
  const claim = db.from(QURAN_REMINDER_TABLE).update({ [slot.claimColumn]: window.date })
    .eq("id", id).eq(slot.minuteColumn, window.minute);
  const { data: claimed, error: claimError } = await (previousClaim === null
    ? claim.is(slot.claimColumn, null)
    : claim.eq(slot.claimColumn, previousClaim)).select("id").maybeSingle();
  if (claimError) throw claimError;
  if (!claimed) return false;

  const ttl = Math.floor((window.expiresAt - Date.now()) / 1000);
  if (ttl <= 0) return false;

  try {
    await webPush.sendNotification(subscription.data, JSON.stringify({
      type: "quran-daily-reminder",
      date: window.date,
      slot: slot.number,
      expiresAt: window.expiresAt,
    }), {
      vapidDetails: vapid,
      timeout: 6000,
      TTL: ttl,
      topic: "quran-" + window.date + (slot.number === 2 ? "-2" : ""),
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
      const { error: releaseError } = await devices.update({ [slot.claimColumn]: previousClaim })
        .eq("id", id).eq(slot.claimColumn, window.date);
      if (releaseError) throw releaseError;
    }
    // Keep the claim when the push service may have accepted a timed-out request.
    throw new Error("Quran push failed");
  }
}

async function sendDueSlot(
  db: SupabaseClient,
  vapid: Vapid,
  slot: Slot,
  windows: ReminderWindow[],
  stopAt: number,
) {
  const result = { sent: 0, errors: 0, paused: false };
  const date = windows[0].date;
  const byMinute = new Map(windows.map((window) => [window.minute, window]));
  const batchSize = 20;
  let cursor: string | undefined;

  while (Date.now() < stopAt) {
    let query = db.from(QURAN_REMINDER_TABLE)
      .select(`id,endpoint,p256dh,auth,${slot.minuteColumn},${slot.claimColumn}`)
      .in(slot.minuteColumn, [...byMinute.keys()])
      .or(`${slot.claimColumn}.is.null,${slot.claimColumn}.lt.${date}`)
      .order("id").limit(batchSize);
    if (cursor) query = query.gt("id", cursor);

    const { data, error } = await query.returns<Device[]>();
    if (error) throw error;
    const outcomes = await Promise.allSettled(data.map((device) => {
      const window = byMinute.get(device[slot.minuteColumn]);
      return window ? sendToDevice(db, device, slot, window, vapid) : false;
    }));
    for (const outcome of outcomes) {
      if (outcome.status === "rejected") result.errors++;
      else if (outcome.value) result.sent++;
    }
    if (data.length < batchSize) return result;

    cursor = data.at(-1)?.id;
  }

  return { ...result, paused: true };
}

export async function runQuranReminderScheduler(db: SupabaseClient, vapid: Vapid) {
  const now = Date.now();
  const windows = getQuranReminderWindows(new Date(now));
  const diagnostics = await inspectReminders(db, windows);
  const byDate = new Map<string, ReminderWindow[]>();
  for (const window of windows) {
    const matching = byDate.get(window.date);
    if (matching) matching.push(window);
    else byDate.set(window.date, [window]);
  }
  const outcomes = await Promise.allSettled([...byDate.values()].flatMap((windows) => {
    const stopAt = Math.min(now + 48_000, windows[0].expiresAt);
    return slots.map((slot) => sendDueSlot(db, vapid, slot, windows, stopAt));
  }));

  const result = { sent: 0, errors: 0, paused: false };
  for (const outcome of outcomes) {
    if (outcome.status === "rejected") {
      result.errors++;
      continue;
    }
    result.sent += outcome.value.sent;
    result.errors += outcome.value.errors;
    result.paused ||= outcome.value.paused;
  }
  return { ...diagnostics, ...result };
}

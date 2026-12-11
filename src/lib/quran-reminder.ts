import { z } from "zod";
import { QURAN_REMINDER_INTERVAL } from "./quran-reminder-schedule";

export const QURAN_REMINDER_TABLE = "quran_reminder_devices";
const MINUTE_MS = 60_000;
const WIB_OFFSET_MS = 7 * 60 * MINUTE_MS;
const REMINDER_WINDOW_MS = 15 * MINUTE_MS;

// Only send to known browser push services.
const pushEndpoint = z.string().max(2048).refine((endpoint) => {
  if (!/^[!-~]+$/.test(endpoint)) return false;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash) return false;

    return url.hostname === "fcm.googleapis.com" ||
      url.hostname === "updates.push.services.mozilla.com" ||
      url.hostname === "web.push.apple.com" ||
      url.hostname.endsWith(".push.apple.com") ||
      url.hostname.endsWith(".notify.windows.com");
  } catch {
    return false;
  }
});

export const quranSubscriptionSchema = z.object({
  endpoint: pushEndpoint,
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}=?$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{22}={0,2}$/),
  }),
});

const reminderMinute = z.number().int().min(0).max(1439).multipleOf(QURAN_REMINDER_INTERVAL);

export const quranReminderTimesSchema = z.tuple([reminderMinute, reminderMinute])
  .refine(([first, second]) => first !== second)
  .transform(([first, second]): [number, number] => [Math.min(first, second), Math.max(first, second)]);

export function getQuranReminderWindows(now: Date) {
  const intervalMs = QURAN_REMINDER_INTERVAL * MINUTE_MS;
  const currentTick = Math.floor(now.getTime() / intervalMs) * intervalMs;
  return Array.from({ length: REMINDER_WINDOW_MS / intervalMs }, (_, index) => {
    const scheduledAt = currentTick - index * intervalMs;
    const wib = new Date(scheduledAt + WIB_OFFSET_MS);
    return {
      date: wib.toISOString().slice(0, 10),
      minute: wib.getUTCHours() * 60 + wib.getUTCMinutes(),
      expiresAt: scheduledAt + REMINDER_WINDOW_MS,
    };
  });
}

export function getQuranPushFailureAction(status?: number) {
  if (status === 404 || status === 410) return "remove";
  if (status === 408 || status === 429 || (status !== undefined && status >= 500)) return "retry";
  return "keep";
}

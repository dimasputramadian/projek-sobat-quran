import { z } from "zod";

export const QURAN_REMINDER_TABLE = "quran_reminder_devices";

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

export function getQuranReminderWindow(now: Date) {
  // 09:00 WIB is 02:00 UTC year-round. Retries and queued deliveries expire at 09:15 WIB.
  if (now.getUTCHours() !== 2 || now.getUTCMinutes() >= 15) return null;
  return {
    date: now.toISOString().slice(0, 10),
    expiresAt: Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 2, 15),
  };
}

export function getQuranPushFailureAction(status?: number) {
  if (status === 404 || status === 410) return "remove";
  if (status === 408 || status === 429 || (status !== undefined && status >= 500)) return "retry";
  return "keep";
}

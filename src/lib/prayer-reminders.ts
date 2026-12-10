import { z } from "zod";
import type { PrayerPreference } from "@/types/database";
import type { PrayerScheduleDay } from "@/types/prayer";
import {
  FIVE_PRAYER_FIELDS,
  getDateKey,
  getTimezoneForProvinsi,
  getTomorrowDate,
  parsePrayerTime,
} from "./prayer";

export const HOUR_MS = 60 * 60_000;
// Two five-minute scheduler ticks, including a chance to retry a rejected push.
export const DHUHA_WINDOW_MS = 10 * 60_000;

const copy = {
  subuh: ["Subuh 1 jam lagi", "Yuk mulai bersiap untuk salat Subuh."],
  dzuhur: ["Zuhur 1 jam lagi", "Salat Zuhur akan tiba dalam 1 jam. Jangan lupa bersiap."],
  ashar: ["Asar 1 jam lagi", "Jeda sebentar dari aktivitasmu dan bersiap untuk salat Asar."],
  maghrib: ["Magrib 1 jam lagi", "Salat Magrib akan tiba dalam 1 jam. Yuk mulai bersiap."],
  isya: ["Isya 1 jam lagi", "Salat Isya akan tiba dalam 1 jam. Selesaikan aktivitasmu dan bersiap."],
  dhuha: ["Waktu Dhuha sudah tiba", "Kalau ada kesempatan, yuk luangkan waktu untuk salat Dhuha."],
} as const;

const prayerField = z.enum(["subuh", "dzuhur", "ashar", "maghrib", "isya", "dhuha"]);

export const prayerPushSchema = z.object({
  type: z.literal("prayer-reminder"),
  userId: z.string().uuid(),
  subscriptionId: z.string().uuid(),
  prayer: prayerField,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  at: z.number().int(),
  startsAt: z.number().int(),
  expiresAt: z.number().int(),
  provinsi: z.string().max(100),
  kabkota: z.string().max(100),
  timezone: z.string().max(32),
  interval: z.enum(["1h", "dhuha-start"]),
  title: z.string(),
  body: z.string(),
  key: z.string().max(250),
});

export type PrayerPush = z.infer<typeof prayerPushSchema>;
export type ReminderPreference = Pick<PrayerPreference,
  "user_id" | "provinsi" | "kabkota" | "prayer_reminder_enabled" | "dhuha_reminder_enabled"
>;

export function getReminderDates(now: Date, timezone: string) {
  const today = getDateKey(now, timezone);
  const through = getDateKey(new Date(now.getTime() + HOUR_MS), timezone);
  return today === through ? [today] : [today, getTomorrowDate(today)];
}

export function isReminderEligible(reminder: Pick<PrayerPush, "startsAt" | "expiresAt">, now: number) {
  return reminder.startsAt <= now && now < reminder.expiresAt;
}

export function buildPrayerReminders(
  pref: ReminderPreference,
  subscriptionId: string,
  day: PrayerScheduleDay
): PrayerPush[] {
  const timezone = getTimezoneForProvinsi(pref.provinsi);
  const fields: (keyof typeof copy)[] = pref.prayer_reminder_enabled
    ? FIVE_PRAYER_FIELDS.map(({ field }) => field)
    : [];
  if (pref.dhuha_reminder_enabled) fields.push("dhuha");

  return fields.flatMap((prayer) => {
    const time = day[prayer];
    if (!time) return [];
    const at = parsePrayerTime(day.tanggal_lengkap, time, timezone).getTime();
    if (!Number.isFinite(at) || getDateKey(new Date(at), timezone) !== day.tanggal_lengkap) return [];

    const interval = prayer === "dhuha" ? "dhuha-start" : "1h";
    const [title, body] = copy[prayer];
    return [{
      type: "prayer-reminder",
      userId: pref.user_id,
      subscriptionId,
      prayer,
      date: day.tanggal_lengkap,
      at,
      startsAt: prayer === "dhuha" ? at : at - HOUR_MS,
      expiresAt: prayer === "dhuha" ? at + DHUHA_WINDOW_MS : at,
      provinsi: pref.provinsi,
      kabkota: pref.kabkota,
      timezone,
      interval,
      title,
      body,
      key: [pref.user_id, subscriptionId, prayer, day.tanggal_lengkap, at, interval].join(":"),
    }];
  });
}

export function matchesCurrentPreference(reminder: PrayerPush, pref: ReminderPreference) {
  return reminder.userId === pref.user_id &&
    reminder.provinsi === pref.provinsi &&
    reminder.kabkota === pref.kabkota &&
    reminder.timezone === getTimezoneForProvinsi(pref.provinsi) &&
    (reminder.prayer === "dhuha" ? pref.dhuha_reminder_enabled : pref.prayer_reminder_enabled);
}

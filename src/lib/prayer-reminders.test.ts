import { describe, expect, it } from "vitest";
import { DAILY_PRAYER_FIELDS, getNextPrayerInfo } from "./prayer";
import {
  buildPrayerReminders, getReminderDates, isReminderEligible, matchesCurrentPreference,
} from "./prayer-reminders";
import { prayerScheduleDataSchema } from "./prayer-schedule-schema";
import { isSupportedPushEndpoint } from "./push-subscriptions";

const day = {
  tanggal: 10, tanggal_lengkap: "2026-12-10", hari: "Kamis",
  imsak: "04:10", subuh: "04:20", terbit: "05:50", dhuha: "06:15",
  dzuhur: "12:00", ashar: "15:15", maghrib: "17:55", isya: "19:05",
};

const pref = {
  user_id: "718b3706-995a-40d0-afa2-314dbda8e065",
  provinsi: "DKI Jakarta",
  kabkota: "Kota Jakarta",
  prayer_reminder_enabled: true,
  dhuha_reminder_enabled: false,
};
const device = "c30d7d07-f8cc-438f-8ca8-91718a9a982d";

describe("EQuran prayer schedule", () => {
  const source = {
    provinsi: pref.provinsi, kabkota: pref.kabkota,
    bulan: 12, tahun: 2026, bulan_nama: "Desember",
  };

  it("normalizes all seven times in chronological display order", () => {
    const { jadwal: [schedule] } = prayerScheduleDataSchema.parse({ ...source, jadwal: [day] });
    expect(DAILY_PRAYER_FIELDS.map(({ name, field }) => [name, schedule[field]])).toEqual([
      ["Subuh", "04:20"], ["Syuruq", "05:50"], ["Dhuha", "06:15"], ["Zuhur", "12:00"],
      ["Asar", "15:15"], ["Magrib", "17:55"], ["Isya", "19:05"],
    ]);
    expect(getNextPrayerInfo([schedule], new Date("2026-12-10T05:00:00+07:00"), "Asia/Jakarta")?.name).toBe("Zuhur");
  });

  it("preserves daily times when Syuruq/Dhuha are absent or invalid", () => {
    const { jadwal: [schedule] } = prayerScheduleDataSchema.parse({
      ...source, jadwal: [{ ...day, terbit: undefined, dhuha: "unavailable" }],
    });
    expect(schedule).toMatchObject({ terbit: null, dhuha: null, subuh: day.subuh });
    expect(buildPrayerReminders({ ...pref, dhuha_reminder_enabled: true }, device, schedule))
      .toHaveLength(5);
  });
});

describe("prayer push occurrences", () => {
  const push = (preference = pref, schedule = day, subscription = device) =>
    buildPrayerReminders(preference, subscription, schedule);
  const magrib = push().find(({ prayer }) => prayer === "maghrib")!;

  it("generates H-1 reminders for the five obligatory prayers only", () => {
    expect(push().map(({ prayer, interval }) => [prayer, interval])).toEqual(
      ["subuh", "dzuhur", "ashar", "maghrib", "isya"].map((prayer) => [prayer, "1h"])
    );
    expect(push({ ...pref, prayer_reminder_enabled: false })).toEqual([]);
  });

  it.each([
    ["16:50", false], ["16:54", false], ["16:55", true], ["16:57", true],
    ["17:30", true], ["17:54", true], ["17:55", false], ["18:00", false],
  ])("checks " + "%s against the unexpired Magrib retry window", (time, eligible) => {
    expect(isReminderEligible(magrib, Date.parse("2026-12-10T" + time + ":00+07:00"))).toBe(eligible);
  });

  it.each([
    ["DKI Jakarta", "Asia/Jakarta", "10:55"],
    ["Bali", "Asia/Makassar", "09:55"],
    ["Papua Barat", "Asia/Jayapura", "08:55"],
  ])("converts %s to the local prayer instant", (provinsi, timezone, utc) => {
    const occurrence = push({ ...pref, provinsi }).find(({ prayer }) => prayer === "maghrib")!;
    expect(occurrence.timezone).toBe(timezone);
    expect(new Date(occurrence.at).toISOString()).toBe("2026-12-10T" + utc + ":00.000Z");
  });

  it("includes tomorrow only when the reminder window crosses local midnight", () => {
    expect(getReminderDates(new Date("2026-12-31T23:00:00+09:00"), "Asia/Jayapura"))
      .toEqual(["2026-12-31", "2027-01-01"]);
    expect(getReminderDates(new Date("2026-12-31T23:00:00+09:00"), "Asia/Jakarta"))
      .toEqual(["2026-12-31"]);
  });

  it("deduplicates the same device occurrence and distinguishes subsequent dates, times and devices", () => {
    expect(push().find(({ prayer }) => prayer === "maghrib")?.key).toBe(magrib.key);
    expect(push(pref, { ...day, tanggal_lengkap: "2026-12-11" })[3].key).not.toBe(magrib.key);
    expect(push(pref, { ...day, maghrib: "18:03" })[3].key).not.toBe(magrib.key);
    expect(push(pref, day, "other-device")[3].key).not.toBe(magrib.key);
    expect(push({ ...pref, provinsi: "Bali" })[3].key).not.toBe(magrib.key);
    expect(matchesCurrentPreference(magrib, { ...pref, provinsi: "Bali" })).toBe(false);
    expect(matchesCurrentPreference(magrib, { ...pref, kabkota: "Kota Jakarta Selatan" })).toBe(false);
    expect(matchesCurrentPreference(magrib, { ...pref, prayer_reminder_enabled: false })).toBe(false);
  });

  it("makes Dhuha opt-in and eligible for ten minutes from the source time", () => {
    const enabled = { ...pref, prayer_reminder_enabled: false, dhuha_reminder_enabled: true };
    const [dhuha] = push(enabled);
    expect(dhuha).toMatchObject({ prayer: "dhuha", interval: "dhuha-start" });
    expect(isReminderEligible(dhuha, dhuha.at - 1)).toBe(false);
    expect(isReminderEligible(dhuha, dhuha.at)).toBe(true);
    expect(isReminderEligible(dhuha, dhuha.at + 599_999)).toBe(true);
    expect(isReminderEligible(dhuha, dhuha.at + 600_000)).toBe(false);
    expect(push(enabled, { ...day, tanggal_lengkap: "2026-12-11" })[0].key).not.toBe(dhuha.key);
    expect(matchesCurrentPreference(dhuha, { ...enabled, kabkota: "Kota Jakarta Utara" })).toBe(false);
  });

  it("only accepts HTTPS endpoints from supported push services", () => {
    expect(isSupportedPushEndpoint("https://fcm.googleapis.com/fcm/send/some-id")).toBe(true);
    expect(isSupportedPushEndpoint("https://web.push.apple.com/a")).toBe(true);
    expect(isSupportedPushEndpoint("https://fcm.googleapis.com.evil.test/a")).toBe(false);
    expect(isSupportedPushEndpoint("https://fcm.googleapis.com@127.0.0.1/a")).toBe(false);
  });
});

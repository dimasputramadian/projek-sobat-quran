import { describe, expect, it } from "vitest";
import {
  DEFAULT_REMINDER_MINUTES,
  findDaySchedule,
  formatCountdown,
  getDateKey,
  getFivePrayersFromDay,
  getNextPrayerInfo,
  getTimezoneForProvinsi,
  getTomorrowDate,
  parsePrayerTime,
} from "./prayer";
import type { PrayerScheduleDay } from "@/types/prayer";

const day = (overrides: Partial<PrayerScheduleDay>): PrayerScheduleDay => ({
  tanggal: 1,
  tanggal_lengkap: "2026-12-01",
  hari: "Selasa",
  imsak: "04:30",
  subuh: "04:45",
  terbit: "06:00",
  dhuha: "07:30",
  dzuhur: "12:00",
  ashar: "15:15",
  maghrib: "18:00",
  isya: "19:15",
  ...overrides,
});

describe("getTimezoneForProvinsi", () => {
  it("WIB untuk Jawa/Sumatra", () => {
    expect(getTimezoneForProvinsi("DKI Jakarta")).toBe("Asia/Jakarta");
    expect(getTimezoneForProvinsi("Jawa Barat")).toBe("Asia/Jakarta");
  });
  it("WITA untuk Bali/Nusa Tenggara/Sulawesi/Kalimantan timur-utara-selatan", () => {
    expect(getTimezoneForProvinsi("Bali")).toBe("Asia/Makassar");
    expect(getTimezoneForProvinsi("Nusa Tenggara Barat")).toBe("Asia/Makassar");
    expect(getTimezoneForProvinsi("Sulawesi Selatan")).toBe("Asia/Makassar");
    expect(getTimezoneForProvinsi("Kalimantan Timur")).toBe("Asia/Makassar");
    expect(getTimezoneForProvinsi("Kalimantan Utara")).toBe("Asia/Makassar");
    expect(getTimezoneForProvinsi("Kalimantan Selatan")).toBe("Asia/Makassar");
  });
  it("WIB untuk Kalimantan Barat/Tengah", () => {
    expect(getTimezoneForProvinsi("Kalimantan Barat")).toBe("Asia/Jakarta");
    expect(getTimezoneForProvinsi("Kalimantan Tengah")).toBe("Asia/Jakarta");
  });
  it("WIT untuk Papua/Maluku", () => {
    expect(getTimezoneForProvinsi("Papua")).toBe("Asia/Jayapura");
    expect(getTimezoneForProvinsi("Papua Barat")).toBe("Asia/Jayapura");
    expect(getTimezoneForProvinsi("Maluku")).toBe("Asia/Jayapura");
    expect(getTimezoneForProvinsi("Maluku Utara")).toBe("Asia/Jayapura");
  });
});

describe("zona waktu & tanggal", () => {
  it("getDateKey mengikuti zona waktu", () => {
    // 2026-12-01T18:30Z = 2026-12-02 01:30 WIB (+7) tapi masih 2026-12-01 di UTC.
    const d = new Date("2026-12-01T18:30:00Z");
    expect(getDateKey(d, "Asia/Jakarta")).toBe("2026-12-02");
    expect(getDateKey(d, "UTC")).toBe("2026-12-01");
  });

  it("getTomorrowDate berpindah bulan/tahun dengan benar", () => {
    expect(getTomorrowDate("2026-12-31")).toBe("2027-01-01");
    expect(getTomorrowDate("2026-02-28")).toBe("2026-03-01");
    expect(getTomorrowDate("2024-02-28")).toBe("2024-02-29"); // kabisat
  });

  it("parsePrayerTime menghasilkan instant yang benar untuk WIB", () => {
    // 04:45 WIB (+7) = 2026-11-30T21:45Z
    const t = parsePrayerTime("2026-12-01", "04:45", "Asia/Jakarta");
    expect(t.toISOString()).toBe("2026-11-30T21:45:00.000Z");
  });

  it("parsePrayerTime WITA +8", () => {
    const t = parsePrayerTime("2026-12-01", "12:00", "Asia/Makassar");
    expect(t.toISOString()).toBe("2026-12-01T04:00:00.000Z");
  });

  it("parsePrayerTime menolak HH:mm tidak valid", () => {
    expect(Number.isNaN(parsePrayerTime("2026-12-01", "25:00", "Asia/Jakarta").getTime())).toBe(true);
    expect(Number.isNaN(parsePrayerTime("2026-12-01", "nope", "Asia/Jakarta").getTime())).toBe(true);
  });
});

describe("findDaySchedule", () => {
  const jadwal = [day({ tanggal_lengkap: "2026-12-01" }), day({ tanggal: 2, tanggal_lengkap: "2026-12-02" })];
  it("cocokkan tanggal lengkap, tidak fallback hari lain", () => {
    expect(findDaySchedule(jadwal, new Date("2026-12-02T05:00:00Z"), "Asia/Jakarta")?.tanggal_lengkap).toBe("2026-12-02");
    expect(findDaySchedule(jadwal, new Date("2026-12-09T05:00:00Z"), "Asia/Jakarta")).toBeNull();
  });
});

describe("getFivePrayersFromDay", () => {
  it("lima waktu salat wajib", () => {
    const items = getFivePrayersFromDay(day({}));
    expect(items.map((i) => i.name)).toEqual(["Subuh", "Dzuhur", "Ashar", "Maghrib", "Isya"]);
    expect(items[0].time).toBe("04:45");
  });
});

describe("getNextPrayerInfo", () => {
  const jadwal = [
    day({ tanggal: 1, tanggal_lengkap: "2026-12-01" }),
    day({ tanggal: 2, tanggal_lengkap: "2026-12-02", subuh: "04:45" }),
  ];
  const tz = "Asia/Jakarta";

  it("memilih salat terdekat yang belum lewat", () => {
    // 2026-12-01 11:02 WIB -> Dzuhur 12:00 WIB berikutnya
    const now = new Date("2026-12-01T04:02:00Z"); // 11:02 WIB
    const next = getNextPrayerInfo(jadwal, now, tz);
    expect(next?.name).toBe("Dzuhur");
    expect(next?.time).toBe("12:00");
    expect(next?.remainingSeconds).toBeGreaterThan(0);
  });

  it("setelah Isya -> Subuh besok (isTomorrow)", () => {
    const now = new Date("2026-12-01T13:00:00Z"); // 20:00 WIB, setelah Isya 19:15
    const next = getNextPrayerInfo(jadwal, now, tz);
    expect(next?.name).toBe("Subuh");
    expect(next?.isTomorrow).toBe(true);
  });

  it("sebelum Subuh -> Subuh hari ini", () => {
    const now = new Date("2026-11-30T20:00:00Z"); // 2026-12-01 03:00 WIB
    const next = getNextPrayerInfo(jadwal, now, tz);
    expect(next?.name).toBe("Subuh");
    expect(next?.isTomorrow).toBe(false);
  });

  it("null kalau tak ada jadwal hari ini", () => {
    expect(getNextPrayerInfo([], new Date(), tz)).toBeNull();
  });

  it("isWithinReminder default 60 menit", () => {
    expect(DEFAULT_REMINDER_MINUTES).toBe(60);
    // 30 menit sebelum Dzuhur
    const now = new Date("2026-12-01T04:30:00Z"); // 11:30 WIB
    const next = getNextPrayerInfo(jadwal, now, tz);
    expect(next?.name).toBe("Dzuhur");
    expect(next?.isWithinReminder).toBe(true);
  });
});

describe("formatCountdown", () => {
  it("HH:mm:ss", () => {
    expect(formatCountdown(0)).toBe("00:00:00");
    expect(formatCountdown(61)).toBe("00:01:01");
    expect(formatCountdown(3600)).toBe("01:00:00");
    expect(formatCountdown(-5)).toBe("00:00:00");
    expect(formatCountdown(NaN)).toBe("00:00:00");
  });
});

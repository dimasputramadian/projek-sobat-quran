import { describe, expect, it } from "vitest";
import { DAILY_PRAYER_FIELDS, getNextPrayerInfo } from "./prayer";
import { prayerScheduleDataSchema } from "./prayer-schedule-schema";

const day = {
  tanggal: 10, tanggal_lengkap: "2026-12-10", hari: "Kamis",
  imsak: "04:10", subuh: "04:20", terbit: "05:50", dhuha: "06:15",
  dzuhur: "12:00", ashar: "15:15", maghrib: "17:55", isya: "19:05",
};

describe("EQuran prayer schedule", () => {
  const source = {
    provinsi: "DKI Jakarta", kabkota: "Kota Jakarta",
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
  });
});

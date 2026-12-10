import { z } from "zod";
import { PRAYER_TIME_PATTERN } from "./prayer";

const optionalTime = z.unknown().transform((value) =>
  typeof value === "string" && PRAYER_TIME_PATTERN.test(value) ? value : null
);

export const prayerScheduleDataSchema = z.object({
  provinsi: z.string(),
  kabkota: z.string(),
  bulan: z.number().int(),
  tahun: z.number().int(),
  bulan_nama: z.string(),
  jadwal: z.array(z.object({
    tanggal: z.number().int(),
    tanggal_lengkap: z.string(),
    hari: z.string(),
    imsak: z.string(),
    subuh: z.string(),
    terbit: optionalTime,
    dhuha: optionalTime,
    dzuhur: z.string(),
    ashar: z.string(),
    maghrib: z.string(),
    isya: z.string(),
  })),
});

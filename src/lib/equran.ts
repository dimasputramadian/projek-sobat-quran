import { z } from "zod";
import { cacheLife } from "next/cache";
import type { SurahDetail, SurahSummary, SurahTafsir } from "@/types/quran";
import { prayerScheduleDataSchema } from "@/lib/prayer-schedule-schema";
import type { PrayerScheduleData } from "@/types/prayer";

const BASE_URL = "https://equran.id/api/v2";

const audioMapSchema = z.record(z.string(), z.string());

const surahSummarySchema = z.object({
  nomor: z.number().int().min(1).max(114),
  nama: z.string(),
  namaLatin: z.string(),
  jumlahAyat: z.number().int().positive(),
  tempatTurun: z.string(),
  arti: z.string(),
  deskripsi: z.string(),
  audioFull: audioMapSchema.default({}),
});

const ayahSchema = z.object({
  nomorAyat: z.number().int().positive(),
  teksArab: z.string(),
  teksLatin: z.string(),
  teksIndonesia: z.string(),
  audio: audioMapSchema.default({}),
});

const surahRelationSchema = z.union([
  z.literal(false),
  z.object({
    nomor: z.number().int(),
    nama: z.string(),
    namaLatin: z.string(),
    jumlahAyat: z.number().int(),
  }),
]);

const surahDetailSchema = surahSummarySchema.extend({
  ayat: z.array(ayahSchema),
  suratSelanjutnya: surahRelationSchema,
  suratSebelumnya: surahRelationSchema,
});

const surahTafsirSchema = z.object({
  nomor: z.number().int().min(1).max(114),
  nama: z.string(),
  namaLatin: z.string(),
  jumlahAyat: z.number().int(),
  tempatTurun: z.string(),
  arti: z.string(),
  deskripsi: z.string(),
  tafsir: z.array(
    z.object({
      ayat: z.number().int(),
      teks: z.string(),
    })
  ),
});

async function fetchEquranJson<T>(
  path: string,
  init: RequestInit & { next?: { revalidate?: number } },
  dataSchema: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    throw new Error(`EQuran.id API error (${res.status}) pada ${path}`);
  }

  const json = (await res.json()) as { code?: number; message?: string; data?: unknown };
  if (json.code && json.code !== 200) {
    throw new Error(json.message || "Respon EQuran.id tidak berhasil");
  }

  const parsed = dataSchema.safeParse(json.data);
  if (!parsed.success) {
    throw new Error("Format data EQuran.id tidak sesuai ekspektasi");
  }

  return parsed.data;
}

// 'use cache': cache hasil di server. Qur'an statis -> hampir tak berubah.
// Kunci cache = argumen (nomor) + build. cacheLife mengatur freshness.
export async function getAllSurahs(): Promise<SurahSummary[]> {
  "use cache";
  cacheLife("days");
  return fetchEquranJson(
    "/surat",
    {},
    z.array(surahSummarySchema)
  ) as Promise<SurahSummary[]>;
}

export async function getSurahDetail(nomor: number): Promise<SurahDetail> {
  "use cache";
  cacheLife("days");
  if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) {
    throw new Error("Nomor surah harus antara 1 sampai 114");
  }
  return fetchEquranJson(
    `/surat/${nomor}`,
    {},
    surahDetailSchema
  ) as Promise<SurahDetail>;
}

export async function getSurahTafsir(nomor: number): Promise<SurahTafsir> {
  "use cache";
  cacheLife("days");
  if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) {
    throw new Error("Nomor surah harus antara 1 sampai 114");
  }
  return fetchEquranJson(
    `/tafsir/${nomor}`,
    {},
    surahTafsirSchema
  ) as Promise<SurahTafsir>;
}

export async function getPrayerProvinces(): Promise<string[]> {
  "use cache";
  cacheLife("days");
  return fetchEquranJson("/shalat/provinsi", {}, z.array(z.string()));
}

export async function getPrayerKabkota(provinsi: string): Promise<string[]> {
  "use cache";
  cacheLife("days");
  const query = new URLSearchParams({ provinsi });
  return fetchEquranJson("/shalat/kabkota?" + query, {}, z.array(z.string()));
}

type ScheduleRequest = {
  provinsi: string;
  kabkota: string;
  bulan: number;
  tahun: number;
};

export async function fetchCurrentPrayerSchedule(params: ScheduleRequest): Promise<PrayerScheduleData> {
  const query = new URLSearchParams({
    provinsi: params.provinsi,
    kabkota: params.kabkota,
    bulan: String(params.bulan),
    tahun: String(params.tahun),
  });
  const data = await fetchEquranJson<PrayerScheduleData>("/shalat?" + query, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }, prayerScheduleDataSchema);
  if (data.provinsi.toLowerCase() !== params.provinsi.toLowerCase() ||
      data.kabkota.toLowerCase() !== params.kabkota.toLowerCase() ||
      data.bulan !== params.bulan || data.tahun !== params.tahun) {
    throw new Error("Lokasi atau periode jadwal EQuran.id tidak sesuai.");
  }
  return data;
}

export async function getPrayerSchedule(params: ScheduleRequest): Promise<PrayerScheduleData> {
  "use cache";
  cacheLife("hours");
  return fetchCurrentPrayerSchedule(params);
}

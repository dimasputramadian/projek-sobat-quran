export type PrayerName = "Subuh" | "Zuhur" | "Asar" | "Magrib" | "Isya";

export interface PrayerScheduleDay {
  tanggal: number;
  tanggal_lengkap: string;
  hari: string;
  imsak: string;
  subuh: string;
  terbit: string | null;
  dhuha: string | null;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
}

export interface PrayerScheduleData {
  provinsi: string;
  kabkota: string;
  bulan: number;
  tahun: number;
  bulan_nama: string;
  jadwal: PrayerScheduleDay[];
}

export interface PrayerTimeItem {
  name: PrayerName;
  time: string; // HH:mm
}

export interface NextPrayerInfo {
  name: PrayerName;
  time: string;
  targetDate: Date;
  remainingSeconds: number;
  isTomorrow: boolean;
  isWithinReminder: boolean;
}

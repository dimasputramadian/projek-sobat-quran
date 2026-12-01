export interface Reflection {
  text: string;
  source: string;
}

export const REFLECTIONS: readonly Reflection[] = [
  {
    text: "Satu huruf dari Al-Qur'an bernilai sepuluh kebaikan. Bukan satu ayat atau satu halaman, satu huruf saja sudah berlipat ganda pahalanya.",
    source: "HR. Tirmidzi",
  },
  {
    text: "Bacalah Al-Qur'an, karena ia akan datang pada hari kiamat sebagai pemberi syafaat dan pembela bagi pembacanya.",
    source: "HR. Muslim",
  },
  {
    text: "Sebaik-baik manusia bukanlah yang terkaya atau terpintar, melainkan mereka yang mau belajar dan mengajarkan Al-Qur'an.",
    source: "HR. Bukhari",
  },
  {
    text: "Orang yang mahir membaca Al-Qur'an akan ditempatkan bersama para malaikat yang mulia lagi taat.",
    source: "HR. Bukhari & Muslim",
  },
  {
    text: "Jangan malu jika bacaanmu masih terbata-bata. Justru rasa sulit dan perjuanganmu dalam membacanya diganjar dua pahala.",
    source: "HR. Bukhari & Muslim",
  },
  {
    text: "Hafalan Al-Qur'anmu bukan hanya menyelamatkan diri sendiri, tetapi juga memakaikan mahkota cahaya untuk kedua orang tuamu di akhirat.",
    source: "HR. Abu Dawud",
  },
  {
    text: "Setiap ayat yang kamu baca dan hafal hari ini akan menjadi tangga yang mengangkat derajatmu di surga nanti.",
    source: "HR. Abu Dawud & Tirmidzi",
  },
  {
    text: "Rumah yang dibacakan Al-Qur'an akan terasa lapang bagi penghuninya, didatangi malaikat, dan dijauhi setan.",
    source: "Riwayat Sahih",
  },
  {
    text: "Tidak ada iri yang dibolehkan kecuali kepada orang yang diberi pemahaman Al-Qur'an lalu ia mengamalkan dan membacanya siang dan malam.",
    source: "HR. Bukhari & Muslim",
  },
  {
    text: "Al-Qur'an adalah cahaya dari Allah. Semakin dekat kamu dengannya, semakin terang pula arah hidupmu di dunia dan akhirat.",
    source: "QS. Al-Ma'idah 5:15",
  },
];

export function getRandomReflection(): Reflection {
  return REFLECTIONS[Math.floor(Math.random() * REFLECTIONS.length)];
}
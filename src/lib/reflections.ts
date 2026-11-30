export interface Reflection {
  text: string;
  source: string;
}

export const REFLECTIONS: readonly Reflection[] = [
  {
    text: "Saat kesulitan terasa berat, ingatlah bahwa bersamanya ada kemudahan.",
    source: "QS. Al-Insyirah 94:6",
  },
  {
    text: "Ingatlah Allah di sela kesibukanmu, dan syukuri nikmat yang kamu terima.",
    source: "QS. Al-Baqarah 2:152",
  },
  {
    text: "Saat belajar, sisipkan doa agar Allah menambah ilmumu.",
    source: "QS. Taha 20:114",
  },
  {
    text: "Perlakukan anak yatim dengan lembut dan jaga martabatnya.",
    source: "QS. Ad-Duha 93:9",
  },
  {
    text: "Saat seseorang meminta bantuan, jaga tutur katamu kepadanya.",
    source: "QS. Ad-Duha 93:10",
  },
  {
    text: "Jaga kejujuran dalam hal sederhana, termasuk saat menimbang dan menakar.",
    source: "QS. Al-Isra 17:35",
  },
  {
    text: "Jaga prasangkamu dan tahan diri dari membicarakan keburukan orang lain.",
    source: "QS. Al-Hujurat 49:12",
  },
  {
    text: "Ajaklah seorang teman untuk mengerjakan kebaikan bersama.",
    source: "QS. Al-Ma’idah 5:2",
  },
  {
    text: "Pilih kata-kata yang penuh hormat saat berbicara kepada orang tuamu.",
    source: "QS. Al-Isra 17:23",
  },
  {
    text: "Saat amarah muncul, tahanlah dirimu dan berilah ruang untuk memaafkan.",
    source: "QS. Ali Imran 3:134",
  },
  {
    text: "Sebelum memulai sesuatu, tanyakan pada dirimu apa niat di baliknya.",
    source: "HR. Bukhari 1",
  },
  {
    text: "Sebelum bicara, pilihlah kata yang baik. Ada kalanya diam lebih tepat.",
    source: "HR. Bukhari 6018",
  },
  {
    text: "Inginkan untuk saudaramu kebaikan yang kamu inginkan untuk dirimu sendiri.",
    source: "HR. Bukhari 13",
  },
  {
    text: "Kekuatanmu terlihat saat kamu mampu mengendalikan diri ketika marah.",
    source: "HR. Bukhari 6114",
  },
  {
    text: "Pilih satu amal kecil yang sanggup kamu jaga setiap hari. Allah mencintai amal yang dilakukan terus-menerus.",
    source: "HR. Bukhari 6464",
  },
  {
    text: "Setiap kebaikan yang kamu lakukan bernilai sedekah.",
    source: "HR. Bukhari 6021",
  },
  {
    text: "Menyingkirkan sesuatu yang membahayakan orang di jalan pun bernilai sedekah.",
    source: "HR. Muslim 1009",
  },
  {
    text: "Pilihlah kelembutan dalam urusanmu. Allah mencintai kelembutan.",
    source: "HR. Muslim 2593",
  },
  {
    text: "Permudah urusan orang lain dan sampaikan kabar yang membesarkan hati.",
    source: "HR. Bukhari 69",
  },
  {
    text: "Saat memberi nasihat, mulailah dengan ketulusan dan keinginan untuk membawa kebaikan.",
    source: "HR. Muslim 55a",
  },
];

export function getRandomReflection(): Reflection {
  return REFLECTIONS[Math.floor(Math.random() * REFLECTIONS.length)];
}

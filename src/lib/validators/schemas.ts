import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(80, "Nama maksimal 80 karakter"),
  email: z.string().trim().email("Format email tidak valid"),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(72, "Password maksimal 72 karakter"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password minimal 8 karakter")
      .max(72, "Password maksimal 72 karakter"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok",
    path: ["confirmPassword"],
  });

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(80, "Nama maksimal 80 karakter"),
  // username opsional: `undefined`, `null`, atau `""` = kosong; kalau diisi
  // harus 3-24 karakter (huruf, angka, _).
  username: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_]{3,24}$/, "Username 3-24 karakter (huruf, angka, _)")
    .optional()
    .or(z.literal(""))
    .nullable(),
  avatar_id: z.string().regex(/^avatar-[1-6]$/, "Avatar tidak valid"),
});

export const bookmarkSchema = z.object({
  surah_number: z.number().int().min(1).max(114),
  surah_name: z.string().trim().min(1).max(100),
  ayah_number: z.number().int().min(1).max(286),
  ayah_text: z.string().max(1000).optional(),
});

export const readingProgressSchema = z.object({
  surah_number: z.number().int().min(1).max(114),
  surah_name: z.string().trim().min(1).max(100),
  ayah_number: z.number().int().min(1).max(286),
});

export const prayerPreferenceSchema = z.object({
  provinsi: z.string().trim().min(2).max(100),
  kabkota: z.string().trim().min(2).max(100),
  reminder_minutes: z.number().int().min(5).max(180),
});

import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrayerSchedule } from "@/lib/equran";

const bodySchema = z.object({
  provinsi: z.string().trim().min(2),
  kabkota: z.string().trim().min(2),
  bulan: z.number().int().min(1).max(12),
  tahun: z.number().int().min(2020).max(2100),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter jadwal salat tidak valid" },
      { status: 400 }
    );
  }

  try {
    const data = await getPrayerSchedule(parsed.data);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengambil jadwal salat dari EQuran.id",
      },
      { status: 502 }
    );
  }
}

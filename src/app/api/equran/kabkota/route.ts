import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrayerKabkota } from "@/lib/equran";

const bodySchema = z.object({
  provinsi: z.string().trim().min(2),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Nama provinsi tidak valid" },
      { status: 400 }
    );
  }

  try {
    const data = await getPrayerKabkota(parsed.data.provinsi);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar kabupaten/kota",
      },
      { status: 502 }
    );
  }
}

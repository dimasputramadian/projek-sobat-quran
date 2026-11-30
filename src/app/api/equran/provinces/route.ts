import { NextResponse } from "next/server";
import { getPrayerProvinces } from "@/lib/equran";

export async function GET() {
  try {
    const data = await getPrayerProvinces();
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar provinsi dari EQuran.id",
      },
      { status: 502 }
    );
  }
}

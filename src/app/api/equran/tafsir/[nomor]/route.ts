import { NextResponse } from "next/server";
import { getSurahTafsir } from "@/lib/equran";

export async function GET(
  _request: Request,
  context: { params: Promise<{ nomor: string }> }
) {
  const { nomor } = await context.params;
  const num = Number(nomor);
  if (!Number.isInteger(num) || num < 1 || num > 114) {
    return NextResponse.json(
      { error: "Nomor surah harus antara 1 sampai 114" },
      { status: 400 }
    );
  }

  try {
    const data = await getSurahTafsir(num);
    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengambil tafsir dari EQuran.id",
      },
      { status: 502 }
    );
  }
}

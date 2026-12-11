import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prayerPreferenceSchema } from "@/lib/validators/schemas";

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("prayer_preferences")
    .select("provinsi,kabkota")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = prayerPreferenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Preferensi salat tidak valid",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("prayer_preferences")
    .upsert(
      {
        user_id: user.id,
        provinsi: parsed.data.provinsi,
        kabkota: parsed.data.kabkota,
      },
      { onConflict: "user_id" }
    )
    .select("provinsi,kabkota")
    .single();

  if (error) {
    console.error("Failed to save prayer preference", { code: error.code });
    return NextResponse.json(
      {
        error: error.code === "42501"
          ? "Server belum punya izin untuk menyimpan lokasi jadwal salat."
          : "Gagal menyimpan lokasi jadwal salat. Coba lagi.",
        code: error.code,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ data });
}

import { z } from "zod";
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
    .select("*")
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
        reminder_minutes: parsed.data.reminder_minutes,
      },
      { onConflict: "user_id" }
    )
    .select()
    .single();

  if (error) {
    console.error("Failed to save prayer preference", { code: error.code });
    return NextResponse.json(
      {
        error: error.code === "42501"
          ? "Server belum punya izin untuk menyimpan lokasi pengingat."
          : "Gagal menyimpan lokasi pengingat. Coba lagi.",
        code: error.code,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ data });
}

const reminderSettings = z.object({
  prayer_reminder_enabled: z.boolean().optional(),
  dhuha_reminder_enabled: z.boolean().optional(),
}).strict();

export async function PATCH(request: Request) {
  const supabase = await createClient();
  if (!supabase) return new Response(null, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });

  const parsed = reminderSettings.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !Object.keys(parsed.data).length) {
    return new Response(null, { status: 400 });
  }
  const { data, error } = await supabase.from("prayer_preferences")
    .update(parsed.data).eq("user_id", user.id).select("user_id").maybeSingle();
  return new Response(null, { status: error ? 503 : data ? 204 : 409 });
}

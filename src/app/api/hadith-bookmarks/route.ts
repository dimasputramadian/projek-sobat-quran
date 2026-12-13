import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getHadith } from "@/lib/hadith/api";

export async function POST(request: Request) {
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) return NextResponse.json({ error: "Masuk terlebih dahulu." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const id = body?.id, slug = body?.slug;
  if (!Number.isInteger(id) || id < 1 || typeof slug !== "string" || !/^[a-z0-9-]{1,200}$/.test(slug))
    return NextResponse.json({ error: "Hadist tidak valid." }, { status: 400 });
  const hadith = await getHadith(slug).catch(() => null);
  if (!hadith || hadith.id !== id) return NextResponse.json({ error: "Hadist tidak ditemukan." }, { status: 404 });
  const { error } = await supabase.from("hadith_bookmarks").upsert({ user_id: user.id, provider: "hadithshare", hadith_id: id, hadith_slug: slug }, { onConflict: "user_id,provider,hadith_id" });
  return error ? NextResponse.json({ error: "Gagal menyimpan hadist." }, { status: 500 }) : NextResponse.json({ success: true }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) return NextResponse.json({ error: "Masuk terlebih dahulu." }, { status: 401 });
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Hadist tidak valid." }, { status: 400 });
  const { error } = await supabase.from("hadith_bookmarks").delete().eq("user_id", user.id).eq("provider", "hadithshare").eq("hadith_id", id);
  return error ? NextResponse.json({ error: "Gagal menghapus hadist." }, { status: 500 }) : NextResponse.json({ success: true });
}

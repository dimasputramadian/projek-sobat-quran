import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getQuizLockStatus } from "@/lib/academy-server";
import { z } from "zod";

const completeLessonSchema = z.object({
  lessonId: z.string(),
  // NOTE: no XP/streak/role/user_id accepted from client; server enforces.
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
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
  const parsed = completeLessonSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Input tidak valid", details: parsed.error.format() },
      { status: 400 }
    );
  }

  const { lessonId } = parsed.data;
  const routeParams = await params;
  const lessonIdParam = routeParams.lessonId || lessonId;

  // Server-enforced: published + unlocked + transactional + idempotent.
  // No client writes to progress/XP/streak/unlock tables.
  const { data, error } = await supabase.rpc("complete_lesson", {
    p_lesson_id: lessonIdParam,
  });

  if (error) {
    const msg = error.message || "";
    if (error.code === "42501" || msg.includes("level locked") || msg.includes("forbidden")) {
      return NextResponse.json({ error: "Level terkunci" }, { status: 403 });
    }
    if (error.code === "P0002" || msg.includes("not found") || msg.includes("not published")) {
      return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
    }
    if (msg.includes("not authenticated")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menyelesaikan materi" }, { status: 500 });
  }

  const result = (data ?? {}) as {
    success?: boolean;
    alreadyCompleted?: boolean;
    completedAt?: string | null;
    xpAwarded?: number;
    levelCompleted?: boolean;
  };

  // Additive metadata for celebration + quiz lock (server-computed; no dummy).
  let allRequiredComplete = false;
  let requiredTotal = 0;
  let requiredCompleted = 0;
  let levelId: string | null = null;
  let levelPosition: number | null = null;
  let levelTitle: string | null = null;
  let lessonPosition: number | null = null;

  const { data: lessonRow } = await supabase
    .from("academy_lessons")
    .select("id, position, level_id")
    .eq("id", lessonIdParam)
    .maybeSingle();

  if (lessonRow) {
    levelId = lessonRow.level_id;
    lessonPosition = lessonRow.position;

    const [lock, levelRow] = await Promise.all([
      getQuizLockStatus(supabase, user.id, lessonRow.level_id),
      supabase
        .from("academy_levels")
        .select("id, position, title")
        .eq("id", lessonRow.level_id)
        .maybeSingle(),
    ]);

    allRequiredComplete = lock.allRequiredComplete;
    requiredTotal = lock.requiredTotal;
    requiredCompleted = lock.requiredCompleted;

    const level = levelRow.data;
    if (level) {
      levelPosition = level.position;
      levelTitle = level.title;
    }
  }

  return NextResponse.json({
    success: true,
    alreadyCompleted: result.alreadyCompleted ?? false,
    completedAt: result.completedAt ?? null,
    xpAwarded: result.xpAwarded ?? 0,
    levelCompleted: result.levelCompleted ?? false,
    // quiz lock + celebration fields (additive)
    allRequiredComplete,
    quizUnlocked: allRequiredComplete,
    requiredTotal,
    requiredCompleted,
    lessonPosition,
    levelId,
    levelPosition,
    levelTitle,
  });
}

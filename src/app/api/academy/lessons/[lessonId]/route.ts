import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isLevelUnlocked } from "@/lib/academy-server";

export async function GET(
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

  const { lessonId } = await params;

  // Get lesson details
  const { data: lesson, error: lessonError } = await supabase
    .from("academy_lessons")
    .select(`
      *,
      academy_levels!inner (title, description, position, status)
    `)
    .eq("id", lessonId)
    .single();

  if (lessonError) {
    return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
  }

  // `published` controls visibility; it does NOT mean lessons are open.
  // Only published lessons in a published level can render.
  const levelStatus = lesson.academy_levels?.status;
  if (lesson.status !== "published" || levelStatus !== "published") {
    return NextResponse.json(
      { error: "Materi tidak terpublikasi" },
      { status: 404 }
    );
  }

  // `unlocked` controls access. ONE shared backend source of truth:
  // same `academy_level_unlocked(user, level_id)` used by complete_lesson + quiz.
  // Published-but-locked levels stay visible in /academy, but locked lesson
  // content is NOT returned (403) — including for direct URLs. Same user id +
  // same `lesson.level_id` passed as POST complete_lesson; backend 403 kept.
  const levelUnlocked = await isLevelUnlocked(supabase, user.id, lesson.level_id);
  if (!levelUnlocked) {
    return NextResponse.json(
      { error: "Level terkunci", code: "LEVEL_LOCKED" },
      { status: 403 }
    );
  }

  // Get user's progress for this lesson
  const { data: progress, error: progressError } = await supabase
    .from("user_academy_lesson_progress")
    .select("*")
    .eq("user_id", user.id)
    .eq("lesson_id", lessonId)
    .single();

  const hasCompleted = !progressError && progress?.completed_at !== null;

  return NextResponse.json({
    lesson: {
      id: lesson.id,
      levelId: lesson.level_id,
      position: lesson.position,
      required: lesson.required,
      content: lesson.content,
      source: lesson.source,
      status: lesson.status,
    },
    level: {
      title: lesson.academy_levels?.title,
      description: lesson.academy_levels?.description,
    },
    isCompleted: hasCompleted,
    userProgress: progress?.completed_at
      ? new Date(progress.completed_at).toISOString()
      : null,
  });
}
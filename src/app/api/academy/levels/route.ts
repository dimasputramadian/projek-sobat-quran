import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

type LevelRow = Database["public"]["Tables"]["academy_levels"]["Row"];
type LessonRow = Database["public"]["Tables"]["academy_lessons"]["Row"];
type ProgressRow = Database["public"]["Tables"]["user_academy_lesson_progress"]["Row"];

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
    // Guest: only show published levels, no user progress
    const { data: levels, error } = await supabase
      .from("academy_levels")
      .select("*")
      .eq("status", "published")
      .order("position", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get all lessons for guest levels in one query
    const levelIds: string[] = (levels as LevelRow[] | null)?.map((l: LevelRow) => l.id) || [];
    let allLessons: LessonRow[] = [];
    if (levelIds.length > 0) {
      const { data: lessons, error: lessonsError } = await supabase
        .from("academy_lessons")
        .select("*")
        .in("level_id", levelIds);

      if (lessonsError) {
        return NextResponse.json({ error: lessonsError.message }, { status: 500 });
      }
      allLessons = lessons || [];
    }

    // Group lessons by level
    const lessonsByLevel: Record<string, LessonRow[]> = allLessons.reduce(
      (acc: Record<string, LessonRow[]>, curr: LessonRow) => {
        (acc[curr.level_id] = acc[curr.level_id] || []).push(curr);
        return acc;
      },
      {}
    );

    const formattedLevels = (levels as LevelRow[] | [])?.map((level: LevelRow) => {
      const lessons = lessonsByLevel[level.id] || [];
      return {
        id: level.id,
        position: level.position,
        title: level.title,
        description: level.description,
        status: level.status,
        lessons,
      };
    }) || [];

    return NextResponse.json({ levels: formattedLevels, user: null, userProgress: {} });
  }

  // Member: show published levels + own progress
  const { data: levels, error: levelsError } = await supabase
    .from("academy_levels")
    .select("*")
    .eq("status", "published")
    .order("position", { ascending: true });

  if (levelsError) {
    return NextResponse.json({ error: levelsError.message }, { status: 500 });
  }

  // Get user's lesson progress in one query
  const { data: progress, error: progressError } = await supabase
    .from("user_academy_lesson_progress")
    .select("*")
    .eq("user_id", user.id);

  if (progressError) {
    return NextResponse.json({ error: progressError.message }, { status: 500 });
  }

  // Build progress map: lesson_id -> completed_at
  const progressMap: Record<string, string> = (progress as ProgressRow[] || []).reduce(
    (acc: Record<string, string>, curr: ProgressRow) => {
      acc[curr.lesson_id] = curr.completed_at?.toString() || "";
      return acc;
    },
    {}
  );

  // Get all lessons for member levels in one query
  const levelIds: string[] = (levels as LevelRow[] | [])?.map((l: LevelRow) => l.id) || [];
  let allLessons: LessonRow[] = [];
  if (levelIds.length > 0) {
    const { data: lessons, error: lessonsError } = await supabase
      .from("academy_lessons")
      .select("*")
      .in("level_id", levelIds);

    if (lessonsError) {
      return NextResponse.json({ error: lessonsError.message }, { status: 500 });
    }
    allLessons = lessons || [];
  }

  // Group lessons by level
  const lessonsByLevel: Record<string, LessonRow[]> = allLessons.reduce(
    (acc: Record<string, LessonRow[]>, curr: LessonRow) => {
      (acc[curr.level_id] = acc[curr.level_id] || []).push(curr);
      return acc;
    },
    {}
  );

  const formattedLevels = (levels as LevelRow[] | [])?.map((level: LevelRow) => {
    const lessons = lessonsByLevel[level.id] || [];

    // Count required lessons and completed ones
    const requiredLessons = lessons?.filter((l: LessonRow) => l.required === true) || [];
    const totalRequired = requiredLessons.length;
    const completedCount = requiredLessons?.reduce(
      (count: number, lesson: LessonRow) =>
        progressMap[lesson.id] ? count + 1 : count,
      0
    ) || 0;

    return {
      id: level.id,
      position: level.position,
      title: level.title,
      description: level.description,
      status: level.status,
      lessons: lessons.map((lesson: LessonRow) => ({
        id: lesson.id,
        position: lesson.position,
        required: lesson.required,
        completed: !!progressMap[lesson.id],
        title: lesson.title ?? null,
      })),
      progressSummary: {
        totalRequired,
        completedCount,
        percentage: totalRequired > 0 ? Math.round((completedCount / totalRequired) * 100) : 0,
      },
    };
  }) || [];

  return NextResponse.json({ levels: formattedLevels, userProgress: progressMap || {} });
}
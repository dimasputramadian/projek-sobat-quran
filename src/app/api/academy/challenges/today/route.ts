import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

  const today = new Date().toISOString().split("T")[0];

  if (!user) {
    // Guest: show active daily challenges without user-specific data
    const { data: challenges, error } = await supabase
      .from("daily_challenges")
      .select(`
        *,
        user_daily_challenges (user_id, completed_at)
      `)
      .eq("date", today)
      .eq("status", "active");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Format: tambahkan status completed per user (tidak ada untuk guest)
    const formattedChallenges = (challenges as any[] | []).map((challenge: any) => ({
      id: challenge.id,
      date: challenge.date,
      reward: challenge.reward,
      status: challenge.status,
      rule: challenge.rule,
      // Untu guest, completed_at selalu null
      completed: false,
      userProgress: null,
    }));

    return NextResponse.json({ challenges: formattedChallenges });
  }

  // Member: check own completion
  const { data: userChallenge, error: userChallengeError } = await supabase
    .from("user_daily_challenges")
    .select(`
      *,
      daily_challenges (reward, status, rule)
    `)
    .eq("user_id", user.id)
    .eq("challenge_date", today)
    .maybeSingle();

  if (userChallengeError) {
    return NextResponse.json({ error: userChallengeError.message }, { status: 500 });
  }

  // Ambil semua challenge aktif hari ini (biasanya 1)
  const { data: challenges, error: challengesError } = await supabase
    .from("daily_challenges")
    .select("*")
    .eq("date", today)
    .eq("status", "active");

  if (challengesError) {
    return NextResponse.json({ error: challengesError.message }, { status: 500 });
  }

  const formattedChallenges = (challenges as any[] | []).map((challenge: any) => {
    const isCompleted = !!userChallenge?.completed_at;
    return {
      id: challenge.id,
      date: challenge.date,
      reward: challenge.reward,
      status: challenge.status,
      rule: challenge.rule,
      completed: isCompleted,
      // Jika sudah completed, tampilkan waktu completed
      completedAt: userChallenge?.completed_at || null,
      // Jika belum completed, berikan progress info
      userProgress: isCompleted
        ? null
        : null,
    };
  });

  return NextResponse.json({ challenges: formattedChallenges });
}
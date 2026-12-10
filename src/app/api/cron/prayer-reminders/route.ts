import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { runPrayerReminderScheduler } from "@/lib/prayer-reminder-scheduler";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response(null, { status: 503 });
  const expected = Buffer.from("Bearer " + secret);
  const auth = Buffer.from(request.headers.get("authorization") ?? "");
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
    return new Response(null, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!url || !serviceRole || !publicKey || !privateKey || !subject) {
    return new Response(null, { status: 503 });
  }

  try {
    const db = createClient(url, serviceRole, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const result = await runPrayerReminderScheduler(db, { publicKey, privateKey, subject });
    return Response.json(result, { status: result.errors ? 503 : 200 });
  } catch {
    return Response.json({ error: "Prayer reminder scheduler failed" }, { status: 503 });
  }
}

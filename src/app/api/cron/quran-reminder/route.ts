import { timingSafeEqual } from "node:crypto";
import { runQuranReminderScheduler } from "@/lib/quran-reminder-scheduler";
import { createQuranReminderClient } from "@/lib/supabase/quran-reminders";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.QURAN_CRON_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const expected = Buffer.from("Bearer " + secret);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return new Response(null, { status: 401 });
  }

  const publicKey = process.env.NEXT_PUBLIC_QURAN_VAPID_PUBLIC_KEY;
  const privateKey = process.env.QURAN_VAPID_PRIVATE_KEY;
  const subject = process.env.QURAN_VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return new Response(null, { status: 503 });

  try {
    const db = createQuranReminderClient();
    if (!db) return new Response(null, { status: 503 });

    const result = await runQuranReminderScheduler(db, { publicKey, privateKey, subject });
    console.info("Quran reminder cron", result);
    return Response.json(result, { status: result.errors || result.paused ? 503 : 200 });
  } catch {
    return Response.json({ error: "Quran reminder scheduler failed" }, { status: 503 });
  }
}

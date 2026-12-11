import { QURAN_REMINDER_TABLE, quranReminderTimesSchema, quranSubscriptionSchema } from "@/lib/quran-reminder";
import { createQuranReminderClient } from "@/lib/supabase/quran-reminders";

const subscriptionWithTimes = quranSubscriptionSchema.extend({ times: quranReminderTimesSchema.optional() });

async function updateSubscription(request: Request, method: "PUT" | "POST" | "PATCH" | "DELETE") {
  const parsed = subscriptionWithTimes.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { endpoint, keys, times } = parsed.data;
  if (method === "PATCH" && !times) return new Response(null, { status: 400 });

  const db = createQuranReminderClient();
  if (!db) return new Response(null, { status: 503 });

  const credentials = { endpoint, ...keys };
  const devices = db.from(QURAN_REMINDER_TABLE);

  if (method === "DELETE") {
    const { error } = await devices.delete().match(credentials);
    return new Response(null, { status: error ? 503 : 204 });
  }

  if (method === "PUT" || method === "POST") {
    const { error } = await devices.upsert(credentials, { onConflict: "endpoint", ignoreDuplicates: true });
    if (error || method === "PUT") return new Response(null, { status: error ? 503 : 204 });
  }

  const columns = "first_reminder_minute,second_reminder_minute";
  if (method === "PATCH" && times) {
    // Clear only changed slots. The old date claim belongs to the old time,
    // and must not suppress a new occurrence on the same WIB day.
    const { data: previous, error: readError } = await devices.select(columns).match(credentials).maybeSingle();
    if (readError) return new Response(null, { status: 503 });
    if (!previous) return new Response(null, { status: 404 });
    const changed = {
      first_reminder_minute: times[0],
      second_reminder_minute: times[1],
      ...(previous.first_reminder_minute !== times[0] ? { last_attempted_on: null } : {}),
      ...(previous.second_reminder_minute !== times[1] ? { second_last_attempted_on: null } : {}),
    };
    const { data, error } = await devices.update(changed).match(credentials)
      .eq("first_reminder_minute", previous.first_reminder_minute)
      .eq("second_reminder_minute", previous.second_reminder_minute)
      .select(columns).maybeSingle();
    if (error) return new Response(null, { status: 503 });
    // Concurrent schedule changes require a retry instead of claiming success.
    if (!data) return new Response(null, { status: 409 });
    return Response.json({ times: [data.first_reminder_minute, data.second_reminder_minute] });
  }
  const { data, error } = await devices.select(columns).match(credentials).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (!data) return new Response(null, { status: 404 });
  return Response.json({ times: [data.first_reminder_minute, data.second_reminder_minute] });
}

export function PUT(request: Request) {
  return updateSubscription(request, "PUT");
}

export function POST(request: Request) {
  return updateSubscription(request, "POST");
}

export function PATCH(request: Request) {
  return updateSubscription(request, "PATCH");
}

export function DELETE(request: Request) {
  return updateSubscription(request, "DELETE");
}

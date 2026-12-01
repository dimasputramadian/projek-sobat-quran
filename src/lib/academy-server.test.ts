import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getQuizLockStatus } from "./academy-server";

// Minimal Supabase query-chain mock.
function mockSupabase(opts: { requiredIds: string[]; completedIds: string[] }): SupabaseClient {
  const requiredIds = opts.requiredIds;
  const completedIds = opts.completedIds;
  return {
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          // academy_lessons: .eq(level_id).eq(required).eq(status)
          eq: () => ({
            eq: async () => ({ data: requiredIds.map((id) => ({ id })) }),
          }),
          // user_academy_lesson_progress: .eq(user_id).in(lesson_id, ids)
          in: async () => ({ data: completedIds.map((lesson_id) => ({ lesson_id })) }),
        }),
      }),
      _table: table,
    }),
  } as unknown as SupabaseClient;
}

describe("getQuizLockStatus (quiz lock backend truth)", () => {
  it("locked when no required lessons completed", async () => {
    const s = mockSupabase({ requiredIds: ["a", "b", "c"], completedIds: [] });
    const r = await getQuizLockStatus(s, "u", "level");
    expect(r.requiredTotal).toBe(3);
    expect(r.requiredCompleted).toBe(0);
    expect(r.remaining).toBe(3);
    expect(r.allRequiredComplete).toBe(false); // quiz locked
  });

  it("locked when partially complete; remaining = total - done", async () => {
    const s = mockSupabase({ requiredIds: ["a", "b", "c"], completedIds: ["a", "b"] });
    const r = await getQuizLockStatus(s, "u", "level");
    expect(r.requiredCompleted).toBe(2);
    expect(r.remaining).toBe(1);
    expect(r.allRequiredComplete).toBe(false);
  });

  it("unlocked when every required lesson is completed", async () => {
    const s = mockSupabase({ requiredIds: ["a", "b", "c"], completedIds: ["a", "b", "c"] });
    const r = await getQuizLockStatus(s, "u", "level");
    expect(r.remaining).toBe(0);
    expect(r.allRequiredComplete).toBe(true); // quiz unlocked
  });

  it("ignores completed ids that are not required", async () => {
    const s = mockSupabase({ requiredIds: ["a", "b"], completedIds: ["a", "x"] });
    const r = await getQuizLockStatus(s, "u", "level");
    expect(r.requiredCompleted).toBe(1);
    expect(r.allRequiredComplete).toBe(false);
  });

  it("not complete when there are zero required lessons", async () => {
    const s = mockSupabase({ requiredIds: [], completedIds: [] });
    const r = await getQuizLockStatus(s, "u", "level");
    expect(r.requiredTotal).toBe(0);
    expect(r.allRequiredComplete).toBe(false);
  });
});

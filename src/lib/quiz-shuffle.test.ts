import { describe, expect, it } from "vitest";
import {
  mulberry32,
  shuffleDeterministic,
  shuffleOptionsDeterministic,
  stableSeedHash,
} from "./quiz-shuffle";

interface Opt {
  id: string;
  option_text: string;
}

const baseOpts: Opt[] = [
  { id: "opt-a", option_text: "A" },
  { id: "opt-b", option_text: "B" },
  { id: "opt-c", option_text: "C" },
  { id: "opt-d", option_text: "D" },
];

describe("stableSeedHash", () => {
  it("is deterministic", () => {
    expect(stableSeedHash("attempt:q1")).toBe(stableSeedHash("attempt:q1"));
  });
  it("returns unsigned 32-bit", () => {
    const h = stableSeedHash("anything");
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThanOrEqual(0xffffffff);
  });
  it("different seeds generally differ", () => {
    expect(stableSeedHash("a")).not.toBe(stableSeedHash("b"));
  });
});

describe("mulberry32", () => {
  it("is deterministic for same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it("returns [0,1)", () => {
    const r = mulberry32(123);
    for (let i = 0; i < 100; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("shuffleDeterministic / shuffleOptionsDeterministic", () => {
  it("same seed + same items -> same order (stable across refresh/back)", () => {
    const seed = "attempt-1:question-1";
    const a = shuffleOptionsDeterministic(baseOpts, seed);
    const b = shuffleOptionsDeterministic(baseOpts, seed);
    expect(a.map((o) => o.id)).toEqual(b.map((o) => o.id));
  });

  it("stable regardless of input order (canonicalized before shuffle)", () => {
    const seed = "attempt-1:question-1";
    const reversed = [...baseOpts].reverse();
    expect(shuffleOptionsDeterministic(baseOpts, seed).map((o) => o.id)).toEqual(
      shuffleOptionsDeterministic(reversed, seed).map((o) => o.id)
    );
  });

  it("does not mutate input", () => {
    const input = [...baseOpts];
    const snapshot = input.map((o) => o.id);
    shuffleOptionsDeterministic(input, "x:y");
    expect(input.map((o) => o.id)).toEqual(snapshot);
  });

  it("preserves all elements (same multiset; nothing added/removed)", () => {
    const out = shuffleOptionsDeterministic(baseOpts, "attempt:q");
    expect(out.length).toBe(baseOpts.length);
    expect([...out].sort((a, b) => a.id.localeCompare(b.id)).map((o) => o.id)).toEqual(
      [...baseOpts].sort((a, b) => a.id.localeCompare(b.id)).map((o) => o.id)
    );
  });

  it("does NOT add answer-key metadata (only existing fields preserved)", () => {
    const out = shuffleOptionsDeterministic(baseOpts, "attempt:q");
    for (const o of out) {
      expect(Object.keys(o).sort()).toEqual(["id", "option_text"].sort());
      expect((o as unknown as Record<string, unknown>).is_correct).toBeUndefined();
    }
  });

  it("does not change which option is correct (identity preserved)", () => {
    // mark correctness externally; shuffle must not alter it
    const withCorrect = baseOpts.map((o, i) => ({ ...o, correct: i === 0 }));
    const out = shuffleDeterministic(withCorrect, "attempt:q", (o) => o.id);
    const correct = out.filter((o) => o.correct);
    expect(correct.length).toBe(1);
    expect(correct[0].id).toBe("opt-a");
  });

  it("question order key is not shuffled here; seed scopes per question", () => {
    // different questions (different seed) can differ; ordering within question only
    const q1 = shuffleOptionsDeterministic(baseOpts, "attempt:q1").map((o) => o.id);
    const q1again = shuffleOptionsDeterministic(baseOpts, "attempt:q1").map((o) => o.id);
    expect(q1).toEqual(q1again);
  });

  it("new attempt (retake) uses different seed; MAY produce different order", () => {
    const r1 = shuffleOptionsDeterministic(baseOpts, "attempt-1:q").map((o) => o.id);
    const r2 = shuffleOptionsDeterministic(baseOpts, "attempt-2:q").map((o) => o.id);
    // stable individually; we only require it CAN differ, not that it always does
    expect(shuffleOptionsDeterministic(baseOpts, "attempt-1:q").map((o) => o.id)).toEqual(r1);
    expect(shuffleOptionsDeterministic(baseOpts, "attempt-2:q").map((o) => o.id)).toEqual(r2);
    // ordering independent across attempts is allowed
    expect([...r1].sort()).toEqual([...r2].sort());
  });

  it("produces a real shuffle (not identity) for at least some seeds on 4 options", () => {
    const orders = new Set<string>();
    for (let i = 0; i < 50; i++) {
      orders.add(shuffleOptionsDeterministic(baseOpts, `attempt-${i}:q`).map((o) => o.id).join(","));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it("no hardcoded IDs; works for arbitrary level/quiz/question ids", () => {
    const arbitrary: Opt[] = [
      { id: "uuid-level-anything", option_text: "x" },
      { id: "another-id-9999", option_text: "y" },
    ];
    const out = shuffleOptionsDeterministic(arbitrary, "any-attempt:any-question");
    expect(out.map((o) => o.id).sort()).toEqual(["another-id-9999", "uuid-level-anything"]);
  });

  it("handles empty and single-option arrays", () => {
    expect(shuffleOptionsDeterministic([], "s")).toEqual([]);
    expect(shuffleOptionsDeterministic([baseOpts[0]], "s")).toEqual([baseOpts[0]]);
  });
});

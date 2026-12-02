// ---------------------------------------------------------------------------
// Generic, deterministic answer-option shuffling for ALL Quran Academy quizzes.
//
// - Display ORDER only. NEVER changes which option is correct. Grading uses the
//   existing `option_id`; displayed letter A/B/C/D does not affect grading.
// - No `is_correct` is read or emitted here; callers must never add answer-key
//   metadata. `option_id` + `option_text` only. No answer key leak via ordering.
// - Question order is NOT shuffled.
// - Deterministic per (quiz attempt + question): same attempt + question always
//   yields the same order (stable across first load, refresh, navigating away/
//   back, server re-fetch). A NEW attempt/retake uses a different seed and MAY
//   yield a different order.
// - Reusable / data-driven: no hardcoded level/quiz/question IDs; works for
//   current Levels 1-3 and future Levels 4-8 automatically.
// ---------------------------------------------------------------------------

/** Stable FNV-1a 32-bit string hash -> unsigned int seed. */
export function stableSeedHash(input: string): number {
  let h = 0x811c9dc5; // FNV offset basis
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    // FNV prime 16777619; use Math.imul to keep 32-bit
    h = Math.imul(h, 0x01000193);
  }
  // unsigned 32-bit
  return h >>> 0;
}

/** Deterministic PRNG (mulberry32). Returns floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic Fisher-Yates shuffle. Returns a NEW array; input untouched.
 * Seed string should uniquely identify quiz attempt + question (+ option set is
 * NOT mixed in; caller passes `${attemptId}:${questionId}`). To be stable
 * regardless of source ordering, items are first canonicalized by a stable key.
 *
 * `getKey` defaults to reading `.id`. Options are pre-sorted by that stable key
 * BEFORE shuffling so output does not depend on DB return order.
 */
export function shuffleDeterministic<T>(
  items: readonly T[],
  seed: string,
  getKey: (item: T) => string = (item) => (item as { id?: string }).id ?? ""
): T[] {
  const arr = [...items].sort((a, b) => {
    const ka = getKey(a);
    const kb = getKey(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });

  const rand = mulberry32(stableSeedHash(seed));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** Convenience: shuffle option-like objects `{ id, ... }`. */
export function shuffleOptionsDeterministic<O extends { id: string }>(
  options: readonly O[],
  seed: string
): O[] {
  return shuffleDeterministic(options, seed, (o) => o.id);
}

/** Canonical stable key for an option when callers need to pre-sort. */
export function byOptionId<O extends { id: string }>(a: O, b: O): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

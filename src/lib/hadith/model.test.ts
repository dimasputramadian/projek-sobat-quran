import { describe, expect, it } from "vitest";
import { dailyIndex, normalizeHadith, normalizePage } from "./model";

const sample = {
  id: 11, slug: "test-hadith", grade: "sahih",
  arabic: { text: "حديث" },
  translations: { id: { text: "Hadist", explanation: null, ai_unreviewed: true } },
  source: { reference: "Referensi", hadeethenc_url: null },
  categories: null, url: "https://hadithshare.com/id/card/test-hadith",
};

describe("HadithShare normalization", () => {
  it("accepts Sahih with nullable fields", () => {
    expect(normalizeHadith(sample)).toMatchObject({ grade: "sahih", explanation: null, categories: [], aiUnreviewed: true, latinText: null });
    expect(normalizeHadith({ ...sample, arabic: { ...sample.arabic, transliteration: { text: "Hadith", full: "Full hadith" } } }))
      .toMatchObject({ latinText: "Hadith", latinFull: "Full hadith" });
  });
  it("rejects Hasan and Other, including in search results", () => {
    expect(normalizeHadith({ ...sample, grade: "hasan" })).toBeNull();
    expect(normalizeHadith({ ...sample, grade: "other" })).toBeNull();
    expect(normalizePage({ data: [sample, { ...sample, grade: "hasan" }], meta: { current_page: 1, last_page: 2, total: 2 }, links: { next: "x" } }).items).toHaveLength(1);
  });
  it("keeps the same selection on the same day", () => {
    expect(dailyIndex("2026-12-13", 3201)).toBe(dailyIndex("2026-12-13", 3201));
    expect(dailyIndex("2026-12-13", 3201)).not.toBe(dailyIndex("2026-12-14", 3201));
  });
});

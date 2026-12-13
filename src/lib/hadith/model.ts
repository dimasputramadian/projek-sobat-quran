export type Hadith = {
  id: number; slug: string; title: string | null;
  arabicText: string; arabicFull: string;
  latinText: string | null; latinFull: string | null;
  translationText: string | null; translationFull: string | null;
  explanation: string | null; grade: "sahih"; originalGrade: string | null;
  reference: string | null; categories: HadithCategory[]; speaker: string | null;
  hadithShareUrl: string; hadeethEncUrl: string | null; aiUnreviewed: boolean;
};
export type HadithCategory = { id: number; slug: string; title: string; parent?: number | null; count?: number };
export type HadithPage = { items: Hadith[]; page: number; lastPage: number; total: number; hasNext: boolean };

const obj = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const str = (value: unknown): string | null => typeof value === "string" && value.trim() ? value : null;
const num = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const safeUrl = (value: unknown): string | null => {
  const s = str(value);
  if (!s) return null;
  try { const u = new URL(s); return u.protocol === "https:" ? u.href : null; } catch { return null; }
};

export function normalizeCategory(value: unknown): HadithCategory | null {
  const c = obj(value), id = num(c.id), slug = str(c.slug), title = str(c.title);
  if (id === null || !slug || !title) return null;
  return { id, slug, title, parent: num(c.parent), count: num(c.hadiths_count) ?? undefined };
}

export function normalizeHadith(value: unknown): Hadith | null {
  const h = obj(value), id = num(h.id), slug = str(h.slug);
  if (h.grade !== "sahih" || id === null || !slug) return null;
  const arabic = obj(h.arabic), translation = obj(obj(h.translations).id), source = obj(h.source);
  const arabicText = str(arabic.text) ?? str(arabic.full);
  const url = safeUrl(h.url);
  if (!arabicText || !url) return null;
  return {
    id, slug, title: str(translation.title) ?? str(arabic.title),
    arabicText, arabicFull: str(arabic.full) ?? arabicText,
    latinText: str(obj(arabic.transliteration).text) ?? str(arabic.transliteration),
    latinFull: str(obj(arabic.transliteration).full) ?? str(obj(arabic.transliteration).text) ?? str(arabic.transliteration),
    translationText: str(translation.text), translationFull: str(translation.full) ?? str(translation.text),
    explanation: str(translation.explanation), grade: "sahih", originalGrade: str(source.grade),
    reference: str(source.reference) ?? str(translation.attribution) ?? str(source.attribution),
    categories: Array.isArray(h.categories) ? h.categories.map(normalizeCategory).filter((c): c is HadithCategory => c !== null) : [],
    speaker: str(h.speaker), hadithShareUrl: url, hadeethEncUrl: safeUrl(source.hadeethenc_url),
    aiUnreviewed: translation.ai_unreviewed === true,
  };
}

export function normalizePage(value: unknown): HadithPage {
  const response = obj(value), meta = obj(response.meta), links = obj(response.links);
  const page = num(meta.current_page) ?? 1, lastPage = num(meta.last_page) ?? page;
  return {
    items: Array.isArray(response.data) ? response.data.map(normalizeHadith).filter((h): h is Hadith => h !== null) : [],
    page, lastPage, total: num(meta.total) ?? 0, hasNext: links.next !== null && links.next !== undefined && page < lastPage,
  };
}

export function dailyIndex(dateKey: string, total: number): number {
  if (total < 1) return 0;
  let hash = 2166136261;
  for (const char of dateKey) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) % total;
}

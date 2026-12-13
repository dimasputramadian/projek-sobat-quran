import { cacheLife } from "next/cache";
import { dailyIndex, normalizeCategory, normalizeHadith, normalizePage, type Hadith, type HadithCategory, type HadithPage } from "./model";

const BASE = "https://hadithshare.com/api/v1";
let blockedUntil = 0;
export class HadithApiError extends Error {
  constructor(public status: number, public retryAfter: number | null = null) { super("Hadist belum dapat dimuat."); }
}
async function request(path: string, params: Record<string, string | number>, cached = true): Promise<unknown> {
  const now = performance.now();
  if (now < blockedUntil) throw new HadithApiError(429, Math.ceil((blockedUntil - now) / 1000));
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("lang", "id");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  let response: Response;
  try { response = await fetch(url, { cache: cached ? "force-cache" : "no-store", signal: AbortSignal.timeout(12000) }); }
  catch { throw new HadithApiError(0); }
  if (!response.ok) {
    const retryAfter = Number(response.headers.get("Retry-After")) || null;
    if (response.status === 429) blockedUntil = performance.now() + (retryAfter ?? 60) * 1000;
    throw new HadithApiError(response.status, retryAfter);
  }
  try { return await response.json(); } catch { throw new HadithApiError(503); }
}
export async function getCategories(): Promise<HadithCategory[]> {
  "use cache";
  cacheLife("days");
  const raw = await request("/categories", {});
  const data = (raw as { data?: unknown }).data;
  return Array.isArray(data) ? data.map(normalizeCategory).filter((c): c is HadithCategory => c !== null && (c.count ?? 0) > 0) : [];
}
export async function getHadiths(page = 1, category?: string, sort: "popular" | "newest" = "popular", perPage = 20): Promise<HadithPage> {
  "use cache";
  cacheLife("hours");
  const params: Record<string, string | number> = { grade: "sahih", page, per_page: perPage, sort };
  if (category) params.category = category;
  return normalizePage(await request("/hadiths", params));
}
export async function getHadith(slug: string): Promise<Hadith | null> {
  "use cache";
  cacheLife("hours");
  try { return normalizeHadith((await request(`/hadiths/${encodeURIComponent(slug)}`, {} ) as { data?: unknown }).data); }
  catch (error) { if (error instanceof HadithApiError && error.status === 404) return null; throw error; }
}
export async function searchHadiths(query: string, page = 1): Promise<HadithPage> {
  if (query.trim().length < 2 || query.length > 200) return { items: [], page, lastPage: page, total: 0, hasNext: false };
  const raw = await request("/search", { q: query.trim(), page, per_page: 20 }, false);
  // Search has no grade parameter. The API total describes all grades.
  return normalizePage(raw);
}
export async function getDailyHadith(dateKey: string): Promise<Hadith | null> {
  "use cache";
  cacheLife("weeks");
  const first = await getHadiths(1, undefined, "popular", 1);
  if (!first.total) return null;
  const index = dailyIndex(dateKey, first.total);
  const selected = index === 0 ? first : await getHadiths(index + 1, undefined, "popular", 1);
  return selected.items[0] ?? null;
}
export function jakartaDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

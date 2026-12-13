import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("next/cache", () => ({ cacheLife: () => undefined }));
import { getHadiths, searchHadiths } from "./api";

const hadith = {
  id: 1, slug: "example-1", grade: "sahih", arabic: { text: "حديث" },
  translations: { id: { text: "Contoh" } },
  url: "https://hadithshare.com/id/card/example-1",
};
const response = (data: unknown[]) => new Response(JSON.stringify({
  data, meta: { current_page: 1, last_page: 2, total: 40 }, links: { next: "page2" },
}), { status: 200 });

describe("HadithShare requests", () => {
  beforeEach(() => { vi.restoreAllMocks(); });
  it("always sends Shahih grade with category and pagination", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(response([hadith]));
    const result = await getHadiths(2, "virtues-and-manners-5");
    const url = new URL(String(fetcher.mock.calls[0][0]));
    expect(url.pathname).toBe("/api/v1/hadiths");
    expect(url.searchParams.get("grade")).toBe("sahih");
    expect(url.searchParams.get("category")).toBe("virtues-and-manners-5");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("per_page")).toBe("20");
    expect(result.items).toHaveLength(1);
  });
  it("skips short search and removes non-Shahih results", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(response([hadith, { ...hadith, id: 2, grade: "hasan" }]));
    expect((await searchHadiths("s")).items).toHaveLength(0);
    expect(fetcher).not.toHaveBeenCalled();
    const result = await searchHadiths("salat");
    const url = new URL(String(fetcher.mock.calls[0][0]));
    expect(url.pathname).toBe("/api/v1/search");
    expect(url.searchParams.get("q")).toBe("salat");
    expect(url.searchParams.has("grade")).toBe(false);
    expect(result.items).toHaveLength(1);
    expect(result.hasNext).toBe(true);
  });
});

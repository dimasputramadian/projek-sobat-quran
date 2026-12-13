import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CategoryGrid, HadithCard, HadithError, HadithList, HadithSkeleton } from "@/components/hadith/HadithUI";
import { SearchBar } from "@/components/hadith/SearchBar";
import { getCategories, getDailyHadith, getHadiths, jakartaDateKey, searchHadiths } from "@/lib/hadith/api";
export const metadata: Metadata = { title: "Hadist Shahih | SobatQuran", description: "Baca dan pelajari hadist shahih dalam bahasa Arab dan Indonesia berdasarkan kategori dan sumber terpercaya." };
type Props = { searchParams: Promise<{ q?: string; page?: string; sort?: string }> };
export default function HadithPage({ searchParams }: Props) { return <Suspense fallback={<HadithSkeleton />}><Content searchParams={searchParams}/></Suspense>; }
async function Content({ searchParams }: Props) {
  await connection();
  const params = await searchParams, q = (params.q ?? "").trim(), page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1), sort = params.sort === "newest" ? "newest" : "popular";
  if (q.length >= 2) {
    const result = await searchHadiths(q, page).catch(() => null);
    return <div className="space-y-7"><header><h1 className="text-3xl font-bold">Hadist</h1><p className="mt-2 text-muted-foreground">Pelajari hadist shahih berdasarkan tema dan sumber terpercaya.</p></header><SearchBar/><section className="space-y-5"><h2 className="text-xl font-bold">Hasil pencarian untuk &quot;{q}&quot;</h2>{!result ? <HadithError/> : result.items.length ? <><p className="text-xs text-muted-foreground">Hasil Shahih pada halaman {page}. Total hasil API mencakup semua derajat.</p><HadithList result={result} href={p => `/hadith?q=${encodeURIComponent(q)}&page=${p}`}/></> : <p className="rounded-2xl border border-border bg-card p-6 text-sm">Hadist shahih tidak ditemukan untuk pencarian ini.{result.hasNext && <Link href={`/hadith?q=${encodeURIComponent(q)}&page=${page+1}`} className="ml-2 text-emerald-700 underline">Lihat halaman berikutnya</Link>}</p>}</section></div>;
  }
  const [daily, categories, list] = await Promise.all([getDailyHadith(jakartaDateKey()).catch(() => null), getCategories().catch(() => null), getHadiths(page, undefined, sort).catch(() => null)]);
  return <div className="space-y-10"><header><h1 className="text-3xl font-bold">Hadist</h1><p className="mt-2 text-muted-foreground">Pelajari hadist shahih berdasarkan tema dan sumber terpercaya.</p></header><SearchBar/><section className="space-y-4"><h2 className="text-xl font-bold">Hadist Hari Ini</h2>{daily ? <HadithCard hadith={daily}/> : <HadithError/>}</section><section className="space-y-4"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">Jelajahi Kategori</h2><Link className="text-sm font-semibold text-emerald-700 dark:text-emerald-400" href="/hadith/categories">Lihat semua kategori</Link></div>{categories ? <CategoryGrid categories={categories}/> : <HadithError/>}</section><section className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Hadist Shahih</h2><div className="flex gap-2 text-sm"><Link href="/hadith?sort=popular" className={`rounded-lg px-3 py-2 ${sort === "popular" ? "bg-emerald-700 text-white" : "bg-muted"}`}>Populer</Link><Link href="/hadith?sort=newest" className={`rounded-lg px-3 py-2 ${sort === "newest" ? "bg-emerald-700 text-white" : "bg-muted"}`}>Terbaru</Link></div></div>{list ? <><p className="text-xs text-muted-foreground">{list.total} hadist Shahih</p><HadithList result={list} href={p => `/hadith?sort=${sort}&page=${p}`}/></> : <HadithError/>}</section></div>;
}

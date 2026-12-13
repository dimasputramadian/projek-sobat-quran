import Link from "next/link";
import type { Hadith, HadithPage, HadithCategory } from "@/lib/hadith/model";

export function HadithCard({ hadith }: { hadith: Hadith }) {
  return <article className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-7">
    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">Shahih</span>{hadith.categories[0] && <Link className="text-emerald-700 hover:underline dark:text-emerald-400" href={`/hadith/category/${hadith.categories[0].slug}`}>{hadith.categories[0].title}</Link>}{hadith.aiUnreviewed && <span className="text-amber-700 dark:text-amber-300">Terjemahan AI belum ditinjau</span>}</div>
    {hadith.title && <h3 className="mb-3 text-lg font-bold">{hadith.title}</h3>}
    <p dir="rtl" lang="ar" className="font-arabic line-clamp-4 break-words text-right text-2xl leading-[2.2] sm:text-3xl">{hadith.arabicText}</p>
    {hadith.latinText && <p className="mt-4 line-clamp-3 text-sm italic leading-7 text-muted-foreground">{hadith.latinText}</p>}
    <p className="mt-5 line-clamp-4 text-sm leading-7 text-muted-foreground">{hadith.translationText ?? "Terjemahan Indonesia belum tersedia."}</p>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs"><span className="min-w-0 break-words text-muted-foreground">{hadith.reference ?? "Referensi tersedia pada sumber"}</span><Link href={`/hadith/${hadith.slug}`} className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">Baca selengkapnya →</Link></div>
  </article>;
}
export function HadithList({ result, href }: { result: HadithPage; href: (page: number) => string }) {
  return <><div className="grid gap-4 lg:grid-cols-2">{result.items.map(h => <HadithCard key={h.id} hadith={h} />)}</div><div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm"><span>Halaman {result.page} dari {result.lastPage}</span><div className="flex max-w-full flex-wrap gap-2">{result.page > 1 && <Link className="rounded-xl border border-border px-4 py-2 hover:bg-muted" href={href(result.page - 1)}>Sebelumnya</Link>}{result.hasNext && <Link className="rounded-xl bg-emerald-700 px-4 py-2 text-white hover:bg-emerald-800" href={href(result.page + 1)}>Berikutnya</Link>}</div></div></>;
}
export function CategoryGrid({ categories, all = false }: { categories: HadithCategory[]; all?: boolean }) {
  const parents = categories.filter(c => c.parent === null);
  const shown = all ? categories : (parents.length ? parents : categories).slice(0, 12);
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shown.map(c => <Link key={c.id} href={`/hadith/category/${c.slug}`} className="min-w-0 rounded-2xl border border-border bg-card p-4 transition hover:border-emerald-500 hover:shadow-sm"><strong className="block break-words text-sm">{c.title}</strong><span className="mt-1 block text-xs text-muted-foreground">{c.count ?? 0} hadist semua derajat</span></Link>)}</div>;
}
export function HadithError() { return <div className="rounded-2xl border border-border bg-card p-6"><h2 className="font-bold">Hadist belum dapat dimuat.</h2><p className="mt-1 text-sm text-muted-foreground">Coba lagi beberapa saat.</p><a href="" className="mt-4 inline-block rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">Coba lagi</a></div>; }
export function HadithSkeleton() { return <div role="status" aria-label="Memuat hadist" className="space-y-5 animate-pulse"><div className="h-10 w-52 rounded-xl bg-muted"/><div className="h-36 rounded-2xl bg-muted"/><div className="grid gap-4 sm:grid-cols-2"><div className="h-48 rounded-2xl bg-muted"/><div className="h-48 rounded-2xl bg-muted"/></div></div>; }

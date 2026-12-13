import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DetailActions } from "@/components/hadith/DetailActions";
import { HadithError, HadithSkeleton } from "@/components/hadith/HadithUI";
import { getHadith } from "@/lib/hadith/api";
import { createClient } from "@/lib/supabase/server";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const hadith = await getHadith(slug).catch(() => null);
  return { title: `${hadith?.title ?? "Hadist Shahih"} | SobatQuran` };
}

export default function DetailPage({ params }: Props) {
  return <Suspense fallback={<HadithSkeleton />}><DetailContent params={params} /></Suspense>;
}

async function DetailContent({ params }: Props) {
  await connection();
  const { slug } = await params;
  const hadith = await getHadith(slug).catch(() => undefined);
  if (hadith === null) notFound();
  if (!hadith) return <HadithError />;
  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  const bookmark = user && supabase
    ? await supabase.from("hadith_bookmarks").select("hadith_id").eq("user_id", user.id).eq("hadith_id", hadith.id).maybeSingle()
    : null;
  return <article className="mx-auto max-w-3xl space-y-7">
    <Link href="/hadith" className="text-sm font-semibold text-emerald-700">← Hadist</Link>
    <header className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">Shahih</span>
        {hadith.categories.map(c => <Link key={c.id} href={`/hadith/category/${c.slug}`} className="rounded-full bg-muted px-3 py-1">{c.title}</Link>)}
      </div>
      <h1 className="text-2xl font-bold sm:text-3xl">{hadith.title ?? "Hadist Shahih"}</h1>
      {hadith.aiUnreviewed && <p className="text-sm text-amber-700 dark:text-amber-300">Terjemahan AI belum ditinjau manusia. Status ini hanya untuk terjemahan, bukan derajat hadist.</p>}
    </header>
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-8"><h2 className="mb-5 text-sm font-semibold text-muted-foreground">Teks Arab</h2><p dir="rtl" lang="ar" className="font-arabic whitespace-pre-line break-words text-right text-2xl leading-[2.25] sm:text-3xl">{hadith.arabicFull}</p></section>
    {hadith.latinFull && <section className="rounded-2xl border border-border bg-card p-5 sm:p-8"><h2 className="mb-4 text-lg font-bold">Bacaan Latin</h2><p className="whitespace-pre-line break-words italic leading-8">{hadith.latinFull}</p></section>}
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-8"><h2 className="mb-4 text-lg font-bold">Terjemahan Indonesia</h2><p className="whitespace-pre-line leading-8">{hadith.translationFull ?? "Terjemahan Indonesia belum tersedia."}</p></section>
    {hadith.explanation && <section className="rounded-2xl border border-border bg-card p-5 sm:p-8"><h2 className="mb-4 text-lg font-bold">Penjelasan</h2><p className="whitespace-pre-line leading-8 text-muted-foreground">{hadith.explanation}</p></section>}
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-8"><h2 className="mb-4 text-lg font-bold">Referensi</h2><p className="break-words text-sm">{hadith.reference ?? "Tidak tersedia"}</p>{hadith.originalGrade && <p lang="ar" className="mt-3 text-sm">Derajat asli: {hadith.originalGrade}</p>}<div className="mt-5 flex flex-wrap gap-4 text-sm"><a href={hadith.hadithShareUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">Sumber data: HadithShare</a>{hadith.hadeethEncUrl && <a href={hadith.hadeethEncUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">HadeethEnc</a>}</div></section>
    <DetailActions hadith={hadith} savedInitially={!!bookmark?.data} loggedIn={!!user} />
  </article>;
}

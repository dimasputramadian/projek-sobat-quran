import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { HadithSkeleton } from "@/components/hadith/HadithUI";
import { CategoryGrid, HadithError } from "@/components/hadith/HadithUI";
import { getCategories } from "@/lib/hadith/api";
export default function CategoriesPage() { return <Suspense fallback={<HadithSkeleton/>}><CategoriesContent/></Suspense>; }
async function CategoriesContent() { await connection(); const categories = await getCategories().catch(() => null); return <div className="space-y-5"><Link href="/hadith" className="text-sm text-emerald-700">← Hadist</Link><h1 className="text-3xl font-bold">Semua Kategori</h1>{categories ? <CategoryGrid categories={categories} all/> : <HadithError/>}</div>; }

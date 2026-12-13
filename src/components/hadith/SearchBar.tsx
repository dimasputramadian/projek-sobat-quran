"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
export function SearchBar() {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  useEffect(() => { const timer = setTimeout(() => { const next = new URLSearchParams(params.toString()); if (query.trim().length >= 2) next.set("q", query.trim()); else next.delete("q"); next.delete("page"); if ((params.get("q") ?? "") !== (next.get("q") ?? "")) router.replace(`${pathname}?${next}`, { scroll: false }); }, 350); return () => clearTimeout(timer); }, [query, params, pathname, router]);
  return <div><label htmlFor="hadith-search" className="mb-2 block text-sm font-medium">Cari hadist shahih</label><input id="hadith-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari hadist..." className="w-full rounded-xl border border-border bg-card px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-emerald-600" /></div>;
}

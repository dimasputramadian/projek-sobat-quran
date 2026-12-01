import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AlertCircle, Loader2 } from "lucide-react";

import { SurahReaderClient } from "@/components/quran/SurahReaderClient";
import { RetryButton } from "@/components/ui/RetryButton";
import { getSurahDetail } from "@/lib/equran";
import { createClient } from "@/lib/supabase/server";
import {
  getBookmarks,
  getReadingProgress,
  getShellUser,
} from "@/lib/supabase/queries";

export default function SurahDetailPage({
  params,
}: {
  params: Promise<{ nomor: string }>;
}) {
  return (
    <Suspense fallback={<SurahDetailFallback />}>
      <SurahDetailContent params={params} />
    </Suspense>
  );
}

async function SurahDetailContent({
  params,
}: {
  params: Promise<{ nomor: string }>;
}) {
  await connection();

  const { nomor } = await params;
  const surahNum = Number(nomor);
  if (!Number.isInteger(surahNum) || surahNum < 1 || surahNum > 114) {
    notFound();
  }

  // Keep the session read per request. The page content is streamed inside
  // Suspense so the static shell can render without waiting for the API.
  const supabase = await createClient();

  // Auth (Supabase) dan data publik surah independent -> paralel.
  const surahPromise = getSurahDetail(surahNum)
    .then((surah) => ({ surah, errorMsg: null as string | null }))
    .catch((err) => ({
      surah: null,
      errorMsg: err instanceof Error ? err.message : "Gagal memuat surah.",
    }));

  const [shell, { surah, errorMsg }] = await Promise.all([
    getShellUser(supabase),
    surahPromise,
  ]);

  // Hanya query yang dipakai reader; non-member tidak query data pribadi.
  const [readingProgress, bookmarks] =
    shell.user && supabase
      ? await Promise.all([
          getReadingProgress(supabase, shell.user.id).catch(() => null),
          getBookmarks(supabase, shell.user.id).catch(() => []),
        ])
      : [null, [] as Awaited<ReturnType<typeof getBookmarks>>];

  return (
    <>
      {errorMsg || !surah ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200 space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-base font-bold">Gagal memuat surah</h1>
              <p className="text-xs mt-1">{errorMsg}</p>
            </div>
          </div>
          <RetryButton />
        </div>
      ) : (
        <SurahReaderClient
          surah={surah}
          isAuthenticated={Boolean(shell.user)}
          initialBookmarks={bookmarks}
          initialProgress={readingProgress}
        />
      )}
    </>
  );
}

function SurahDetailFallback() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Memuat ayat...
      </div>
    </div>
  );
}
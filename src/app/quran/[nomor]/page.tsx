import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AlertCircle, Loader2 } from "lucide-react";
import { AppShell, type ShellUser } from "@/components/layout/AppShell";
import { SurahReaderClient } from "@/components/quran/SurahReaderClient";
import { RetryButton } from "@/components/ui/RetryButton";
import { getSurahDetail } from "@/lib/equran";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/supabase/queries";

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
  const ctx = await getCurrentUserContext(supabase);
  const shellUser: ShellUser | null = ctx.user
    ? {
        id: ctx.user.id,
        email: ctx.user.email,
        fullName: ctx.profile?.full_name || "Sobat Quran",
        avatarId: ctx.profile?.avatar_id || "avatar-1",
      }
    : null;

  let surah = null;
  let errorMsg: string | null = null;

  try {
    surah = await getSurahDetail(surahNum);
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : "Gagal memuat surah.";
  }

  return (
    <AppShell user={shellUser}>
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
          isAuthenticated={Boolean(ctx.user)}
          initialBookmarks={ctx.bookmarks}
          initialProgress={ctx.readingProgress}
        />
      )}
    </AppShell>
  );
}

function SurahDetailFallback() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat ayat...
        </div>
      </div>
    </AppShell>
  );
}
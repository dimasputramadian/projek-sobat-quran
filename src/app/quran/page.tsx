import { Suspense } from "react";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import { AppShell, type ShellUser } from "@/components/layout/AppShell";
import { SurahListClient } from "@/components/quran/SurahListClient";
import { RetryButton } from "@/components/ui/RetryButton";
import { getAllSurahs } from "@/lib/equran";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/supabase/queries";

export default function QuranPage() {
  return (
    <Suspense fallback={<p role="status">Memuat daftar surah…</p>}>
      <QuranPageContent />
    </Suspense>
  );
}

async function QuranPageContent() {
  await connection();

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

  let surahs = null;
  let errorMsg: string | null = null;

  try {
    surahs = await getAllSurahs();
  } catch (err) {
    errorMsg =
      err instanceof Error ? err.message : "Gagal memuat daftar surah.";
  }

  return (
    <AppShell user={shellUser}>
      {errorMsg || !surahs ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200 space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-base font-bold">Gagal memuat daftar surah</h1>
              <p className="text-xs mt-1">{errorMsg}</p>
            </div>
          </div>
          <RetryButton />
        </div>
      ) : (
        <SurahListClient
          surahs={surahs}
          readingProgress={ctx.readingProgress}
        />
      )}
    </AppShell>
  );
}
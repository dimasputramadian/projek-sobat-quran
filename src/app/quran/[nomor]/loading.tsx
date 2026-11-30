import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function SurahLoading() {
  return (
    <AppShell>
      <div role="status" className="space-y-4">
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
            <Loader2
              aria-hidden="true"
              className="h-4 w-4 motion-safe:animate-spin"
            />
            Memuat surah dan ayat…
          </div>
        </div>

        {[1, 2, 3].map((item) => (
          <div
            key={item}
            aria-hidden="true"
            className="space-y-5 rounded-2xl border border-border bg-card p-5 motion-safe:animate-pulse"
          >
            <div className="h-8 w-8 rounded-full bg-muted" />
            <div className="ml-auto h-6 w-3/4 rounded-lg bg-muted" />
            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-2/3 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
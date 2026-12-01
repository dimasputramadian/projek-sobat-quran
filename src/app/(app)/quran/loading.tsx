import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

export default function QuranLoading() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-64 animate-pulse rounded-xl bg-muted" />
          <div className="h-4 w-full max-w-xl animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat daftar surah...
        </div>
      </div>
    </AppShell>
  );
}

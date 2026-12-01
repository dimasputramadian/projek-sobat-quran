import { Loader2 } from "lucide-react";

export default function AcademyLessonLoading() {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div className="h-4 w-32 animate-pulse rounded-lg bg-muted" />
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-muted" />
      <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-8 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Memuat materi...
      </div>
    </div>
  );
}

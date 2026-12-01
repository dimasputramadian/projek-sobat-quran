import { Suspense } from "react";
import { Loader2 } from "lucide-react";

import { LessonDetail } from "@/components/academy/LessonDetail";

export const metadata = {
  title: "Materi Quran Academy",
  description: "Detail materi Quran Academy SobatQuran.",
};

export default function AcademyLessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-12 text-sm text-muted-foreground"
          role="status"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat materi...
        </div>
      }
    >
      <AcademyLessonContent params={params} />
    </Suspense>
  );
}

async function AcademyLessonContent({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  return <LessonDetail lessonId={lessonId} />;
}

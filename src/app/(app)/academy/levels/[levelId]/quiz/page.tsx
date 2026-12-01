import { Suspense } from "react";
import { Loader2 } from "lucide-react";

import { LevelQuiz } from "@/components/academy/LevelQuiz";

export const metadata = {
  title: "Kuis Level Quran Academy",
  description: "Kuis akhir level Quran Academy SobatQuran.",
};

export default function AcademyLevelQuizPage({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-12 text-sm text-muted-foreground"
          role="status"
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat kuis...
        </div>
      }
    >
      <AcademyLevelQuizContent params={params} />
    </Suspense>
  );
}

async function AcademyLevelQuizContent({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  const { levelId } = await params;
  return <LevelQuiz levelId={levelId} />;
}

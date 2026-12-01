"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";

export default function AcademyError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    // Log to console for debugging; no sensitive data.
    console.error(error);
  }, [error]);

  const message =
    error instanceof Error ? error.message : "Gagal memuat Quran Academy.";

  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold">Gagal memuat Quran Academy</h2>
            <p className="mt-1 text-sm">{message}</p>
          </div>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
          >
            Coba lagi
          </button>
        </div>
      </div>
    </div>
  );
}

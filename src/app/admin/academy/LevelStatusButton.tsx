"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Feedback = { tone: "success" | "error"; text: string };

type Props = {
  levelId: string;
  levelTitle: string;
  status: string;
  className?: string;
  publishLabel?: string;
  unpublishLabel?: string;
};

export function LevelStatusButton({
  levelId,
  levelTitle,
  status,
  className,
  publishLabel = "Publish",
  unpublishLabel = "Unpublish",
}: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const publish = status !== "published";

  async function handleClick() {
    const confirmation = publish
      ? `Yakin ingin mempublikasikan level "${levelTitle}"?`
      : `Yakin ingin meng-unpublish level "${levelTitle}"? Status akan menjadi in_review.`;

    if (!window.confirm(confirmation)) {
      return;
    }

    setPending(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/admin/academy/levels/${levelId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publish }),
        }
      );

      const body = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setFeedback({
          tone: "error",
          text: body?.error ?? "Gagal memperbarui status level.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: publish
          ? "Level berhasil dipublikasikan."
          : "Level berhasil di-unpublish (in_review).",
      });

      router.refresh();
    } catch {
      setFeedback({
        tone: "error",
        text: "Terjadi kesalahan jaringan. Silakan coba lagi.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-busy={pending}
        className={[
          className ??
            "inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-medium",
          "transition focus:outline-none focus:ring-2 focus:ring-emerald-400 dark:focus:ring-emerald-500",
          "disabled:cursor-not-allowed disabled:opacity-60",
        ].join(" ")}
      >
        {pending ? "Memproses..." : publish ? publishLabel : unpublishLabel}
      </button>

      {feedback && (
        <span
          role="status"
          aria-live="polite"
          className={
            feedback.tone === "success"
              ? "text-xs text-emerald-600 dark:text-emerald-400"
              : "text-xs text-red-600 dark:text-red-400"
          }
        >
          {feedback.text}
        </span>
      )}
    </div>
  );
}

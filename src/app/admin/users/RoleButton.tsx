"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Feedback = { tone: "success" | "error"; text: string };

type Props = {
  userId: string;
  displayName: string;
  role: string;
  isSelf: boolean;
};

export function RoleButton({ userId, displayName, role, isSelf }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  if (isSelf || (role !== "member" && role !== "admin")) {
    return <span className="text-xs text-muted-foreground">-</span>;
  }

  const nextRole = role === "admin" ? "member" : "admin";
  const label = role === "admin" ? "Turunkan" : "Naikkan";
  const confirmation =
    nextRole === "admin"
      ? `Yakin ingin mengubah "${displayName}" menjadi Admin?`
      : `Yakin ingin mengubah Admin "${displayName}" menjadi Member?`;

  async function handleClick() {
    if (!window.confirm(confirmation)) {
      return;
    }

    setPending(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });

      const body = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setFeedback({
          tone: "error",
          text: body?.error ?? "Gagal mengubah role user.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text:
          nextRole === "admin"
            ? "User berhasil dijadikan Admin."
            : "User berhasil dijadikan Member.",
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
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-busy={pending}
        className={[
          "inline-flex items-center gap-2 rounded-md px-3.5 py-2.5 text-xs font-medium",
          "transition focus:outline-none focus:ring-2",
          nextRole === "admin"
            ? "text-emerald-700 hover:text-emerald-800 focus:ring-emerald-400 dark:text-emerald-400"
            : "text-red-600 hover:text-red-700 focus:ring-red-400 dark:text-red-400",
          "disabled:cursor-not-allowed disabled:opacity-60",
        ].join(" ")}
      >
        {pending ? "Memproses..." : label}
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

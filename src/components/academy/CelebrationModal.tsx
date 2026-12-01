"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, CheckCircle2, Sparkles, X } from "lucide-react";

export interface CelebrationModalProps {
  open: boolean;
  /** Bold headline, e.g. "Alhamdulillah!" */
  title: string;
  /** Primary message line. */
  message?: string;
  /** Secondary message line. */
  subMessage?: string;
  /** Score line, e.g. `Nilai kamu: 90/100`. */
  scoreLine?: string;
  /** Label for primary action. */
  actionLabel?: string;
  /** Optional href rendered as primary action. */
  actionHref?: string;
  /** Primary action handler (non-link). */
  onAction?: () => void;
  /** Dismiss. */
  onClose: () => void;
  /** Variant styling. */
  variant?: "lesson" | "materi" | "level";
}

const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500";

export function CelebrationModal({
  open,
  title,
  message,
  subMessage,
  scoreLine,
  actionLabel,
  actionHref,
  onAction,
  onClose,
  variant = "lesson",
}: CelebrationModalProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const accent =
    variant === "level"
      ? "from-emerald-500 to-emerald-700"
      : "from-emerald-400 to-emerald-600";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`bg-gradient-to-br ${accent} px-6 pb-8 pt-8 text-center text-white`}>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="ml-auto -mt-2 mb-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="mx-auto mb-3 inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
            {variant === "level" ? (
              <Sparkles className="h-7 w-7" />
            ) : (
              <CheckCircle2 className="h-7 w-7" />
            )}
          </div>
          <h2 id="celebration-title" className="text-xl font-bold">
            {title}
          </h2>
        </div>

        <div className="space-y-4 px-6 py-6 text-center">
          {message ? (
            <p className="text-base font-semibold leading-relaxed text-foreground">
              {message}
            </p>
          ) : null}
          {subMessage ? (
            <p className="text-sm font-normal leading-relaxed text-muted-foreground">
              {subMessage}
            </p>
          ) : null}
          {scoreLine ? (
            <p className="inline-flex items-center justify-center rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              {scoreLine}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted"
            >
              Tutup
            </button>
            {actionLabel ? (
              actionHref ? (
                <a href={actionHref} className={PRIMARY_BTN}>
                  {actionLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onAction?.();
                    onClose();
                  }}
                  className={PRIMARY_BTN}
                >
                  {actionLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

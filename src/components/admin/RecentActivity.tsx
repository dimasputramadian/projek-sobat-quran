"use client";

import React from "react";

interface RecentAttempt {
  id: string;
  userName: string;
  quizTitle: string;
  score: number | null;
  submittedAt: string | null;
}

interface RecentActivityProps {
  recentAttempts: RecentAttempt[];
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RecentActivity({ recentAttempts }: RecentActivityProps) {
  if (recentAttempts.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Belum ada percobaan kuis yang selesai.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-background bg-card">
      {recentAttempts.map((attempt) => (
        <li
          key={attempt.id}
          className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-sm font-medium">{attempt.userName}</p>
            <p className="text-xs text-muted-foreground">
              {attempt.quizTitle}
            </p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-medium">
              Skor: {attempt.score ?? "-"}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDateTime(attempt.submittedAt)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
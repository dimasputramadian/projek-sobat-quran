"use client";

import { ReactNode } from "react";

export function Badge({
  variant = "default",
  ...props
}: {
  variant?: "default" | "secondary" | "destructive" | "outline" | "secondary";
  children: ReactNode;
}) {
  const variants: Record<string, string> = {
    default: "bg-emerald-600 text-white",
    secondary: "bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
    destructive: "bg-red-600 text-white",
    outline: "border border-emerald-600 text-emerald-600 dark:text-emerald-400",
  };

  const className = variants[variant] || variants.default;

  return <span className={className} {...props} />;
}
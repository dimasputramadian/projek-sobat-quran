"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminShellSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname.startsWith(href) || pathname === href;

  return (
    <div
      className="w-64 border-right border-border flex flex-col py-4 bg-card dark:bg-dark-dark shadow-sm"
    >
      <div className="flex items-center justify-between px-4 mb-6">
        <span className="text-emerald-600 font-bold text-lg">SobatQuran</span>
        <span className="text-xs font-medium text-muted-foreground">Admin Panel</span>
      </div>

      <nav className="flex flex-col space-y-1">
        <Link
          href="/admin"
          className={
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted/50 dark:hover:bg-dark-muted/50 " +
            isActive("/admin")
              ? "bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300"
              : "text-muted-foreground dark:text-dark-muted"
          }
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <use href="#Users" />
          </svg>
          Dashboard
        </Link>

        <Link
          href="/admin/users"
          className={
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted/50 dark:hover:bg-dark-muted/50 " +
            isActive("/admin/users")
              ? "bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300"
              : "text-muted-foreground dark:text-dark-muted"
          }
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <use href="#Users" />
          </svg>
          Users
        </Link>

        <Link
          href="/admin/academy"
          className={
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted/50 dark:hover:bg-dark-muted/50 " +
            isActive("/admin/academy")
              ? "bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300"
              : "text-muted-foreground dark:text-dark-muted"
          }
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <use href="#Academy" />
          </svg>
          Academy
        </Link>
      </nav>

      <div className="mt-6 pt-4 border-t border-border">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <use href="#ArrowLeft" />
          </svg>
          Kembali ke Aplikasi
        </Link>
      </div>
    </div>
  );
}
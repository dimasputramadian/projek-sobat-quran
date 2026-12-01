"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Clock,
  GraduationCap,
  Home,
  LogIn,
  Moon,
  Settings,
  Sun,
} from "lucide-react";
import { SobatQuranLogo } from "@/components/brand/Logo";
import { AvatarSvg } from "@/components/brand/Avatars";
import { useTheme } from "@/components/theme/ThemeProvider";
import { RenunganSejenakModal } from "@/components/reflection/RenunganSejenakModal";

export interface ShellUser {
  id: string;
  email: string | null;
  fullName: string;
  avatarId: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Beranda", icon: Home, matchPrefix: "/dashboard" },
  { href: "/quran", label: "Al-Qur'an", icon: BookOpen, matchPrefix: "/quran" },
  { href: "/prayer", label: "Jadwal Salat", icon: Clock, matchPrefix: "/prayer" },
  { href: "/settings", label: "Profil", icon: Settings, matchPrefix: "/settings" },
];

export function AppShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user?: ShellUser | null;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  const isActive = (item: NavItem) => {
    if (item.matchPrefix) {
      return pathname === item.href || pathname.startsWith(`${item.matchPrefix}/`);
    }
    return pathname === item.href;
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-border bg-card px-4 py-6">
        <Link href="/" className="flex items-center gap-3 px-2 mb-8">
          <SobatQuranLogo className="h-9 w-9 shrink-0" />
          <div>
            <span className="block text-base font-bold tracking-tight text-emerald-700 dark:text-emerald-400">
              Sobat Quran
            </span>
            <span className="block text-[11px] text-muted-foreground">
              Teman Ibadah Harian
            </span>
          </div>
        </Link>

        <nav className="flex-1 space-y-1.5" aria-label="Navigasi Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-700 text-white shadow-sm dark:bg-emerald-600"
                    : "text-slate-600 hover:bg-muted hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Academy placeholder - Hari 2 */}
          <div
            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 dark:text-slate-500 cursor-not-allowed select-none"
            aria-disabled="true"
          >
            <span className="flex items-center gap-3">
              <GraduationCap className="h-4.5 w-4.5 shrink-0" />
              <span>Academy</span>
            </span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              Segera hadir
            </span>
          </div>
        </nav>

        <div className="mt-auto space-y-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center justify-between rounded-xl border border-border px-3.5 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            <span>Mode Tampilan</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              {theme === "dark" ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-amber-400" /> Gelap
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-500" /> Terang
                </>
              )}
            </span>
          </button>

          {user ? (
            <Link
              href="/settings"
              className="flex items-center gap-3 rounded-xl bg-muted/60 p-2.5 hover:bg-muted transition"
            >
              <AvatarSvg avatarId={user.avatarId} className="h-9 w-9 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user.fullName || "Sobat Quran"}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </Link>
          ) : (
            <Link
              href="/login"
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
            >
              <LogIn className="h-4 w-4" />
              Masuk / Daftar
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/90 backdrop-blur px-4 py-3 md:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <SobatQuranLogo className="h-8 w-8 shrink-0" />
            <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
              Sobat Quran
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Ubah tema"
              className="rounded-xl border border-border p-2 text-muted-foreground hover:bg-muted"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>

            {user ? (
              <Link href="/settings" aria-label="Profil">
                <AvatarSvg avatarId={user.avatarId} className="h-8 w-8" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Masuk
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 md:px-8 md:py-8 md:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur md:hidden pb-safe"
        aria-label="Navigasi Bawah"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                  active
                    ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                    : "text-muted-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-full px-1">{item.label}</span>
              </Link>
            );
          })}
          <div
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-slate-400 dark:text-slate-500 select-none"
            aria-disabled="true"
          >
            <GraduationCap className="h-5 w-5" />
            <span>Segera</span>
          </div>
        </div>
      </nav>

      {/* Hanya user login yang melihat renungan; halaman auth/landing tidak pakai AppShell. */}
      {user ? <RenunganSejenakModal /> : null}
    </div>
  );
}

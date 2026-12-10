import { Suspense } from "react";
import { PrayerPushListener } from "@/components/prayer/PrayerPushListener";
import { connection } from "next/server";
import { AppShell, type ShellUser } from "@/components/layout/AppShell";
import { createClient } from "@/lib/supabase/server";
import { getShellUser } from "@/lib/supabase/queries";

// Shared app shell (route group `(app)`): satu AppShell persisten, tidak
// remount per halaman. Auth ringan (`getShellUser`, `React.cache`-dedup).
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <ShellWithAuth>{children}</ShellWithAuth>
    </Suspense>
  );
}

async function ShellWithAuth({ children }: { children: React.ReactNode }) {
  await connection();

  const supabase = await createClient();
  const shell = await getShellUser(supabase);

  const shellUser: ShellUser | null = shell.user
    ? {
        id: shell.user.id,
        email: shell.user.email,
        fullName: shell.profile?.full_name || "Sobat Quran",
        avatarId: shell.profile?.avatar_id || "avatar-1",
        // Role dari database (profiles.role), bukan localStorage/user_metadata.
        role: shell.profile?.role === "admin" ? "admin" : "member",
      }
    : null;

  return (
    <AppShell user={shellUser}>
      {shellUser && <PrayerPushListener userId={shellUser.id} />}
      {children}
    </AppShell>
  );
}

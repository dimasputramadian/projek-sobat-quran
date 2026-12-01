import { Suspense } from "react";
import { connection } from "next/server";

import { AvatarSvg } from "@/components/brand/Avatars";
import SettingsForm from "@/components/settings/SettingsForm";
import { LogoutButton } from "@/components/settings/LogoutButton";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserContext } from "@/lib/supabase/queries";

export const metadata = {
  title: "Profil & Pengaturan",
};

export default function SettingsPage() {
  return (
    <Suspense
      fallback={<p role="status">Memuat pengaturan...</p>}
    >
      <SettingsPageContent />
    </Suspense>
  );
}

async function SettingsPageContent() {
  await connection();

  const supabase = await createClient();
  const ctx = await getCurrentUserContext(supabase);

  const profile = ctx.profile;
  const displayName = profile?.full_name || "Sobat Quran";
  const avatarId = profile?.avatar_id || "avatar-1";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">
          Profil
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola nama, username, dan avatar kamu.
        </p>
      </header>

      {/* Ringkasan profil */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-4">
          <AvatarSvg
            avatarId={avatarId}
            className="h-16 w-16 shrink-0"
          />

          <div className="min-w-0">
            <p className="truncate text-lg font-bold">
              {displayName}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {ctx.user?.email || ""}
            </p>
          </div>
        </div>
      </section>

      {/* Form edit profil */}
      {ctx.user ? (
        <>
          <SettingsForm
            user={{
              id: ctx.user.id,
              email: ctx.user.email,
            }}
            profile={
              profile
                ? {
                    full_name: profile.full_name,
                    username: profile.username,
                    avatar_id: profile.avatar_id,
                  }
                : null
            }
          />

          {/* Preferensi salat */}
          <section className="rounded-2xl border border-border bg-card p-6">
            <p className="text-sm font-bold">
              Pengingat Waktu Salat
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Atur kota salat & waktu reminder di halaman Jadwal Salat.
            </p>
          </section>

          <LogoutButton />
        </>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-6 text-center">
          <p className="text-muted-foreground">
            Masuk untuk mengedit profilmu
          </p>
        </div>
      )}
    </div>
  );
}
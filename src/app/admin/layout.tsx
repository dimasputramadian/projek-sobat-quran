import { Suspense } from "react";
import { connection } from "next/server";

import { requireAdmin } from "@/lib/admin-auth";

import AdminShellSidebar from "@/components/admin/AdminShellSidebar";
import AdminShellHeader from "@/components/admin/AdminShellHeader";

type AdminShellUser = {
  full_name: string | null;
  username: string | null;
};

type AdminShellData = {
  user: AdminShellUser;
  role: "admin";
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <ProtectedAdminLayout>{children}</ProtectedAdminLayout>
    </Suspense>
  );
}

async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  /**
   * Next.js 16 + cacheComponents:
   * Semua auth/session/database access setelah connection()
   * supaya layout ini dievaluasi request-time.
   */
  await connection();

  /**
   * requireAdmin() harus:
   * - cek Supabase auth.getUser()
   * - cek profiles.role === "admin"
   * - throw/deny kalau bukan admin
   *
   * Expected return:
   * {
   *   supabase,
   *   user
   * }
   */
  const { supabase, user } = await requireAdmin();

  /**
   * Ambil data profil dari database.
   *
   * Jangan gunakan user_metadata.role sebagai sumber role.
   * Role authorization sudah diverifikasi requireAdmin().
   */
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, username, role")
    .eq("id", user.id)
    .single();

  if (profileError) {
    console.error("Gagal memuat profile admin:", profileError);
  }

  const admin: AdminShellData = {
    user: {
      full_name:
        profile?.full_name ??
        user.user_metadata?.full_name ??
        user.user_metadata?.name ??
        null,

      username:
        profile?.username ??
        user.user_metadata?.username ??
        user.email?.split("@")[0] ??
        null,
    },

    // Aman di-hardcode karena requireAdmin() di atas
    // sudah memverifikasi profiles.role === "admin".
    role: "admin",
  };

  return <AdminShell admin={admin}>{children}</AdminShell>;
}

interface AdminShellProps {
  admin: AdminShellData;
  children: React.ReactNode;
}

function AdminShell({
  admin,
  children,
}: AdminShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <AdminShellHeader admin={admin} />

      <div className="flex min-h-0">
        <AdminShellSidebar />

        <main className="page-content min-w-0 flex-1 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

function AdminShellSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-16 border-b border-border bg-card" />

      <div className="flex">
        <div className="hidden min-h-[calc(100vh-4rem)] w-64 border-r border-border bg-card lg:block" />

        <main className="flex-1 p-4 md:p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 rounded bg-muted" />
            <div className="h-4 w-72 rounded bg-muted" />

            <div className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="h-28 rounded-lg bg-muted" />
              <div className="h-28 rounded-lg bg-muted" />
              <div className="h-28 rounded-lg bg-muted" />
              <div className="h-28 rounded-lg bg-muted" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
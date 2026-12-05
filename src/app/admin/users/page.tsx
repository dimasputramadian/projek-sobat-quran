import React, { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { RoleButton } from "./RoleButton";

const PAGE_SIZE = 20;

type ProfileRow = {
  id: string;
  full_name: string | null;
  username: string | null;
  role: string;
  created_at: string;
};

type SearchParams = Promise<{ page?: string | string[] }>;

export default function AdminUsers({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<UsersSkeleton />}>
      <AdminUsersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminUsersContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { user: currentAdmin } = await requireAdmin();

  const supa = (await createClient()) as NonNullable<
    Awaited<ReturnType<typeof createClient>>
  >;

  if (!supa) {
    return <p className="text-red-600">Supabase belum dikonfigurasi.</p>;
  }

  const params = await searchParams;
  const rawPage = Array.isArray(params.page) ? params.page[0] : params.page;
  const parsedPage = Number.parseInt(rawPage ?? "1", 10);
  const requestedPage =
    Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  // Count first so an out-of-range ?page= is clamped to the last page.
  const { count, error: countError } = await supa
    .from("profiles")
    .select("id", { count: "exact", head: true });

  if (countError) {
    console.error("Error counting profiles:", countError);
    return (
      <main className="p-4 md:p-6 max-w-7xl mx-auto">
        <p className="text-red-600">
          Gagal memuat data user: {countError.message}
        </p>
      </main>
    );
  }

  const totalUsers = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalUsers / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data: profilesData, error: profilesError } = await supa
    .from("profiles")
    .select("id, full_name, username, role, created_at")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (profilesError) {
    console.error("Error fetching profiles:", profilesError);
    return (
      <main className="p-4 md:p-6 max-w-7xl mx-auto">
        <p className="text-red-600">
          Gagal memuat data user: {profilesError.message}
        </p>
      </main>
    );
  }

  const profiles = (profilesData ?? []) as ProfileRow[];
  const firstOnPage = totalUsers === 0 ? 0 : from + 1;
  const lastOnPage = from + profiles.length;

  return (
    <main className="p-4 md:p-6 max-w-7xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          Pengelolaan User
        </h1>
        <p className="text-muted-foreground mt-1">
          Daftar semua user dalam sistem ({totalUsers} user)
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border divide-gray-200 dark:divide-gray-700">
          <thead>
            <tr>
              <th className="text-left">Nama</th>
              <th className="text-left">Username</th>
              <th className="text-left">Role</th>
              <th className="text-left">Dibuat</th>
              <th className="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {profiles.length > 0 ? (
              profiles.map((profile) => {
                const isSelf = profile.id === currentAdmin.id;

                return (
                  <tr
                    key={profile.id}
                    className="border-b transition-colors hover:bg-muted/50 dark:hover:bg-dark-muted/50"
                  >
                    <td className="font-medium">
                      {profile.full_name || "Tanpa nama"}
                      {isSelf && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (Anda)
                        </span>
                      )}
                    </td>
                    <td className="text-sm">{profile.username || "-"}</td>
                    <td>
                      <span className={getRoleClass(profile.role)}>
                        {profile.role}
                      </span>
                    </td>
                    <td className="text-sm text-muted-foreground">
                      {formatDate(profile.created_at)}
                    </td>
                    <td className="text-right">
                      <RoleButton
                        userId={profile.id}
                        displayName={profile.full_name || "user ini"}
                        role={profile.role}
                        isSelf={isSelf}
                      />
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="text-center py-8 text-muted-foreground">
                  Tidak ada user terdaftar
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <nav
        aria-label="Navigasi halaman user"
        className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-sm text-muted-foreground">
          {totalUsers === 0
            ? "Tidak ada data"
            : `Menampilkan ${firstOnPage}-${lastOnPage} dari ${totalUsers} user`}
        </p>

        <div className="flex items-center gap-3">
          {currentPage > 1 ? (
            <Link
              href={pageHref(currentPage - 1)}
              className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/50"
            >
              Sebelumnya
            </Link>
          ) : (
            <span className="rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground opacity-60">
              Sebelumnya
            </span>
          )}

          <span className="text-sm text-muted-foreground">
            Halaman {currentPage} dari {totalPages}
          </span>

          {currentPage < totalPages ? (
            <Link
              href={pageHref(currentPage + 1)}
              className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/50"
            >
              Berikutnya
            </Link>
          ) : (
            <span className="rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground opacity-60">
              Berikutnya
            </span>
          )}
        </div>
      </nav>
    </main>
  );
}

function pageHref(page: number): string {
  return page <= 1 ? "/admin/users" : `/admin/users?page=${page}`;
}

function getRoleClass(role: string): string {
  if (role === "admin") {
    return "inline-flex items-center gap-2 px-2 rounded text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300";
  }

  return "inline-flex items-center gap-2 px-2 rounded text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function UsersSkeleton() {
  return <div className="p-8 text-center">Loading...</div>;
}

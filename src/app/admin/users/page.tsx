import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";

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

type SearchParams = Promise<{
  page?: string | string[];
}>;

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
  /**
   * Next.js 16 + cacheComponents.
   * Semua request-time data harus dieksekusi setelah connection().
   */
  await connection();

  /**
   * Server-side authorization.
   */
  const { user: currentAdmin } = await requireAdmin();

  const supa = (await createClient()) as NonNullable<
    Awaited<ReturnType<typeof createClient>>
  >;

  if (!supa) {
    return (
      <main className="mx-auto max-w-7xl p-4 md:p-6">
        <p className="text-red-600">
          Supabase belum dikonfigurasi.
        </p>
      </main>
    );
  }

  /**
   * ============================================================
   * Pagination
   * ============================================================
   */

  const params = await searchParams;

  const rawPage = Array.isArray(params.page)
    ? params.page[0]
    : params.page;

  const parsedPage = Number.parseInt(rawPage ?? "1", 10);

  const requestedPage =
    Number.isFinite(parsedPage) && parsedPage > 0
      ? parsedPage
      : 1;

  /**
   * Count dahulu supaya page yang terlalu besar dapat
   * di-clamp ke halaman terakhir.
   */
  const { count, error: countError } = await supa
    .from("profiles")
    .select("id", {
      count: "exact",
      head: true,
    });

  if (countError) {
    console.error("Error counting profiles:", countError);

    return (
      <main className="mx-auto max-w-7xl p-4 md:p-6">
        <p className="text-red-600">
          Gagal memuat data user: {countError.message}
        </p>
      </main>
    );
  }

  const totalUsers = count ?? 0;

  const totalPages = Math.max(
    1,
    Math.ceil(totalUsers / PAGE_SIZE)
  );

  const currentPage = Math.min(
    requestedPage,
    totalPages
  );

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  /**
   * ============================================================
   * Profiles
   * ============================================================
   */

  const { data: profilesData, error: profilesError } =
    await supa
      .from("profiles")
      .select(
        "id, full_name, username, role, created_at"
      )
      .order("created_at", {
        ascending: false,
      })
      .range(from, to);

  if (profilesError) {
    console.error(
      "Error fetching profiles:",
      profilesError
    );

    return (
      <main className="mx-auto max-w-7xl p-4 md:p-6">
        <p className="text-red-600">
          Gagal memuat data user:{" "}
          {profilesError.message}
        </p>
      </main>
    );
  }

  const profiles =
    (profilesData ?? []) as ProfileRow[];

  const firstOnPage =
    totalUsers === 0 ? 0 : from + 1;

  const lastOnPage =
    totalUsers === 0
      ? 0
      : from + profiles.length;

  return (
    <main className="mx-auto max-w-7xl p-4 md:p-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
          Pengelolaan User
        </h1>

        <p className="mt-1 text-muted-foreground">
          Daftar semua user dalam sistem (
          {totalUsers} user)
        </p>
      </header>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-muted/40">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium">
                Nama
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Username
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Role
              </th>

              <th className="px-4 py-3 text-left text-sm font-medium">
                Dibuat
              </th>

              <th className="px-4 py-3 text-right text-sm font-medium">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {profiles.length > 0 ? (
              profiles.map((profile) => {
                const isSelf =
                  profile.id === currentAdmin.id;

                return (
                  <tr
                    key={profile.id}
                    className="transition-colors hover:bg-muted/50"
                  >
                    <td className="px-4 py-3 font-medium">
                      {profile.full_name ||
                        "Tanpa nama"}

                      {isSelf && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (Anda)
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-sm">
                      {profile.username || "-"}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={getRoleClass(
                          profile.role
                        )}
                      >
                        {profile.role}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {formatDate(
                        profile.created_at
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <RoleButton
                        userId={profile.id}
                        displayName={
                          profile.full_name ||
                          profile.username ||
                          "user ini"
                        }
                        role={profile.role}
                        isSelf={isSelf}
                      />
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Tidak ada user terdaftar
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <nav
        aria-label="Navigasi halaman user"
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-sm text-muted-foreground">
          {totalUsers === 0
            ? "Tidak ada data"
            : `Menampilkan ${firstOnPage}-${lastOnPage} dari ${totalUsers} user`}
        </p>

        <div className="flex items-center gap-3">
          {currentPage > 1 ? (
            <Link
              href={pageHref(
                currentPage - 1
              )}
              className="rounded-md border border-border px-3 py-1.5 text-sm transition hover:bg-muted/50"
            >
              Sebelumnya
            </Link>
          ) : (
            <span className="cursor-not-allowed rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground opacity-50">
              Sebelumnya
            </span>
          )}

          <span className="whitespace-nowrap text-sm text-muted-foreground">
            Halaman {currentPage} dari{" "}
            {totalPages}
          </span>

          {currentPage < totalPages ? (
            <Link
              href={pageHref(
                currentPage + 1
              )}
              className="rounded-md border border-border px-3 py-1.5 text-sm transition hover:bg-muted/50"
            >
              Berikutnya
            </Link>
          ) : (
            <span className="cursor-not-allowed rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground opacity-50">
              Berikutnya
            </span>
          )}
        </div>
      </nav>
    </main>
  );
}

function pageHref(page: number): string {
  return page <= 1
    ? "/admin/users"
    : `/admin/users?page=${page}`;
}

function getRoleClass(
  role: string
): string {
  if (role === "admin") {
    return [
      "inline-flex items-center rounded",
      "bg-emerald-100 px-2 py-1",
      "text-xs font-medium text-emerald-800",
      "dark:bg-emerald-900",
      "dark:text-emerald-300",
    ].join(" ");
  }

  return [
    "inline-flex items-center rounded",
    "bg-slate-100 px-2 py-1",
    "text-xs font-medium text-slate-700",
    "dark:bg-slate-800",
    "dark:text-slate-300",
  ].join(" ");
}

function formatDate(
  value: string
): string {
  /**
   * new Date(value) aman karena input berasal dari timestamp DB.
   * Ini bukan current-time seperti Date.now() / new Date().
   */
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(
    "id-ID",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",

      // Supaya hasil deterministic antara environment.
      timeZone: "Asia/Jakarta",
    }
  );
}

function UsersSkeleton() {
  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6">
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-muted" />
        <div className="h-4 w-72 rounded bg-muted" />

        <div className="mt-6 h-64 rounded-lg bg-muted" />
      </div>
    </div>
  );
}
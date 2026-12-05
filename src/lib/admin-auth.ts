// Server-side admin authorization helper.
// Uses the existing public.is_admin()/public.profiles.role data from Day 2 schema.
// Verifies: user authenticated AND profiles.role = 'admin'.

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export type AdminAuthStatus = 401 | 403 | 503;

export class AdminAuthError extends Error {
  readonly status: AdminAuthStatus;

  constructor(message: string, status: AdminAuthStatus) {
    super(message);
    this.name = "AdminAuthError";
    this.status = status;
  }
}

export type AdminContext = {
  supabase: SupabaseClient;
  user: User;
};

/**
 * Verifies that the current request belongs to an authenticated admin.
 * Throws AdminAuthError with a matching HTTP status (401/403/503) so both
 * Server Components and Route Handlers can act on the failure consistently.
 */
export async function requireAdmin(): Promise<AdminContext> {
  // Create supabase client for server-side use (awaited, never service_role).
  const supabase = await createClient();

  if (!supabase) {
    throw new AdminAuthError("Supabase belum dikonfigurasi", 503);
  }

  // 1. Get authenticated user from the verified Supabase session.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new AdminAuthError("Unauthorized", 401);
  }

  // 2. Get profile from database to verify role (never trust client claims).
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new AdminAuthError("Profil user tidak ditemukan", 403);
  }

  // 3. Verify role is 'admin'.
  if (profile.role !== "admin") {
    throw new AdminAuthError("Forbidden: Admin access required", 403);
  }

  return { supabase, user };
}

/**
 * Converts an authorization failure into a JSON response with the correct
 * HTTP status (401/403/503) for admin Route Handlers.
 */
export function adminErrorResponse(error: unknown): NextResponse {
  if (error instanceof AdminAuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }

  return NextResponse.json(
    { error: "Gagal memverifikasi akses admin" },
    { status: 500 }
  );
}

/**
 * Helper untuk API routes admin.
 * Usage: export const GET = authAdmin(GET)
 */
export function authAdmin(
  handler: (
    supabase: SupabaseClient,
    user: User,
    request: Request
  ) => Promise<Response>
) {
  return async (request: Request): Promise<Response> => {
    try {
      const { supabase, user } = await requireAdmin();
      return await handler(supabase, user, request);
    } catch (error) {
      if (error instanceof AdminAuthError) {
        return NextResponse.json(
          { error: error.message },
          { status: error.status }
        );
      }

      return NextResponse.json(
        { error: "Gagal memverifikasi akses admin" },
        { status: 500 }
      );
    }
  };
}

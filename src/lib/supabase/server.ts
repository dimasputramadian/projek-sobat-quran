// Catatan: file ini server-only. JANGAN tambahkan direktif "use server" di sini.
// "use server" akan mendaftarkan `createClient` sebagai Server Action publik
// (lihat .next/server/server-reference-manifest.json). Client Components tidak
// boleh mengimpor modul ini; pakai "@/lib/supabase/client" untuk browser.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/env";

/**
 * Server-only module that creates a Supabase server client.
 * Uses next/headers for cookie management - this MUST NOT be imported
 * in Client Components, as it will cause a runtime error.
 *
 * Intended for use in:
 * - Server Components
 * - Server Actions
 * - API routes (next/server)
 *
 * Client Components should use createBrowserClient from "@/lib/supabase/client"
 * or the getCurrentUserContext function from "@/lib/supabase/queries".
 */
export async function createClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const { url, anonKey } = getSupabaseConfig();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: {
        name: string;
        value: string;
        options?: Record<string, unknown>;
      }[]) {
        try {
          cookiesToSet.forEach((item) => {
            const { name, value, options } = item;
            cookieStore.set(name, value, options as Parameters<typeof cookieStore.set>[2]);
          });
        } catch {
          // Dipanggil dari Server Component; middleware akan menangani refresh cookie
        }
      },
    },
  });
}
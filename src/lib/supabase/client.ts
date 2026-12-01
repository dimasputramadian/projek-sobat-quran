import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/env";

// Satu instance browser client di-share. createBrowserClient membuat store
// sesi + listener baru tiap panggil; membuatnya berulang memicu request
// berulang dan bisa mengganggu penyimpanan sesi. Null disimpan saat Supabase
// belum dikonfigurasi supaya tidak dicoba ulang terus.
let cachedClient: SupabaseClient | null | undefined;

export function createClient(): SupabaseClient | null {
  if (cachedClient !== undefined) return cachedClient;

  if (!isSupabaseConfigured()) {
    cachedClient = null;
    return null;
  }

  const { url, anonKey } = getSupabaseConfig();
  cachedClient = createBrowserClient(url, anonKey);
  return cachedClient;
}

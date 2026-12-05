/**
 * Runtime boundary for request-time data.
 * This is called at the boundary of async Server Components
 * to ensure all subsequent code runs at request time,
 * not during prerender/cache.
 *
 * Calls to Date.now(), new Date(), cookies(), headers(),
 * and request-time database queries must happen AFTER this.
 */
export async function connection(): Promise<void> {
  // No-op boundary marker.
  // Exists to delimit the request-time execution scope.
  // Real initialization (Supabase client, cookies, etc.)
  // should happen in the component body after this call.
  return undefined;
}
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Server-only Supabase client using the service role key.
 *
 * The browser never talks to Supabase directly — every read and write goes
 * through Next.js server code that has already checked the session cookie.
 * That keeps the service role key off the client and means the database
 * tables can stay locked behind RLS with no policies at all.
 */
let cached: ReturnType<typeof createClient<Database>> | null = null;

export function db() {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy .env.local.example to .env.local and fill it in.",
    );
  }

  cached = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

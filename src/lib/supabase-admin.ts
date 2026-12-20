import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./db";

let client: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  const { url, serviceRole } = supabaseConfig();
  if (!url || !serviceRole) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }
  client ??= createClient(url, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

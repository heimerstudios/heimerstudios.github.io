import { createClient } from "npm:@supabase/supabase-js@2.120.1";
const url = Deno.env.get("SUPABASE_URL")!;
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

function key(keys: string, legacy: string) {
  const current = JSON.parse(Deno.env.get(keys) || "{}").default;
  const value = current || Deno.env.get(legacy);
  if (!value) throw new Error("Missing backend configuration");
  return value;
}

export function edgeClient(token?: string) {
  if (token)
    return createClient(url, key("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), {
      auth,
      global: { headers: { Authorization: "Bearer " + token } },
    });
  return createClient(url, key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), { auth });
}

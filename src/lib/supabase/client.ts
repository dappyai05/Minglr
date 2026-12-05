import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let runtimeUrl = "";
let runtimeAnonKey = "";

export function setSupabaseRuntimeConfig(url?: string, anonKey?: string) {
  if (url?.trim()) runtimeUrl = url.trim();
  if (anonKey?.trim()) runtimeAnonKey = anonKey.trim();
}

function getEffectiveConfig() {
  const url = (
    runtimeUrl ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const key = (
    runtimeAnonKey ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  return { url, key };
}

export function isSupabaseClientConfigured(): boolean {
  const { url, key } = getEffectiveConfig();
  return Boolean(
    url &&
      key &&
      url.startsWith("https://") &&
      key.length > 20 &&
      !url.includes("your-project")
  );
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseClientConfigured()) return null;
  if (!cachedClient) {
    const { url, key } = getEffectiveConfig();
    cachedClient = createBrowserClient(url, key);
  }
  return cachedClient;
}

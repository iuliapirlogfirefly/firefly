/**
 * Supabase server client — disabled while SUPABASE_ENABLED = false.
 * Set SUPABASE_ENABLED = true in lib/supabase/config.ts to activate.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";
import {
  REMEMBER_COOKIE_NAME,
  authCookieOptions,
} from "./cookies";
import {
  getSupabaseAnonKey,
  getSupabaseUrl,
  isSupabaseConfigured,
  SUPABASE_DISABLED_MESSAGE,
} from "./config";

type AuthClientOptions = {
  rememberMe?: boolean;
};

export async function createAuthClient(options: AuthClientOptions = {}) {
  const rememberMe = options.rememberMe ?? true;

  if (!isSupabaseConfigured()) {
    throw new Error(SUPABASE_DISABLED_MESSAGE);
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    getSupabaseUrl()!,
    getSupabaseAnonKey()!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options: cookieOptions }) => {
              cookieStore.set(
                name,
                value,
                authCookieOptions(cookieOptions, rememberMe)
              );
            });
          } catch {
            // Called from Server Component — ignore
          }
        },
      },
    }
  );
}

export async function createClient() {
  if (!isSupabaseConfigured()) {
    throw new Error(SUPABASE_DISABLED_MESSAGE);
  }

  const cookieStore = await cookies();
  const rememberMe = cookieStore.get(REMEMBER_COOKIE_NAME)?.value === "1";

  return createServerClient<Database>(
    getSupabaseUrl()!,
    getSupabaseAnonKey()!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(
                name,
                value,
                authCookieOptions(options, rememberMe)
              )
            );
          } catch {
            // Called from Server Component — ignore
          }
        },
      },
    }
  );
}

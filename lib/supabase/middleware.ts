/**
 * Supabase session refresh — disabled while SUPABASE_ENABLED = false.
 */
import { createServerClient } from "@supabase/ssr";
import { type NextRequest } from "next/server";
import type { Database } from "@/types/database.types";
import {
  REMEMBER_COOKIE_NAME,
  authCookieOptions,
  type AuthCookieOptions,
} from "./cookies";
import {
  getSupabaseAnonKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "./config";

export type SessionCookie = {
  name: string;
  value: string;
  options: AuthCookieOptions;
};

export async function updateSession(
  request: NextRequest
): Promise<SessionCookie[]> {
  if (!isSupabaseConfigured()) return [];

  const rememberMe = request.cookies.get(REMEMBER_COOKIE_NAME)?.value === "1";
  const pending = new Map<string, SessionCookie>();

  const supabase = createServerClient<Database>(
    getSupabaseUrl()!,
    getSupabaseAnonKey()!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            pending.set(name, {
              name,
              value,
              options: authCookieOptions(options, rememberMe),
            });
          });
        },
      },
    }
  );

  await supabase.auth.getUser();

  return [...pending.values()];
}

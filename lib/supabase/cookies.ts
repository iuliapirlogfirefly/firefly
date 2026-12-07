import type { NextRequest, NextResponse } from "next/server";

export const REMEMBER_COOKIE_NAME = "ff-remember";
export const REMEMBER_ME_MAX_AGE = 60 * 60 * 24 * 90;

export type AuthCookieOptions = {
  domain?: string;
  expires?: Date;
  httpOnly?: boolean;
  maxAge?: number;
  path?: string;
  sameSite?: boolean | "lax" | "strict" | "none";
  secure?: boolean;
  partitioned?: boolean;
};

export function authCookieOptions(
  options: AuthCookieOptions | undefined,
  rememberMe: boolean
): AuthCookieOptions {
  if (options?.maxAge === 0) return { ...options };
  const { maxAge: _maxAge, expires: _expires, ...rest } = options ?? {};
  if (!rememberMe) return rest;
  return { ...rest, maxAge: REMEMBER_ME_MAX_AGE };
}

export function rememberPreferenceOptions(enabled: boolean) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: enabled ? REMEMBER_ME_MAX_AGE : 0,
  };
}

export function getSupabaseAuthCookiePrefix(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return null;

  try {
    const projectRef = new URL(url).hostname.split(".")[0];
    return `sb-${projectRef}-auth-token`;
  } catch {
    return null;
  }
}

export function clearSupabaseAuthCookies(
  request: NextRequest,
  response: NextResponse
) {
  const prefix = getSupabaseAuthCookiePrefix();
  if (!prefix) return;

  for (const cookie of request.cookies.getAll()) {
    if (cookie.name === prefix || cookie.name.startsWith(`${prefix}.`)) {
      response.cookies.set(cookie.name, "", {
        path: "/",
        maxAge: 0,
      });
    }
  }
}

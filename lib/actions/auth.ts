"use server";

import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { setRememberPreference } from "@/lib/supabase/remember-preference";
import { createAuthClient, createClient } from "@/lib/supabase/server";
import { createBusinessAccountForProfile } from "@/lib/actions/business";
import {
  getAuthenticatedHomePath,
  getSignOutRedirect,
} from "@/lib/launch/settings";
import { success, failure } from "@/lib/utils/action-result";
import { supabaseDisabled } from "@/lib/utils/supabase-guard";
import type {
  AccountType,
  ActionResult,
  BusinessType,
  Locale,
  UserRole,
} from "@/types";

function roleMatchesAccountType(
  role: UserRole,
  accountType: AccountType
): boolean {
  if (accountType === "person") return role === "user" || role === "admin";
  return role === "business_venue" || role === "business_organizer";
}

async function accountTypeMismatchError(
  accountType: AccountType
): Promise<string> {
  const t = await getTranslations("auth");
  if (accountType === "business") {
    return t("errors.personalAccount");
  }
  return t("errors.businessAccount");
}

export async function signInWithEmail(
  email: string,
  password: string,
  accountType: AccountType,
  rememberMe = true
): Promise<ActionResult<{ redirectTo: string }>> {
  const disabled = supabaseDisabled<{ redirectTo: string }>();
  if (disabled) return disabled;

  const supabase = await createAuthClient({ rememberMe });
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) return failure(error.message);

  const userId = authData.user?.id;
  if (!userId) {
    const t = await getTranslations("auth");
    return failure(t("errors.signInFailed"));
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", userId)
    .single();

  if (profileError) {
    await supabase.auth.signOut();
    return failure(profileError.message);
  }

  const role = (profile?.role as UserRole) ?? "user";

  if (!roleMatchesAccountType(role, accountType)) {
    await supabase.auth.signOut();
    return failure(await accountTypeMismatchError(accountType));
  }

  let isSuspended = profile?.is_suspended === true;
  if (
    !isSuspended &&
    (role === "business_venue" || role === "business_organizer")
  ) {
    const { data: business } = await supabase
      .from("business_accounts")
      .select("status")
      .eq("profile_id", userId)
      .single();
    isSuspended = business?.status === "suspended";
  }

  if (isSuspended) {
    await supabase.auth.signOut();
    const t = await getTranslations("auth");
    return failure(t("errors.accountSuspended"));
  }

  await setRememberPreference(rememberMe);

  return success({
    redirectTo: await getAuthenticatedHomePath(accountType === "business"),
  });
}

type SignUpOptions = {
  displayName?: string;
  businessName?: string;
  businessType?: BusinessType;
  preferredLocale?: Locale;
  billing?: {
    legalName: string;
    cui: string;
    billingAddress: string;
    billingCity: string;
    billingCounty: string;
    billingPostalCode: string;
    billingCountry?: string;
  };
};

export async function signUpWithEmail(
  email: string,
  password: string,
  accountType: AccountType,
  options: SignUpOptions = {}
): Promise<ActionResult<{ redirectTo: string }>> {
  const disabled = supabaseDisabled<{ redirectTo: string }>();
  if (disabled) return disabled;

  const t = await getTranslations("auth");

  if (accountType === "business") {
    const businessName = options.businessName?.trim();
    if (!businessName || businessName.length < 2) {
      return failure(t("errors.businessNameMin"));
    }
    if (!options.businessType) {
      return failure(t("errors.businessTypeRequired"));
    }
    if (!options.billing) {
      return failure(t("errors.billingRequired"));
    }
  }

  const supabase = await createClient();
  const displayName =
    accountType === "business"
      ? options.businessName?.trim()
      : options.displayName?.trim();

  const { data: authData, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: displayName },
    },
  });
  if (error) return failure(error.message);

  const userId = authData.user?.id;
  if (!userId) return failure(t("errors.signUpFailed"));

  if (options.preferredLocale === "en" || options.preferredLocale === "ro") {
    await supabase
      .from("profiles")
      .update({ preferred_locale: options.preferredLocale })
      .eq("id", userId);
  }

  if (accountType === "business") {
    const billing = options.billing!;
    const businessResult = await createBusinessAccountForProfile(
      supabase,
      userId,
      options.businessType!,
      options.businessName!.trim(),
      {
        legalName: billing.legalName.trim(),
        cui: billing.cui.trim(),
        billingAddress: billing.billingAddress.trim(),
        billingCity: billing.billingCity.trim(),
        billingCounty: billing.billingCounty.trim(),
        billingPostalCode: billing.billingPostalCode.trim(),
        billingCountry: (billing.billingCountry ?? "RO").trim() || "RO",
      }
    );

    if (!businessResult.success) {
      return failure(businessResult.error);
    }

    return success({
      redirectTo: await getAuthenticatedHomePath(true),
    });
  }

  return success({ redirectTo: await getAuthenticatedHomePath(false) });
}

export async function signInWithOAuth(
  provider: "google" | "apple",
  locale: string
): Promise<ActionResult<{ url: string }>> {
  const disabled = supabaseDisabled<{ url: string }>();
  if (disabled) return disabled;

  const supabase = await createClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${appUrl}/auth/callback?locale=${locale}`,
    },
  });

  if (error) return failure(error.message);
  if (!data.url) {
    const t = await getTranslations("auth");
    return failure(t("errors.oauthUrl"));
  }
  return success({ url: data.url });
}

export async function requestPasswordReset(
  email: string,
  locale: string
): Promise<ActionResult> {
  const disabled = supabaseDisabled();
  if (disabled) return disabled;

  const supabase = await createClient();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");
  const origin = appUrl.replace(
    "://fireflyapp.ro",
    "://www.fireflyapp.ro"
  );

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?locale=${locale}&next=/auth/reset-password`,
  });

  if (error) return failure(error.message);
  return success(undefined);
}

export async function updatePassword(newPassword: string): Promise<ActionResult> {
  const disabled = supabaseDisabled();
  if (disabled) return disabled;

  if (newPassword.length < 6) {
    const t = await getTranslations("auth");
    return failure(t("errors.passwordMin"));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) return failure(error.message);
  return success(undefined);
}

export async function signOut(locale: string): Promise<void> {
  const disabled = supabaseDisabled();
  if (!disabled) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  await setRememberPreference(false);
  redirect(await getSignOutRedirect(locale));
}

export async function updateProfile(data: {
  displayName?: string;
  preferredLocale?: "en" | "ro";
  newsletterOptIn?: boolean;
}): Promise<ActionResult> {
  const disabled = supabaseDisabled();
  if (disabled) return disabled;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const t = await getTranslations("auth");
    return failure(t("errors.notAuthenticated"));
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      ...(data.displayName !== undefined && { display_name: data.displayName }),
      ...(data.preferredLocale !== undefined && {
        preferred_locale: data.preferredLocale,
      }),
      ...(data.newsletterOptIn !== undefined && {
        newsletter_opt_in: data.newsletterOptIn,
      }),
    })
    .eq("id", user.id);

  if (error) return failure(error.message);
  return success(undefined);
}

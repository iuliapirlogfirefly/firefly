"use server";

import { EVENT_TYPES } from "@/lib/constants/event-types";
import { normalizeGenres } from "@/lib/constants/genres";
import { trackAnalytics } from "@/lib/actions/analytics";
import { getSession, requireAuth, requireRole } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils/slug";
import { success, failure } from "@/lib/utils/action-result";
import { supabaseDisabled } from "@/lib/utils/supabase-guard";
import type { ActionResult, EventType } from "@/types";

const EVENT_TYPE_SET = new Set<string>(EVENT_TYPES);
const URL_MAX = 300;
const TEXT_MAX = 2000;

export type HostProfileInput = {
  coverImageUrl?: string | null;
  aboutEn?: string;
  aboutRo?: string;
  address?: string;
  lat?: number | null;
  lng?: number | null;
  gallery?: string[];
  websiteUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  facebookUrl?: string;
  genres?: string[];
  locationTypes?: string[];
  specialOfferEn?: string;
  specialOfferRo?: string;
  contactEmail?: string;
  contactPhone?: string;
};

function cleanText(value: string | undefined, max = TEXT_MAX): string {
  return (value ?? "").trim().slice(0, max);
}

function cleanUrl(value: string | undefined): string | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;
  if (trimmed.length > URL_MAX) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}

async function uniqueSlug(
  name: string,
  businessAccountId: string
): Promise<string> {
  const admin = createAdminClient();
  const base = slugify(name).slice(0, 48) || "host";
  const candidates = [
    base,
    `${base}-${businessAccountId.slice(0, 4)}`,
    `${base}-${businessAccountId.slice(0, 8)}`,
  ];
  for (const slug of candidates) {
    const { data } = await admin
      .from("host_profiles")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!data) return slug;
  }
  return `${base}-${businessAccountId.slice(0, 8)}`;
}

export async function saveHostProfile(
  input: HostProfileInput
): Promise<ActionResult> {
  const disabled = supabaseDisabled();
  if (disabled) return disabled;

  try {
    const session = await getSession();
    requireRole(session, ["business_venue", "business_organizer"]);
    if (!session.businessAccountId) return failure("Business account required");

    const admin = createAdminClient();
    const { data: business, error: businessError } = await admin
      .from("business_accounts")
      .select("id, name, type, status")
      .eq("id", session.businessAccountId)
      .single();
    if (businessError || !business) return failure("Business account required");
    if (business.status !== "approved") {
      return failure("Approved business account required");
    }

    const website = cleanUrl(input.websiteUrl);
    const instagram = cleanUrl(input.instagramUrl);
    const tiktok = cleanUrl(input.tiktokUrl);
    const facebook = cleanUrl(input.facebookUrl);
    if (
      (input.websiteUrl?.trim() && !website) ||
      (input.instagramUrl?.trim() && !instagram) ||
      (input.tiktokUrl?.trim() && !tiktok) ||
      (input.facebookUrl?.trim() && !facebook)
    ) {
      return failure("Links must be http or https URLs");
    }

    const email = cleanText(input.contactEmail, 200);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return failure("Enter a valid contact email");
    }

    const genres = normalizeGenres(input.genres ?? []);
    const locationTypes = (input.locationTypes ?? []).filter(
      (value): value is EventType => EVENT_TYPE_SET.has(value)
    );
    const gallery = (input.gallery ?? [])
      .map((url) => url.trim())
      .filter(Boolean)
      .slice(0, 12);
    const address = cleanText(input.address, 300);
    const hasPin =
      address.length > 0 &&
      typeof input.lat === "number" &&
      typeof input.lng === "number" &&
      Number.isFinite(input.lat) &&
      Number.isFinite(input.lng);

    const { data: existing, error: existingError } = await admin
      .from("host_profiles")
      .select("id, slug")
      .eq("business_account_id", business.id)
      .maybeSingle();
    if (existingError) return failure(existingError.message);

    const payload = {
      display_name: business.name,
      kind: business.type === "organizer" ? "organizer" : "venue",
      cover_image_url: input.coverImageUrl?.trim() || null,
      about: {
        en: cleanText(input.aboutEn),
        ro: cleanText(input.aboutRo),
      },
      address: hasPin ? address : null,
      lat: hasPin ? input.lat : null,
      lng: hasPin ? input.lng : null,
      gallery,
      website_url: website,
      instagram_url: instagram,
      tiktok_url: tiktok,
      facebook_url: facebook,
      genres,
      location_types: locationTypes,
      special_offer: {
        en: cleanText(input.specialOfferEn, 500),
        ro: cleanText(input.specialOfferRo, 500),
      },
      contact_email: email || null,
      contact_phone: cleanText(input.contactPhone, 40) || null,
    };

    if (existing) {
      const { error } = await admin
        .from("host_profiles")
        .update(payload)
        .eq("id", existing.id);
      if (error) return failure(error.message);
    } else {
      const { error } = await admin.from("host_profiles").insert({
        ...payload,
        business_account_id: business.id,
        slug: await uniqueSlug(business.name, business.id),
      });
      if (error) return failure(error.message);
    }

    return success(undefined);
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Failed to save profile");
  }
}

export async function saveHost(hostProfileId: string): Promise<ActionResult> {
  const disabled = supabaseDisabled();
  if (disabled) return disabled;

  try {
    const session = await getSession();
    const userId = requireAuth(session);
    const admin = createAdminClient();
    const { data: profile, error: profileError } = await admin
      .from("host_profiles")
      .select("id, entitled_until")
      .eq("id", hostProfileId)
      .maybeSingle();
    if (profileError) return failure(profileError.message);
    if (
      !profile?.entitled_until ||
      new Date(profile.entitled_until).getTime() <= Date.now()
    ) {
      return failure("This profile is not public");
    }

    const { error } = await admin.from("host_saves").upsert(
      { user_id: userId, host_profile_id: hostProfileId },
      { onConflict: "user_id,host_profile_id" }
    );
    if (error) return failure(error.message);
    await trackAnalytics("save", "host", hostProfileId);
    return success(undefined);
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Failed to save host");
  }
}

export async function unsaveHost(hostProfileId: string): Promise<ActionResult> {
  const disabled = supabaseDisabled();
  if (disabled) return disabled;

  try {
    const session = await getSession();
    const userId = requireAuth(session);
    const admin = createAdminClient();
    const { error } = await admin
      .from("host_saves")
      .delete()
      .eq("user_id", userId)
      .eq("host_profile_id", hostProfileId);
    if (error) return failure(error.message);
    return success(undefined);
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Failed to unsave host");
  }
}

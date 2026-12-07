import { EVENT_TYPES } from "@/lib/constants/event-types";
import { normalizeGenres } from "@/lib/constants/genres";
import { mapEventToListItem } from "@/lib/queries/events";
import type { Json } from "@/types/database.types";
import type { EventType, Genre, Locale } from "@/types";
import type { EventListItem } from "@/types/events";

export type HostKind = "venue" | "organizer";
export type HostPlan = "month" | "year";

export type HostCard = {
  id: string;
  slug: string;
  name: string;
  kind: HostKind;
  coverImageUrl: string | null;
  address: string | null;
  genres: Genre[];
  upcomingCount: number;
  saved: boolean;
};

export type HostProfile = HostCard & {
  about: string;
  lat: number | null;
  lng: number | null;
  gallery: string[];
  websiteUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  facebookUrl: string | null;
  locationTypes: EventType[];
  specialOffer: string;
  contactEmail: string | null;
  contactPhone: string | null;
  upcoming: EventListItem[];
};

export type HostProfileDraft = {
  name: string;
  kind: HostKind;
  slug: string | null;
  coverImageUrl: string | null;
  aboutEn: string;
  aboutRo: string;
  address: string;
  lat: number | null;
  lng: number | null;
  gallery: string[];
  websiteUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  genres: Genre[];
  locationTypes: EventType[];
  specialOfferEn: string;
  specialOfferRo: string;
  contactEmail: string;
  contactPhone: string;
  entitledUntil: string | null;
  live: boolean;
  saveCount: number;
  viewCount: number;
};

export type HostBusinessOption = {
  id: string;
  name: string;
};

const EVENT_TYPE_SET = new Set<string>(EVENT_TYPES);

function localeText(value: Json, locale: Locale): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const record = value as Record<string, Json | undefined>;
  const preferred = record[locale];
  if (typeof preferred === "string" && preferred.trim()) return preferred;
  const en = record.en;
  const ro = record.ro;
  if (typeof en === "string" && en.trim()) return en;
  return typeof ro === "string" ? ro : "";
}

function bothTexts(value: Json): { en: string; ro: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { en: "", ro: "" };
  }
  const record = value as Record<string, Json | undefined>;
  return {
    en: typeof record.en === "string" ? record.en : "",
    ro: typeof record.ro === "string" ? record.ro : "",
  };
}

function asKind(value: string): HostKind {
  return value === "organizer" ? "organizer" : "venue";
}

function asEventTypes(values: string[]): EventType[] {
  return values.filter((value): value is EventType => EVENT_TYPE_SET.has(value));
}

function isLive(entitledUntil: string | null, now = Date.now()): boolean {
  return Boolean(entitledUntil) && new Date(entitledUntil!).getTime() > now;
}

async function upcomingCounts(
  businessIds: string[]
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (businessIds.length === 0) return counts;

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("business_account_id")
    .in("business_account_id", businessIds)
    .eq("status", "published")
    .gt("starts_at", new Date().toISOString());
  if (error) throw error;

  for (const row of data ?? []) {
    if (!row.business_account_id) continue;
    counts.set(
      row.business_account_id,
      (counts.get(row.business_account_id) ?? 0) + 1
    );
  }
  return counts;
}

export async function getHostDirectory(
  locale: Locale,
  kind: HostKind | "all" = "all",
  userId: string | null = null
): Promise<HostCard[]> {
  const { isSupabaseConfigured, shouldUseMockData } = await import(
    "@/lib/supabase/config"
  );
  if (shouldUseMockData() || !isSupabaseConfigured()) return [];

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  let query = supabase
    .from("host_profiles")
    .select(
      "id, slug, display_name, kind, cover_image_url, address, genres, business_account_id, entitled_until"
    )
    .gt("entitled_until", new Date().toISOString())
    .order("display_name", { ascending: true });
  if (kind !== "all") query = query.eq("kind", kind);

  const { data, error } = await query;
  if (error) throw error;
  const rows = data ?? [];
  const counts = await upcomingCounts(rows.map((row) => row.business_account_id));

  let saved = new Set<string>();
  if (userId && rows.length > 0) {
    const { data: saves, error: savesError } = await supabase
      .from("host_saves")
      .select("host_profile_id")
      .eq("user_id", userId)
      .in(
        "host_profile_id",
        rows.map((row) => row.id)
      );
    if (savesError) throw savesError;
    saved = new Set((saves ?? []).map((row) => row.host_profile_id));
  }

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.display_name,
    kind: asKind(row.kind),
    coverImageUrl: row.cover_image_url,
    address: row.kind === "venue" ? row.address : null,
    genres: normalizeGenres(row.genres).slice(0, 2),
    upcomingCount: counts.get(row.business_account_id) ?? 0,
    saved: saved.has(row.id),
  }));
}

export async function getHostBySlug(
  slug: string,
  locale: Locale,
  userId: string | null = null
): Promise<HostProfile | null> {
  const { isSupabaseConfigured, shouldUseMockData } = await import(
    "@/lib/supabase/config"
  );
  if (shouldUseMockData() || !isSupabaseConfigured()) return null;

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("host_profiles")
    .select("*")
    .eq("slug", slug)
    .gt("entitled_until", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select("*")
    .eq("business_account_id", data.business_account_id)
    .eq("status", "published")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(12);
  if (eventsError) throw eventsError;

  let saved = false;
  if (userId) {
    const { data: save, error: saveError } = await supabase
      .from("host_saves")
      .select("id")
      .eq("user_id", userId)
      .eq("host_profile_id", data.id)
      .maybeSingle();
    if (saveError) throw saveError;
    saved = Boolean(save);
  }

  const genres = normalizeGenres(data.genres);
  return {
    id: data.id,
    slug: data.slug,
    name: data.display_name,
    kind: asKind(data.kind),
    coverImageUrl: data.cover_image_url,
    address: data.kind === "venue" ? data.address : data.address,
    genres,
    upcomingCount: events?.length ?? 0,
    saved,
    about: localeText(data.about, locale),
    lat: data.lat,
    lng: data.lng,
    gallery: data.gallery ?? [],
    websiteUrl: data.website_url,
    instagramUrl: data.instagram_url,
    tiktokUrl: data.tiktok_url,
    facebookUrl: data.facebook_url,
    locationTypes: asEventTypes(data.location_types),
    specialOffer: localeText(data.special_offer, locale),
    contactEmail: data.contact_email,
    contactPhone: data.contact_phone,
    upcoming: (events ?? []).map((event) => mapEventToListItem(event, locale)),
  };
}

export async function getHostSitemapSlugs(): Promise<string[]> {
  const { isSupabaseConfigured, shouldUseMockData } = await import(
    "@/lib/supabase/config"
  );
  if (shouldUseMockData() || !isSupabaseConfigured()) return [];

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("host_profiles")
    .select("slug")
    .gt("entitled_until", new Date().toISOString());
  if (error) return [];
  return (data ?? []).map((row) => row.slug);
}

export async function getSavedHosts(userId: string): Promise<HostCard[]> {
  const { isSupabaseConfigured, shouldUseMockData } = await import(
    "@/lib/supabase/config"
  );
  if (shouldUseMockData() || !isSupabaseConfigured()) return [];

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data: saves, error } = await supabase
    .from("host_saves")
    .select("host_profile_id")
    .eq("user_id", userId);
  if (error) throw error;
  const ids = (saves ?? []).map((row) => row.host_profile_id);
  if (ids.length === 0) return [];

  const { data, error: profilesError } = await supabase
    .from("host_profiles")
    .select(
      "id, slug, display_name, kind, cover_image_url, address, genres, business_account_id, entitled_until"
    )
    .in("id", ids)
    .gt("entitled_until", new Date().toISOString());
  if (profilesError) throw profilesError;

  const rows = data ?? [];
  const counts = await upcomingCounts(rows.map((row) => row.business_account_id));
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.display_name,
    kind: asKind(row.kind),
    coverImageUrl: row.cover_image_url,
    address: row.kind === "venue" ? row.address : null,
    genres: normalizeGenres(row.genres).slice(0, 2),
    upcomingCount: counts.get(row.business_account_id) ?? 0,
    saved: true,
  }));
}

export async function getHostProfileDraft(
  businessAccountId: string
): Promise<HostProfileDraft | null> {
  const { isSupabaseConfigured, shouldUseMockData } = await import(
    "@/lib/supabase/config"
  );
  if (shouldUseMockData() || !isSupabaseConfigured()) return null;

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data: business, error: businessError } = await supabase
    .from("business_accounts")
    .select("id, name, type")
    .eq("id", businessAccountId)
    .maybeSingle();
  if (businessError) throw businessError;
  if (!business) return null;

  const { data, error } = await supabase
    .from("host_profiles")
    .select("*")
    .eq("business_account_id", businessAccountId)
    .maybeSingle();
  if (error) throw error;

  const about = bothTexts(data?.about ?? {});
  const offer = bothTexts(data?.special_offer ?? {});
  const entitledUntil = data?.entitled_until ?? null;

  let saveCount = 0;
  let viewCount = 0;
  if (data) {
    const { count, error: countError } = await supabase
      .from("host_saves")
      .select("id", { count: "exact", head: true })
      .eq("host_profile_id", data.id);
    if (countError) throw countError;
    saveCount = count ?? 0;

    const { count: views, error: viewsError } = await supabase
      .from("analytics_events")
      .select("id", { count: "exact", head: true })
      .eq("entity_type", "host")
      .eq("entity_id", data.id)
      .eq("type", "view");
    if (viewsError) throw viewsError;
    viewCount = views ?? 0;
  }

  return {
    name: data?.display_name || business.name,
    kind: asKind(data?.kind || business.type),
    slug: data?.slug ?? null,
    coverImageUrl: data?.cover_image_url ?? null,
    aboutEn: about.en,
    aboutRo: about.ro,
    address: data?.address ?? "",
    lat: data?.lat ?? null,
    lng: data?.lng ?? null,
    gallery: data?.gallery ?? [],
    websiteUrl: data?.website_url ?? "",
    instagramUrl: data?.instagram_url ?? "",
    tiktokUrl: data?.tiktok_url ?? "",
    facebookUrl: data?.facebook_url ?? "",
    genres: normalizeGenres(data?.genres ?? []),
    locationTypes: asEventTypes(data?.location_types ?? []),
    specialOfferEn: offer.en,
    specialOfferRo: offer.ro,
    contactEmail: data?.contact_email ?? "",
    contactPhone: data?.contact_phone ?? "",
    entitledUntil,
    live: isLive(entitledUntil),
    saveCount,
    viewCount,
  };
}

export async function getLiveHostOptions(
  includeBusinessId?: string | null
): Promise<HostBusinessOption[]> {
  const { isSupabaseConfigured, shouldUseMockData } = await import(
    "@/lib/supabase/config"
  );
  if (shouldUseMockData() || !isSupabaseConfigured()) return [];

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("host_profiles")
    .select("business_account_id, display_name")
    .gt("entitled_until", new Date().toISOString())
    .order("display_name", { ascending: true });
  if (error) throw error;

  const options = (data ?? []).map((row) => ({
    id: row.business_account_id,
    name: row.display_name,
  }));

  if (
    includeBusinessId &&
    !options.some((option) => option.id === includeBusinessId)
  ) {
    const { data: current } = await supabase
      .from("host_profiles")
      .select("business_account_id, display_name")
      .eq("business_account_id", includeBusinessId)
      .maybeSingle();
    if (current) {
      options.unshift({
        id: current.business_account_id,
        name: current.display_name,
      });
    }
  }

  return options;
}

export async function getLiveHostForBusiness(
  businessAccountId: string | null
): Promise<{ slug: string; name: string } | null> {
  if (!businessAccountId) return null;
  const { isSupabaseConfigured, shouldUseMockData } = await import(
    "@/lib/supabase/config"
  );
  if (shouldUseMockData() || !isSupabaseConfigured()) return null;

  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("host_profiles")
    .select("slug, display_name")
    .eq("business_account_id", businessAccountId)
    .gt("entitled_until", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { slug: data.slug, name: data.display_name };
}

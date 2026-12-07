import type { EventFilters } from "@/types/events";

const FILTER_PARAM_KEYS = [
  "genre",
  "eventType",
  "datePreset",
  "customDate",
  "search",
  "promotedOnly",
  "distanceKm",
  "lat",
  "lng",
] as const satisfies ReadonlyArray<keyof EventFilters>;

function setFilterParam(
  params: URLSearchParams,
  key: keyof EventFilters,
  value: EventFilters[keyof EventFilters] | undefined
) {
  if (value === undefined || value === "" || value === false) {
    params.delete(key);
    return;
  }

  if (key === "promotedOnly") {
    params.set("promotedOnly", "true");
    return;
  }

  params.set(key, String(value));
}

export function serializeEventFilters(filters: EventFilters): URLSearchParams {
  const params = new URLSearchParams();

  for (const key of FILTER_PARAM_KEYS) {
    setFilterParam(params, key, filters[key]);
  }

  return params;
}

export function updateFeedSearchParams(
  current: URLSearchParams,
  patch: Partial<EventFilters>
): URLSearchParams {
  const next = new URLSearchParams(current);

  for (const key of FILTER_PARAM_KEYS) {
    if (!(key in patch)) continue;
    setFilterParam(next, key, patch[key]);
  }

  if ("datePreset" in patch && patch.datePreset !== "custom") {
    next.delete("customDate");
  }

  if ("distanceKm" in patch && !patch.distanceKm) {
    next.delete("lat");
    next.delete("lng");
  }

  return next;
}

export function hasActiveEventFilters(filters: EventFilters): boolean {
  return (
    !!filters.genre ||
    !!filters.eventType ||
    !!filters.datePreset ||
    !!filters.search ||
    !!filters.promotedOnly ||
    !!filters.distanceKm
  );
}

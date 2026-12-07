import type {
  DatePreset,
  EventType,
  Genre,
  Locale,
} from "./index";

export type EventFilters = {
  genre?: Genre;
  eventType?: EventType;
  eventTypes?: EventType[];
  datePreset?: DatePreset;
  customDate?: string;
  startsAtRange?: { start: Date; end: Date };
  distanceKm?: number;
  lat?: number;
  lng?: number;
  promotedOnly?: boolean;
  search?: string;
};

export type EventPriceOption = {
  name: string;
  price: number;
};

export type EventListItem = {
  id: string;
  slug: string;
  title: string;
  venueName: string;
  price: number | null;
  priceOptions: EventPriceOption[];
  startsAt: string;
  endsAt: string | null;
  coverImageUrl: string | null;
  genres: Genre[];
  genreOther: string | null;
  eventType: EventType;
  isPromoted: boolean;
  promotionIntensity: 1 | 2 | 3;
  lat: number;
  lng: number;
};

export type EventDetail = EventListItem & {
  description: string;
  address: string;
  ticketUrl: string | null;
  websiteUrl: string | null;
  specialGuest: string | null;
  images: string[];
  organizerName: string | null;
  isSaved: boolean;
  isReminded: boolean;
  hostProfile: { slug: string; name: string } | null;
};

export type EventMapPoint = {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: {
    id: string;
    slug: string;
    title: string;
    isPromoted: boolean;
    promotionIntensity: 1 | 2 | 3;
    startsAt: string;
    genres: Genre[];
  };
};

export type EventsGeoJSON = {
  type: "FeatureCollection";
  features: EventMapPoint[];
};

export type CalendarDayEvents = {
  date: string;
  events: EventListItem[];
};

export type CreateEventInput = {
  translations: {
    en: { title: string; description: string };
    ro?: { title?: string; description?: string };
  };
  startsAt: string;
  endsAt?: string;
  genres: Genre[];
  genreOther?: string;
  eventType: EventType;
  price?: number | null;
  priceOptions?: EventPriceOption[];
  ticketUrl?: string;
  websiteUrl?: string;
  specialGuest?: string;
  organizerName?: string;
  coverImageUrl?: string;
  images?: string[];
  venueId?: string;
  venueName?: string;
  address?: string;
  lat?: number;
  lng?: number;
  submitForApproval?: boolean;
  hostBusinessAccountId?: string | null;
};

export type UpdateEventInput = Partial<CreateEventInput>;

export type CreateFeedPostInput = {
  category: import("./index").FeedPostCategory;
  translations: {
    en: { title: string; description: string };
    ro?: { title?: string; description?: string };
  };
  mediaUrl?: string;
};

export type UpdateFeedPostInput = CreateFeedPostInput;

export type SessionInfo = {
  userId: string | null;
  role: import("./index").UserRole | "guest";
  email: string | null;
  displayName: string | null;
  preferredLocale: Locale;
  businessAccountId: string | null;
  isSuspended: boolean;
};

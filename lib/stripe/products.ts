import type { PromotionType } from "@/types";

export const PROMOTION_PRICES: Record<
  PromotionType,
  { amount: number; currency: "ron"; label: string }
> = {
  event_boost: { amount: 15000, currency: "ron", label: "Promoted Event" },
  feed_post: {
    amount: 10000,
    currency: "ron",
    label: "What Did You Miss? Pack (4 posts)",
  },
  newsletter: { amount: 15000, currency: "ron", label: "Newsletter Inclusion" },
  social_media: {
    amount: 15000,
    currency: "ron",
    label: "Social Media Content",
  },
};

export const SUBSCRIPTION_QUOTAS = {
  quota_promoted_events: 4,
  quota_feed_posts: 4,
  quota_newsletters: 1,
  quota_social_posts: 2,
};

export const FEED_POST_PACK_SIZE = 4;

export const PROMOTION_DURATION_DAYS = 7;

export const PREMIUM_PRODUCT = "premium";

export const HOST_PROFILE_PRODUCT = "host_profile";

export const HOST_PROFILE_PRICES = {
  month: {
    amount: 5000,
    currency: "ron" as const,
    label: "Hosts profile · 30 days",
  },
  year: {
    amount: 40000,
    currency: "ron" as const,
    label: "Hosts profile · 12 months",
  },
};

export const SUBSCRIPTION_PRICE = {
  amount: 50000,
  currency: "ron",
  label: "Premium Subscription",
};

-- Remove the What Did You Miss product: posts, pack credits, and Premium post quota.

DELETE FROM promotions WHERE type = 'feed_post';
DELETE FROM analytics_events WHERE entity_type = 'feed_post';

ALTER TABLE promotions DROP CONSTRAINT IF EXISTS promotions_type_check;
ALTER TABLE promotions
  ADD CONSTRAINT promotions_type_check
  CHECK (type IN ('event_boost', 'newsletter', 'social_media'));

ALTER TABLE analytics_events DROP CONSTRAINT IF EXISTS analytics_events_entity_type_check;
ALTER TABLE analytics_events
  ADD CONSTRAINT analytics_events_entity_type_check
  CHECK (entity_type IN ('event', 'host'));

DROP FUNCTION IF EXISTS consume_feed_post_credit(uuid);
DROP FUNCTION IF EXISTS restore_feed_post_credit(uuid);
DROP FUNCTION IF EXISTS grant_feed_post_pack(uuid, integer);

DROP TABLE IF EXISTS feed_posts;

ALTER TABLE business_accounts
  DROP CONSTRAINT IF EXISTS business_accounts_addon_feed_posts_used_lte_quota;

ALTER TABLE business_accounts
  DROP COLUMN IF EXISTS addon_feed_posts_quota,
  DROP COLUMN IF EXISTS addon_feed_posts_used;

ALTER TABLE subscriptions
  DROP COLUMN IF EXISTS quota_feed_posts,
  DROP COLUMN IF EXISTS used_feed_posts;

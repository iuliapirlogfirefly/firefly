-- Public Hosts profiles. Entitlement is written only by the service role.

CREATE TABLE host_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_account_id UUID NOT NULL UNIQUE REFERENCES business_accounts(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('venue', 'organizer')),
  cover_image_url TEXT,
  about JSONB NOT NULL DEFAULT '{}',
  address TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  gallery TEXT[] NOT NULL DEFAULT '{}',
  website_url TEXT,
  instagram_url TEXT,
  tiktok_url TEXT,
  facebook_url TEXT,
  genres TEXT[] NOT NULL DEFAULT '{}',
  location_types TEXT[] NOT NULL DEFAULT '{}',
  special_offer JSONB NOT NULL DEFAULT '{}',
  contact_email TEXT,
  contact_phone TEXT,
  entitled_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX host_profiles_entitled_idx ON host_profiles (entitled_until);

CREATE TABLE host_saves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  host_profile_id UUID NOT NULL REFERENCES host_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, host_profile_id)
);

CREATE INDEX host_saves_profile_idx ON host_saves (host_profile_id);

CREATE TRIGGER host_profiles_updated_at BEFORE UPDATE ON host_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE FUNCTION protect_host_entitlement()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.entitled_until := NULL;
    ELSE
      NEW.entitled_until := OLD.entitled_until;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER host_profiles_protect_entitlement
  BEFORE INSERT OR UPDATE ON host_profiles
  FOR EACH ROW EXECUTE FUNCTION protect_host_entitlement();

REVOKE ALL ON FUNCTION protect_host_entitlement() FROM PUBLIC;

ALTER TABLE host_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE host_saves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Live host profiles are public"
  ON host_profiles FOR SELECT
  USING (
    entitled_until > now()
    OR business_account_id = current_business_account_id()
    OR is_admin()
  );

CREATE POLICY "Business creates own host profile"
  ON host_profiles FOR INSERT
  TO authenticated
  WITH CHECK (business_account_id = current_business_account_id() OR is_admin());

CREATE POLICY "Business updates own host profile"
  ON host_profiles FOR UPDATE
  TO authenticated
  USING (business_account_id = current_business_account_id() OR is_admin())
  WITH CHECK (business_account_id = current_business_account_id() OR is_admin());

CREATE POLICY "Users read host saves"
  ON host_saves FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR is_admin()
    OR EXISTS (
      SELECT 1 FROM host_profiles hp
      WHERE hp.id = host_saves.host_profile_id
      AND hp.business_account_id = current_business_account_id()
    )
  );

CREATE POLICY "Users save hosts"
  ON host_saves FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users unsave hosts"
  ON host_saves FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT ON host_profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON host_profiles TO authenticated;
GRANT ALL ON host_profiles TO service_role;
GRANT SELECT, INSERT, DELETE ON host_saves TO authenticated;
GRANT ALL ON host_saves TO service_role;

ALTER TABLE analytics_events DROP CONSTRAINT analytics_events_entity_type_check;
ALTER TABLE analytics_events ADD CONSTRAINT analytics_events_entity_type_check
  CHECK (entity_type IN ('event', 'feed_post', 'host'));

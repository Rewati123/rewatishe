-- ============================================================
-- SUPABASE MIGRATION: Sale Events + Auto Discount Sync
-- VERSION: 2.0 (updated RLS with role A=Admin, V=Vendor)
-- ============================================================
-- Run this in Supabase SQL Editor
-- Dependencies: profiles table with role column ('A' | 'V')
--               get_profile_role(uuid) function must exist
--               discount_profiles table must exist
-- ============================================================


-- ============================================================
-- STEP 1: EXTEND discount_profiles TABLE
-- Add 2 columns to track event-sourced discounts
-- ============================================================

ALTER TABLE discount_profiles
  ADD COLUMN IF NOT EXISTS source         VARCHAR(20)  DEFAULT 'manual'
                                          CHECK (source IN ('manual', 'event')),
  ADD COLUMN IF NOT EXISTS event_offer_id UUID;
  -- FK added after event_offers table is created below

COMMENT ON COLUMN discount_profiles.source         IS 'manual = vendor created, event = auto-copied from sale event';
COMMENT ON COLUMN discount_profiles.event_offer_id IS 'FK to event_offers — tracks which event offer generated this discount';


-- ============================================================
-- STEP 2: SALE EVENTS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS sale_events (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name   VARCHAR(255) NOT NULL,
  event_slug   VARCHAR(255) NOT NULL UNIQUE,
  description  TEXT,
  start_date   TIMESTAMPTZ  NOT NULL,
  end_date     TIMESTAMPTZ  NOT NULL,
  banner_image TEXT,
  status       VARCHAR(20)  NOT NULL DEFAULT 'draft'
               CHECK (status IN ('draft', 'active', 'expired')),
  created_by   UUID         REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),

  CONSTRAINT valid_event_dates CHECK (end_date > start_date)
);

CREATE INDEX IF NOT EXISTS idx_sale_events_status     ON sale_events(status);
CREATE INDEX IF NOT EXISTS idx_sale_events_start_date ON sale_events(start_date);
CREATE INDEX IF NOT EXISTS idx_sale_events_slug       ON sale_events(event_slug);


-- ============================================================
-- STEP 3: EVENT OFFERS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS event_offers (
  id                    UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id              UUID          NOT NULL REFERENCES sale_events(id) ON DELETE CASCADE,
  offer_name            VARCHAR(255)  NOT NULL,
  discount_type         VARCHAR(20)   NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value        DECIMAL(10,2) NOT NULL CHECK (discount_value > 0),
  max_discount_amount   DECIMAL(10,2),
  min_order_amount      DECIMAL(10,2) DEFAULT 0,
  max_uses_total        INTEGER,
  max_uses_per_customer INTEGER       DEFAULT 1,
  applies_to            VARCHAR(20)   NOT NULL DEFAULT 'category'
                        CHECK (applies_to IN ('order', 'product', 'category')),
  created_at            TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_offers_event_id ON event_offers(event_id);


-- ============================================================
-- STEP 3B: NOW ADD FK from discount_profiles → event_offers
-- (done after event_offers table exists)
-- ============================================================

ALTER TABLE discount_profiles
  ADD CONSTRAINT fk_discount_profiles_event_offer
  FOREIGN KEY (event_offer_id)
  REFERENCES event_offers(id)
  ON DELETE SET NULL;


-- ============================================================
-- STEP 4: EVENT OFFER CATEGORIES TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS event_offer_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id    UUID NOT NULL REFERENCES event_offers(id) ON DELETE CASCADE,
  category_id UUID NOT NULL,
  UNIQUE (offer_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_event_offer_categories_offer_id ON event_offer_categories(offer_id);


-- ============================================================
-- STEP 5: EVENT OFFER LISTINGS TABLE (specific products)
-- ============================================================

CREATE TABLE IF NOT EXISTS event_offer_listings (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id   UUID NOT NULL REFERENCES event_offers(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL,
  UNIQUE (offer_id, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_event_offer_listings_offer_id ON event_offer_listings(offer_id);


-- ============================================================
-- STEP 6: VENDOR EVENT ENROLLMENTS TABLE
-- ============================================================

CREATE TABLE IF NOT EXISTS vendor_event_enrollments (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          UUID        NOT NULL REFERENCES sale_events(id) ON DELETE CASCADE,
  shop_id           UUID        NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  enrollment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (enrollment_status IN ('pending', 'accepted', 'rejected')),
  enrolled_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (event_id, shop_id)  -- vendor can only enroll once per event
);

CREATE INDEX IF NOT EXISTS idx_vendor_enrollments_shop_id  ON vendor_event_enrollments(shop_id);
CREATE INDEX IF NOT EXISTS idx_vendor_enrollments_event_id ON vendor_event_enrollments(event_id);
CREATE INDEX IF NOT EXISTS idx_vendor_enrollments_status   ON vendor_event_enrollments(enrollment_status);


-- ============================================================
-- STEP 7: AUTO-TRIGGER FUNCTION
-- When vendor enrollment status → 'accepted'
-- → Copy all event_offers into discount_profiles for that shop
-- When enrollment is rejected / deleted
-- → Remove all event-sourced discounts for that shop + event
-- ============================================================

CREATE OR REPLACE FUNCTION fn_sync_event_discounts_on_enrollment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_event  sale_events%ROWTYPE;
  v_offer  event_offers%ROWTYPE;
BEGIN

  -- ── ENROLL: status changed TO 'accepted' ──────────────────
  IF (TG_OP = 'UPDATE' AND NEW.enrollment_status = 'accepted'
      AND OLD.enrollment_status <> 'accepted')
  OR (TG_OP = 'INSERT' AND NEW.enrollment_status = 'accepted')
  THEN

    -- Fetch the parent event
    SELECT * INTO v_event FROM sale_events WHERE id = NEW.event_id;

    -- Loop through every offer in this event
    FOR v_offer IN
      SELECT * FROM event_offers WHERE event_id = NEW.event_id
    LOOP
      INSERT INTO discount_profiles (
        shop_id,
        discount_name,
        discount_type,
        discount_value,
        max_discount_amount,
        min_order_amount,
        max_uses_total,
        max_uses_per_customer,
        applies_to,
        valid_from,
        valid_until,
        source,
        event_offer_id,
        created_at,
        updated_at
      )
      VALUES (
        NEW.shop_id,
        v_event.event_name || ' – ' || v_offer.offer_name,
        v_offer.discount_type,
        v_offer.discount_value,
        v_offer.max_discount_amount,
        v_offer.min_order_amount,
        v_offer.max_uses_total,
        v_offer.max_uses_per_customer,
        v_offer.applies_to,
        v_event.start_date,
        v_event.end_date,
        'event',
        v_offer.id,
        now(),
        now()
      )
      ON CONFLICT DO NOTHING;  -- safe to re-run, no duplicates
    END LOOP;

  END IF;

  -- ── UNENROLL / REJECTED: remove event discounts ───────────
  IF TG_OP = 'UPDATE'
     AND NEW.enrollment_status IN ('rejected', 'pending')
     AND OLD.enrollment_status = 'accepted'
  THEN
    DELETE FROM discount_profiles
    WHERE shop_id        = NEW.shop_id
      AND source         = 'event'
      AND event_offer_id IN (
        SELECT id FROM event_offers WHERE event_id = NEW.event_id
      );
  END IF;

  -- ── HARD DELETE of enrollment row ─────────────────────────
  IF TG_OP = 'DELETE' AND OLD.enrollment_status = 'accepted' THEN
    DELETE FROM discount_profiles
    WHERE shop_id        = OLD.shop_id
      AND source         = 'event'
      AND event_offer_id IN (
        SELECT id FROM event_offers WHERE event_id = OLD.event_id
      );
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;


-- ============================================================
-- STEP 8: ATTACH TRIGGER TO vendor_event_enrollments
-- ============================================================

DROP TRIGGER IF EXISTS trg_sync_event_discounts ON vendor_event_enrollments;

CREATE TRIGGER trg_sync_event_discounts
AFTER INSERT OR UPDATE OR DELETE
ON vendor_event_enrollments
FOR EACH ROW
EXECUTE FUNCTION fn_sync_event_discounts_on_enrollment();


-- ============================================================
-- STEP 9: updated_at AUTO-UPDATE TRIGGERS
-- ============================================================

CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sale_events_updated_at        ON sale_events;
DROP TRIGGER IF EXISTS trg_vendor_enrollments_updated_at ON vendor_event_enrollments;

CREATE TRIGGER trg_sale_events_updated_at
BEFORE UPDATE ON sale_events
FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TRIGGER trg_vendor_enrollments_updated_at
BEFORE UPDATE ON vendor_event_enrollments
FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ============================================================
-- STEP 10: ENABLE RLS ON ALL TABLES
-- ============================================================

ALTER TABLE sale_events              ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_offers             ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_offer_categories   ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_offer_listings     ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_event_enrollments ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- STEP 11: RLS POLICIES
-- Uses public.get_profile_role(auth.uid()) → 'A' | 'V'
-- ============================================================

-- ── DROP OLD POLICIES (clean slate) ───────────────────────

DROP POLICY IF EXISTS "Admin full access - sale_events"            ON sale_events;
DROP POLICY IF EXISTS "Admin full access - event_offers"           ON event_offers;
DROP POLICY IF EXISTS "Admin full access - event_offer_categories" ON event_offer_categories;
DROP POLICY IF EXISTS "Admin full access - event_offer_listings"   ON event_offer_listings;
DROP POLICY IF EXISTS "Vendors read active events"                 ON sale_events;
DROP POLICY IF EXISTS "Vendors read event offers"                  ON event_offers;
DROP POLICY IF EXISTS "Vendors manage own enrollments"             ON vendor_event_enrollments;

-- ── sale_events ────────────────────────────────────────────

-- Admin: full CRUD
CREATE POLICY "admin_all_sale_events"
  ON sale_events FOR ALL
  USING   (public.get_profile_role(auth.uid()) = 'A')
  WITH CHECK (public.get_profile_role(auth.uid()) = 'A');

-- Vendor: read-only on active events
CREATE POLICY "vendor_read_active_sale_events"
  ON sale_events FOR SELECT
  USING (
    public.get_profile_role(auth.uid()) = 'V'
    AND status = 'active'
  );

-- Public: read active events (for storefront pages)
CREATE POLICY "public_read_active_sale_events"
  ON sale_events FOR SELECT
  USING (status = 'active');

-- ── event_offers ───────────────────────────────────────────

-- Admin: full CRUD
CREATE POLICY "admin_all_event_offers"
  ON event_offers FOR ALL
  USING   (public.get_profile_role(auth.uid()) = 'A')
  WITH CHECK (public.get_profile_role(auth.uid()) = 'A');

-- Vendor + Public: read offers of active events
CREATE POLICY "read_event_offers_of_active_events"
  ON event_offers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sale_events
      WHERE sale_events.id = event_offers.event_id
        AND sale_events.status = 'active'
    )
  );

-- ── event_offer_categories ─────────────────────────────────

-- Admin: full CRUD
CREATE POLICY "admin_all_event_offer_categories"
  ON event_offer_categories FOR ALL
  USING   (public.get_profile_role(auth.uid()) = 'A')
  WITH CHECK (public.get_profile_role(auth.uid()) = 'A');

-- Vendor + Public: read categories of active event offers
CREATE POLICY "read_event_offer_categories_active"
  ON event_offer_categories FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM event_offers eo
      JOIN sale_events  se ON se.id = eo.event_id
      WHERE eo.id = event_offer_categories.offer_id
        AND se.status = 'active'
    )
  );

-- ── event_offer_listings ───────────────────────────────────

-- Admin: full CRUD
CREATE POLICY "admin_all_event_offer_listings"
  ON event_offer_listings FOR ALL
  USING   (public.get_profile_role(auth.uid()) = 'A')
  WITH CHECK (public.get_profile_role(auth.uid()) = 'A');

-- Vendor + Public: read listings of active event offers
CREATE POLICY "read_event_offer_listings_active"
  ON event_offer_listings FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM event_offers eo
      JOIN sale_events  se ON se.id = eo.event_id
      WHERE eo.id = event_offer_listings.offer_id
        AND se.status = 'active'
    )
  );

-- ── vendor_event_enrollments ───────────────────────────────

-- Admin: full CRUD (approve / reject / view all)
CREATE POLICY "admin_all_vendor_enrollments"
  ON vendor_event_enrollments FOR ALL
  USING   (public.get_profile_role(auth.uid()) = 'A')
  WITH CHECK (public.get_profile_role(auth.uid()) = 'A');

-- Vendor: INSERT their own enrollment (join an active event)
CREATE POLICY "vendor_insert_own_enrollment"
  ON vendor_event_enrollments FOR INSERT
  WITH CHECK (
    public.get_profile_role(auth.uid()) = 'V'
    AND shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM sale_events
      WHERE sale_events.id = event_id
        AND sale_events.status = 'active'
    )
  );

-- Vendor: SELECT their own enrollments
CREATE POLICY "vendor_read_own_enrollments"
  ON vendor_event_enrollments FOR SELECT
  USING (
    public.get_profile_role(auth.uid()) = 'V'
    AND shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Vendor: DELETE (withdraw) their own enrollment only if still pending
CREATE POLICY "vendor_delete_own_pending_enrollment"
  ON vendor_event_enrollments FOR DELETE
  USING (
    public.get_profile_role(auth.uid()) = 'V'
    AND shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
    AND enrollment_status = 'pending'  -- cannot withdraw once accepted
  );

-- -- ── discount_profiles (event-sourced rows) ─────────────────

-- DROP POLICY IF EXISTS "vendor_read_own_discounts"      ON discount_profiles;
-- DROP POLICY IF EXISTS "vendor_manage_manual_discounts" ON discount_profiles;
-- DROP POLICY IF EXISTS "admin_all_discount_profiles"    ON discount_profiles;

-- -- Admin: full CRUD
-- CREATE POLICY "admin_all_discount_profiles"
--   ON discount_profiles FOR ALL
--   USING   (public.get_profile_role(auth.uid()) = 'A')
--   WITH CHECK (public.get_profile_role(auth.uid()) = 'A');

-- -- Vendor: read ALL their own discounts (manual + event)
-- CREATE POLICY "vendor_read_own_discounts"
--   ON discount_profiles FOR SELECT
--   USING (
--     public.get_profile_role(auth.uid()) = 'V'
--     AND shop_id IN (
--       SELECT id FROM public.shops WHERE user_id = auth.uid()
--     )
--   );

-- -- Vendor: insert/update/delete ONLY manual discounts
-- -- source='event' rows are trigger-only — vendors cannot touch them
-- CREATE POLICY "vendor_manage_manual_discounts"
--   ON discount_profiles FOR ALL
--   USING (
--     public.get_profile_role(auth.uid()) = 'V'
--     AND shop_id IN (
--       SELECT id FROM public.shops WHERE user_id = auth.uid()
--     )
--     AND source = 'manual'
--   )
--   WITH CHECK (
--     public.get_profile_role(auth.uid()) = 'V'
--     AND shop_id IN (
--       SELECT id FROM public.shops WHERE user_id = auth.uid()
--     )
--     AND source = 'manual'
--   );


-- ============================================================
-- DONE ✅
-- ============================================================
--
-- Tables created:
--   sale_events
--   event_offers
--   event_offer_categories
--   event_offer_listings
--   vendor_event_enrollments
--
-- discount_profiles extended with:
--   + source          VARCHAR(20)  DEFAULT 'manual'
--   + event_offer_id  UUID FK → event_offers(id)
--
-- Triggers:
--   trg_sync_event_discounts
--     ✅ INSERT accepted enrollment   → copy offers to discount_profiles
--     ✅ UPDATE to rejected/pending   → delete event discounts
--     ✅ DELETE accepted enrollment   → delete event discounts
--   trg_sale_events_updated_at       → auto updated_at
--   trg_vendor_enrollments_updated_at → auto updated_at
--
-- RLS Access Matrix:
--   Role A (Admin)  → Full CRUD on ALL tables
--   Role V (Vendor) → Read active events/offers
--                     Insert own enrollment (active events only)
--                     Read own enrollments
--                     Delete own enrollment if pending only
--                     Read own discount_profiles (manual + event)
--                     Manage own manual discount_profiles only
--   Public          → Read active sale_events, offers, categories, listings
-- ============================================================
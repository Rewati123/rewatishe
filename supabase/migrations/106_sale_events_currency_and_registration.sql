-- ============================================================
-- SUPABASE MIGRATION: Sale Events — Currency & Registration Window
-- VERSION: 1.0
-- ============================================================
--  Adds:
--    1. currency field to sale_events (single currency per event)
--    2. registration_start_date / registration_end_date to sale_events
--    3. currency field to event_offers (inherits from event, stored for clarity)
--    4. discount_currency field to discount_profiles
--    5. Updates fn_sync_event_discounts_on_enrollment() to copy currency
--    6. Updates enrollment INSERT RLS to enforce registration window
--    7. Updates notify_sale_event_status_change() to include new fields
--
--  Dependencies:
--    103_sale_events.sql
--    105_sale_events_notification_system.sql
--    SUPPORTED_CURRENCIES in app: INR, USD, EUR, GBP, AUD, CAD, SGD, AED
-- ============================================================


-- ============================================================
-- STEP 1: ADD COLUMNS TO sale_events
-- ============================================================

ALTER TABLE sale_events
  ADD COLUMN IF NOT EXISTS currency               VARCHAR(10)  NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS registration_start_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS registration_end_date   TIMESTAMPTZ;

COMMENT ON COLUMN sale_events.currency IS
  'ISO 4217 currency code for this event (e.g. INR, USD, EUR). All offers under this event use this currency.';
COMMENT ON COLUMN sale_events.registration_start_date IS
  'Optional. When vendor enrollment opens. NULL = open from event creation.';
COMMENT ON COLUMN sale_events.registration_end_date IS
  'Optional. When vendor enrollment closes. NULL = open until event ends.';

-- Ensure registration window is valid when both are provided
ALTER TABLE sale_events
  DROP CONSTRAINT IF EXISTS valid_registration_dates;

ALTER TABLE sale_events
  ADD CONSTRAINT valid_registration_dates CHECK (
    registration_start_date IS NULL
    OR registration_end_date IS NULL
    OR registration_end_date > registration_start_date
  );


-- ============================================================
-- STEP 2: ADD CURRENCY COLUMN TO event_offers
-- ============================================================

ALTER TABLE event_offers
  ADD COLUMN IF NOT EXISTS currency VARCHAR(10) NOT NULL DEFAULT 'INR';

COMMENT ON COLUMN event_offers.currency IS
  'ISO 4217 currency code for this offer. Should match the parent event currency.';


-- ============================================================
-- STEP 3: ADD discount_currency COLUMN TO discount_profiles
-- ============================================================

ALTER TABLE discount_profiles
  ADD COLUMN IF NOT EXISTS discount_currency VARCHAR(10) NOT NULL DEFAULT 'INR';

COMMENT ON COLUMN discount_profiles.discount_currency IS
  'ISO 4217 currency code for fixed discount values in this profile.';


-- ============================================================
-- STEP 4: UPDATE fn_sync_event_discounts_on_enrollment()
-- Now copies currency from event_offers into discount_profiles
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
        discount_currency,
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
        COALESCE(v_offer.currency, v_event.currency, 'INR'),
        now(),
        now()
      )
      ON CONFLICT DO NOTHING;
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
-- STEP 5: UPDATE ENROLLMENT INSERT RLS POLICY
-- Enforce registration window
-- ============================================================

DROP POLICY IF EXISTS "vendor_insert_own_enrollment" ON vendor_event_enrollments;

CREATE POLICY "vendor_insert_own_enrollment"
  ON vendor_event_enrollments FOR INSERT
  WITH CHECK (
    public.get_profile_role(auth.uid()) = 'V'
    AND shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
    AND EXISTS (
      SELECT 1 FROM sale_events se
      WHERE se.id = event_id
        AND se.status = 'active'
        -- Registration window: allow if registration dates are NULL or within range
        AND (se.registration_start_date IS NULL OR now() >= se.registration_start_date)
        AND (se.registration_end_date   IS NULL OR now() <= se.registration_end_date)
    )
  );


-- ============================================================
-- STEP 6: UPDATE notify_sale_event_status_change()
-- Include currency and registration dates in notification variables
-- ============================================================

CREATE OR REPLACE FUNCTION notify_sale_event_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_enrollment   RECORD;
    v_shop         RECORD;
    v_vendor       RECORD;
    v_variables    JSONB;
    v_all_vendor   RECORD;
    v_new_status   VARCHAR(20);
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_new_status := NEW.status;
        IF v_new_status != 'active' THEN
            RETURN NEW;
        END IF;

    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
            RETURN NEW;
        END IF;
        v_new_status := NEW.status;

    ELSE
        RETURN NEW;
    END IF;

    -- ══════════════════════════════════════════════════════════════════════
    -- ACTIVE
    -- ══════════════════════════════════════════════════════════════════════
    IF v_new_status = 'active' THEN

        -- A) Announce to ALL vendors so they can discover and enroll
        FOR v_all_vendor IN
            SELECT s.id AS shop_id, s.shop_name, s.user_id, p.full_name AS vendor_name
            FROM shops s
            JOIN profiles p ON p.id = s.user_id
            WHERE p.role = 'V'
              AND s.user_id IS NOT NULL
        LOOP
            v_variables := jsonb_build_object(
                'event_name',                NEW.event_name,
                'event_id',                  NEW.id,
                'event_slug',                COALESCE(NEW.event_slug, ''),
                'currency',                  COALESCE(NEW.currency, 'INR'),
                'registration_start_date',   COALESCE(to_char(NEW.registration_start_date, 'Mon DD, YYYY'), 'Open'),
                'registration_end_date',     COALESCE(to_char(NEW.registration_end_date, 'Mon DD, YYYY'), 'No deadline'),
                'shop_name',                 v_all_vendor.shop_name,
                'shop_id',                   v_all_vendor.shop_id,
                'vendor_name',               COALESCE(v_all_vendor.vendor_name, 'Vendor'),
                'start_date',                to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',                  to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',          COALESCE(NEW.banner_image, ''),
                'event_banner_display',      CASE WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_announcement'
                  AND recipient_id = v_all_vendor.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_announcement'::VARCHAR,
                    v_all_vendor.user_id,
                    v_variables,
                    'sale_event'::VARCHAR,
                    NEW.id,
                    NULL::VARCHAR,
                    NULL::UUID,
                    NULL::INTEGER,
                    NULL::TIMESTAMPTZ,
                    'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

        -- B) Notify accepted enrolled vendors the event is now live
        FOR v_enrollment IN
            SELECT vee.shop_id
            FROM vendor_event_enrollments vee
            WHERE vee.event_id = NEW.id AND vee.enrollment_status = 'accepted'
        LOOP
            SELECT s.id, s.shop_name, s.user_id INTO v_shop FROM shops s WHERE s.id = v_enrollment.shop_id;
            CONTINUE WHEN NOT FOUND;
            SELECT p.id, p.full_name INTO v_vendor FROM profiles p WHERE p.id = v_shop.user_id;

            v_variables := jsonb_build_object(
                'event_name',                NEW.event_name,
                'event_id',                  NEW.id,
                'event_slug',                COALESCE(NEW.event_slug, ''),
                'currency',                  COALESCE(NEW.currency, 'INR'),
                'shop_name',                 v_shop.shop_name,
                'shop_id',                   v_shop.id,
                'vendor_name',               COALESCE(v_vendor.full_name, 'Vendor'),
                'start_date',                to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',                  to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',          COALESCE(NEW.banner_image, ''),
                'event_banner_display',      CASE WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_now_live'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_now_live'::VARCHAR,
                    v_shop.user_id, v_variables,
                    'sale_event'::VARCHAR, NEW.id,
                    NULL::VARCHAR, NULL::UUID,
                    NULL::INTEGER, NULL::TIMESTAMPTZ, 'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

    -- ══════════════════════════════════════════════════════════════════════
    -- EXPIRED — notify accepted enrolled vendors only
    -- ══════════════════════════════════════════════════════════════════════
    ELSIF v_new_status = 'expired' THEN

        FOR v_enrollment IN
            SELECT vee.shop_id
            FROM vendor_event_enrollments vee
            WHERE vee.event_id = NEW.id AND vee.enrollment_status = 'accepted'
        LOOP
            SELECT s.id, s.shop_name, s.user_id INTO v_shop FROM shops s WHERE s.id = v_enrollment.shop_id;
            CONTINUE WHEN NOT FOUND;
            SELECT p.id, p.full_name INTO v_vendor FROM profiles p WHERE p.id = v_shop.user_id;

            v_variables := jsonb_build_object(
                'event_name',           NEW.event_name,
                'event_id',             NEW.id,
                'event_slug',           COALESCE(NEW.event_slug, ''),
                'currency',             COALESCE(NEW.currency, 'INR'),
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'start_date',           to_char(NEW.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(NEW.end_date,   'Mon DD, YYYY'),
                'event_banner_url',     COALESCE(NEW.banner_image, ''),
                'event_banner_display', CASE WHEN NEW.banner_image IS NOT NULL AND NEW.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_now_expired'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'sale_event_now_expired'::VARCHAR,
                    v_shop.user_id, v_variables,
                    'sale_event'::VARCHAR, NEW.id,
                    NULL::VARCHAR, NULL::UUID,
                    NULL::INTEGER, NULL::TIMESTAMPTZ, 'trigger'::VARCHAR
                );
            END IF;
        END LOOP;

    END IF;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_status_change] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

-- Re-register the trigger (idempotent)
DROP TRIGGER IF EXISTS trigger_sale_event_status_change ON sale_events;

CREATE TRIGGER trigger_sale_event_status_change
    AFTER INSERT OR UPDATE OF status
    ON sale_events
    FOR EACH ROW
    EXECUTE FUNCTION notify_sale_event_status_change();

COMMENT ON FUNCTION notify_sale_event_status_change() IS
  'v4 — Includes currency + registration dates in notification variables.
   INSERT with status=active  → sale_event_announcement to ALL vendors.
   UPDATE draft→active        → sale_event_announcement to ALL vendors
                               + sale_event_now_live to accepted enrolled vendors.
   UPDATE →expired            → sale_event_now_expired to accepted enrolled vendors.';


-- ============================================================
-- STEP 7: UPDATE notify_sale_event_offer_created()
-- Include currency in offer notification variables
-- ============================================================

CREATE OR REPLACE FUNCTION notify_sale_event_offer_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_event        sale_events%ROWTYPE;
    v_enrollment   RECORD;
    v_shop         RECORD;
    v_vendor       RECORD;
    v_variables    JSONB;
    v_discount_lbl TEXT;
    v_currency_sym TEXT;
BEGIN
    -- Fetch parent event
    SELECT * INTO v_event FROM sale_events WHERE id = NEW.event_id;
    IF NOT FOUND THEN RETURN NEW; END IF;

    -- Resolve currency symbol for display
    v_currency_sym := CASE COALESCE(NEW.currency, v_event.currency, 'INR')
        WHEN 'INR' THEN '₹'
        WHEN 'USD' THEN '$'
        WHEN 'EUR' THEN '€'
        WHEN 'GBP' THEN '£'
        WHEN 'AUD' THEN 'A$'
        WHEN 'CAD' THEN 'C$'
        WHEN 'SGD' THEN 'S$'
        WHEN 'AED' THEN 'د.إ'
        ELSE COALESCE(NEW.currency, v_event.currency, 'INR') || ' '
    END;

    -- Build discount label
    v_discount_lbl := CASE NEW.discount_type
        WHEN 'percentage' THEN NEW.discount_value || '% off'
        WHEN 'fixed'      THEN v_currency_sym || NEW.discount_value || ' off'
        ELSE NEW.discount_value || ' off'
    END;

    -- Notify all accepted enrolled vendors
    FOR v_enrollment IN
        SELECT vee.shop_id
        FROM vendor_event_enrollments vee
        WHERE vee.event_id = NEW.event_id AND vee.enrollment_status = 'accepted'
    LOOP
        SELECT s.id, s.shop_name, s.user_id INTO v_shop FROM shops s WHERE s.id = v_enrollment.shop_id;
        CONTINUE WHEN NOT FOUND;
        SELECT p.id, p.full_name INTO v_vendor FROM profiles p WHERE p.id = v_shop.user_id;

        v_variables := jsonb_build_object(
            'event_name',           v_event.event_name,
            'event_id',             v_event.id,
            'event_slug',           COALESCE(v_event.event_slug, ''),
            'offer_name',           NEW.offer_name,
            'discount_label',       v_discount_lbl,
            'discount_type',        NEW.discount_type,
            'discount_value',       NEW.discount_value,
            'currency',             COALESCE(NEW.currency, v_event.currency, 'INR'),
            'applies_to',           NEW.applies_to,
            'shop_name',            v_shop.shop_name,
            'shop_id',              v_shop.id,
            'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
            'start_date',           to_char(v_event.start_date, 'Mon DD, YYYY'),
            'end_date',             to_char(v_event.end_date,   'Mon DD, YYYY'),
            'event_banner_url',     COALESCE(v_event.banner_image, ''),
            'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
        );

        -- Dedup keyed on offer UUID, not event UUID
        IF NOT EXISTS (
            SELECT 1 FROM notifications
            WHERE type         = 'sale_event_offer_created'
              AND recipient_id = v_shop.user_id
              AND context_id   = NEW.id
              AND created_at   > NOW() - INTERVAL '2 minutes'
        ) THEN
            PERFORM create_smart_notification(
                'sale_event_offer_created'::VARCHAR,
                v_shop.user_id, v_variables,
                'sale_event'::VARCHAR, v_event.id,
                NULL::VARCHAR, NULL::UUID,
                NULL::INTEGER, NULL::TIMESTAMPTZ, 'trigger'::VARCHAR
            );
        END IF;
    END LOOP;

    RETURN NEW;

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_offer_created] %: %', SQLERRM, SQLSTATE;
    RETURN NEW;
END;
$$;

-- Re-register the trigger (idempotent)
DROP TRIGGER IF EXISTS trigger_sale_event_offer_created ON event_offers;

CREATE TRIGGER trigger_sale_event_offer_created
    AFTER INSERT
    ON event_offers
    FOR EACH ROW
    EXECUTE FUNCTION notify_sale_event_offer_created();

COMMENT ON FUNCTION notify_sale_event_offer_created() IS
  'v4 — Includes currency in offer notifications. Uses dynamic currency symbol mapping.';


-- ============================================================
-- STEP 8: ADD sale_event_announcement TEMPLATE
-- This template is used by the updated notify_sale_event_status_change()
-- to announce new active events to ALL vendors.
-- ============================================================

DELETE FROM notification_templates WHERE template_key = 'sale_event_announcement';

INSERT INTO notification_templates (
    template_key, platform, category,
    title_template, message_template,
    email_subject_template, email_body_template,
    sms_template,
    push_title_template, push_body_template,
    variables, required_variables,
    default_priority, default_channels,
    action_url_template, action_button_text
) VALUES
(
  'sale_event_announcement',
  'marketplace', 'promotional',

  '🎉 New Sale Event: "{{event_name}}" — Join Now!',
  'A new sale event "{{event_name}}" is now live on Sheconomy! Currency: {{currency}}. Registration closes {{registration_end_date}}. Enroll your shop to participate and boost your sales.',

  '🎉 New Sale Event — {{event_name}} is Live!',
  '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body style="margin:0;padding:0;background:#f0f0f8;font-family:-apple-system,BlinkMacSystemFont,''Segoe UI'',Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0f0f8;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(124,58,237,0.10);">
<tr><td style="background:linear-gradient(135deg,#7c3aed 0%,#a855f7 55%,#ec4899 100%);padding:28px 40px;text-align:center;"><p style="margin:0;font-size:22px;font-weight:800;color:#fff;letter-spacing:1px;font-family:Georgia,serif;">Sheconomy</p><p style="margin:6px 0 0;color:rgba(255,255,255,0.80);font-size:12px;letter-spacing:0.5px;">Women-led Businesses &middot; India&rsquo;s Marketplace</p></td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;"><img src="{{event_banner_url}}" alt="{{event_name}}" width="600" style="display:{{event_banner_display}};width:100%;max-width:600px;border:none;" /></td></tr>
<tr><td style="background:linear-gradient(90deg,#7c3aed,#ec4899);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:32px 40px 8px;"><p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1.5px;">New Event &bull; Join Now</p><h2 style="margin:0 0 10px;font-size:30px;font-weight:800;color:#111827;line-height:1.2;">🎉 "{{event_name}}" is Live!</h2><p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.7;">Hi <strong style="color:#374151;">{{vendor_name}}</strong>, a new sale event has just launched on Sheconomy! Enroll your shop <strong style="color:#374151;">{{shop_name}}</strong> to participate and boost your visibility during the event.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf5ff;border-radius:12px;border:1px solid #ede9fe;margin-bottom:24px;"><tr><td style="padding:18px 22px;"><p style="margin:0 0 12px;font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:0.8px;">Event Details</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-size:13px;color:#78716c;padding:5px 0;width:38%;">Event</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{event_name}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Starts</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{start_date}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Ends</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{end_date}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Currency</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{currency}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Registration Opens</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{registration_start_date}}</td></tr><tr><td style="font-size:13px;color:#78716c;padding:5px 0;">Enroll By</td><td style="font-size:14px;color:#111827;font-weight:600;padding:5px 0;">{{registration_end_date}}</td></tr></table></td></tr></table><p style="margin:0 0 24px;color:#6b7280;font-size:14px;line-height:1.6;">Don''t miss out — enroll your shop and start preparing your discounts for this event!</p></td></tr>
<tr><td style="padding:0 40px 32px;text-align:center;"><a href="{{action_url}}" style="display:inline-block;background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 40px;border-radius:50px;box-shadow:0 4px 14px rgba(124,58,237,0.40);letter-spacing:0.3px;">View &amp; Enroll</a></td></tr>
<tr><td style="background:#faf5ff;border-top:1px solid #ede9fe;padding:20px 40px;text-align:center;"><p style="margin:0 0 4px;font-weight:700;color:#7c3aed;font-size:13px;letter-spacing:1px;">SHECONOMY</p><p style="margin:0 0 6px;color:#9ca3af;font-size:11px;line-height:1.5;">Empowering women entrepreneurs across India</p><a href="https://www.sheconomy.in" style="color:#7c3aed;font-size:11px;text-decoration:none;">www.sheconomy.in</a></td></tr>
</table></td></tr></table></body></html>',

  '🎉 New event "{{event_name}}" is live! Currency: {{currency}}. Enroll by {{registration_end_date}}. Join: {{action_url}}',
  'New Sale Event 🎉',
  '"{{event_name}}" is live — enroll your shop now!',

  '["event_name", "event_id", "event_slug", "currency", "registration_start_date", "registration_end_date", "shop_name", "shop_id", "vendor_name", "start_date", "end_date", "event_banner_url", "event_banner_display"]',
  '["event_name", "event_id", "shop_name"]',

  1, '{"in_app", "email", "push"}',
  'https://www.sheconomy.in/vendor/sales-events',
  'View & Enroll'
);


-- ============================================================
-- STEP 9: UPDATE notify_sale_event_enrollment_change()
-- Now includes currency and registration dates in notification variables
-- ============================================================

CREATE OR REPLACE FUNCTION notify_sale_event_enrollment_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_event         RECORD;
    v_shop          RECORD;
    v_vendor        RECORD;
    v_variables     JSONB;
    v_admin         RECORD;
    v_enrollment_id UUID;
    v_event_id      UUID;
    v_shop_id       UUID;
BEGIN
    -- ── Determine the row we are working with ──────────────────────────────
    IF TG_OP = 'DELETE' THEN
        v_enrollment_id := OLD.id;
        v_event_id      := OLD.event_id;
        v_shop_id       := OLD.shop_id;
    ELSE
        v_enrollment_id := NEW.id;
        v_event_id      := NEW.event_id;
        v_shop_id       := NEW.shop_id;
    END IF;

    -- ── Fetch shared context: event, shop, vendor profile ─────────────────
    SELECT id, event_name, event_slug, start_date, end_date, status, banner_image,
           currency, registration_start_date, registration_end_date
    INTO v_event
    FROM sale_events
    WHERE id = v_event_id;

    IF NOT FOUND THEN RETURN COALESCE(NEW, OLD); END IF;

    SELECT s.id, s.shop_name, s.user_id
    INTO v_shop
    FROM shops s
    WHERE s.id = v_shop_id;

    IF NOT FOUND THEN RETURN COALESCE(NEW, OLD); END IF;

    SELECT p.id, p.full_name
    INTO v_vendor
    FROM profiles p
    WHERE p.id = v_shop.user_id;

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 1: INSERT — vendor just enrolled (pending)
    -- ══════════════════════════════════════════════════════════════════════
    IF TG_OP = 'INSERT' THEN

        v_variables := jsonb_build_object(
            'event_name',           v_event.event_name,
            'event_id',             v_event.id,
            'event_slug',           COALESCE(v_event.event_slug, ''),
            'shop_name',            v_shop.shop_name,
            'shop_id',              v_shop.id,
            'vendor_name',          COALESCE(v_vendor.full_name, 'A vendor'),
            'enrollment_id',        NEW.id,
            'currency',             COALESCE(v_event.currency, 'INR'),
            'registration_end_date', COALESCE(to_char(v_event.registration_end_date, 'Mon DD, YYYY'), 'No deadline'),
            'event_banner_url',     COALESCE(v_event.banner_image, ''),
            'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
        );

        FOR v_admin IN SELECT id FROM profiles WHERE role = 'A'
        LOOP
            CONTINUE WHEN EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_enrollment_request'
                  AND recipient_id = v_admin.id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            );
            PERFORM create_smart_notification(
                'sale_event_enrollment_request',
                v_admin.id,
                v_variables,
                'sale_event_enrollment',
                NEW.id,
                'sale_event',
                NEW.event_id
            );
        END LOOP;

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 2: DELETE — vendor withdrew enrollment
    -- ══════════════════════════════════════════════════════════════════════
    ELSIF TG_OP = 'DELETE' THEN

        v_variables := jsonb_build_object(
            'event_name',           v_event.event_name,
            'event_id',             v_event.id,
            'event_slug',           COALESCE(v_event.event_slug, ''),
            'shop_name',            v_shop.shop_name,
            'shop_id',              v_shop.id,
            'vendor_name',          COALESCE(v_vendor.full_name, 'A vendor'),
            'currency',             COALESCE(v_event.currency, 'INR'),
            'event_banner_url',     COALESCE(v_event.banner_image, ''),
            'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
        );

        FOR v_admin IN SELECT id FROM profiles WHERE role = 'A'
        LOOP
            CONTINUE WHEN EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'sale_event_enrollment_withdrawn'
                  AND recipient_id = v_admin.id
                  AND context_id   = OLD.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            );
            PERFORM create_smart_notification(
                'sale_event_enrollment_withdrawn',
                v_admin.id,
                v_variables,
                'sale_event',
                OLD.event_id,
                NULL,
                NULL
            );
        END LOOP;

    -- ══════════════════════════════════════════════════════════════════════
    -- CASE 3: UPDATE — enrollment_status changed by admin
    -- ══════════════════════════════════════════════════════════════════════
    ELSIF TG_OP = 'UPDATE'
        AND OLD.enrollment_status IS DISTINCT FROM NEW.enrollment_status
    THEN

        IF NEW.enrollment_status = 'accepted' THEN

            v_variables := jsonb_build_object(
                'event_name',           v_event.event_name,
                'event_id',             v_event.id,
                'event_slug',           COALESCE(v_event.event_slug, ''),
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'enrollment_id',        NEW.id,
                'start_date',           to_char(v_event.start_date, 'Mon DD, YYYY'),
                'end_date',             to_char(v_event.end_date,   'Mon DD, YYYY'),
                'currency',             COALESCE(v_event.currency, 'INR'),
                'event_banner_url',     COALESCE(v_event.banner_image, ''),
                'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'vendor_enrollment_accepted'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'vendor_enrollment_accepted',
                    v_shop.user_id,
                    v_variables,
                    'sale_event_enrollment',
                    NEW.id,
                    'sale_event',
                    NEW.event_id
                );
            END IF;

        ELSIF NEW.enrollment_status = 'rejected' THEN

            v_variables := jsonb_build_object(
                'event_name',           v_event.event_name,
                'event_id',             v_event.id,
                'shop_name',            v_shop.shop_name,
                'shop_id',              v_shop.id,
                'vendor_name',          COALESCE(v_vendor.full_name, 'Vendor'),
                'enrollment_id',        NEW.id,
                'currency',             COALESCE(v_event.currency, 'INR'),
                'event_banner_url',     COALESCE(v_event.banner_image, ''),
                'event_banner_display', CASE WHEN v_event.banner_image IS NOT NULL AND v_event.banner_image != '' THEN 'block' ELSE 'none' END
            );

            IF NOT EXISTS (
                SELECT 1 FROM notifications
                WHERE type         = 'vendor_enrollment_rejected'
                  AND recipient_id = v_shop.user_id
                  AND context_id   = NEW.id
                  AND created_at   > NOW() - INTERVAL '2 minutes'
            ) THEN
                PERFORM create_smart_notification(
                    'vendor_enrollment_rejected',
                    v_shop.user_id,
                    v_variables,
                    'sale_event_enrollment',
                    NEW.id,
                    'sale_event',
                    NEW.event_id
                );
            END IF;

        END IF;
    END IF;

    RETURN COALESCE(NEW, OLD);

EXCEPTION WHEN OTHERS THEN
    RAISE WARNING '[notify_sale_event_enrollment_change] %: %', SQLERRM, SQLSTATE;
    RETURN COALESCE(NEW, OLD);
END;
$$;

COMMENT ON FUNCTION notify_sale_event_enrollment_change() IS
  'v4 — Includes currency + registration dates in notification variables.
   INSERT → all admins notified of new enrollment request (with currency + enroll deadline).
   DELETE → all admins notified of withdrawal (with currency).
   UPDATE  → vendor notified when admin accepts or rejects (with currency).';


-- ============================================================
-- DONE ✅
-- ============================================================
--
-- New columns:
--   sale_events.currency                 VARCHAR(10) DEFAULT 'INR'
--   sale_events.registration_start_date  TIMESTAMPTZ (nullable)
--   sale_events.registration_end_date    TIMESTAMPTZ (nullable)
--   event_offers.currency                VARCHAR(10) DEFAULT 'INR'
--   discount_profiles.discount_currency  VARCHAR(10) DEFAULT 'INR'
--
-- Updated functions:
--   fn_sync_event_discounts_on_enrollment() — copies currency to discount_profiles
--   notify_sale_event_status_change()       — includes currency + registration dates
--   notify_sale_event_offer_created()       — includes currency with dynamic symbol
--   notify_sale_event_enrollment_change()   — includes currency + registration in vars
--
-- New template:
--   sale_event_announcement — sent to ALL vendors when event goes active
--
-- Updated RLS:
--   vendor_insert_own_enrollment — enforces registration window
-- ============================================================

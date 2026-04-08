-- =====================================================================================
-- Migration 076: Fix device_info column type & security-alert trigger
-- Problem: In production, device_info ended up as TEXT instead of JSONB.
--          The notify_security_alert trigger then fails with:
--          "operator does not exist: text ->> unknown" (Postgres error 42883)
--          which PostgREST maps to HTTP 404 on every PATCH that touches
--          device_info, last_login_ip, or last_login_location.
-- Fix:
--   1. ALTER device_info back to JSONB (no-op if already JSONB, safe USING
--      clause handles text → jsonb conversion for existing rows).
--   2. Replace notify_security_alert() with a version that uses safe casts
--      and COALESCE so NULL / missing keys never blow up string concatenation.
-- =====================================================================================

-- ── Step 1: Ensure device_info is JSONB ──────────────────────────────────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM   information_schema.columns
    WHERE  table_schema = 'public'
      AND  table_name   = 'profiles'
      AND  column_name  = 'device_info'
      AND  data_type    = 'text'
  ) THEN
    ALTER TABLE public.profiles
      ALTER COLUMN device_info TYPE JSONB
      USING COALESCE(
        CASE
          WHEN device_info IS NULL OR trim(device_info) = ''
            THEN '{}'::jsonb
          WHEN trim(device_info) ~ '^\s*[\{\[]'
            THEN device_info::jsonb
          ELSE '{}'::jsonb
        END,
        '{}'::jsonb
      );

    RAISE NOTICE 'device_info column converted from TEXT to JSONB';
  ELSE
    RAISE NOTICE 'device_info is already JSONB – no column change needed';
  END IF;
END $$;

-- ── Step 2: Fix the notify_security_alert trigger function ───────────────────
CREATE OR REPLACE FUNCTION notify_security_alert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_variables        JSONB;
  v_is_new_device    BOOLEAN := false;
  v_is_new_location  BOOLEAN := false;
  v_device_jsonb     JSONB   := '{}'::jsonb;
  v_location_jsonb   JSONB   := '{}'::jsonb;
BEGIN
  -- ── Safe cast: device_info → jsonb ────────────────────────────────────────
  -- Handles TEXT column (legacy), JSONB column, and NULL gracefully.
  BEGIN
    IF NEW.device_info IS NOT NULL THEN
      v_device_jsonb := NEW.device_info::text::jsonb;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_device_jsonb := '{}'::jsonb;
  END;

  -- ── Safe cast: last_login_location → jsonb ────────────────────────────────
  BEGIN
    IF NEW.last_login_location IS NOT NULL THEN
      v_location_jsonb := NEW.last_login_location::text::jsonb;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_location_jsonb := '{}'::jsonb;
  END;

  -- ── Detect changes ────────────────────────────────────────────────────────
  IF OLD.device_info::text IS DISTINCT FROM NEW.device_info::text THEN
    v_is_new_device := true;
  END IF;

  IF OLD.last_login_location::text IS DISTINCT FROM NEW.last_login_location::text THEN
    v_is_new_location := true;
  END IF;

  -- Only proceed for meaningful security changes
  IF NOT (v_is_new_device OR v_is_new_location) THEN
    RETURN NEW;
  END IF;

  -- ── Build notification payload ────────────────────────────────────────────
  v_variables := jsonb_build_object(
    'user_name',       COALESCE(NEW.full_name, NEW.username, 'User'),
    'device_info',     COALESCE(v_device_jsonb->>'device', 'Unknown device')
                         || ' '
                         || COALESCE(v_device_jsonb->>'browser', ''),
    'login_time',      COALESCE(NEW.updated_at::text, now()::text),
    'login_ip',        COALESCE(NEW.last_login_ip, ''),
    'login_location',  COALESCE(v_location_jsonb->>'city', '')
                         || ', '
                         || COALESCE(v_location_jsonb->>'country', ''),
    'is_new_device',   v_is_new_device,
    'is_new_location', v_is_new_location
  );

  PERFORM create_smart_notification(
    'security_alert',
    NEW.id,
    v_variables,
    'security',
    NEW.id,
    NULL,
    NULL,
    1  -- High priority
  );

  RETURN NEW;
END;
$$;

-- Recreate the trigger (idempotent)
DROP TRIGGER IF EXISTS trigger_security_alert ON profiles;
CREATE TRIGGER trigger_security_alert
  AFTER UPDATE OF last_login_ip, device_info, last_login_location ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION notify_security_alert();

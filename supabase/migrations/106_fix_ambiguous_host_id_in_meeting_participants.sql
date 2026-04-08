-- =====================================================================================
-- COMPLETE FIX: Remove ambiguous host_id from meeting_participants
-- =====================================================================================
-- The meeting_participants.host_id column conflicts with meetings.host_id
-- causing "column reference host_id is ambiguous" errors in queries with JOINs
-- =====================================================================================

-- Step 1: Check current state
DO $$
DECLARE
  v_column_exists BOOLEAN;
  v_has_fk BOOLEAN;
BEGIN
  -- Check if column exists
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'meeting_participants'
      AND column_name = 'host_id'
  ) INTO v_column_exists;

  RAISE NOTICE 'Column host_id exists in meeting_participants: %', v_column_exists;

  IF v_column_exists THEN
    -- Check for foreign key constraints
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
      WHERE tc.table_schema = 'public'
        AND tc.table_name = 'meeting_participants'
        AND kcu.column_name = 'host_id'
        AND tc.constraint_type = 'FOREIGN KEY'
    ) INTO v_has_fk;

    RAISE NOTICE 'host_id has foreign key constraint: %', v_has_fk;

    -- Drop any FK constraints first (if they exist)
    IF v_has_fk THEN
      EXECUTE (
        SELECT 'ALTER TABLE public.meeting_participants DROP CONSTRAINT IF EXISTS ' || constraint_name || ';'
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_schema = 'public'
          AND tc.table_name = 'meeting_participants'
          AND kcu.column_name = 'host_id'
          AND tc.constraint_type = 'FOREIGN KEY'
        LIMIT 1
      );
      RAISE NOTICE 'Foreign key constraint dropped';
    END IF;

    -- Now drop the column
    ALTER TABLE public.meeting_participants DROP COLUMN host_id;
    RAISE NOTICE 'SUCCESS: Column host_id dropped from meeting_participants';
  ELSE
    RAISE NOTICE 'Column host_id already removed - no action needed';
  END IF;
END $$;

-- Step 2: Verify removal
DO $$
DECLARE
  v_still_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'meeting_participants'
      AND column_name = 'host_id'
  ) INTO v_still_exists;

  IF v_still_exists THEN
    RAISE EXCEPTION 'FAILED: host_id column still exists in meeting_participants!';
  ELSE
    RAISE NOTICE 'VERIFIED: host_id column successfully removed';
  END IF;
END $$;

-- Step 3: Display final schema
SELECT
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'meeting_participants'
ORDER BY ordinal_position;

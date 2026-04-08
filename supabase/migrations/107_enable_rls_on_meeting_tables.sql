-- =====================================================================================
-- ENABLE RLS ON MEETING TABLES
-- =====================================================================================
-- The RLS policies are defined but RLS is not enabled on the tables
-- This can cause schema caching issues and query planning problems
-- =====================================================================================

-- Enable RLS on meetings table
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

-- Enable RLS on meeting_participants table
ALTER TABLE public.meeting_participants ENABLE ROW LEVEL SECURITY;

-- Verify RLS is enabled
DO $$
DECLARE
  v_meetings_rls BOOLEAN;
  v_participants_rls BOOLEAN;
BEGIN
  SELECT rowsecurity INTO v_meetings_rls
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename = 'meetings';

  SELECT rowsecurity INTO v_participants_rls
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename = 'meeting_participants';

  IF v_meetings_rls AND v_participants_rls THEN
    RAISE NOTICE 'SUCCESS: RLS enabled on both meetings and meeting_participants';
  ELSE
    RAISE EXCEPTION 'FAILED: RLS not properly enabled. meetings: %, participants: %',
      v_meetings_rls, v_participants_rls;
  END IF;
END $$;

-- Display final status
SELECT
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('meetings', 'meeting_participants')
ORDER BY tablename;

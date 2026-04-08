-- =====================================================================================
-- UPDATE MEETING STATUS CONSTRAINT
-- =====================================================================================
-- Add 'instant' status support for immediate meetings (not scheduled for later)
-- Migration Date: 2026-02-13
-- =====================================================================================

-- Drop existing constraint
ALTER TABLE public.meetings
DROP CONSTRAINT IF EXISTS meetings_status_check;

-- Add updated constraint with 'instant' status
ALTER TABLE public.meetings
ADD CONSTRAINT meetings_status_check CHECK (
    status = ANY (ARRAY['scheduled'::text, 'active'::text, 'ended'::text, 'instant'::text])
);

-- Add comment for documentation
COMMENT ON CONSTRAINT meetings_status_check ON public.meetings IS 
'Allowed meeting statuses:
- instant: Immediate meeting created and ready to join
- scheduled: Scheduled for a future date/time
- active: Meeting is currently ongoing
- ended: Meeting has concluded';

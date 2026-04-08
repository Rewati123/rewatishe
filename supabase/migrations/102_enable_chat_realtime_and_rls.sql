-- ============================================================
-- Fix: Realtime + RLS for meeting_chat_messages
--
-- Run in Supabase Dashboard → SQL Editor
-- ============================================================

-- STEP 1: REPLICA IDENTITY FULL  ← THE KEY FIX
-- Without this, Supabase Realtime receives events internally but does
-- NOT emit them to clients that use a column filter (room_id=eq.X).
ALTER TABLE public.meeting_chat_messages REPLICA IDENTITY FULL;

-- STEP 2: Add to publication
-- (Comment this out if you already got "already member of publication")
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.meeting_chat_messages;

-- STEP 3: Enable RLS
ALTER TABLE public.meeting_chat_messages ENABLE ROW LEVEL SECURITY;

-- Drop old policies if re-running
DROP POLICY IF EXISTS "chat_select_room_participants" ON public.meeting_chat_messages;
DROP POLICY IF EXISTS "chat_insert_own" ON public.meeting_chat_messages;
DROP POLICY IF EXISTS "chat_update_own" ON public.meeting_chat_messages;

-- SELECT: Any participant in the meeting can read room messages
CREATE POLICY "chat_select_room_participants"
ON public.meeting_chat_messages
FOR SELECT
TO authenticated
USING (
  sender_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.meeting_participants mp
    WHERE mp.meeting_id = meeting_chat_messages.meeting_id
      AND mp.user_id = auth.uid()
  )
);

-- INSERT: Users can only insert as themselves
CREATE POLICY "chat_insert_own"
ON public.meeting_chat_messages
FOR INSERT
TO authenticated
WITH CHECK (sender_id = auth.uid());

-- UPDATE: Only sender can update (for soft-delete)
CREATE POLICY "chat_update_own"
ON public.meeting_chat_messages
FOR UPDATE
TO authenticated
USING (sender_id = auth.uid())
WITH CHECK (sender_id = auth.uid());

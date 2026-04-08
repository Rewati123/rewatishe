-- =====================================================================================
-- LIVE CAPTIONS TABLE
-- =====================================================================================
-- Stores live captions for meeting participants, enabling real-time sync via Supabase
-- Captions are ephemeral and auto-deleted after meeting ends
-- =====================================================================================

-- Create live_captions table
CREATE TABLE IF NOT EXISTS public.live_captions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  room_id text NOT NULL,
  peer_id uuid NOT NULL,
  display_name text NOT NULL DEFAULT '',
  caption_text text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  is_final boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT live_captions_pkey PRIMARY KEY (id)
);

-- Create index for fast room queries
CREATE INDEX IF NOT EXISTS idx_live_captions_room_id ON public.live_captions (room_id);
CREATE INDEX IF NOT EXISTS idx_live_captions_created_at ON public.live_captions (created_at DESC);

-- Enable RLS
ALTER TABLE public.live_captions ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read captions (they're ephemeral anyway)
CREATE POLICY "Anyone can view live captions"
ON public.live_captions FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert their own captions
CREATE POLICY "Users can insert their own captions"
ON public.live_captions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = peer_id);

-- Allow users to delete their own captions
CREATE POLICY "Users can delete their own captions"
ON public.live_captions FOR DELETE
TO authenticated
USING (auth.uid() = peer_id);

-- Enable realtime for this table
ALTER TABLE public.live_captions REPLICA IDENTITY FULL;

-- Auto-cleanup old captions (older than 1 minute)
-- This function should be called periodically via pg_cron or external scheduler
CREATE OR REPLACE FUNCTION cleanup_old_captions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  DELETE FROM public.live_captions
  WHERE created_at < NOW() - INTERVAL '1 minute';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- Optional: Schedule cleanup every minute (requires pg_cron extension)
-- SELECT cron.schedule('cleanup-captions', '* * * * *', 'SELECT cleanup_old_captions()');

COMMENT ON TABLE public.live_captions IS
'Ephemeral table for real-time caption synchronization across meeting participants.
Captions are automatically cleaned up after 1 minute.';

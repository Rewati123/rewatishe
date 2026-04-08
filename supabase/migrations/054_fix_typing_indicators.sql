-- Fix typing indicators real-time subscriptions and add RLS policies

-- Enable RLS for typing_indicators if not already enabled
ALTER TABLE typing_indicators ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view typing indicators in their conversations" ON typing_indicators;
DROP POLICY IF EXISTS "Users can manage their own typing indicators" ON typing_indicators;

-- Create proper RLS policies for typing indicators
CREATE POLICY "Users can view typing indicators in their conversations" ON typing_indicators
  FOR SELECT USING (
    conversation_id IN (
      SELECT cp.conversation_id 
      FROM conversation_participants cp
      WHERE cp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage their own typing indicators" ON typing_indicators
  FOR ALL USING (user_id = auth.uid());

-- Function to auto-cleanup old typing indicators (older than 10 seconds)
CREATE OR REPLACE FUNCTION cleanup_old_typing_indicators()
RETURNS void AS $$
BEGIN
  DELETE FROM typing_indicators 
  WHERE updated_at < NOW() - INTERVAL '10 seconds';
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled cleanup job (if pg_cron is available)
-- This will run every 30 seconds to cleanup old typing indicators
-- SELECT cron.schedule('cleanup-typing', '*/30 * * * * *', 'SELECT cleanup_old_typing_indicators();');

-- Alternative: Create a trigger to cleanup on insert/update
CREATE OR REPLACE FUNCTION trigger_cleanup_typing_indicators()
RETURNS TRIGGER AS $$
BEGIN
  -- Cleanup old typing indicators when new ones are inserted/updated
  PERFORM cleanup_old_typing_indicators();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_typing_cleanup ON typing_indicators;
CREATE TRIGGER trigger_typing_cleanup
  AFTER INSERT OR UPDATE ON typing_indicators
  FOR EACH STATEMENT
  EXECUTE FUNCTION trigger_cleanup_typing_indicators();
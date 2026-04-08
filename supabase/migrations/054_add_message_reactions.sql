-- Add message reactions table
CREATE TABLE IF NOT EXISTS message_reactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(message_id, user_id, emoji)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_message_reactions_message_id ON message_reactions(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_user_id ON message_reactions(user_id);

-- Enable RLS
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$
BEGIN
    DROP POLICY IF EXISTS "Users can view message reactions in their conversations" ON message_reactions;
    DROP POLICY IF EXISTS "Users can add their own reactions" ON message_reactions;
    DROP POLICY IF EXISTS "Users can delete their own reactions" ON message_reactions;
END $$;

-- RLS Policy: Users can see reactions in conversations they participate in
CREATE POLICY "Users can view message reactions in their conversations" ON message_reactions
  FOR SELECT USING (
    message_id IN (
      SELECT m.id
      FROM messages m
      JOIN conversation_participants cp ON m.conversation_id = cp.conversation_id
      WHERE cp.user_id = auth.uid()
    )
  );

-- RLS Policy: Users can add their own reactions
CREATE POLICY "Users can add their own reactions" ON message_reactions
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- RLS Policy: Users can delete their own reactions
CREATE POLICY "Users can delete their own reactions" ON message_reactions
  FOR DELETE USING (user_id = auth.uid());

-- Function to get reaction summary for messages
CREATE OR REPLACE FUNCTION get_message_reactions_summary(message_ids UUID[])
RETURNS TABLE (
  message_id UUID,
  emoji TEXT,
  count BIGINT,
  user_reacted BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    mr.message_id,
    mr.emoji,
    COUNT(*) as count,
    BOOL_OR(mr.user_id = auth.uid()) as user_reacted
  FROM message_reactions mr
  WHERE mr.message_id = ANY(message_ids)
  GROUP BY mr.message_id, mr.emoji
  ORDER BY mr.message_id, count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add post_reactions table to store LinkedIn-style reactions
CREATE TABLE IF NOT EXISTS post_reactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type VARCHAR(50) NOT NULL CHECK (reaction_type IN ('celebrate', 'clap', 'love', 'support', 'insightful', 'achievement')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one reaction per user per post
  UNIQUE(post_id, user_id)
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_post_reactions_post_id ON post_reactions(post_id);
CREATE INDEX IF NOT EXISTS idx_post_reactions_user_id ON post_reactions(user_id);
CREATE INDEX IF NOT EXISTS idx_post_reactions_type ON post_reactions(reaction_type);

-- Enable RLS
ALTER TABLE post_reactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view all reactions" ON post_reactions
  FOR SELECT USING (true);

CREATE POLICY "Users can manage their own reactions" ON post_reactions
  FOR ALL USING (auth.uid() = user_id);

-- Add reaction counts to posts table (optional, for performance)
ALTER TABLE posts ADD COLUMN IF NOT EXISTS reaction_counts JSONB DEFAULT '{}';

-- Function to update reaction counts
CREATE OR REPLACE FUNCTION update_post_reaction_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the post's reaction counts
  UPDATE posts 
  SET reaction_counts = (
    SELECT COALESCE(jsonb_object_agg(reaction_type, count), '{}')
    FROM (
      SELECT reaction_type, COUNT(*)::int as count
      FROM post_reactions 
      WHERE post_id = COALESCE(NEW.post_id, OLD.post_id)
      GROUP BY reaction_type
    ) counts
  )
  WHERE id = COALESCE(NEW.post_id, OLD.post_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update reaction counts
DROP TRIGGER IF EXISTS update_reaction_counts_trigger ON post_reactions;
CREATE TRIGGER update_reaction_counts_trigger
  AFTER INSERT OR UPDATE OR DELETE ON post_reactions
  FOR EACH ROW
  EXECUTE FUNCTION update_post_reaction_counts();
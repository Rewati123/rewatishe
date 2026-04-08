-- Create user statuses table (like WhatsApp status/Instagram stories)
CREATE TABLE IF NOT EXISTS statuses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT,
  media_url TEXT,
  media_type TEXT CHECK (media_type IN ('image', 'video', 'text')),
  background_color TEXT DEFAULT '#000000',
  text_color TEXT DEFAULT '#FFFFFF',
  font_size INTEGER DEFAULT 16,
  duration INTEGER DEFAULT 86400, -- 24 hours in seconds
  privacy_level TEXT DEFAULT 'public' CHECK (privacy_level IN ('public', 'connections', 'close_friends')),
  view_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create status views table to track who viewed each status
CREATE TABLE IF NOT EXISTS status_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  status_id UUID REFERENCES statuses(id) ON DELETE CASCADE,
  viewer_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(status_id, viewer_id)
);

-- Create status reactions table
CREATE TABLE IF NOT EXISTS status_reactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  status_id UUID REFERENCES statuses(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(status_id, user_id, emoji)
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_statuses_user_id ON statuses(user_id);
CREATE INDEX IF NOT EXISTS idx_statuses_expires_at ON statuses(expires_at);
CREATE INDEX IF NOT EXISTS idx_statuses_created_at ON statuses(created_at);
CREATE INDEX IF NOT EXISTS idx_status_views_status_id ON status_views(status_id);
CREATE INDEX IF NOT EXISTS idx_status_views_viewer_id ON status_views(viewer_id);
CREATE INDEX IF NOT EXISTS idx_status_reactions_status_id ON status_reactions(status_id);

-- Enable RLS
ALTER TABLE statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE status_reactions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$
BEGIN
    -- Statuses policies
    DROP POLICY IF EXISTS "Users can view active public statuses" ON statuses;
    DROP POLICY IF EXISTS "Users can create their own statuses" ON statuses;
    DROP POLICY IF EXISTS "Users can update their own statuses" ON statuses;
    DROP POLICY IF EXISTS "Users can delete their own statuses" ON statuses;

    -- Status views policies
    DROP POLICY IF EXISTS "Users can view status views for their own statuses" ON status_views;
    DROP POLICY IF EXISTS "Users can create status views" ON status_views;

    -- Status reactions policies
    DROP POLICY IF EXISTS "Users can view status reactions" ON status_reactions;
    DROP POLICY IF EXISTS "Users can create their own status reactions" ON status_reactions;
    DROP POLICY IF EXISTS "Users can delete their own status reactions" ON status_reactions;
END $$;

-- RLS Policies for statuses
CREATE POLICY "Users can view active public statuses" ON statuses
  FOR SELECT USING (
    is_active = true 
    AND expires_at > NOW() 
    AND (
      privacy_level = 'public' 
      OR user_id = auth.uid()
      OR (
        privacy_level = 'connections' 
        AND user_id IN (
          SELECT following_id FROM follows 
          WHERE follower_id = auth.uid() AND status = 'active'
        )
      )
    )
  );

CREATE POLICY "Users can create their own statuses" ON statuses
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own statuses" ON statuses
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own statuses" ON statuses
  FOR DELETE USING (user_id = auth.uid());

-- RLS Policies for status views
CREATE POLICY "Users can view status views for their own statuses" ON status_views
  FOR SELECT USING (
    status_id IN (
      SELECT id FROM statuses WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create status views" ON status_views
  FOR INSERT WITH CHECK (viewer_id = auth.uid());

-- RLS Policies for status reactions
CREATE POLICY "Users can view status reactions" ON status_reactions
  FOR SELECT USING (
    status_id IN (
      SELECT id FROM statuses 
      WHERE is_active = true AND expires_at > NOW()
    )
  );

CREATE POLICY "Users can create their own status reactions" ON status_reactions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own status reactions" ON status_reactions
  FOR DELETE USING (user_id = auth.uid());

-- Function to automatically clean up expired statuses
CREATE OR REPLACE FUNCTION cleanup_expired_statuses()
RETURNS void AS $$
BEGIN
  UPDATE statuses 
  SET is_active = false 
  WHERE expires_at <= NOW() AND is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist
DO $$
BEGIN
    DROP TRIGGER IF EXISTS trigger_increment_status_view_count ON status_views;
END $$;

-- Function to increment view count when status is viewed
CREATE OR REPLACE FUNCTION increment_status_view_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE statuses
  SET
    view_count = view_count + 1,
    updated_at = NOW()
  WHERE id = NEW.status_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to increment view count
CREATE TRIGGER trigger_increment_status_view_count
  AFTER INSERT ON status_views
  FOR EACH ROW
  EXECUTE FUNCTION increment_status_view_count();

-- Function to get user statuses with view information
CREATE OR REPLACE FUNCTION get_user_statuses_with_views(target_user_id UUID)
RETURNS TABLE (
  id UUID,
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  background_color TEXT,
  text_color TEXT,
  view_count INTEGER,
  total_reactions BIGINT,
  user_viewed BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.content,
    s.media_url,
    s.media_type,
    s.background_color,
    s.text_color,
    s.view_count,
    COUNT(sr.id) as total_reactions,
    EXISTS(
      SELECT 1 FROM status_views sv 
      WHERE sv.status_id = s.id AND sv.viewer_id = auth.uid()
    ) as user_viewed,
    s.created_at,
    s.expires_at
  FROM statuses s
  LEFT JOIN status_reactions sr ON s.id = sr.status_id
  WHERE s.user_id = target_user_id 
    AND s.is_active = true 
    AND s.expires_at > NOW()
  GROUP BY s.id, s.content, s.media_url, s.media_type, s.background_color, 
           s.text_color, s.view_count, s.created_at, s.expires_at
  ORDER BY s.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get status feed (all connections' statuses)
CREATE OR REPLACE FUNCTION get_status_feed()
RETURNS TABLE (
  id UUID,
  user_id UUID,
  user_name TEXT,
  user_avatar TEXT,
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  background_color TEXT,
  text_color TEXT,
  view_count INTEGER,
  total_reactions BIGINT,
  user_viewed BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.user_id,
    p.full_name as user_name,
    p.avatar_url as user_avatar,
    s.content,
    s.media_url,
    s.media_type,
    s.background_color,
    s.text_color,
    s.view_count,
    COUNT(sr.id) as total_reactions,
    EXISTS(
      SELECT 1 FROM status_views sv 
      WHERE sv.status_id = s.id AND sv.viewer_id = auth.uid()
    ) as user_viewed,
    s.created_at,
    s.expires_at
  FROM statuses s
  JOIN profiles p ON s.user_id = p.id
  LEFT JOIN status_reactions sr ON s.id = sr.status_id
  WHERE s.is_active = true 
    AND s.expires_at > NOW()
    AND (
      s.privacy_level = 'public'
      OR s.user_id = auth.uid()
      OR (
        s.privacy_level = 'connections' 
        AND s.user_id IN (
          SELECT following_id FROM follows 
          WHERE follower_id = auth.uid() AND status = 'active'
        )
      )
    )
  GROUP BY s.id, s.user_id, p.full_name, p.avatar_url, s.content, s.media_url, 
           s.media_type, s.background_color, s.text_color, s.view_count, 
           s.created_at, s.expires_at
  ORDER BY s.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a cron job to clean up expired statuses (if pg_cron is available)
-- This would typically be set up separately in production
-- SELECT cron.schedule('cleanup-expired-statuses', '0 * * * *', 'SELECT cleanup_expired_statuses();');

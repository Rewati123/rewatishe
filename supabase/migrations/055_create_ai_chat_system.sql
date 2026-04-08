-- Create AI chat sessions table
CREATE TABLE IF NOT EXISTS ai_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'New Chat',
  model TEXT DEFAULT 'gpt-3.5-turbo',
  system_prompt TEXT DEFAULT 'You are a helpful AI assistant.',
  total_tokens INTEGER DEFAULT 0,
  total_cost DECIMAL(10, 6) DEFAULT 0.00,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create AI messages table
CREATE TABLE IF NOT EXISTS ai_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES ai_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  tokens INTEGER DEFAULT 0,
  cost DECIMAL(10, 6) DEFAULT 0.00,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ai_sessions_user_id ON ai_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_sessions_created_at ON ai_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_messages_session_id ON ai_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_created_at ON ai_messages(created_at);

-- Enable RLS
ALTER TABLE ai_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$
BEGIN
    -- AI sessions policies
    DROP POLICY IF EXISTS "Users can view their own AI sessions" ON ai_sessions;
    DROP POLICY IF EXISTS "Users can create their own AI sessions" ON ai_sessions;
    DROP POLICY IF EXISTS "Users can update their own AI sessions" ON ai_sessions;
    DROP POLICY IF EXISTS "Users can delete their own AI sessions" ON ai_sessions;

    -- AI messages policies
    DROP POLICY IF EXISTS "Users can view messages in their AI sessions" ON ai_messages;
    DROP POLICY IF EXISTS "Users can create messages in their AI sessions" ON ai_messages;
END $$;

-- RLS Policies for AI sessions
CREATE POLICY "Users can view their own AI sessions" ON ai_sessions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create their own AI sessions" ON ai_sessions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own AI sessions" ON ai_sessions
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own AI sessions" ON ai_sessions
  FOR DELETE USING (user_id = auth.uid());

-- RLS Policies for AI messages
CREATE POLICY "Users can view messages in their AI sessions" ON ai_messages
  FOR SELECT USING (
    session_id IN (
      SELECT id FROM ai_sessions WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in their AI sessions" ON ai_messages
  FOR INSERT WITH CHECK (
    session_id IN (
      SELECT id FROM ai_sessions WHERE user_id = auth.uid()
    )
  );

-- Drop existing triggers if they exist
DO $$
BEGIN
    DROP TRIGGER IF EXISTS trigger_update_ai_session_on_message ON ai_messages;
    DROP TRIGGER IF EXISTS trigger_update_ai_session_stats ON ai_messages;
END $$;

-- Function to update session updated_at when message is added
CREATE OR REPLACE FUNCTION update_ai_session_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE ai_sessions
  SET updated_at = NOW()
  WHERE id = NEW.session_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update session when new message is added
CREATE TRIGGER trigger_update_ai_session_on_message
  AFTER INSERT ON ai_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_session_updated_at();

-- Function to calculate total tokens and cost for a session
CREATE OR REPLACE FUNCTION update_ai_session_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE ai_sessions
  SET
    total_tokens = (
      SELECT COALESCE(SUM(tokens), 0)
      FROM ai_messages
      WHERE session_id = NEW.session_id
    ),
    total_cost = (
      SELECT COALESCE(SUM(cost), 0)
      FROM ai_messages
      WHERE session_id = NEW.session_id
    )
  WHERE id = NEW.session_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update session stats when message is added
CREATE TRIGGER trigger_update_ai_session_stats
  AFTER INSERT ON ai_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_session_stats();

-- Function to get session with message count
CREATE OR REPLACE FUNCTION get_ai_sessions_with_stats(user_uuid UUID)
RETURNS TABLE (
  id UUID,
  title TEXT,
  model TEXT,
  total_tokens INTEGER,
  total_cost DECIMAL,
  message_count BIGINT,
  last_message_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.title,
    s.model,
    s.total_tokens,
    s.total_cost,
    COUNT(m.id) as message_count,
    MAX(m.created_at) as last_message_at,
    s.created_at,
    s.updated_at
  FROM ai_sessions s
  LEFT JOIN ai_messages m ON s.id = m.session_id
  WHERE s.user_id = user_uuid AND s.is_active = true
  GROUP BY s.id, s.title, s.model, s.total_tokens, s.total_cost, s.created_at, s.updated_at
  ORDER BY s.updated_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

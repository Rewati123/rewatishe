-- Migration: 023_create_connections_table.sql
-- Description: Create connections table for user networking
-- Dependencies: 002_create_profiles_table.sql

-- Create connections table
CREATE TABLE public.connections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')) NOT NULL,
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Ensure users can't connect to themselves
  CONSTRAINT no_self_connection CHECK (sender_id != receiver_id),
  -- Ensure unique connection between two users (regardless of who initiated)
  CONSTRAINT unique_connection UNIQUE (LEAST(sender_id, receiver_id), GREATEST(sender_id, receiver_id))
);

-- Create indexes for better performance
CREATE INDEX idx_connections_sender_id ON public.connections(sender_id);
CREATE INDEX idx_connections_receiver_id ON public.connections(receiver_id);
CREATE INDEX idx_connections_status ON public.connections(status);
CREATE INDEX idx_connections_created_at ON public.connections(created_at);
CREATE INDEX idx_connections_sender_status ON public.connections(sender_id, status);
CREATE INDEX idx_connections_receiver_status ON public.connections(receiver_id, status);

-- Enable Row Level Security (RLS)
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for connections table
-- Users can view connections they are part of
CREATE POLICY "Users can view own connections" ON public.connections
  FOR SELECT USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id
  );

-- Users can insert connection requests they send
CREATE POLICY "Users can send connection requests" ON public.connections
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- Users can update connections they receive (accept/reject)
CREATE POLICY "Users can update received connections" ON public.connections
  FOR UPDATE USING (auth.uid() = receiver_id);

-- Users can delete connections they are part of
CREATE POLICY "Users can delete own connections" ON public.connections
  FOR DELETE USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id
  );

-- Admins can view all connections
CREATE POLICY "Admin can view all connections" ON public.connections
  FOR SELECT USING (
    public.get_profile_role(auth.uid()) = 'A'
  );

-- Grant permissions
GRANT ALL ON public.connections TO authenticated;

-- Create trigger for updated_at
CREATE TRIGGER trigger_connections_updated_at
  BEFORE UPDATE ON public.connections
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create functions for connection management

-- Function to get user connections
CREATE OR REPLACE FUNCTION public.get_user_connections(
  target_user_id UUID,
  connection_status TEXT DEFAULT 'accepted'
)
RETURNS TABLE(
  connection_id UUID,
  user_id UUID,
  full_name VARCHAR(100),
  username VARCHAR(30),
  avatar_url TEXT,
  bio TEXT,
  headline TEXT,
  connected_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id as connection_id,
    CASE 
      WHEN c.sender_id = target_user_id THEN c.receiver_id
      ELSE c.sender_id
    END as user_id,
    p.full_name,
    p.username,
    p.avatar_url,
    p.bio,
    p.headline,
    c.updated_at as connected_at
  FROM public.connections c
  JOIN public.profiles p ON (
    CASE 
      WHEN c.sender_id = target_user_id THEN p.id = c.receiver_id
      ELSE p.id = c.sender_id
    END
  )
  WHERE (c.sender_id = target_user_id OR c.receiver_id = target_user_id)
    AND c.status = connection_status
    AND p.is_active = true
    AND p.account_status = 'active'
  ORDER BY c.updated_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get connection suggestions
CREATE OR REPLACE FUNCTION public.get_connection_suggestions(
  target_user_id UUID,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE(
  user_id UUID,
  full_name VARCHAR(100),
  username VARCHAR(30),
  avatar_url TEXT,
  bio TEXT,
  headline TEXT,
  mutual_connections INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id as user_id,
    p.full_name,
    p.username,
    p.avatar_url,
    p.bio,
    p.headline,
    0 as mutual_connections -- Placeholder for mutual connections count
  FROM public.profiles p
  WHERE p.id != target_user_id
    AND p.is_active = true
    AND p.account_status = 'active'
    AND p.privacy_settings->>'profile_public' = 'true'
    AND NOT EXISTS (
      SELECT 1 FROM public.connections c
      WHERE (c.sender_id = target_user_id AND c.receiver_id = p.id)
         OR (c.sender_id = p.id AND c.receiver_id = target_user_id)
    )
  ORDER BY p.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get connection status between two users
CREATE OR REPLACE FUNCTION public.get_connection_status(
  user1_id UUID,
  user2_id UUID
)
RETURNS TABLE(
  connection_id UUID,
  status VARCHAR(20),
  sender_id UUID,
  receiver_id UUID,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id as connection_id,
    c.status,
    c.sender_id,
    c.receiver_id,
    c.created_at
  FROM public.connections c
  WHERE (c.sender_id = user1_id AND c.receiver_id = user2_id)
     OR (c.sender_id = user2_id AND c.receiver_id = user1_id)
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get mutual connections count
CREATE OR REPLACE FUNCTION public.get_mutual_connections_count(
  user1_id UUID,
  user2_id UUID
)
RETURNS INTEGER AS $$
DECLARE
  mutual_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO mutual_count
  FROM (
    -- Get user1's connections
    SELECT 
      CASE 
        WHEN c1.sender_id = user1_id THEN c1.receiver_id
        ELSE c1.sender_id
      END as connection_id
    FROM public.connections c1
    WHERE (c1.sender_id = user1_id OR c1.receiver_id = user1_id)
      AND c1.status = 'accepted'
  ) user1_connections
  INNER JOIN (
    -- Get user2's connections
    SELECT 
      CASE 
        WHEN c2.sender_id = user2_id THEN c2.receiver_id
        ELSE c2.sender_id
      END as connection_id
    FROM public.connections c2
    WHERE (c2.sender_id = user2_id OR c2.receiver_id = user2_id)
      AND c2.status = 'accepted'
  ) user2_connections ON user1_connections.connection_id = user2_connections.connection_id;
  
  RETURN COALESCE(mutual_count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments for documentation
COMMENT ON TABLE public.connections IS 'User connections and networking requests';
COMMENT ON COLUMN public.connections.status IS 'Connection status: pending, accepted, rejected';
COMMENT ON COLUMN public.connections.message IS 'Optional message with connection request';

COMMENT ON FUNCTION public.get_user_connections(UUID, TEXT) IS 'Get all connections for a user';
COMMENT ON FUNCTION public.get_connection_suggestions(UUID, INTEGER) IS 'Get connection suggestions for a user';
COMMENT ON FUNCTION public.get_connection_status(UUID, UUID) IS 'Get connection status between two users';
COMMENT ON FUNCTION public.get_mutual_connections_count(UUID, UUID) IS 'Get count of mutual connections between two users';
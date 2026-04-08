-- Enhanced posts schema for LinkedIn-style functionality
-- Migration: 091_enhanced_posts_schema.sql

-- Add new columns to posts table for enhanced functionality
DO $$ 
BEGIN
  -- Add post_type column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'post_type') THEN
    ALTER TABLE public.posts ADD COLUMN post_type VARCHAR(20) DEFAULT 'text' CHECK (post_type IN ('text', 'poll', 'event', 'celebration', 'product', 'service'));
  END IF;
  
  -- Add privacy column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'privacy') THEN
    ALTER TABLE public.posts ADD COLUMN privacy VARCHAR(20) DEFAULT 'public' CHECK (privacy IN ('public', 'connections', 'private'));
  END IF;
  
  -- Add location column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'location') THEN
    ALTER TABLE public.posts ADD COLUMN location TEXT;
  END IF;
  
  -- Add media_urls column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'media_urls') THEN
    ALTER TABLE public.posts ADD COLUMN media_urls JSONB DEFAULT '[]'::jsonb;
  END IF;
  
  -- Add poll_data column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'poll_data') THEN
    ALTER TABLE public.posts ADD COLUMN poll_data JSONB;
  END IF;
  
  -- Add event_data column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'event_data') THEN
    ALTER TABLE public.posts ADD COLUMN event_data JSONB;
  END IF;
  
  -- Add celebration_data column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'celebration_data') THEN
    ALTER TABLE public.posts ADD COLUMN celebration_data JSONB;
  END IF;
  
  -- Add product_data column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'product_data') THEN
    ALTER TABLE public.posts ADD COLUMN product_data JSONB;
  END IF;
  
  -- Add service_data column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'service_data') THEN
    ALTER TABLE public.posts ADD COLUMN service_data JSONB;
  END IF;
END $$;

-- Create poll_votes table for poll functionality
CREATE TABLE IF NOT EXISTS public.poll_votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  option_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Ensure one vote per user per poll
  UNIQUE(post_id, user_id)
);

-- Create event_attendees table for event functionality
CREATE TABLE IF NOT EXISTS public.event_attendees (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status VARCHAR(20) DEFAULT 'interested' CHECK (status IN ('interested', 'going', 'not_going')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Ensure one response per user per event
  UNIQUE(post_id, user_id)
);

-- Create product_inquiries table for product posts
CREATE TABLE IF NOT EXISTS public.product_inquiries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  message TEXT,
  contact_info JSONB DEFAULT '{}'::jsonb,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'responded', 'closed')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create service_bookings table for service posts
CREATE TABLE IF NOT EXISTS public.service_bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  preferred_date DATE,
  preferred_time TIME,
  message TEXT,
  contact_info JSONB DEFAULT '{}'::jsonb,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_posts_post_type ON public.posts(post_type);
CREATE INDEX IF NOT EXISTS idx_posts_privacy ON public.posts(privacy);
CREATE INDEX IF NOT EXISTS idx_posts_location ON public.posts(location) WHERE location IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_poll_votes_post_id ON public.poll_votes(post_id);
CREATE INDEX IF NOT EXISTS idx_poll_votes_user_id ON public.poll_votes(user_id);

CREATE INDEX IF NOT EXISTS idx_event_attendees_post_id ON public.event_attendees(post_id);
CREATE INDEX IF NOT EXISTS idx_event_attendees_user_id ON public.event_attendees(user_id);
CREATE INDEX IF NOT EXISTS idx_event_attendees_status ON public.event_attendees(status);

CREATE INDEX IF NOT EXISTS idx_product_inquiries_post_id ON public.product_inquiries(post_id);
CREATE INDEX IF NOT EXISTS idx_product_inquiries_user_id ON public.product_inquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_product_inquiries_status ON public.product_inquiries(status);

CREATE INDEX IF NOT EXISTS idx_service_bookings_post_id ON public.service_bookings(post_id);
CREATE INDEX IF NOT EXISTS idx_service_bookings_user_id ON public.service_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_service_bookings_status ON public.service_bookings(status);

-- Enable RLS on new tables
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_bookings ENABLE ROW LEVEL SECURITY;

-- RLS policies for poll_votes
CREATE POLICY "poll_votes_select" ON public.poll_votes FOR SELECT USING (true);
CREATE POLICY "poll_votes_insert" ON public.poll_votes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "poll_votes_update" ON public.poll_votes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "poll_votes_delete" ON public.poll_votes FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for event_attendees
CREATE POLICY "event_attendees_select" ON public.event_attendees FOR SELECT USING (true);
CREATE POLICY "event_attendees_insert" ON public.event_attendees FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "event_attendees_update" ON public.event_attendees FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "event_attendees_delete" ON public.event_attendees FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for product_inquiries
CREATE POLICY "product_inquiries_select" ON public.product_inquiries FOR SELECT USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);
CREATE POLICY "product_inquiries_insert" ON public.product_inquiries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "product_inquiries_update" ON public.product_inquiries FOR UPDATE USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);

-- RLS policies for service_bookings
CREATE POLICY "service_bookings_select" ON public.service_bookings FOR SELECT USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);
CREATE POLICY "service_bookings_insert" ON public.service_bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "service_bookings_update" ON public.service_bookings FOR UPDATE USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);

-- Grant permissions
GRANT ALL ON public.poll_votes TO authenticated;
GRANT ALL ON public.event_attendees TO authenticated;
GRANT ALL ON public.product_inquiries TO authenticated;
GRANT ALL ON public.service_bookings TO authenticated;

-- Create functions for enhanced post functionality

-- Function to get poll results
CREATE OR REPLACE FUNCTION public.get_poll_results(poll_post_id UUID)
RETURNS TABLE(
  option_index INTEGER,
  option_text TEXT,
  vote_count BIGINT,
  percentage NUMERIC
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  total_votes BIGINT;
  poll_options JSONB;
BEGIN
  -- Get total votes
  SELECT COUNT(*) INTO total_votes
  FROM public.poll_votes
  WHERE post_id = poll_post_id;
  
  -- Get poll options
  SELECT poll_data->'options' INTO poll_options
  FROM public.posts
  WHERE id = poll_post_id;
  
  -- Return results
  RETURN QUERY
  WITH vote_counts AS (
    SELECT 
      pv.option_index,
      COUNT(*) as votes
    FROM public.poll_votes pv
    WHERE pv.post_id = poll_post_id
    GROUP BY pv.option_index
  ),
  all_options AS (
    SELECT 
      (row_number() OVER () - 1)::INTEGER as idx,
      value::TEXT as option_text
    FROM jsonb_array_elements(poll_options)
  )
  SELECT 
    ao.idx as option_index,
    ao.option_text,
    COALESCE(vc.votes, 0) as vote_count,
    CASE 
      WHEN total_votes > 0 THEN ROUND((COALESCE(vc.votes, 0)::NUMERIC / total_votes::NUMERIC) * 100, 1)
      ELSE 0
    END as percentage
  FROM all_options ao
  LEFT JOIN vote_counts vc ON ao.idx = vc.option_index
  ORDER BY ao.idx;
END;
$$;

-- Function to get event attendance summary
CREATE OR REPLACE FUNCTION public.get_event_attendance(event_post_id UUID)
RETURNS TABLE(
  status VARCHAR(20),
  count BIGINT
) 
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    ea.status,
    COUNT(*) as count
  FROM public.event_attendees ea
  WHERE ea.post_id = event_post_id
  GROUP BY ea.status
  ORDER BY 
    CASE ea.status
      WHEN 'going' THEN 1
      WHEN 'interested' THEN 2
      WHEN 'not_going' THEN 3
    END;
$$;

-- Add comments for documentation
COMMENT ON COLUMN public.posts.post_type IS 'Type of post: text, poll, event, celebration, product, service';
COMMENT ON COLUMN public.posts.privacy IS 'Privacy setting: public, connections, private';
COMMENT ON COLUMN public.posts.location IS 'Location associated with the post';
COMMENT ON COLUMN public.posts.poll_data IS 'Poll configuration and options';
COMMENT ON COLUMN public.posts.event_data IS 'Event details and information';
COMMENT ON COLUMN public.posts.celebration_data IS 'Celebration occasion and details';
COMMENT ON COLUMN public.posts.product_data IS 'Product information and pricing';
COMMENT ON COLUMN public.posts.service_data IS 'Service details and pricing';

COMMENT ON TABLE public.poll_votes IS 'User votes on poll posts';
COMMENT ON TABLE public.event_attendees IS 'User responses to event posts';
COMMENT ON TABLE public.product_inquiries IS 'User inquiries about product posts';
COMMENT ON TABLE public.service_bookings IS 'User bookings for service posts';

COMMENT ON FUNCTION public.get_poll_results(UUID) IS 'Get poll results with vote counts and percentages';
COMMENT ON FUNCTION public.get_event_attendance(UUID) IS 'Get event attendance summary by status';
-- Enhanced posts schema matching existing database structure
-- Migration: 092_enhanced_posts_schema_updated.sql

-- Add new columns to posts table for enhanced functionality
DO $$ 
BEGIN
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
  
  -- Add metadata column if it doesn't exist
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'metadata') THEN
    ALTER TABLE public.posts ADD COLUMN metadata JSONB;
  END IF;
  
  -- Update existing post_type values to match new schema
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'posts' AND column_name = 'post_type') THEN
    -- Drop old constraint first
    ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_post_type_check;
    
    -- Update all non-conforming post_type values
    UPDATE public.posts SET post_type = 'text' WHERE post_type NOT IN ('post', 'poll', 'event', 'celebration', 'product', 'service', 'text', 'thought');
    
    -- Add new constraint including 'thought'
    ALTER TABLE public.posts ADD CONSTRAINT posts_post_type_check CHECK (post_type IN ('post', 'poll', 'event', 'celebration', 'product', 'service', 'text', 'thought'));
  END IF;
END $$;

-- Add post_id column to event_registrations for linking events to posts
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'event_registrations' AND column_name = 'post_id') THEN
    ALTER TABLE public.event_registrations ADD COLUMN post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Create missing tables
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
CREATE INDEX IF NOT EXISTS idx_posts_celebration_data ON public.posts USING GIN (celebration_data) WHERE celebration_data IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_posts_product_data ON public.posts USING GIN (product_data) WHERE product_data IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_posts_service_data ON public.posts USING GIN (service_data) WHERE service_data IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_event_registrations_post_id ON public.event_registrations(post_id) WHERE post_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_product_inquiries_post_id ON public.product_inquiries(post_id);
CREATE INDEX IF NOT EXISTS idx_service_bookings_post_id ON public.service_bookings(post_id);

-- Enable RLS and create policies
ALTER TABLE public.product_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_inquiries_select" ON public.product_inquiries;
CREATE POLICY "product_inquiries_select" ON public.product_inquiries FOR SELECT USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);

DROP POLICY IF EXISTS "product_inquiries_insert" ON public.product_inquiries;
CREATE POLICY "product_inquiries_insert" ON public.product_inquiries FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "product_inquiries_update" ON public.product_inquiries;
CREATE POLICY "product_inquiries_update" ON public.product_inquiries FOR UPDATE USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);

DROP POLICY IF EXISTS "service_bookings_select" ON public.service_bookings;
CREATE POLICY "service_bookings_select" ON public.service_bookings FOR SELECT USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);

DROP POLICY IF EXISTS "service_bookings_insert" ON public.service_bookings;
CREATE POLICY "service_bookings_insert" ON public.service_bookings FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "service_bookings_update" ON public.service_bookings;
CREATE POLICY "service_bookings_update" ON public.service_bookings FOR UPDATE USING (
  auth.uid() = user_id OR 
  auth.uid() IN (SELECT user_id FROM public.posts WHERE id = post_id)
);

GRANT ALL ON public.product_inquiries TO authenticated;
GRANT ALL ON public.service_bookings TO authenticated;

-- Function to get poll results using existing schema
CREATE OR REPLACE FUNCTION public.get_poll_results_from_existing(poll_post_id UUID)
RETURNS TABLE(
  option_id UUID,
  option_text TEXT,
  vote_count INTEGER,
  percentage NUMERIC
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  total_votes INTEGER;
BEGIN
  -- Get total votes from existing polls table
  SELECT COALESCE(p.total_votes, 0) INTO total_votes
  FROM public.polls p
  WHERE p.post_id = poll_post_id;
  
  -- Return results using existing poll_options and poll_votes tables
  RETURN QUERY
  SELECT 
    po.id as option_id,
    po.option_text,
    COALESCE(po.vote_count, 0) as vote_count,
    CASE 
      WHEN total_votes > 0 THEN ROUND((COALESCE(po.vote_count, 0)::NUMERIC / total_votes::NUMERIC) * 100, 1)
      ELSE 0
    END as percentage
  FROM public.poll_options po
  JOIN public.polls p ON po.poll_id = p.id
  WHERE p.post_id = poll_post_id
  ORDER BY po.position;
END;
$$;

-- Function to get event attendance using existing schema
CREATE OR REPLACE FUNCTION public.get_event_attendance_from_existing(event_post_id UUID)
RETURNS TABLE(
  status TEXT,
  count BIGINT
) 
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    er.status,
    COUNT(*) as count
  FROM public.event_registrations er
  WHERE er.post_id = event_post_id
  GROUP BY er.status
  ORDER BY 
    CASE er.status
      WHEN 'registered' THEN 1
      WHEN 'attended' THEN 2
      WHEN 'no_show' THEN 3
      WHEN 'cancelled' THEN 4
    END;
$$;

-- Add comments for documentation
COMMENT ON COLUMN public.posts.celebration_data IS 'Celebration occasion and details';
COMMENT ON COLUMN public.posts.product_data IS 'Product information and pricing';
COMMENT ON COLUMN public.posts.service_data IS 'Service details and pricing';

COMMENT ON TABLE public.product_inquiries IS 'User inquiries about product posts';
COMMENT ON TABLE public.service_bookings IS 'User bookings for service posts';

COMMENT ON FUNCTION public.get_poll_results_from_existing(UUID) IS 'Get poll results using existing poll tables';
COMMENT ON FUNCTION public.get_event_attendance_from_existing(UUID) IS 'Get event attendance using existing event_registrations table';
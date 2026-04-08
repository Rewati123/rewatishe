-- Migration: 036_fix_shop_reviews_functions.sql
-- Description: Fix shop review functions to match expected return types
-- Dependencies: 035_create_shop_reviews_table.sql

-- Create review status enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE public.review_status_enum AS ENUM ('pending', 'approved', 'rejected', 'flagged', 'hidden');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create shop reviews table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.shop_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Review content
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  review_text TEXT,
  
  -- Review categories with individual ratings
  product_quality_rating INTEGER CHECK (product_quality_rating >= 1 AND product_quality_rating <= 5),
  customer_service_rating INTEGER CHECK (customer_service_rating >= 1 AND customer_service_rating <= 5),
  shipping_speed_rating INTEGER CHECK (shipping_speed_rating >= 1 AND shipping_speed_rating <= 5),
  value_for_money_rating INTEGER CHECK (value_for_money_rating >= 1 AND value_for_money_rating <= 5),
  
  -- Review metadata
  is_verified_purchase BOOLEAN DEFAULT false NOT NULL,
  order_id UUID, -- Reference to order if available
  
  -- Moderation and status
  review_status review_status_enum DEFAULT 'pending' NOT NULL,
  moderated_by UUID REFERENCES auth.users(id),
  moderated_at TIMESTAMPTZ,
  moderation_reason TEXT,
  
  -- Helpfulness tracking
  helpful_count INTEGER DEFAULT 0 NOT NULL,
  not_helpful_count INTEGER DEFAULT 0 NOT NULL,
  
  -- Review images/attachments
  review_images JSONB DEFAULT '[]'::jsonb NOT NULL,
  
  -- Additional metadata
  review_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_review_title CHECK (title IS NULL OR length(trim(title)) >= 3),
  CONSTRAINT valid_review_text CHECK (review_text IS NULL OR length(trim(review_text)) >= 10),
  CONSTRAINT unique_user_shop_review UNIQUE (shop_id, reviewer_id)
);

-- Create shop review responses table
CREATE TABLE IF NOT EXISTS public.shop_review_responses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.shop_reviews(id) ON DELETE CASCADE NOT NULL,
  shop_owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Response content
  response_text TEXT NOT NULL,
  
  -- Status
  is_public BOOLEAN DEFAULT true NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_response_text CHECK (length(trim(response_text)) >= 10),
  CONSTRAINT one_response_per_review UNIQUE (review_id)
);

-- Create review helpfulness tracking table
CREATE TABLE IF NOT EXISTS public.shop_review_helpfulness (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.shop_reviews(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Helpfulness vote
  is_helpful BOOLEAN NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_user_review_vote UNIQUE (review_id, user_id)
);

-- Create review reports table
CREATE TABLE IF NOT EXISTS public.shop_review_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.shop_reviews(id) ON DELETE CASCADE NOT NULL,
  reporter_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Report details
  report_reason VARCHAR(50) NOT NULL CHECK (report_reason IN (
    'spam', 'inappropriate_language', 'fake_review', 'personal_attack', 
    'off_topic', 'copyright_violation', 'other'
  )),
  report_description TEXT,
  
  -- Status
  report_status VARCHAR(20) DEFAULT 'pending' CHECK (report_status IN (
    'pending', 'reviewed', 'resolved', 'dismissed'
  )) NOT NULL,
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_user_shop_review_report UNIQUE (review_id, reporter_id)
);

-- Drop all existing functions to recreate with proper return types
DROP FUNCTION IF EXISTS public.get_shop_owner_reviews(integer, integer, uuid, text);
DROP FUNCTION IF EXISTS public.get_shop_owner_reviews_safe(integer, integer, uuid, text);
DROP FUNCTION IF EXISTS public.get_shop_owner_reviews_basic(integer, integer, uuid, text);
DROP FUNCTION IF EXISTS public.get_shop_owner_reviews_with_details(integer, integer, uuid, text);
DROP FUNCTION IF EXISTS public.get_shop_reviews_filtered(uuid, integer, integer, text, integer, integer);

-- Create the main function with proper return type structure
CREATE OR REPLACE FUNCTION public.get_shop_owner_reviews_safe(
  p_limit integer DEFAULT 10,
  p_page integer DEFAULT 1,
  p_shop_id uuid DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS TABLE (
  review_id uuid,
  shop_id uuid,
  shop_name text,
  reviewer_id uuid,
  reviewer_name text,
  rating integer,
  title text,
  review_text text,
  product_quality_rating integer,
  customer_service_rating integer,
  shipping_speed_rating integer,
  value_for_money_rating integer,
  is_verified_purchase boolean,
  review_status text, -- Changed from review_status_enum to text
  helpful_count integer,
  not_helpful_count integer,
  created_at timestamptz,
  updated_at timestamptz
) AS $$
DECLARE
  v_owner_id uuid;
  v_status_enum review_status_enum;
BEGIN
  -- Get the current authenticated user's UUID
  v_owner_id := auth.uid();
  
  -- Check if user is authenticated
  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Validate and cast the status parameter if provided
  IF p_status IS NOT NULL THEN
    BEGIN
      v_status_enum := p_status::review_status_enum;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Invalid review status: %. Valid values are: pending, approved, rejected, flagged, hidden', p_status;
    END;
  END IF;

  RETURN QUERY
  SELECT
    r.id AS review_id,
    s.id AS shop_id,
    s.shop_name AS shop_name,
    r.reviewer_id,
    COALESCE(p.full_name, p.username, 'Anonymous') AS reviewer_name,
    r.rating,
    r.title,
    r.review_text,
    r.product_quality_rating,
    r.customer_service_rating,
    r.shipping_speed_rating,
    r.value_for_money_rating,
    r.is_verified_purchase,
    r.review_status::text AS review_status, -- Cast enum to text
    r.helpful_count,
    r.not_helpful_count,
    r.created_at,
    r.updated_at
  FROM public.shop_reviews r
  JOIN public.shops s ON r.shop_id = s.id
  LEFT JOIN public.profiles p ON r.reviewer_id = p.id
  WHERE s.user_id = v_owner_id
    AND (p_shop_id IS NULL OR r.shop_id = p_shop_id)
    AND (p_status IS NULL OR r.review_status = v_status_enum)
  ORDER BY r.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET GREATEST((GREATEST(p_page, 1) - 1) * GREATEST(p_limit, 1), 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a simpler version that returns basic review info
CREATE OR REPLACE FUNCTION public.get_shop_owner_reviews_basic(
  p_limit integer DEFAULT 10,
  p_page integer DEFAULT 1,
  p_shop_id uuid DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS SETOF public.shop_reviews AS $$
DECLARE
  v_owner_id uuid;
  v_status_enum review_status_enum;
BEGIN
  -- Get the current authenticated user's UUID
  v_owner_id := auth.uid();
  
  -- Check if user is authenticated
  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Validate and cast the status parameter if provided
  IF p_status IS NOT NULL AND p_status != '' THEN
    BEGIN
      v_status_enum := p_status::review_status_enum;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Invalid review status: %. Valid values are: pending, approved, rejected, flagged, hidden', p_status;
    END;
  END IF;

  RETURN QUERY
  SELECT r.*
  FROM public.shop_reviews r
  JOIN public.shops s ON r.shop_id = s.id
  WHERE s.user_id = v_owner_id
    AND (p_shop_id IS NULL OR r.shop_id = p_shop_id)
    AND (p_status IS NULL OR p_status = '' OR r.review_status = v_status_enum)
  ORDER BY r.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET GREATEST((GREATEST(p_page, 1) - 1) * GREATEST(p_limit, 1), 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the JSON-based function with pagination
CREATE OR REPLACE FUNCTION public.get_shop_owner_reviews_with_details(
  p_limit integer DEFAULT 10,
  p_page integer DEFAULT 1,
  p_shop_id uuid DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  v_owner_id uuid;
  v_status_enum review_status_enum;
  v_reviews JSON;
  v_total_count integer;
  v_result JSON;
BEGIN
  -- Get the current authenticated user's UUID
  v_owner_id := auth.uid();
  
  -- Check if user is authenticated
  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Validate and cast the status parameter if provided
  IF p_status IS NOT NULL AND p_status != '' THEN
    BEGIN
      v_status_enum := p_status::review_status_enum;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'Invalid review status: %. Valid values are: pending, approved, rejected, flagged, hidden', p_status;
    END;
  END IF;

  -- Get total count for pagination
  SELECT COUNT(*)
  INTO v_total_count
  FROM public.shop_reviews r
  JOIN public.shops s ON r.shop_id = s.id
  WHERE s.user_id = v_owner_id
    AND (p_shop_id IS NULL OR r.shop_id = p_shop_id)
    AND (p_status IS NULL OR p_status = '' OR r.review_status = v_status_enum);

  -- Get reviews with details
  SELECT json_agg(
    json_build_object(
      'review_id', r.id,
      'shop_id', s.id,
      'shop_name', s.shop_name,
      'reviewer_id', r.reviewer_id,
      'reviewer_name', COALESCE(p.full_name, p.username, 'Anonymous'),
      'rating', r.rating,
      'title', r.title,
      'review_text', r.review_text,
      'product_quality_rating', r.product_quality_rating,
      'customer_service_rating', r.customer_service_rating,
      'shipping_speed_rating', r.shipping_speed_rating,
      'value_for_money_rating', r.value_for_money_rating,
      'is_verified_purchase', r.is_verified_purchase,
      'review_status', r.review_status::text,
      'helpful_count', r.helpful_count,
      'not_helpful_count', r.not_helpful_count,
      'created_at', r.created_at,
      'updated_at', r.updated_at
    )
  )
  INTO v_reviews
  FROM public.shop_reviews r
  JOIN public.shops s ON r.shop_id = s.id
  LEFT JOIN public.profiles p ON r.reviewer_id = p.id
  WHERE s.user_id = v_owner_id
    AND (p_shop_id IS NULL OR r.shop_id = p_shop_id)
    AND (p_status IS NULL OR p_status = '' OR r.review_status = v_status_enum)
  ORDER BY r.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET GREATEST((GREATEST(p_page, 1) - 1) * GREATEST(p_limit, 1), 0);

  -- Build result with pagination info
  v_result := json_build_object(
    'reviews', COALESCE(v_reviews, '[]'::json),
    'pagination', json_build_object(
      'page', p_page,
      'limit', p_limit,
      'total', v_total_count,
      'hasMore', (p_page * p_limit) < v_total_count
    )
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create public shop reviews function with proper filtering
CREATE OR REPLACE FUNCTION public.get_shop_reviews_filtered(
  p_shop_id uuid,
  p_limit integer DEFAULT 10,
  p_page integer DEFAULT 1,
  p_status text DEFAULT 'approved',
  p_min_rating integer DEFAULT NULL,
  p_max_rating integer DEFAULT NULL
)
RETURNS TABLE (
  review_id uuid,
  shop_id uuid,
  reviewer_id uuid,
  reviewer_name text,
  rating integer,
  title text,
  review_text text,
  product_quality_rating integer,
  customer_service_rating integer,
  shipping_speed_rating integer,
  value_for_money_rating integer,
  is_verified_purchase boolean,
  review_status text, -- Changed from enum to text
  helpful_count integer,
  not_helpful_count integer,
  review_images jsonb,
  created_at timestamptz,
  updated_at timestamptz,
  has_response boolean,
  response_text text,
  response_created_at timestamptz
) AS $$
DECLARE
  v_status_enum review_status_enum;
BEGIN
  -- Validate and cast the status parameter
  BEGIN
    v_status_enum := p_status::review_status_enum;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Invalid review status: %. Valid values are: pending, approved, rejected, flagged, hidden', p_status;
  END;

  RETURN QUERY
  SELECT
    r.id AS review_id,
    r.shop_id,
    r.reviewer_id,
    COALESCE(p.full_name, p.username, 'Anonymous') AS reviewer_name,
    r.rating,
    r.title,
    r.review_text,
    r.product_quality_rating,
    r.customer_service_rating,
    r.shipping_speed_rating,
    r.value_for_money_rating,
    r.is_verified_purchase,
    r.review_status::text AS review_status, -- Cast enum to text
    r.helpful_count,
    r.not_helpful_count,
    r.review_images,
    r.created_at,
    r.updated_at,
    (resp.id IS NOT NULL) AS has_response,
    resp.response_text,
    resp.created_at AS response_created_at
  FROM public.shop_reviews r
  LEFT JOIN public.profiles p ON r.reviewer_id = p.id
  LEFT JOIN public.shop_review_responses resp ON r.id = resp.review_id AND resp.is_public = true
  WHERE r.shop_id = p_shop_id
    AND r.review_status = v_status_enum
    AND (p_min_rating IS NULL OR r.rating >= p_min_rating)
    AND (p_max_rating IS NULL OR r.rating <= p_max_rating)
  ORDER BY r.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET GREATEST((GREATEST(p_page, 1) - 1) * GREATEST(p_limit, 1), 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create helper functions and triggers
CREATE OR REPLACE FUNCTION public.prevent_shop_self_review()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if the user is trying to review their own shop
  IF EXISTS (
    SELECT 1 FROM public.shops 
    WHERE id = NEW.shop_id AND user_id = NEW.reviewer_id
  ) THEN
    RAISE EXCEPTION 'Users cannot review their own shops';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.validate_shop_review_response()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if the user is the shop owner
  IF NOT EXISTS (
    SELECT 1 FROM public.shop_reviews sr
    JOIN public.shops s ON sr.shop_id = s.id
    WHERE sr.id = NEW.review_id AND s.user_id = NEW.shop_owner_id
  ) THEN
    RAISE EXCEPTION 'Only shop owners can respond to reviews of their shops';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.update_shop_review_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Update shop's average rating and review count
  UPDATE public.shops
  SET 
    average_rating = (
      SELECT COALESCE(AVG(rating), 0)
      FROM public.shop_reviews
      WHERE shop_id = COALESCE(NEW.shop_id, OLD.shop_id)
        AND review_status = 'approved'
    ),
    total_reviews = (
      SELECT COUNT(*)
      FROM public.shop_reviews
      WHERE shop_id = COALESCE(NEW.shop_id, OLD.shop_id)
        AND review_status = 'approved'
    )
  WHERE id = COALESCE(NEW.shop_id, OLD.shop_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.update_shop_review_helpfulness_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.is_helpful THEN
      UPDATE public.shop_reviews 
      SET helpful_count = helpful_count + 1 
      WHERE id = NEW.review_id;
    ELSE
      UPDATE public.shop_reviews 
      SET not_helpful_count = not_helpful_count + 1 
      WHERE id = NEW.review_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Handle vote change
    IF OLD.is_helpful != NEW.is_helpful THEN
      IF NEW.is_helpful THEN
        UPDATE public.shop_reviews 
        SET helpful_count = helpful_count + 1, not_helpful_count = not_helpful_count - 1 
        WHERE id = NEW.review_id;
      ELSE
        UPDATE public.shop_reviews 
        SET helpful_count = helpful_count - 1, not_helpful_count = not_helpful_count + 1 
        WHERE id = NEW.review_id;
      END IF;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.is_helpful THEN
      UPDATE public.shop_reviews 
      SET helpful_count = helpful_count - 1 
      WHERE id = OLD.review_id;
    ELSE
      UPDATE public.shop_reviews 
      SET not_helpful_count = not_helpful_count - 1 
      WHERE id = OLD.review_id;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers (drop existing ones first)
DROP TRIGGER IF EXISTS prevent_shop_self_review_trigger ON public.shop_reviews;
DROP TRIGGER IF EXISTS validate_shop_review_response_trigger ON public.shop_review_responses;
DROP TRIGGER IF EXISTS update_shop_stats_on_review_change ON public.shop_reviews;
DROP TRIGGER IF EXISTS update_shop_review_helpfulness_counts_trigger ON public.shop_review_helpfulness;
DROP TRIGGER IF EXISTS shop_reviews_updated_at ON public.shop_reviews;
DROP TRIGGER IF EXISTS shop_review_responses_updated_at ON public.shop_review_responses;

CREATE TRIGGER prevent_shop_self_review_trigger
  BEFORE INSERT OR UPDATE ON public.shop_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_shop_self_review();

CREATE TRIGGER validate_shop_review_response_trigger
  BEFORE INSERT OR UPDATE ON public.shop_review_responses
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_shop_review_response();

CREATE TRIGGER update_shop_stats_on_review_change
  AFTER INSERT OR UPDATE OR DELETE ON public.shop_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.update_shop_review_stats();

CREATE TRIGGER update_shop_review_helpfulness_counts_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.shop_review_helpfulness
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_shop_review_helpfulness_counts();

-- Assuming handle_updated_at function exists
CREATE TRIGGER shop_reviews_updated_at
  BEFORE UPDATE ON public.shop_reviews
  FOR EACH ROW 
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER shop_review_responses_updated_at
  BEFORE UPDATE ON public.shop_review_responses
  FOR EACH ROW 
  EXECUTE FUNCTION public.handle_updated_at();

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_shop_reviews_shop_id ON public.shop_reviews(shop_id);
CREATE INDEX IF NOT EXISTS idx_shop_reviews_reviewer_id ON public.shop_reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_shop_reviews_rating ON public.shop_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_shop_reviews_status ON public.shop_reviews(review_status);
CREATE INDEX IF NOT EXISTS idx_shop_reviews_verified ON public.shop_reviews(is_verified_purchase);
CREATE INDEX IF NOT EXISTS idx_shop_reviews_created_at ON public.shop_reviews(created_at);
CREATE INDEX IF NOT EXISTS idx_shop_reviews_shop_status ON public.shop_reviews(shop_id, review_status);
CREATE INDEX IF NOT EXISTS idx_shop_reviews_shop_rating ON public.shop_reviews(shop_id, rating) WHERE review_status = 'approved';
CREATE INDEX IF NOT EXISTS idx_shop_reviews_approved_recent ON public.shop_reviews(shop_id, created_at) WHERE review_status = 'approved';
CREATE INDEX IF NOT EXISTS idx_shop_reviews_shop_owner_lookup ON public.shop_reviews(shop_id, review_status, created_at);
CREATE INDEX IF NOT EXISTS idx_shops_user_id_lookup ON public.shops(user_id, id);

-- Indexes for related tables
CREATE INDEX IF NOT EXISTS idx_shop_review_responses_review_id ON public.shop_review_responses(review_id);
CREATE INDEX IF NOT EXISTS idx_shop_review_helpfulness_review_id ON public.shop_review_helpfulness(review_id);
CREATE INDEX IF NOT EXISTS idx_shop_review_helpfulness_user_id ON public.shop_review_helpfulness(user_id);
CREATE INDEX IF NOT EXISTS idx_shop_review_reports_review_id ON public.shop_review_reports(review_id);
CREATE INDEX IF NOT EXISTS idx_shop_review_reports_status ON public.shop_review_reports(report_status);

-- Enable Row Level Security
ALTER TABLE public.shop_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_review_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_review_helpfulness ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_review_reports ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Public can view approved shop reviews" ON public.shop_reviews;
DROP POLICY IF EXISTS "Users can view own shop reviews" ON public.shop_reviews;
DROP POLICY IF EXISTS "Shop owners can view their shop reviews" ON public.shop_reviews;
DROP POLICY IF EXISTS "Users can insert shop reviews" ON public.shop_reviews;
DROP POLICY IF EXISTS "Users can update own pending reviews" ON public.shop_reviews;
DROP POLICY IF EXISTS "Admin can manage all shop reviews" ON public.shop_reviews;
DROP POLICY IF EXISTS "Public can view public review responses" ON public.shop_review_responses;
DROP POLICY IF EXISTS "Shop owners can manage review responses" ON public.shop_review_responses;
DROP POLICY IF EXISTS "Public can view review helpfulness" ON public.shop_review_helpfulness;
DROP POLICY IF EXISTS "Users can manage own helpfulness votes" ON public.shop_review_helpfulness;
DROP POLICY IF EXISTS "Users can view own review reports" ON public.shop_review_reports;
DROP POLICY IF EXISTS "Users can insert review reports" ON public.shop_review_reports;
DROP POLICY IF EXISTS "Admin can manage all review reports" ON public.shop_review_reports;

-- RLS Policies for shop_reviews
CREATE POLICY "Public can view approved shop reviews" ON public.shop_reviews
  FOR SELECT USING (review_status = 'approved');

CREATE POLICY "Users can view own shop reviews" ON public.shop_reviews
  FOR SELECT USING (reviewer_id = auth.uid());

CREATE POLICY "Shop owners can view their shop reviews" ON public.shop_reviews
  FOR SELECT USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert shop reviews" ON public.shop_reviews
  FOR INSERT WITH CHECK (reviewer_id = auth.uid());

CREATE POLICY "Users can update own pending reviews" ON public.shop_reviews
  FOR UPDATE USING (
    reviewer_id = auth.uid() AND review_status = 'pending'
  );

CREATE POLICY "Admin can manage all shop reviews" ON public.shop_reviews
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- RLS Policies for shop_review_responses
CREATE POLICY "Public can view public review responses" ON public.shop_review_responses
  FOR SELECT USING (is_public = true);

CREATE POLICY "Shop owners can manage review responses" ON public.shop_review_responses
  FOR ALL USING (
    review_id IN (
      SELECT sr.id FROM public.shop_reviews sr
      JOIN public.shops s ON sr.shop_id = s.id
      WHERE s.user_id = auth.uid()
    )
  );

-- RLS Policies for helpfulness
CREATE POLICY "Public can view review helpfulness" ON public.shop_review_helpfulness
  FOR SELECT USING (true);

CREATE POLICY "Users can manage own helpfulness votes" ON public.shop_review_helpfulness
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for reports
CREATE POLICY "Users can view own review reports" ON public.shop_review_reports
  FOR SELECT USING (reporter_id = auth.uid());

CREATE POLICY "Users can insert review reports" ON public.shop_review_reports
  FOR INSERT WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "Admin can manage all review reports" ON public.shop_review_reports
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Grant permissions for all functions
GRANT EXECUTE ON FUNCTION public.get_shop_owner_reviews_safe(integer, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shop_owner_reviews_basic(integer, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shop_owner_reviews_with_details(integer, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shop_reviews_filtered(uuid, integer, integer, text, integer, integer) TO authenticated, anon;

-- Grant table permissions
GRANT ALL ON public.shop_reviews TO authenticated;
GRANT ALL ON public.shop_review_responses TO authenticated;
GRANT ALL ON public.shop_review_helpfulness TO authenticated;
GRANT ALL ON public.shop_review_reports TO authenticated;

GRANT SELECT ON public.shop_reviews TO anon;
GRANT SELECT ON public.shop_review_responses TO anon;
GRANT SELECT ON public.shop_review_helpfulness TO anon;

GRANT USAGE ON TYPE public.review_status_enum TO authenticated, anon;

-- Add comments for documentation
COMMENT ON FUNCTION public.get_shop_owner_reviews_safe IS 'Get shop owner reviews with text-based status return for compatibility';
COMMENT ON FUNCTION public.get_shop_owner_reviews_basic IS 'Get basic shop owner reviews returning shop_reviews records';
COMMENT ON FUNCTION public.get_shop_owner_reviews_with_details IS 'Get shop owner reviews with full details and pagination in JSON format';
COMMENT ON FUNCTION public.get_shop_reviews_filtered IS 'Get filtered shop reviews for public display with response information';

COMMENT ON TABLE public.shop_reviews IS 'Customer reviews and ratings for shops';
COMMENT ON TABLE public.shop_review_responses IS 'Shop owner responses to customer reviews';
COMMENT ON TABLE public.shop_review_helpfulness IS 'User votes on review helpfulness';
COMMENT ON TABLE public.shop_review_reports IS 'Reports for inappropriate review content';

COMMENT ON COLUMN public.shop_reviews.rating IS 'Overall rating from 1-5 stars';
COMMENT ON COLUMN public.shop_reviews.is_verified_purchase IS 'Whether review is from verified purchase';
COMMENT ON COLUMN public.shop_reviews.review_status IS 'Moderation status of the review';

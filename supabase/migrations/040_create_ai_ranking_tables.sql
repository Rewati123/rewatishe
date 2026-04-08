-- Create tables for AI ranking system
-- This includes user preferences, product ratings, and location data

-- ===================================
-- USER PREFERENCES TABLE
-- ===================================
CREATE TABLE public.user_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Category preferences (derived from order history)
  preferred_categories JSONB DEFAULT '[]'::jsonb NOT NULL,
  
  -- Price range preferences
  price_range_min NUMERIC(10,2) DEFAULT 0,
  price_range_max NUMERIC(10,2) DEFAULT 50000,
  
  -- Location preferences
  preferred_locations JSONB DEFAULT '[]'::jsonb NOT NULL,
  
  -- Shopping behavior
  prefers_local BOOLEAN DEFAULT true,
  prefers_rated BOOLEAN DEFAULT true,
  prefers_featured BOOLEAN DEFAULT false,
  
  -- AI learning data
  interaction_data JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  CONSTRAINT unique_user_preferences UNIQUE (user_id)
);

-- ===================================
-- PRODUCT RATINGS TABLE
-- ===================================
CREATE TABLE public.product_ratings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Rating details
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  
  -- Additional rating criteria
  quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
  delivery_rating INTEGER CHECK (delivery_rating >= 1 AND delivery_rating <= 5),
  service_rating INTEGER CHECK (service_rating >= 1 AND service_rating <= 5),
  
  -- Status
  is_verified BOOLEAN DEFAULT false,
  is_featured BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  CONSTRAINT unique_user_product_rating UNIQUE (listing_id, user_id)
);

-- ===================================
-- USER INTERACTIONS TABLE
-- ===================================
CREATE TABLE public.user_interactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE,
  
  -- Interaction type
  interaction_type VARCHAR(50) NOT NULL CHECK (
    interaction_type IN ('view', 'click', 'add_to_cart', 'purchase', 'wishlist', 'share')
  ),
  
  -- Context data
  session_id TEXT,
  user_agent TEXT,
  referrer TEXT,
  
  -- Location context
  user_location JSONB DEFAULT '{}'::jsonb,
  
  -- Interaction metadata
  interaction_data JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Indexes
  INDEX idx_user_interactions_user_id (user_id),
  INDEX idx_user_interactions_listing_id (listing_id),
  INDEX idx_user_interactions_type (interaction_type),
  INDEX idx_user_interactions_created_at (created_at)
);

-- ===================================
-- SHOP LOCATION ENHANCED TABLE
-- ===================================
-- Add location fields to existing addresses table
ALTER TABLE public.addresses ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 8);
ALTER TABLE public.addresses ADD COLUMN IF NOT EXISTS longitude NUMERIC(11, 8);
ALTER TABLE public.addresses ADD COLUMN IF NOT EXISTS location_accuracy INTEGER DEFAULT 0;
ALTER TABLE public.addresses ADD COLUMN IF NOT EXISTS geocoded_at TIMESTAMPTZ;

-- ===================================
-- PRODUCT ANALYTICS TABLE
-- ===================================
CREATE TABLE public.product_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- View metrics
  total_views INTEGER DEFAULT 0,
  unique_views INTEGER DEFAULT 0,
  
  -- Engagement metrics
  total_clicks INTEGER DEFAULT 0,
  cart_additions INTEGER DEFAULT 0,
  purchases INTEGER DEFAULT 0,
  
  -- Rating metrics
  average_rating NUMERIC(3,2) DEFAULT 0,
  total_ratings INTEGER DEFAULT 0,
  
  -- Location metrics
  view_locations JSONB DEFAULT '[]'::jsonb NOT NULL,
  
  -- Time-based metrics
  last_viewed_at TIMESTAMPTZ,
  last_purchased_at TIMESTAMPTZ,
  
  -- Calculated scores
  popularity_score NUMERIC(5,2) DEFAULT 0,
  engagement_score NUMERIC(5,2) DEFAULT 0,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  CONSTRAINT unique_product_analytics UNIQUE (listing_id)
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- User preferences indexes
CREATE INDEX idx_user_preferences_user_id ON public.user_preferences(user_id);
CREATE INDEX idx_user_preferences_categories ON public.user_preferences USING GIN (preferred_categories);
CREATE INDEX idx_user_preferences_locations ON public.user_preferences USING GIN (preferred_locations);

-- Product ratings indexes
CREATE INDEX idx_product_ratings_listing_id ON public.product_ratings(listing_id);
CREATE INDEX idx_product_ratings_user_id ON public.product_ratings(user_id);
CREATE INDEX idx_product_ratings_rating ON public.product_ratings(rating);
CREATE INDEX idx_product_ratings_created_at ON public.product_ratings(created_at);

-- User interactions indexes
CREATE INDEX idx_user_interactions_user_listing ON public.user_interactions(user_id, listing_id);
CREATE INDEX idx_user_interactions_session ON public.user_interactions(session_id);

-- Product analytics indexes
CREATE INDEX idx_product_analytics_listing_id ON public.product_analytics(listing_id);
CREATE INDEX idx_product_analytics_popularity ON public.product_analytics(popularity_score DESC);
CREATE INDEX idx_product_analytics_engagement ON public.product_analytics(engagement_score DESC);

-- Location indexes
CREATE INDEX idx_addresses_coordinates ON public.addresses(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

-- Enable RLS
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_analytics ENABLE ROW LEVEL SECURITY;

-- User preferences policies
CREATE POLICY "Users can manage own preferences" ON public.user_preferences
  FOR ALL USING (user_id = auth.uid());

-- Product ratings policies
CREATE POLICY "Users can manage own ratings" ON public.product_ratings
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Public can view ratings" ON public.product_ratings
  FOR SELECT USING (true);

-- User interactions policies
CREATE POLICY "Users can manage own interactions" ON public.user_interactions
  FOR ALL USING (user_id = auth.uid());

-- Product analytics policies
CREATE POLICY "Public can view analytics" ON public.product_analytics
  FOR SELECT USING (true);

CREATE POLICY "System can update analytics" ON public.product_analytics
  FOR ALL USING (true);

-- ===================================
-- FUNCTIONS FOR AI RANKING
-- ===================================

-- Function to calculate product popularity score
CREATE OR REPLACE FUNCTION public.calculate_popularity_score(listing_id UUID)
RETURNS NUMERIC AS $$
DECLARE
  views_score NUMERIC := 0;
  rating_score NUMERIC := 0;
  engagement_score NUMERIC := 0;
  total_score NUMERIC := 0;
BEGIN
  -- Get analytics data
  SELECT 
    COALESCE(total_views, 0) * 0.1,
    COALESCE(average_rating, 0) * 20,
    COALESCE(cart_additions, 0) * 5 + COALESCE(purchases, 0) * 10
  INTO views_score, rating_score, engagement_score
  FROM public.product_analytics
  WHERE product_analytics.listing_id = calculate_popularity_score.listing_id;
  
  total_score := views_score + rating_score + engagement_score;
  
  -- Cap at 100
  RETURN LEAST(total_score, 100);
END;
$$ LANGUAGE plpgsql;

-- Function to update user preferences based on interactions
CREATE OR REPLACE FUNCTION public.update_user_preferences_from_interactions(user_id UUID)
RETURNS VOID AS $$
DECLARE
  category_prefs JSONB;
  price_range RECORD;
BEGIN
  -- Calculate category preferences from recent interactions
  SELECT jsonb_agg(
    jsonb_build_object(
      'category', category,
      'score', interaction_count
    )
  )
  INTO category_prefs
  FROM (
    SELECT 
      l.category,
      COUNT(*) as interaction_count
    FROM public.user_interactions ui
    JOIN public.listings l ON ui.listing_id = l.id
    WHERE ui.user_id = update_user_preferences_from_interactions.user_id
      AND ui.created_at > NOW() - INTERVAL '30 days'
      AND ui.interaction_type IN ('view', 'click', 'purchase')
    GROUP BY l.category
    ORDER BY interaction_count DESC
    LIMIT 10
  ) category_stats;
  
  -- Calculate price range preferences
  SELECT 
    COALESCE(MIN(l.price), 0) as min_price,
    COALESCE(MAX(l.price), 10000) as max_price
  INTO price_range
  FROM public.user_interactions ui
  JOIN public.listings l ON ui.listing_id = l.id
  WHERE ui.user_id = update_user_preferences_from_interactions.user_id
    AND ui.created_at > NOW() - INTERVAL '90 days'
    AND ui.interaction_type = 'purchase';
  
  -- Update or insert preferences
  INSERT INTO public.user_preferences (
    user_id, 
    preferred_categories, 
    price_range_min, 
    price_range_max,
    updated_at
  )
  VALUES (
    update_user_preferences_from_interactions.user_id,
    COALESCE(category_prefs, '[]'::jsonb),
    price_range.min_price,
    price_range.max_price,
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    preferred_categories = EXCLUDED.preferred_categories,
    price_range_min = EXCLUDED.price_range_min,
    price_range_max = EXCLUDED.price_range_max,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- ===================================
-- TRIGGERS
-- ===================================

-- Trigger to update timestamps
CREATE TRIGGER handle_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_product_ratings_updated_at
  BEFORE UPDATE ON public.product_ratings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_product_analytics_updated_at
  BEFORE UPDATE ON public.product_analytics
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant permissions to authenticated users
GRANT ALL ON public.user_preferences TO authenticated;
GRANT ALL ON public.product_ratings TO authenticated;
GRANT ALL ON public.user_interactions TO authenticated;
GRANT ALL ON public.product_analytics TO authenticated;

-- Grant select permissions to anonymous users for public data
GRANT SELECT ON public.product_ratings TO anon;
GRANT SELECT ON public.product_analytics TO anon;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.calculate_popularity_score TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.update_user_preferences_from_interactions TO authenticated;
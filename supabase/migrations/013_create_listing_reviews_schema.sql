-- Migration: 013_create_comprehensive_reviews_schema.sql
-- Description: Create comprehensive review system for listings/products with analytics and filtering
-- Dependencies: 011_create_marketplace_schema.sql, 002_create_profiles_table.sql, 008_create_shops_table.sql

-- ===================================
-- ENUMS
-- ===================================

-- Create review status enum
CREATE TYPE public.listing_review_status_enum AS ENUM (
  'pending',     -- Awaiting moderation
  'approved',    -- Approved and visible
  'rejected',    -- Rejected by moderation
  'flagged',     -- Flagged for review
  'hidden',      -- Hidden by admin/vendor
  'spam'         -- Marked as spam
);

-- Create review type enum
CREATE TYPE public.review_type_enum AS ENUM (
  'listing',     -- Review for listing/product
  'variation',   -- Review for specific variation
  'service'      -- Review for service experience
);

-- Create sentiment enum for analytics
CREATE TYPE public.review_sentiment_enum AS ENUM (
  'very_positive',
  'positive', 
  'neutral',
  'negative',
  'very_negative'
);

-- ===================================
-- MAIN REVIEWS TABLE
-- ===================================

CREATE TABLE public.listing_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Core references
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  order_id UUID DEFAULT NULL, -- Reference to order if applicable
  variation_id UUID REFERENCES public.listing_variations(id) ON DELETE SET NULL,
  
  -- Review content
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  review_text TEXT NOT NULL,
  
  -- Detailed ratings (optional)
  quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
  value_rating INTEGER CHECK (value_rating >= 1 AND value_rating <= 5),
  shipping_rating INTEGER CHECK (shipping_rating >= 1 AND shipping_rating <= 5),
  service_rating INTEGER CHECK (service_rating >= 1 AND service_rating <= 5),
  
  -- Review metadata
  review_type review_type_enum DEFAULT 'listing' NOT NULL,
  is_verified_purchase BOOLEAN DEFAULT false NOT NULL,
  purchase_verified_at TIMESTAMPTZ,
  
  -- Moderation and status
  review_status listing_review_status_enum DEFAULT 'pending' NOT NULL,
  auto_sentiment review_sentiment_enum, -- AI-generated sentiment
  moderated_by UUID REFERENCES auth.users(id),
  moderated_at TIMESTAMPTZ,
  moderation_reason TEXT,
  
  -- Interaction metrics
  helpful_count INTEGER DEFAULT 0 NOT NULL CHECK (helpful_count >= 0),
  not_helpful_count INTEGER DEFAULT 0 NOT NULL CHECK (not_helpful_count >= 0),
  reply_count INTEGER DEFAULT 0 NOT NULL CHECK (reply_count >= 0),
  
  -- Media attachments
  review_images JSONB DEFAULT '[]'::jsonb NOT NULL,
  review_videos JSONB DEFAULT '[]'::jsonb NOT NULL,
  
  -- Analytics data
  analytics_data JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Additional metadata
  review_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  published_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_review_title CHECK (
    title IS NULL OR (length(trim(title)) >= 3 AND length(trim(title)) <= 200)
  ),
  CONSTRAINT valid_review_text CHECK (
    length(trim(review_text)) >= 10 AND length(trim(review_text)) <= 2000
  ),
  CONSTRAINT one_review_per_user_listing UNIQUE (listing_id, reviewer_id)
);

-- Create trigger function for business rule validation
CREATE OR REPLACE FUNCTION validate_listing_review()
RETURNS TRIGGER AS $$
BEGIN
  -- Prevent self-reviews
  IF EXISTS (
    SELECT 1 FROM public.listings l 
    JOIN public.shops s ON l.shop_id = s.id 
    WHERE l.id = NEW.listing_id AND s.user_id = NEW.reviewer_id
  ) THEN
    RAISE EXCEPTION 'Users cannot review their own listings';
  END IF;
  
  -- Validate variation belongs to listing
  IF NEW.variation_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.listing_variations 
    WHERE id = NEW.variation_id AND listing_id = NEW.listing_id
  ) THEN
    RAISE EXCEPTION 'Variation does not belong to the specified listing';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER validate_listing_review_trigger
  BEFORE INSERT OR UPDATE ON public.listing_reviews
  FOR EACH ROW
  EXECUTE FUNCTION validate_listing_review();


-- ===================================
-- REVIEW REPLIES TABLE
-- ===================================
CREATE TABLE public.listing_review_replies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- References
  review_id UUID REFERENCES public.listing_reviews(id) ON DELETE CASCADE NOT NULL,
  parent_reply_id UUID REFERENCES public.listing_review_replies(id) ON DELETE CASCADE,
  replier_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Reply content
  reply_text TEXT NOT NULL,
  is_vendor_reply BOOLEAN DEFAULT false NOT NULL,
  
  -- Status
  is_public BOOLEAN DEFAULT true NOT NULL,
  is_pinned BOOLEAN DEFAULT false NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_reply_text CHECK (
    length(trim(reply_text)) >= 5 AND length(trim(reply_text)) <= 1000
  )
);

-- Simpler trigger for 2-level depth limit
CREATE OR REPLACE FUNCTION validate_simple_reply_depth()
RETURNS TRIGGER AS $$
BEGIN
  -- If replying to a reply that already has a parent, prevent it (max 2 levels)
  IF NEW.parent_reply_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.listing_review_replies 
    WHERE id = NEW.parent_reply_id AND parent_reply_id IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Reply depth cannot exceed 2 levels';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create the trigger
CREATE TRIGGER validate_simple_reply_depth_trigger
  BEFORE INSERT OR UPDATE ON public.listing_review_replies
  FOR EACH ROW
  EXECUTE FUNCTION validate_simple_reply_depth();


-- ===================================
-- REVIEW HELPFULNESS TABLE
-- ===================================

CREATE TABLE public.listing_review_helpfulness (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- References
  review_id UUID REFERENCES public.listing_reviews(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Vote
  is_helpful BOOLEAN NOT NULL,
  
  -- Metadata
  vote_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_user_review_helpfulness UNIQUE (review_id, user_id)
);

-- ===================================
-- REVIEW REPORTS TABLE
-- ===================================

CREATE TABLE public.listing_review_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- References
  review_id UUID REFERENCES public.listing_reviews(id) ON DELETE CASCADE NOT NULL,
  reporter_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  -- Report details
  report_reason VARCHAR(50) NOT NULL CHECK (report_reason IN (
    'spam', 'fake_review', 'inappropriate_language', 'personal_attack',
    'off_topic', 'copyright_violation', 'harassment', 'misleading', 'other'
  )),
  report_description TEXT,
  evidence_urls JSONB DEFAULT '[]'::jsonb NOT NULL,
  
  -- Status tracking
  report_status VARCHAR(20) DEFAULT 'pending' NOT NULL CHECK (report_status IN (
    'pending', 'investigating', 'resolved', 'dismissed', 'escalated'
  )),
  priority_level VARCHAR(10) DEFAULT 'normal' NOT NULL CHECK (priority_level IN (
    'low', 'normal', 'high', 'urgent'
  )),
  
  -- Review tracking
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  resolution_action VARCHAR(50),
  resolution_notes TEXT,
  
  -- Additional metadata
  report_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_user_review_report UNIQUE (review_id, reporter_id),
  CONSTRAINT valid_report_description CHECK (
    report_description IS NULL OR length(trim(report_description)) >= 10
  )
);

-- ===================================
-- REVIEW ANALYTICS TABLE
-- ===================================

CREATE TABLE public.listing_review_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- References
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  
  -- Time period
  period_type VARCHAR(20) NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly', 'yearly')),
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  
  -- Review metrics
  total_reviews INTEGER DEFAULT 0 NOT NULL,
  new_reviews INTEGER DEFAULT 0 NOT NULL,
  approved_reviews INTEGER DEFAULT 0 NOT NULL,
  rejected_reviews INTEGER DEFAULT 0 NOT NULL,
  pending_reviews INTEGER DEFAULT 0 NOT NULL,
  flagged_reviews INTEGER DEFAULT 0 NOT NULL,
  
  -- Rating metrics
  average_rating NUMERIC(3,2) DEFAULT 0 NOT NULL,
  rating_distribution JSONB DEFAULT '{}'::jsonb NOT NULL, -- {"1": 2, "2": 1, "3": 5, "4": 12, "5": 8}
  
  -- Detailed rating averages
  avg_quality_rating NUMERIC(3,2),
  avg_value_rating NUMERIC(3,2),
  avg_shipping_rating NUMERIC(3,2),
  avg_service_rating NUMERIC(3,2),
  
  -- Sentiment analysis
  sentiment_distribution JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Engagement metrics
  total_helpfulness_votes INTEGER DEFAULT 0 NOT NULL,
  total_replies INTEGER DEFAULT 0 NOT NULL,
  avg_reply_time_hours NUMERIC(8,2),
  
  -- Verification metrics
  verified_purchase_percentage NUMERIC(5,2) DEFAULT 0,
  
  -- Trend data
  rating_trend NUMERIC(4,3), -- Positive/negative trend indicator
  review_velocity NUMERIC(8,2), -- Reviews per day
  
  -- Additional analytics
  analytics_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_period CHECK (period_start < period_end),
  CONSTRAINT unique_listing_period UNIQUE (listing_id, period_type, period_start)
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- Main reviews table indexes
CREATE INDEX idx_listing_reviews_listing_id ON public.listing_reviews(listing_id);
CREATE INDEX idx_listing_reviews_reviewer_id ON public.listing_reviews(reviewer_id);
CREATE INDEX idx_listing_reviews_status ON public.listing_reviews(review_status);
CREATE INDEX idx_listing_reviews_rating ON public.listing_reviews(rating);
CREATE INDEX idx_listing_reviews_verified ON public.listing_reviews(is_verified_purchase);
CREATE INDEX idx_listing_reviews_created_at ON public.listing_reviews(created_at);
CREATE INDEX idx_listing_reviews_type ON public.listing_reviews(review_type);
CREATE INDEX idx_listing_reviews_sentiment ON public.listing_reviews(auto_sentiment);

-- Composite indexes for common queries
CREATE INDEX idx_listing_reviews_listing_status ON public.listing_reviews(listing_id, review_status);
CREATE INDEX idx_listing_reviews_listing_rating ON public.listing_reviews(listing_id, rating) 
  WHERE review_status = 'approved';
CREATE INDEX idx_listing_reviews_approved_recent ON public.listing_reviews(listing_id, created_at) 
  WHERE review_status = 'approved';
CREATE INDEX idx_listing_reviews_shop_analytics ON public.listing_reviews(listing_id, review_status, created_at);

-- JSONB indexes
CREATE INDEX idx_listing_reviews_images ON public.listing_reviews USING GIN (review_images);
CREATE INDEX idx_listing_reviews_analytics ON public.listing_reviews USING GIN (analytics_data);
CREATE INDEX idx_listing_reviews_metadata ON public.listing_reviews USING GIN (review_metadata);

-- Partial indexes for specific use cases
CREATE INDEX idx_listing_reviews_pending_moderation ON public.listing_reviews(created_at) 
  WHERE review_status = 'pending';
CREATE INDEX idx_listing_reviews_flagged ON public.listing_reviews(created_at) 
  WHERE review_status = 'flagged';
CREATE INDEX idx_listing_reviews_verified_purchases ON public.listing_reviews(listing_id, rating) 
  WHERE is_verified_purchase = true AND review_status = 'approved';

-- Indexes for related tables
CREATE INDEX idx_listing_review_replies_review_id ON public.listing_review_replies(review_id);
CREATE INDEX idx_listing_review_replies_parent_id ON public.listing_review_replies(parent_reply_id);
CREATE INDEX idx_listing_review_replies_vendor ON public.listing_review_replies(review_id, is_vendor_reply);

CREATE INDEX idx_listing_review_helpfulness_review_id ON public.listing_review_helpfulness(review_id);
CREATE INDEX idx_listing_review_helpfulness_user_id ON public.listing_review_helpfulness(user_id);

CREATE INDEX idx_listing_review_reports_review_id ON public.listing_review_reports(review_id);
CREATE INDEX idx_listing_review_reports_status ON public.listing_review_reports(report_status);
CREATE INDEX idx_listing_review_reports_priority ON public.listing_review_reports(priority_level, created_at);

CREATE INDEX idx_listing_review_analytics_listing ON public.listing_review_analytics(listing_id, period_type);
CREATE INDEX idx_listing_review_analytics_shop ON public.listing_review_analytics(shop_id, period_type);
CREATE INDEX idx_listing_review_analytics_period ON public.listing_review_analytics(period_start, period_end);

-- ===================================
-- ROW LEVEL SECURITY
-- ===================================

-- Enable RLS on all tables
ALTER TABLE public.listing_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_review_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_review_helpfulness ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_review_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_review_analytics ENABLE ROW LEVEL SECURITY;

-- ===================================
-- RLS POLICIES FOR LISTING_REVIEWS
-- ===================================

-- Public can view approved reviews
CREATE POLICY "Public can view approved listing reviews" ON public.listing_reviews
  FOR SELECT USING (review_status = 'approved');

-- Users can view their own reviews
CREATE POLICY "Users can view own listing reviews" ON public.listing_reviews
  FOR SELECT USING (reviewer_id = auth.uid());

-- Vendors can view reviews for their listings
CREATE POLICY "Vendors can view their listing reviews" ON public.listing_reviews
  FOR SELECT USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Users can insert reviews (but not for their own listings)
CREATE POLICY "Users can insert listing reviews" ON public.listing_reviews
  FOR INSERT WITH CHECK (
    reviewer_id = auth.uid() AND
    listing_id NOT IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Users can only delete their own pending reviews
CREATE POLICY "Users can delete own pending reviews" ON public.listing_reviews
  FOR DELETE USING (
    reviewer_id = auth.uid() AND review_status = 'pending'
  );

-- Admins can manage all reviews
CREATE POLICY "Admin can manage all listing reviews" ON public.listing_reviews
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- ===================================
-- RLS POLICIES FOR REPLIES
-- ===================================

-- Public can view public replies
CREATE POLICY "Public can view public review replies" ON public.listing_review_replies
  FOR SELECT USING (is_public = true);

-- Users can view their own replies
CREATE POLICY "Users can view own review replies" ON public.listing_review_replies
  FOR SELECT USING (replier_id = auth.uid());

-- Users can insert replies
CREATE POLICY "Users can insert review replies" ON public.listing_review_replies
  FOR INSERT WITH CHECK (replier_id = auth.uid());

-- Users can update their own replies
CREATE POLICY "Users can update own review replies" ON public.listing_review_replies
  FOR UPDATE USING (replier_id = auth.uid());

-- Users can delete their own replies
CREATE POLICY "Users can delete own review replies" ON public.listing_review_replies
  FOR DELETE USING (replier_id = auth.uid());

-- ===================================
-- RLS POLICIES FOR HELPFULNESS
-- ===================================

-- Public can view helpfulness data
CREATE POLICY "Public can view review helpfulness" ON public.listing_review_helpfulness
  FOR SELECT USING (true);

-- Users can manage their own helpfulness votes
CREATE POLICY "Users can manage own helpfulness votes" ON public.listing_review_helpfulness
  FOR ALL USING (user_id = auth.uid());

-- ===================================
-- RLS POLICIES FOR REPORTS
-- ===================================

-- Users can view their own reports
CREATE POLICY "Users can view own review reports" ON public.listing_review_reports
  FOR SELECT USING (reporter_id = auth.uid());

-- Users can insert reports
CREATE POLICY "Users can insert review reports" ON public.listing_review_reports
  FOR INSERT WITH CHECK (reporter_id = auth.uid());

-- Admins and moderators can manage all reports
CREATE POLICY "Admin can manage all review reports" ON public.listing_review_reports
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('A', 'M')
    )
  );

-- ===================================
-- RLS POLICIES FOR ANALYTICS
-- ===================================

-- Vendors can view analytics for their listings
CREATE POLICY "Vendors can view listing review analytics" ON public.listing_review_analytics
  FOR SELECT USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Admins can view all analytics
CREATE POLICY "Admin can view all review analytics" ON public.listing_review_analytics
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- ===================================
-- TRIGGERS FOR UPDATED_AT
-- ===================================

CREATE TRIGGER handle_listing_reviews_updated_at
  BEFORE UPDATE ON public.listing_reviews
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_listing_review_replies_updated_at
  BEFORE UPDATE ON public.listing_review_replies
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_listing_review_helpfulness_updated_at
  BEFORE UPDATE ON public.listing_review_helpfulness
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_listing_review_reports_updated_at
  BEFORE UPDATE ON public.listing_review_reports
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_listing_review_analytics_updated_at
  BEFORE UPDATE ON public.listing_review_analytics
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ===================================
-- CUSTOM FUNCTIONS
-- ===================================

-- Function to update helpfulness counts
CREATE OR REPLACE FUNCTION public.update_listing_review_helpfulness_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.listing_reviews 
    SET 
      helpful_count = CASE WHEN NEW.is_helpful THEN helpful_count + 1 ELSE helpful_count END,
      not_helpful_count = CASE WHEN NOT NEW.is_helpful THEN not_helpful_count + 1 ELSE not_helpful_count END
    WHERE id = NEW.review_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Handle vote change
    IF OLD.is_helpful != NEW.is_helpful THEN
      UPDATE public.listing_reviews 
      SET 
        helpful_count = helpful_count + CASE WHEN NEW.is_helpful THEN 1 ELSE -1 END,
        not_helpful_count = not_helpful_count + CASE WHEN NEW.is_helpful THEN -1 ELSE 1 END
      WHERE id = NEW.review_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.listing_reviews 
    SET 
      helpful_count = CASE WHEN OLD.is_helpful THEN helpful_count - 1 ELSE helpful_count END,
      not_helpful_count = CASE WHEN NOT OLD.is_helpful THEN not_helpful_count - 1 ELSE not_helpful_count END
    WHERE id = OLD.review_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update helpfulness counts
CREATE TRIGGER update_listing_review_helpfulness_counts_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.listing_review_helpfulness
  FOR EACH ROW EXECUTE FUNCTION public.update_listing_review_helpfulness_counts();

-- Function to update reply counts
CREATE OR REPLACE FUNCTION public.update_listing_review_reply_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.listing_reviews 
    SET reply_count = reply_count + 1 
    WHERE id = NEW.review_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.listing_reviews 
    SET reply_count = reply_count - 1 
    WHERE id = OLD.review_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update reply counts
CREATE TRIGGER update_listing_review_reply_counts_trigger
  AFTER INSERT OR DELETE ON public.listing_review_replies
  FOR EACH ROW EXECUTE FUNCTION public.update_listing_review_reply_counts();

-- Function to validate vendor reply
CREATE OR REPLACE FUNCTION public.validate_vendor_reply()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if the replier is the vendor/shop owner for this listing
  IF NEW.is_vendor_reply = true THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.listing_reviews lr
      JOIN public.listings l ON lr.listing_id = l.id
      JOIN public.shops s ON l.shop_id = s.id
      WHERE lr.id = NEW.review_id AND s.user_id = NEW.replier_id
    ) THEN
      RAISE EXCEPTION 'Only listing vendors can mark replies as vendor replies';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to validate vendor reply
CREATE TRIGGER validate_vendor_reply_trigger
  BEFORE INSERT OR UPDATE ON public.listing_review_replies
  FOR EACH ROW EXECUTE FUNCTION public.validate_vendor_reply();

-- Function to auto-approve reviews from verified purchases
CREATE OR REPLACE FUNCTION public.auto_approve_verified_reviews()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-approve reviews from verified purchases if they meet criteria
  IF NEW.is_verified_purchase = true AND 
     NEW.review_status = 'pending' AND
     length(trim(NEW.review_text)) >= 20 AND
     NEW.rating BETWEEN 1 AND 5 THEN
    NEW.review_status := 'approved';
    NEW.published_at := now();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for auto-approval
CREATE TRIGGER auto_approve_verified_reviews_trigger
  BEFORE INSERT ON public.listing_reviews
  FOR EACH ROW EXECUTE FUNCTION public.auto_approve_verified_reviews();

-- ===================================
-- RPC FUNCTION FOR COMPREHENSIVE REVIEW ANALYTICS
-- ===================================

CREATE OR REPLACE FUNCTION public.get_listing_review_analytics(
  p_listing_ids UUID[] DEFAULT NULL,
  p_shop_id UUID DEFAULT NULL,
  p_date_from TIMESTAMPTZ DEFAULT NULL,
  p_date_to TIMESTAMPTZ DEFAULT NULL,
  p_rating_filter INTEGER[] DEFAULT NULL,
  p_status_filter listing_review_status_enum[] DEFAULT NULL,
  p_verified_only BOOLEAN DEFAULT false,
  p_sentiment_filter review_sentiment_enum[] DEFAULT NULL,
  p_group_by VARCHAR DEFAULT 'listing', -- 'listing', 'shop', 'date', 'rating'
  p_include_trends BOOLEAN DEFAULT true
)
RETURNS JSONB AS $$
DECLARE
  v_result JSONB := '{}'::jsonb;
  v_base_query TEXT;
  v_filters TEXT := '';
  v_listing_ids UUID[];
BEGIN
  -- Build listing IDs filter
  IF p_listing_ids IS NOT NULL THEN
    v_listing_ids := p_listing_ids;
  ELSIF p_shop_id IS NOT NULL THEN
    SELECT array_agg(id) INTO v_listing_ids
    FROM public.listings 
    WHERE shop_id = p_shop_id;
  ELSE
    RAISE EXCEPTION 'Either listing_ids or shop_id must be provided';
  END IF;
  
  -- Build filters
  v_filters := ' WHERE lr.listing_id = ANY($1)';
  
  IF p_date_from IS NOT NULL THEN
    v_filters := v_filters || ' AND lr.created_at >= $2';
  END IF;
  
  IF p_date_to IS NOT NULL THEN
    v_filters := v_filters || ' AND lr.created_at <= $3';
  END IF;
  
  IF p_rating_filter IS NOT NULL THEN
    v_filters := v_filters || ' AND lr.rating = ANY($4)';
  END IF;
  
  IF p_status_filter IS NOT NULL THEN
    v_filters := v_filters || ' AND lr.review_status = ANY($5)';
  END IF;
  
  IF p_verified_only = true THEN
    v_filters := v_filters || ' AND lr.is_verified_purchase = true';
  END IF;
  
  IF p_sentiment_filter IS NOT NULL THEN
    v_filters := v_filters || ' AND lr.auto_sentiment = ANY($6)';
  END IF;
  
  -- Base analytics query
  EXECUTE format('
    SELECT jsonb_build_object(
      ''total_reviews'', COUNT(*),
      ''average_rating'', ROUND(AVG(lr.rating), 2),
      ''rating_distribution'', jsonb_object_agg(lr.rating::text, rating_count),
      ''status_distribution'', jsonb_object_agg(lr.review_status::text, status_count),
      ''verified_percentage'', ROUND(
        (COUNT(*) FILTER (WHERE lr.is_verified_purchase = true) * 100.0 / NULLIF(COUNT(*), 0)), 2
      ),
      ''sentiment_distribution'', jsonb_object_agg(
        COALESCE(lr.auto_sentiment::text, ''unknown''), sentiment_count
      ),
      ''detailed_ratings'', jsonb_build_object(
        ''quality'', ROUND(AVG(lr.quality_rating), 2),
        ''value'', ROUND(AVG(lr.value_rating), 2),
        ''shipping'', ROUND(AVG(lr.shipping_rating), 2),
        ''service'', ROUND(AVG(lr.service_rating), 2)
      ),
      ''engagement_metrics'', jsonb_build_object(
        ''total_helpfulness_votes'', SUM(lr.helpful_count + lr.not_helpful_count),
        ''total_replies'', SUM(lr.reply_count),
        ''avg_helpful_ratio'', ROUND(
          AVG(CASE WHEN (lr.helpful_count + lr.not_helpful_count) > 0 
              THEN lr.helpful_count::float / (lr.helpful_count + lr.not_helpful_count) 
              ELSE 0 END), 2
        )
      )
    )
    FROM (
      SELECT 
        lr.*,
        COUNT(*) OVER (PARTITION BY lr.rating) as rating_count,
        COUNT(*) OVER (PARTITION BY lr.review_status) as status_count,
        COUNT(*) OVER (PARTITION BY lr.auto_sentiment) as sentiment_count
      FROM public.listing_reviews lr
      JOIN public.listings l ON lr.listing_id = l.id
      JOIN public.shops s ON l.shop_id = s.id
      %s
    ) lr
  ', v_filters) INTO v_result
  USING v_listing_ids, p_date_from, p_date_to, p_rating_filter, p_status_filter, p_sentiment_filter;
  
  -- Add trend data if requested
  IF p_include_trends = true THEN
    EXECUTE format('
      SELECT jsonb_set(
        $1,
        ''{trends}'',
        jsonb_build_object(
          ''daily_counts'', COALESCE(daily_trends.daily_data, ''[]''::jsonb),
          ''rating_trend'', rating_trends.trend,
          ''review_velocity'', review_velocity.velocity
        )
      )
      FROM (
        SELECT jsonb_agg(
          jsonb_build_object(
            ''date'', date_trunc(''day'', lr.created_at),
            ''count'', COUNT(*),
            ''avg_rating'', ROUND(AVG(lr.rating), 2)
          ) ORDER BY date_trunc(''day'', lr.created_at)
        ) as daily_data
        FROM public.listing_reviews lr
        WHERE lr.listing_id = ANY($2) 
          AND lr.created_at >= COALESCE($3, lr.created_at)
          AND lr.created_at <= COALESCE($4, lr.created_at)
        GROUP BY date_trunc(''day'', lr.created_at)
      ) daily_trends
      CROSS JOIN (
        SELECT ROUND(
          CASE WHEN COUNT(*) > 1 THEN
            (COUNT(*) * SUM(extract(epoch from lr.created_at) * lr.rating) - 
             SUM(extract(epoch from lr.created_at)) * SUM(lr.rating)) /
            (COUNT(*) * SUM(power(extract(epoch from lr.created_at), 2)) - 
             power(SUM(extract(epoch from lr.created_at)), 2))
          ELSE 0 END, 4
        ) as trend
        FROM public.listing_reviews lr
        WHERE lr.listing_id = ANY($2)
          AND lr.created_at >= COALESCE($3, lr.created_at - interval ''30 days'')
          AND lr.created_at <= COALESCE($4, lr.created_at)
      ) rating_trends
      CROSS JOIN (
        SELECT ROUND(
          COUNT(*)::float / GREATEST(
            extract(days from (COALESCE($4, now()) - COALESCE($3, now() - interval ''30 days''))), 
            1
          ), 2
        ) as velocity
        FROM public.listing_reviews lr
        WHERE lr.listing_id = ANY($2)
          AND lr.created_at >= COALESCE($3, now() - interval ''30 days'')
          AND lr.created_at <= COALESCE($4, now())
      ) review_velocity
    ') INTO v_result
    USING v_result, v_listing_ids, p_date_from, p_date_to;
  END IF;
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant permissions to authenticated users
GRANT ALL ON public.listing_reviews TO authenticated;
GRANT ALL ON public.listing_review_replies TO authenticated;
GRANT ALL ON public.listing_review_helpfulness TO authenticated;
GRANT ALL ON public.listing_review_reports TO authenticated;
GRANT ALL ON public.listing_review_analytics TO authenticated;

-- Grant select permissions to anonymous users for public viewing
GRANT SELECT ON public.listing_reviews TO anon;
GRANT SELECT ON public.listing_review_replies TO anon;
GRANT SELECT ON public.listing_review_helpfulness TO anon;

-- Grant usage on custom types
GRANT USAGE ON TYPE public.listing_review_status_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.review_type_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.review_sentiment_enum TO authenticated, anon;

-- Grant execute permissions on RPC function
GRANT EXECUTE ON FUNCTION public.get_listing_review_analytics TO authenticated;

-- ===================================
-- COMMENTS FOR DOCUMENTATION
-- ===================================

COMMENT ON TABLE public.listing_reviews IS 'Comprehensive listing/product review system with detailed analytics';
COMMENT ON TABLE public.listing_review_replies IS 'Threaded replies to listing reviews with vendor response support';
COMMENT ON TABLE public.listing_review_helpfulness IS 'User votes on review helpfulness';
COMMENT ON TABLE public.listing_review_reports IS 'Reports for inappropriate review content with priority tracking';
COMMENT ON TABLE public.listing_review_analytics IS 'Pre-computed analytics data for review insights';

COMMENT ON FUNCTION public.get_listing_review_analytics IS 'Comprehensive RPC function for review analytics with filtering and trends';

COMMENT ON COLUMN public.listing_reviews.auto_sentiment IS 'AI-generated sentiment analysis of review content';
COMMENT ON COLUMN public.listing_reviews.is_verified_purchase IS 'Whether review is from verified purchase';
COMMENT ON COLUMN public.listing_reviews.analytics_data IS 'Additional analytics metadata for advanced insights';

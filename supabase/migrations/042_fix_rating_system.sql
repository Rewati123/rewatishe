-- Migration: 042_fix_rating_system.sql
-- Description: Fix rating system to work with listing_reviews table instead of old ratings table
-- This ensures average_rating and total_reviews are properly calculated from listing_reviews

-- ===================================
-- DROP OLD TRIGGERS (if they exist)
-- ===================================

-- Skip dropping old triggers since ratings table doesn't exist

-- ===================================
-- CREATE NEW TRIGGER FUNCTIONS FOR LISTING_REVIEWS
-- ===================================

-- Function to update listing ratings from listing_reviews
CREATE OR REPLACE FUNCTION update_listing_rating_from_reviews()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE listings 
    SET 
      average_rating = COALESCE((
        SELECT AVG(rating)::NUMERIC(3,2) 
        FROM listing_reviews 
        WHERE listing_id = OLD.listing_id 
        AND review_status = 'approved'
      ), 0),
      total_reviews = COALESCE((
        SELECT COUNT(*) 
        FROM listing_reviews 
        WHERE listing_id = OLD.listing_id 
        AND review_status = 'approved'
      ), 0)
    WHERE id = OLD.listing_id;
    RETURN OLD;
  ELSE
    UPDATE listings 
    SET 
      average_rating = COALESCE((
        SELECT AVG(rating)::NUMERIC(3,2) 
        FROM listing_reviews 
        WHERE listing_id = NEW.listing_id 
        AND review_status = 'approved'
      ), 0),
      total_reviews = COALESCE((
        SELECT COUNT(*) 
        FROM listing_reviews 
        WHERE listing_id = NEW.listing_id 
        AND review_status = 'approved'
      ), 0)
    WHERE id = NEW.listing_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update shop ratings from listing_reviews
CREATE OR REPLACE FUNCTION update_shop_rating_from_reviews()
RETURNS TRIGGER AS $$
DECLARE
  target_shop_id UUID;
BEGIN
  -- Get shop_id from listing
  IF TG_OP = 'DELETE' THEN
    SELECT shop_id INTO target_shop_id 
    FROM listings 
    WHERE id = OLD.listing_id;
  ELSE
    SELECT shop_id INTO target_shop_id 
    FROM listings 
    WHERE id = NEW.listing_id;
  END IF;

  -- Update shop ratings
  IF target_shop_id IS NOT NULL THEN
    UPDATE shops 
    SET 
      average_rating = COALESCE((
        SELECT AVG(lr.rating)::NUMERIC(3,2) 
        FROM listing_reviews lr
        JOIN listings l ON lr.listing_id = l.id
        WHERE l.shop_id = target_shop_id 
        AND lr.review_status = 'approved'
      ), 0),
      total_reviews = COALESCE((
        SELECT COUNT(*) 
        FROM listing_reviews lr
        JOIN listings l ON lr.listing_id = l.id
        WHERE l.shop_id = target_shop_id 
        AND lr.review_status = 'approved'
      ), 0)
    WHERE id = target_shop_id;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ===================================
-- CREATE NEW TRIGGERS
-- ===================================

-- Trigger for listing ratings
CREATE TRIGGER update_listing_rating_from_reviews_trigger
  AFTER INSERT OR UPDATE OR DELETE ON listing_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_listing_rating_from_reviews();

-- Trigger for shop ratings  
CREATE TRIGGER update_shop_rating_from_reviews_trigger
  AFTER INSERT OR UPDATE OR DELETE ON listing_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_shop_rating_from_reviews();

-- ===================================
-- ENSURE COLUMNS EXIST
-- ===================================

-- Add rating columns to listings table if they don't exist
ALTER TABLE listings 
ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0;

-- Add rating columns to shops table if they don't exist  
ALTER TABLE shops 
ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0;

-- ===================================
-- SYNC EXISTING DATA
-- ===================================

-- Update all listing ratings from existing listing_reviews
UPDATE listings 
SET 
  average_rating = COALESCE((
    SELECT AVG(rating)::NUMERIC(3,2) 
    FROM listing_reviews 
    WHERE listing_id = listings.id 
    AND review_status = 'approved'
  ), 0),
  total_reviews = COALESCE((
    SELECT COUNT(*) 
    FROM listing_reviews 
    WHERE listing_id = listings.id 
    AND review_status = 'approved'
  ), 0);

-- Update all shop ratings from existing listing_reviews
UPDATE shops 
SET 
  average_rating = COALESCE((
    SELECT AVG(lr.rating)::NUMERIC(3,2) 
    FROM listing_reviews lr
    JOIN listings l ON lr.listing_id = l.id
    WHERE l.shop_id = shops.id 
    AND lr.review_status = 'approved'
  ), 0),
  total_reviews = COALESCE((
    SELECT COUNT(*) 
    FROM listing_reviews lr
    JOIN listings l ON lr.listing_id = l.id
    WHERE l.shop_id = shops.id 
    AND lr.review_status = 'approved'
  ), 0);

-- ===================================
-- ADD SOME SAMPLE REVIEWS FOR TESTING
-- ===================================

-- Insert sample reviews for existing listings (only if no reviews exist and users exist)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN
    INSERT INTO listing_reviews (
      listing_id, 
      reviewer_id, 
      rating, 
      title, 
      review_text, 
      review_status,
      is_verified_purchase,
      published_at
    )
    SELECT 
      l.id,
      (SELECT id FROM auth.users LIMIT 1), -- Use first available user
      (RANDOM() * 4 + 1)::INTEGER, -- Random rating 1-5
      CASE 
        WHEN (RANDOM() * 4 + 1)::INTEGER >= 4 THEN 'Great product!'
        WHEN (RANDOM() * 4 + 1)::INTEGER >= 3 THEN 'Good quality'
        WHEN (RANDOM() * 4 + 1)::INTEGER >= 2 THEN 'Average product'
        ELSE 'Could be better'
      END,
      CASE 
        WHEN (RANDOM() * 4 + 1)::INTEGER >= 4 THEN 'Really happy with this purchase. Great quality and fast delivery!'
        WHEN (RANDOM() * 4 + 1)::INTEGER >= 3 THEN 'Good product overall. Would recommend to others.'
        WHEN (RANDOM() * 4 + 1)::INTEGER >= 2 THEN 'It''s okay, meets basic expectations but nothing special.'
        ELSE 'Not what I expected. Quality could be improved.'
      END,
      'approved',
      true,
      NOW() - (RANDOM() * INTERVAL '30 days')
    FROM listings l
    WHERE l.is_active = true 
    AND NOT EXISTS (
      SELECT 1 FROM listing_reviews lr WHERE lr.listing_id = l.id
    )
    LIMIT 20; -- Add reviews to first 20 listings
  END IF;
END $$;

-- Add a few more reviews to some listings for variety (only if users exist)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN
    INSERT INTO listing_reviews (
      listing_id, 
      reviewer_id, 
      rating, 
      title, 
      review_text, 
      review_status,
      is_verified_purchase,
      published_at
    )
    SELECT 
      l.id,
      (SELECT id FROM auth.users ORDER BY RANDOM() LIMIT 1),
      (RANDOM() * 4 + 1)::INTEGER,
      'Second review',
      'This is my second review for this product. Still satisfied with the quality.',
      'approved',
      true,
      NOW() - (RANDOM() * INTERVAL '15 days')
    FROM listings l
    WHERE l.is_active = true 
    AND EXISTS (
      SELECT 1 FROM listing_reviews lr WHERE lr.listing_id = l.id
    )
    ORDER BY RANDOM()
    LIMIT 10; -- Add second reviews to 10 random listings
  END IF;
END $$;
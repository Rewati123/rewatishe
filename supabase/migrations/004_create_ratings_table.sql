-- Create ratings table for products, services, and shops
CREATE TABLE IF NOT EXISTS ratings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure user can only rate once per listing/shop
  UNIQUE(user_id, listing_id),
  UNIQUE(user_id, shop_id),
  
  -- Either listing_id or shop_id must be provided, but not both
  CHECK (
    (listing_id IS NOT NULL AND shop_id IS NULL) OR 
    (listing_id IS NULL AND shop_id IS NOT NULL)
  )
);

-- Enable RLS
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view all ratings" ON ratings FOR SELECT USING (true);
CREATE POLICY "Users can insert their own ratings" ON ratings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own ratings" ON ratings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own ratings" ON ratings FOR DELETE USING (auth.uid() = user_id);

-- Function to update listing average rating
CREATE OR REPLACE FUNCTION update_listing_rating()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE listings 
    SET 
      average_rating = COALESCE((
        SELECT AVG(rating)::NUMERIC(3,2) 
        FROM ratings 
        WHERE listing_id = OLD.listing_id
      ), 0),
      total_reviews = COALESCE((
        SELECT COUNT(*) 
        FROM ratings 
        WHERE listing_id = OLD.listing_id
      ), 0)
    WHERE id = OLD.listing_id;
    RETURN OLD;
  ELSE
    UPDATE listings 
    SET 
      average_rating = (
        SELECT AVG(rating)::NUMERIC(3,2) 
        FROM ratings 
        WHERE listing_id = NEW.listing_id
      ),
      total_reviews = (
        SELECT COUNT(*) 
        FROM ratings 
        WHERE listing_id = NEW.listing_id
      )
    WHERE id = NEW.listing_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update shop average rating
CREATE OR REPLACE FUNCTION update_shop_rating()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE shops 
    SET 
      average_rating = COALESCE((
        SELECT AVG(rating)::NUMERIC(3,2) 
        FROM ratings 
        WHERE shop_id = OLD.shop_id
      ), 0),
      total_reviews = COALESCE((
        SELECT COUNT(*) 
        FROM ratings 
        WHERE shop_id = OLD.shop_id
      ), 0)
    WHERE id = OLD.shop_id;
    RETURN OLD;
  ELSE
    UPDATE shops 
    SET 
      average_rating = (
        SELECT AVG(rating)::NUMERIC(3,2) 
        FROM ratings 
        WHERE shop_id = NEW.shop_id
      ),
      total_reviews = (
        SELECT COUNT(*) 
        FROM ratings 
        WHERE shop_id = NEW.shop_id
      )
    WHERE id = NEW.shop_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER update_listing_rating_trigger
  AFTER INSERT OR UPDATE OR DELETE ON ratings
  FOR EACH ROW
  WHEN (NEW.listing_id IS NOT NULL OR OLD.listing_id IS NOT NULL)
  EXECUTE FUNCTION update_listing_rating();

CREATE TRIGGER update_shop_rating_trigger
  AFTER INSERT OR UPDATE OR DELETE ON ratings
  FOR EACH ROW
  WHEN (NEW.shop_id IS NOT NULL OR OLD.shop_id IS NOT NULL)
  EXECUTE FUNCTION update_shop_rating();

-- Add rating columns to listings table if they don't exist
ALTER TABLE listings 
ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0;

-- Add rating columns to shops table if they don't exist
ALTER TABLE shops 
ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0;
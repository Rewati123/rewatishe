-- ============================================================================
-- Migration: Create Promotional Media Table
-- Description: Store shop and product promotional videos for marketing
-- Created: 2026-01-21
-- ============================================================================

-- Create promotional_media table
CREATE TABLE IF NOT EXISTS promotional_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Relationships
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    listing_id UUID REFERENCES listings(id) ON DELETE CASCADE, -- NULL for shop-level videos
    
    -- Media Information
    media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('shop_video', 'product_video')),
    video_url TEXT NOT NULL,
    thumbnail_url TEXT,
    video_title VARCHAR(255),
    video_description TEXT,
    
    -- Video Metadata
    duration_seconds INTEGER, -- Video duration in seconds
    file_size_mb DECIMAL(10, 2), -- File size in MB
    video_format VARCHAR(50), -- mp4, webm, etc.
    resolution VARCHAR(20), -- 1080p, 720p, 4K, etc.
    
    -- Status and Display
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false, -- Featured promotional content
    display_order INTEGER DEFAULT 0, -- For ordering multiple videos
    
    -- Analytics
    view_count INTEGER DEFAULT 0,
    click_count INTEGER DEFAULT 0,
    conversion_count INTEGER DEFAULT 0, -- How many led to purchases
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    uploaded_by UUID REFERENCES profiles(id), -- Who uploaded the video
    
    -- Constraints
    CONSTRAINT valid_shop_video CHECK (
        media_type != 'shop_video' OR listing_id IS NULL
    ),
    CONSTRAINT valid_product_video CHECK (
        media_type != 'product_video' OR listing_id IS NOT NULL
    )
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_promotional_media_shop_id ON promotional_media(shop_id);
CREATE INDEX idx_promotional_media_listing_id ON promotional_media(listing_id) WHERE listing_id IS NOT NULL;
CREATE INDEX idx_promotional_media_type ON promotional_media(media_type);
CREATE INDEX idx_promotional_media_active ON promotional_media(is_active) WHERE is_active = true;
CREATE INDEX idx_promotional_media_featured ON promotional_media(is_featured) WHERE is_featured = true;
CREATE INDEX idx_promotional_media_created_at ON promotional_media(created_at DESC);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update updated_at timestamp
CREATE TRIGGER update_promotional_media_updated_at
    BEFORE UPDATE ON promotional_media
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE promotional_media ENABLE ROW LEVEL SECURITY;

-- Shop owners can manage their own promotional media
CREATE POLICY "Shop owners can manage their promotional media"
    ON promotional_media
    FOR ALL
    USING (
        shop_id IN (
            SELECT id FROM shops
            WHERE user_id = auth.uid()
        )
    );

-- Public can view active promotional media
CREATE POLICY "Public can view active promotional media"
    ON promotional_media
    FOR SELECT
    USING (is_active = true);

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE promotional_media IS 'Stores shop and product promotional videos for marketing purposes';
COMMENT ON COLUMN promotional_media.media_type IS 'Type: shop_video (shop-level) or product_video (product-specific)';
COMMENT ON COLUMN promotional_media.listing_id IS 'NULL for shop videos, required for product videos';
COMMENT ON COLUMN promotional_media.is_featured IS 'Whether this video should be prominently displayed';
COMMENT ON COLUMN promotional_media.display_order IS 'Order for displaying multiple videos (lower = higher priority)';
COMMENT ON COLUMN promotional_media.view_count IS 'Number of times the video was viewed';
COMMENT ON COLUMN promotional_media.conversion_count IS 'Number of purchases attributed to this video';

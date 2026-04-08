-- Create marketplace schema for listings and related tables
-- This schema supports physical products, digital goods, and services

-- Create listing_type enum
CREATE TYPE public.listing_type_enum AS ENUM ('physical', 'digital', 'service');

-- Create listing_status enum for better status management
CREATE TYPE public.listing_status_enum AS ENUM ('draft', 'active', 'paused', 'sold_out', 'archived');

-- ===================================
-- MAIN LISTINGS TABLE
-- ===================================
CREATE TABLE public.listings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  
  -- Basic listing information
  title TEXT NOT NULL,
  description TEXT,
  listing_type listing_type_enum NOT NULL,
  
  -- Pricing and inventory
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  quantity INTEGER DEFAULT 1 CHECK (quantity >= 0),
  
  -- Display and status
  is_featured BOOLEAN DEFAULT false NOT NULL,
  is_active BOOLEAN DEFAULT true NOT NULL,
  listing_status listing_status_enum DEFAULT 'draft' NOT NULL,
  
  -- SEO and metadata
  slug TEXT UNIQUE,
  meta_title TEXT,
  meta_description TEXT,
  tags TEXT[], -- Simple array for basic tagging
  
  -- Type-specific fields for digital goods
  digital_file_url TEXT,
  digital_file_size BIGINT, -- in bytes
  digital_file_type VARCHAR(50), -- 'pdf', 'video', 'audio', 'image', 'ebook', etc.
  download_limit INTEGER, -- null = unlimited downloads
  
  -- Type-specific fields for physical products
  stock INTEGER,
  sku TEXT,
  weight NUMERIC(8,3), -- in kg
  dimensions JSONB DEFAULT '{}'::jsonb, -- {"width": 10, "height": 5, "depth": 2, "unit": "cm"}
  shipping_required BOOLEAN DEFAULT true,

  category TEXT,
  
  -- Type-specific fields for services
  is_online BOOLEAN DEFAULT false,
  booking_duration_minutes INTEGER,
  location_id UUID REFERENCES public.addresses(id) ON DELETE SET NULL,
  meeting_url TEXT,
  max_attendees INTEGER DEFAULT 1,
  requires_approval BOOLEAN DEFAULT false,
  
  -- Additional metadata
  listing_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  published_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT valid_title CHECK (length(trim(title)) >= 3),
  CONSTRAINT valid_slug CHECK (slug IS NULL OR (length(slug) >= 3 AND slug ~* '^[a-z0-9-]+$')),
  CONSTRAINT valid_digital_fields CHECK (
    listing_type != 'digital' OR (
      digital_file_url IS NOT NULL AND 
      digital_file_type IS NOT NULL
    )
  ),
  CONSTRAINT valid_physical_fields CHECK (
    listing_type != 'physical' OR stock IS NOT NULL
  ),
  CONSTRAINT valid_service_fields CHECK (
    listing_type != 'service' OR booking_duration_minutes IS NOT NULL
  ),
  CONSTRAINT valid_meeting_url CHECK (
    meeting_url IS NULL OR meeting_url ~* '^https?://'
  ),
  CONSTRAINT consistent_online_service CHECK (
    listing_type != 'service' OR 
    (is_online = false AND location_id IS NOT NULL) OR
    (is_online = true AND meeting_url IS NOT NULL)
  )
);

-- ===================================
-- LISTING IMAGES TABLE
-- ===================================
CREATE TABLE public.listing_images (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- Image information
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER DEFAULT 0 NOT NULL,
  is_primary BOOLEAN DEFAULT false NOT NULL,
  
  -- Image metadata
  file_size BIGINT, -- in bytes
  width INTEGER,
  height INTEGER,
  image_type VARCHAR(20), -- 'jpg', 'png', 'webp', etc.
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_image_url CHECK (image_url ~* '^https?://'),
  CONSTRAINT valid_display_order CHECK (display_order >= 0)
);

-- ===================================
-- LISTING VARIATIONS TABLE
-- ===================================
CREATE TABLE public.listing_variations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- Variation details
  variation_name VARCHAR(100) NOT NULL, -- 'Size', 'Color', 'Material', etc.
  variation_value VARCHAR(100) NOT NULL, -- 'Large', 'Red', 'Cotton', etc.
  
  -- Pricing and inventory for this variation
  price_adjustment NUMERIC(10,2) DEFAULT 0, -- price difference from base price
  stock INTEGER,
  sku TEXT,
  weight NUMERIC(8,3),
  
  -- Display
  display_order INTEGER DEFAULT 0 NOT NULL,
  is_available BOOLEAN DEFAULT true NOT NULL,
  
  -- Variation metadata
  variation_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_variation_name CHECK (length(trim(variation_name)) >= 1),
  CONSTRAINT valid_variation_value CHECK (length(trim(variation_value)) >= 1),
  CONSTRAINT unique_variation_per_listing UNIQUE (listing_id, variation_name, variation_value)
);

-- ===================================
-- LISTING TAGS TABLE
-- ===================================
CREATE TABLE public.listing_tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  tag_name VARCHAR(50) NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_tag_name CHECK (length(trim(tag_name)) >= 2),
  CONSTRAINT unique_tag_per_listing UNIQUE (listing_id, tag_name)
);

-- ===================================
-- LISTING ATTRIBUTES TABLE
-- ===================================
CREATE TABLE public.listing_attributes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- Attribute details
  attribute_name VARCHAR(100) NOT NULL, -- 'Brand', 'Material', 'Care Instructions', etc.
  attribute_value TEXT NOT NULL,
  attribute_type VARCHAR(20) DEFAULT 'text' CHECK (attribute_type IN ('text', 'number', 'boolean', 'date', 'url')),
  
  -- Display
  display_order INTEGER DEFAULT 0 NOT NULL,
  is_filterable BOOLEAN DEFAULT false NOT NULL, -- Can this attribute be used for filtering?
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_attribute_name CHECK (length(trim(attribute_name)) >= 1),
  CONSTRAINT unique_attribute_per_listing UNIQUE (listing_id, attribute_name)
);

-- ===================================
-- LISTING MATERIALS TABLE
-- ===================================
CREATE TABLE public.listing_materials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- Material information
  material_name VARCHAR(100) NOT NULL, -- 'Cotton', 'Silk', 'Recycled Plastic', etc.
  percentage NUMERIC(5,2), -- percentage of this material in the product
  is_primary BOOLEAN DEFAULT false NOT NULL,
  
  -- Sustainability info
  is_sustainable BOOLEAN DEFAULT false NOT NULL,
  certification VARCHAR(100), -- 'Organic', 'Fair Trade', 'GOTS', etc.
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_material_name CHECK (length(trim(material_name)) >= 2),
  CONSTRAINT valid_percentage CHECK (percentage IS NULL OR (percentage >= 0 AND percentage <= 100))
);

-- ===================================
-- DELIVERY PROFILES TABLE
-- ===================================
CREATE TABLE public.delivery_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  
  -- Profile details
  profile_name VARCHAR(100) NOT NULL,
  is_default BOOLEAN DEFAULT false NOT NULL,
  
  -- Shipping zones and rates (stored as JSONB for flexibility)
  shipping_zones JSONB DEFAULT '[]'::jsonb NOT NULL, -- [{"zone": "domestic", "countries": ["IN"], "rates": [...]}]
  
  -- Processing time
  processing_time_min INTEGER DEFAULT 1 NOT NULL, -- minimum days to process
  processing_time_max INTEGER DEFAULT 3 NOT NULL, -- maximum days to process
  
  -- Free shipping threshold
  free_shipping_threshold NUMERIC(10,2),
  
  -- Profile metadata
  delivery_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Status
  is_active BOOLEAN DEFAULT true NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_profile_name CHECK (length(trim(profile_name)) >= 2),
  CONSTRAINT valid_processing_time CHECK (processing_time_min <= processing_time_max),
  CONSTRAINT valid_free_shipping_threshold CHECK (free_shipping_threshold IS NULL OR free_shipping_threshold > 0)
);

-- ===================================
-- RETURN POLICIES TABLE
-- ===================================
CREATE TABLE public.return_policies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  
  -- Policy details
  policy_name VARCHAR(100) NOT NULL,
  is_default BOOLEAN DEFAULT false NOT NULL,
  
  -- Return window
  return_window_days INTEGER NOT NULL CHECK (return_window_days >= 0),
  
  -- Policy rules
  accepts_returns BOOLEAN DEFAULT true NOT NULL,
  accepts_exchanges BOOLEAN DEFAULT true NOT NULL,
  accepts_refunds BOOLEAN DEFAULT true NOT NULL,
  
  -- Conditions
  condition_description TEXT,
  return_shipping_paid_by VARCHAR(20) DEFAULT 'buyer' CHECK (return_shipping_paid_by IN ('buyer', 'seller', 'shared')),
  
  -- Policy details
  policy_details TEXT, -- Full policy text
  
  -- Status
  is_active BOOLEAN DEFAULT true NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_policy_name CHECK (length(trim(policy_name)) >= 2)
);

-- ===================================
-- SHOP SECTIONS TABLE
-- ===================================
CREATE TABLE public.shop_sections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id UUID REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  
  -- Section details
  section_name VARCHAR(100) NOT NULL,
  description TEXT,
  
  -- Display
  display_order INTEGER DEFAULT 0 NOT NULL,
  is_active BOOLEAN DEFAULT true NOT NULL,
  
  -- SEO
  slug TEXT,
  
  -- Section metadata
  section_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_section_name CHECK (length(trim(section_name)) >= 2),
  CONSTRAINT unique_section_per_shop UNIQUE (shop_id, section_name),
  CONSTRAINT valid_section_slug CHECK (slug IS NULL OR (length(slug) >= 2 AND slug ~* '^[a-z0-9-]+$'))
);

-- ===================================
-- JUNCTION TABLE: LISTINGS TO SECTIONS
-- ===================================
CREATE TABLE public.listing_sections (
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE,
  section_id UUID REFERENCES public.shop_sections(id) ON DELETE CASCADE,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  PRIMARY KEY (listing_id, section_id)
);

-- ===================================
-- JUNCTION TABLE: LISTINGS TO DELIVERY PROFILES
-- ===================================
CREATE TABLE public.listing_delivery_profiles (
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE,
  delivery_profile_id UUID REFERENCES public.delivery_profiles(id) ON DELETE CASCADE,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  PRIMARY KEY (listing_id, delivery_profile_id)
);

-- ===================================
-- JUNCTION TABLE: LISTINGS TO RETURN POLICIES
-- ===================================
CREATE TABLE public.listing_return_policies (
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE,
  return_policy_id UUID REFERENCES public.return_policies(id) ON DELETE CASCADE,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  PRIMARY KEY (listing_id, return_policy_id)
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- Main listings table indexes
CREATE INDEX idx_listings_shop_id ON public.listings(shop_id);
CREATE INDEX idx_listings_listing_type ON public.listings(listing_type);
CREATE INDEX idx_listings_is_featured ON public.listings(is_featured);
CREATE INDEX idx_listings_is_active ON public.listings(is_active);
CREATE INDEX idx_listings_listing_status ON public.listings(listing_status);
CREATE INDEX idx_listings_price ON public.listings(price);
CREATE INDEX idx_listings_created_at ON public.listings(created_at);
CREATE INDEX idx_listings_published_at ON public.listings(published_at);
CREATE INDEX idx_listings_slug ON public.listings(slug);

-- JSONB indexes
CREATE INDEX idx_listings_dimensions ON public.listings USING GIN (dimensions);
CREATE INDEX idx_listings_metadata ON public.listings USING GIN (listing_metadata);
CREATE INDEX idx_listings_tags ON public.listings USING GIN (tags);

-- Composite indexes for common queries
CREATE INDEX idx_listings_active_featured ON public.listings(is_active, is_featured) WHERE is_active = true;
CREATE INDEX idx_listings_type_active ON public.listings(listing_type, is_active) WHERE is_active = true;
CREATE INDEX idx_listings_shop_type ON public.listings(shop_id, listing_type);
CREATE INDEX idx_listings_shop_active ON public.listings(shop_id, is_active) WHERE is_active = true;

-- Partial indexes for specific listing types
CREATE INDEX idx_listings_digital_active ON public.listings(digital_file_type) WHERE listing_type = 'digital' AND is_active = true;
CREATE INDEX idx_listings_physical_stock ON public.listings(stock) WHERE listing_type = 'physical' AND stock > 0;
CREATE INDEX idx_listings_services_online ON public.listings(is_online) WHERE listing_type = 'service' AND is_active = true;

-- Other table indexes
CREATE INDEX idx_listing_images_listing_id ON public.listing_images(listing_id);
CREATE INDEX idx_listing_images_primary ON public.listing_images(listing_id, is_primary) WHERE is_primary = true;
CREATE INDEX idx_listing_images_order ON public.listing_images(listing_id, display_order);

CREATE INDEX idx_listing_variations_listing_id ON public.listing_variations(listing_id);
CREATE INDEX idx_listing_variations_available ON public.listing_variations(listing_id, is_available) WHERE is_available = true;

CREATE INDEX idx_listing_tags_listing_id ON public.listing_tags(listing_id);
CREATE INDEX idx_listing_tags_name ON public.listing_tags(tag_name);

CREATE INDEX idx_listing_attributes_listing_id ON public.listing_attributes(listing_id);
CREATE INDEX idx_listing_attributes_filterable ON public.listing_attributes(attribute_name, attribute_value) WHERE is_filterable = true;

CREATE INDEX idx_listing_materials_listing_id ON public.listing_materials(listing_id);
CREATE INDEX idx_listing_materials_sustainable ON public.listing_materials(is_sustainable) WHERE is_sustainable = true;

CREATE INDEX idx_delivery_profiles_shop_id ON public.delivery_profiles(shop_id);
CREATE INDEX idx_delivery_profiles_default ON public.delivery_profiles(shop_id, is_default) WHERE is_default = true;

CREATE INDEX idx_return_policies_shop_id ON public.return_policies(shop_id);
CREATE INDEX idx_return_policies_default ON public.return_policies(shop_id, is_default) WHERE is_default = true;

CREATE INDEX idx_shop_sections_shop_id ON public.shop_sections(shop_id);
CREATE INDEX idx_shop_sections_active ON public.shop_sections(shop_id, is_active) WHERE is_active = true;

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

-- Enable RLS on all tables
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_variations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_delivery_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_return_policies ENABLE ROW LEVEL SECURITY;

-- ===================================
-- RLS POLICIES FOR LISTINGS
-- ===================================

-- Users can view their own shop listings
CREATE POLICY "Users can view own shop listings" ON public.listings
  FOR SELECT USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Users can insert listings for their own shop
CREATE POLICY "Users can insert own shop listings" ON public.listings
  FOR INSERT WITH CHECK (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Users can update their own shop listings
CREATE POLICY "Users can update own shop listings" ON public.listings
  FOR UPDATE USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Users can delete their own shop listings
CREATE POLICY "Users can delete own shop listings" ON public.listings
  FOR DELETE USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Public can view active listings from verified shops
CREATE POLICY "Public can view active listings" ON public.listings
  FOR SELECT USING (
    is_active = true 
    AND listing_status = 'active'
    AND shop_id IN (
      SELECT id FROM public.shops 
      WHERE verified = true AND is_active = true
    )
  );

-- Admins can view all listings
CREATE POLICY "Admin can view all listings" ON public.listings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- ===================================
-- RLS POLICIES FOR RELATED TABLES
-- ===================================

-- Listing Images Policies
CREATE POLICY "Users can manage own listing images" ON public.listing_images
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE b.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active listing images" ON public.listing_images
  FOR SELECT USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE l.is_active = true 
        AND l.listing_status = 'active'
        AND b.verified = true 
        AND b.is_active = true
    )
  );

-- Listing Variations Policies  
CREATE POLICY "Users can manage own listing variations" ON public.listing_variations
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE b.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active listing variations" ON public.listing_variations
  FOR SELECT USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE l.is_active = true 
        AND l.listing_status = 'active'
        AND b.verified = true 
        AND b.is_active = true
    )
  );

-- Listing Tags Policies
CREATE POLICY "Users can manage own listing tags" ON public.listing_tags
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE b.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active listing tags" ON public.listing_tags
  FOR SELECT USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE l.is_active = true 
        AND l.listing_status = 'active'
        AND b.verified = true 
        AND b.is_active = true
    )
  );

-- Listing Attributes Policies
CREATE POLICY "Users can manage own listing attributes" ON public.listing_attributes
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE b.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active listing attributes" ON public.listing_attributes
  FOR SELECT USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE l.is_active = true 
        AND l.listing_status = 'active'
        AND b.verified = true 
        AND b.is_active = true
    )
  );

-- Listing Materials Policies
CREATE POLICY "Users can manage own listing materials" ON public.listing_materials
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE b.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active listing materials" ON public.listing_materials
  FOR SELECT USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops b ON l.shop_id = b.id 
      WHERE l.is_active = true 
        AND l.listing_status = 'active'
        AND b.verified = true 
        AND b.is_active = true
    )
  );

-- Shop-owned table policies (delivery_profiles, return_policies, shop_sections)
CREATE POLICY "Users can manage own delivery profiles" ON public.delivery_profiles
  FOR ALL USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage own return policies" ON public.return_policies
  FOR ALL USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage own shop sections" ON public.shop_sections
  FOR ALL USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Junction table policies
CREATE POLICY "Users can manage own listing sections" ON public.listing_sections
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage own listing delivery profiles" ON public.listing_delivery_profiles
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage own listing return policies" ON public.listing_return_policies
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- ===================================
-- TRIGGERS FOR UPDATED_AT
-- ===================================

-- Function to handle updated_at timestamp (reuse existing function)
-- The handle_updated_at function already exists from previous migrations

-- Triggers for updated_at
CREATE TRIGGER handle_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_listing_images_updated_at
  BEFORE UPDATE ON public.listing_images
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_listing_variations_updated_at
  BEFORE UPDATE ON public.listing_variations
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_listing_attributes_updated_at
  BEFORE UPDATE ON public.listing_attributes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_delivery_profiles_updated_at
  BEFORE UPDATE ON public.delivery_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_return_policies_updated_at
  BEFORE UPDATE ON public.return_policies
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_shop_sections_updated_at
  BEFORE UPDATE ON public.shop_sections
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ===================================
-- CUSTOM FUNCTIONS
-- ===================================

-- Function to generate unique slug
CREATE OR REPLACE FUNCTION public.generate_listing_slug(title TEXT, shop_id UUID)
RETURNS TEXT AS $$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INTEGER := 1;
BEGIN
  -- Create base slug from title
  base_slug := lower(trim(regexp_replace(title, '[^a-zA-Z0-9\s]', '', 'g')));
  base_slug := regexp_replace(base_slug, '\s+', '-', 'g');
  base_slug := substring(base_slug from 1 for 50);
  
  final_slug := base_slug;
  
  -- Check for uniqueness and append counter if needed
  WHILE EXISTS (SELECT 1 FROM public.listings WHERE slug = final_slug) LOOP
    final_slug := base_slug || '-' || counter;
    counter := counter + 1;
  END LOOP;
  
  RETURN final_slug;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically generate slug on insert
CREATE OR REPLACE FUNCTION public.auto_generate_listing_slug()
RETURNS TRIGGER AS $$
BEGIN  -- Generate slug if not provided
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := public.generate_listing_slug(NEW.title, NEW.shop_id);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate slug
CREATE TRIGGER auto_generate_listing_slug_trigger
  BEFORE INSERT ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.auto_generate_listing_slug();

-- Function to validate listing constraints based on type
CREATE OR REPLACE FUNCTION public.validate_listing_type_constraints()
RETURNS TRIGGER AS $$
BEGIN
  -- Validate digital listing requirements
  IF NEW.listing_type = 'digital' THEN
    IF NEW.digital_file_url IS NULL OR NEW.digital_file_type IS NULL THEN
      RAISE EXCEPTION 'Digital listings must have digital_file_url and digital_file_type';
    END IF;
    -- Clear irrelevant fields for digital products
    NEW.stock := NULL;
    NEW.weight := NULL;
    NEW.shipping_required := false;
    NEW.is_online := NULL;
    NEW.booking_duration_minutes := NULL;
    NEW.location_id := NULL;
    NEW.meeting_url := NULL;
  END IF;
  
  -- Validate physical listing requirements
  IF NEW.listing_type = 'physical' THEN
    IF NEW.stock IS NULL THEN
      RAISE EXCEPTION 'Physical listings must have stock quantity';
    END IF;
    -- Clear irrelevant fields for physical products
    NEW.digital_file_url := NULL;
    NEW.digital_file_size := NULL;
    NEW.digital_file_type := NULL;
    NEW.download_limit := NULL;
    NEW.is_online := NULL;
    NEW.booking_duration_minutes := NULL;
    NEW.meeting_url := NULL;
  END IF;
  
  -- Validate service listing requirements
  IF NEW.listing_type = 'service' THEN
    IF NEW.booking_duration_minutes IS NULL THEN
      RAISE EXCEPTION 'Service listings must have booking_duration_minutes';
    END IF;
    
    -- Validate online service has meeting URL or offline service has location
    IF NEW.is_online = true AND NEW.meeting_url IS NULL THEN
      RAISE EXCEPTION 'Online services must have a meeting_url';
    END IF;
    
    IF NEW.is_online = false AND NEW.location_id IS NULL THEN
      RAISE EXCEPTION 'Offline services must have a location_id';
    END IF;
    
    -- Clear irrelevant fields for services
    NEW.digital_file_url := NULL;
    NEW.digital_file_size := NULL;
    NEW.digital_file_type := NULL;
    NEW.download_limit := NULL;
    NEW.stock := NULL;
    NEW.weight := NULL;
    NEW.shipping_required := false;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to validate listing type constraints
CREATE TRIGGER validate_listing_type_constraints_trigger
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.validate_listing_type_constraints();

-- Function to ensure only one primary image per listing
CREATE OR REPLACE FUNCTION public.ensure_single_primary_image()
RETURNS TRIGGER AS $$
BEGIN
  -- If setting this image as primary, unset all other primary images for this listing
  IF NEW.is_primary = true THEN
    UPDATE public.listing_images 
    SET is_primary = false 
    WHERE listing_id = NEW.listing_id AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to ensure single primary image
CREATE TRIGGER ensure_single_primary_image_trigger
  BEFORE INSERT OR UPDATE ON public.listing_images
  FOR EACH ROW EXECUTE FUNCTION public.ensure_single_primary_image();

-- Function to ensure only one default delivery profile per shop
CREATE OR REPLACE FUNCTION public.ensure_single_default_delivery_profile()
RETURNS TRIGGER AS $$
BEGIN
  -- If setting this profile as default, unset all other defaults for this shop
  IF NEW.is_default = true THEN
    UPDATE public.delivery_profiles 
    SET is_default = false 
    WHERE shop_id = NEW.shop_id AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to ensure single default delivery profile
CREATE TRIGGER ensure_single_default_delivery_profile_trigger
  BEFORE INSERT OR UPDATE ON public.delivery_profiles
  FOR EACH ROW EXECUTE FUNCTION public.ensure_single_default_delivery_profile();

-- Function to ensure only one default return policy per shop
CREATE OR REPLACE FUNCTION public.ensure_single_default_return_policy()
RETURNS TRIGGER AS $$
BEGIN
  -- If setting this policy as default, unset all other defaults for this shop
  IF NEW.is_default = true THEN
    UPDATE public.return_policies 
    SET is_default = false 
    WHERE shop_id = NEW.shop_id AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to ensure single default return policy
CREATE TRIGGER ensure_single_default_return_policy_trigger
  BEFORE INSERT OR UPDATE ON public.return_policies
  FOR EACH ROW EXECUTE FUNCTION public.ensure_single_default_return_policy();

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant permissions to authenticated users
GRANT ALL ON public.listings TO authenticated;
GRANT ALL ON public.listing_images TO authenticated;
GRANT ALL ON public.listing_variations TO authenticated;
GRANT ALL ON public.listing_tags TO authenticated;
GRANT ALL ON public.listing_attributes TO authenticated;
GRANT ALL ON public.listing_materials TO authenticated;
GRANT ALL ON public.delivery_profiles TO authenticated;
GRANT ALL ON public.return_policies TO authenticated;
GRANT ALL ON public.shop_sections TO authenticated;
GRANT ALL ON public.listing_sections TO authenticated;
GRANT ALL ON public.listing_delivery_profiles TO authenticated;
GRANT ALL ON public.listing_return_policies TO authenticated;

-- Grant select permissions to anonymous users for public viewing
GRANT SELECT ON public.listings TO anon;
GRANT SELECT ON public.listing_images TO anon;
GRANT SELECT ON public.listing_variations TO anon;
GRANT SELECT ON public.listing_tags TO anon;
GRANT SELECT ON public.listing_attributes TO anon;
GRANT SELECT ON public.listing_materials TO anon;
GRANT SELECT ON public.shop_sections TO anon;

-- Grant usage on custom types
GRANT USAGE ON TYPE public.listing_type_enum TO authenticated, anon;
GRANT USAGE ON TYPE public.listing_status_enum TO authenticated, anon;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.generate_listing_slug TO authenticated;

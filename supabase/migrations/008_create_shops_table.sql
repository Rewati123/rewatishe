-- Create shops table
-- This table stores shop information separate from businesses

CREATE TABLE public.shops (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Shop basic information
  shop_name VARCHAR(200) NOT NULL,
  shop_description TEXT,
  logo_url TEXT,
  website_url TEXT,
  
  -- Contact information
  shop_phone_number VARCHAR(20),
  shop_email VARCHAR(254),
  
  -- Shop address (links to addresses table)
  shop_address_id UUID REFERENCES public.addresses(id) ON DELETE SET NULL,
  
  -- Shop configuration
  shop_categories JSONB DEFAULT '[]'::jsonb NOT NULL,
  shop_hours JSONB DEFAULT '{}'::jsonb NOT NULL,
  social_links JSONB DEFAULT '{}'::jsonb NOT NULL,
  shop_currency VARCHAR(3) DEFAULT 'INR' NOT NULL,
  shop_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Shop status
  is_active BOOLEAN DEFAULT true NOT NULL,
  verified BOOLEAN DEFAULT false NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_shop_name CHECK (length(trim(shop_name)) >= 2),
  CONSTRAINT valid_website_url CHECK (website_url IS NULL OR website_url ~* '^https?://'),
  CONSTRAINT valid_shop_email CHECK (shop_email IS NULL OR shop_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  CONSTRAINT valid_shop_currency CHECK (length(shop_currency) = 3 AND shop_currency ~ '^[A-Z]{3}$')
);

-- Create indexes for shops table
CREATE INDEX idx_shops_user_id ON public.shops(user_id);
CREATE INDEX idx_shops_shop_name ON public.shops(shop_name);
CREATE INDEX idx_shops_is_active ON public.shops(is_active);
CREATE INDEX idx_shops_verified ON public.shops(verified);
CREATE INDEX idx_shops_created_at ON public.shops(created_at);

-- GIN indexes for JSONB columns
CREATE INDEX idx_shops_categories_gin ON public.shops USING GIN (shop_categories);
CREATE INDEX idx_shops_social_links_gin ON public.shops USING GIN (social_links);

-- Partial index for verified active shops
CREATE INDEX idx_shops_verified_active ON public.shops(id) WHERE verified = true AND is_active = true;






-- Add SEO columns to shops table
ALTER TABLE public.shops
  ADD COLUMN IF NOT EXISTS seo_title text NULL,
  ADD COLUMN IF NOT EXISTS seo_description text NULL,
  ADD COLUMN IF NOT EXISTS seo_keywords text[] NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS meta_title text NULL,
  ADD COLUMN IF NOT EXISTS meta_description text NULL,
  ADD COLUMN IF NOT EXISTS open_graph_title text NULL,
  ADD COLUMN IF NOT EXISTS open_graph_description text NULL,
  ADD COLUMN IF NOT EXISTS open_graph_image text NULL,
  ADD COLUMN IF NOT EXISTS twitter_card_type text DEFAULT 'summary_large_image',
  ADD COLUMN IF NOT EXISTS twitter_title text NULL,
  ADD COLUMN IF NOT EXISTS twitter_description text NULL,
  ADD COLUMN IF NOT EXISTS twitter_image text NULL,
  ADD COLUMN IF NOT EXISTS canonical_url text NULL,
  ADD COLUMN IF NOT EXISTS robots_index boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS robots_follow boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS seo_priority numeric DEFAULT 0.5 CHECK (seo_priority >= 0 AND seo_priority <= 1);




  -- Function to automatically generate SEO metadata for shops
CREATE OR REPLACE FUNCTION generate_shop_seo_metadata()
RETURNS TRIGGER AS $$
DECLARE
  base_url TEXT := 'https://www.sheconomy.in';
  shop_url TEXT;
  truncated_description TEXT;
BEGIN
  -- Build shop URL
  shop_url := base_url || '/shops/' || NEW.slug;
  
  -- Set canonical URL
  NEW.canonical_url := shop_url;
  
  -- Truncate description for SEO (max 160 characters)
  IF NEW.shop_description IS NOT NULL THEN
    truncated_description := substring(NEW.shop_description from 1 for 160);
  ELSE
    truncated_description := 'Discover unique products and services from this shop on Sheconomy.';
  END IF;
  
  -- Generate SEO title if not provided
  IF NEW.seo_title IS NULL THEN
    NEW.seo_title := NEW.shop_name || ' | Shop on Sheconomy';
  END IF;
  
  -- Generate SEO description if not provided
  IF NEW.seo_description IS NULL THEN
    NEW.seo_description := truncated_description;
  END IF;
  
  -- Generate meta title if not provided
  IF NEW.meta_title IS NULL THEN
    NEW.meta_title := NEW.shop_name || ' - Shop on Sheconomy';
  END IF;
  
  -- Generate meta description if not provided
  IF NEW.meta_description IS NULL THEN
    NEW.meta_description := truncated_description;
  END IF;
  
  -- Generate Open Graph title if not provided
  IF NEW.open_graph_title IS NULL THEN
    NEW.open_graph_title := NEW.shop_name || ' on Sheconomy';
  END IF;
  
  -- Generate Open Graph description if not provided
  IF NEW.open_graph_description IS NULL THEN
    NEW.open_graph_description := truncated_description;
  END IF;
  
  -- Set Open Graph image
  IF NEW.open_graph_image IS NULL AND NEW.logo_url IS NOT NULL THEN
    NEW.open_graph_image := NEW.logo_url;
  END IF;
  
  -- Generate Twitter title if not provided
  IF NEW.twitter_title IS NULL THEN
    NEW.twitter_title := NEW.shop_name || ' | Shop on Sheconomy';
  END IF;
  
  -- Generate Twitter description if not provided
  IF NEW.twitter_description IS NULL THEN
    NEW.twitter_description := truncated_description;
  END IF;
  
  -- Set Twitter image
  IF NEW.twitter_image IS NULL AND NEW.logo_url IS NOT NULL THEN
    NEW.twitter_image := NEW.logo_url;
  END IF;
  
  -- Generate default SEO keywords if not provided
  IF NEW.seo_keywords IS NULL OR array_length(NEW.seo_keywords, 1) = 0 THEN
    NEW.seo_keywords := ARRAY[
      lower(replace(NEW.shop_name, ' ', '-')),
      'online-shop',
      'sheconomy',
      'women-entrepreneurs',
      'indian-business',
      'shop',
      'store'
    ];
    
    -- Add shop categories as keywords if available
    IF NEW.shop_categories IS NOT NULL AND NEW.shop_categories != '[]'::jsonb THEN
      NEW.seo_keywords := NEW.seo_keywords || (
        SELECT array_agg(lower(value::text))
        FROM jsonb_array_elements_text(NEW.shop_categories)
      );
    END IF;
  END IF;
  
  -- Update robots settings based on shop status
  IF NOT NEW.is_active OR NOT NEW.verified THEN
    NEW.robots_index := false;
    NEW.robots_follow := false;
  ELSE
    NEW.robots_index := true;
    NEW.robots_follow := true;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;



-- Create trigger for automatic SEO metadata generation
CREATE OR REPLACE TRIGGER trigger_generate_shop_seo
BEFORE INSERT OR UPDATE ON public.shops
FOR EACH ROW
EXECUTE FUNCTION generate_shop_seo_metadata();



-- Function to update SEO metadata for existing shops
CREATE OR REPLACE FUNCTION update_existing_shops_seo()
RETURNS void AS $$
DECLARE
  shop_record RECORD;
BEGIN
  FOR shop_record IN 
    SELECT id, shop_name, shop_description, logo_url, slug, is_active, verified
    FROM public.shops
  LOOP
    UPDATE public.shops
    SET 
      seo_title = COALESCE(seo_title, shop_record.shop_name || ' | Shop on Sheconomy'),
      seo_description = COALESCE(seo_description, 
        CASE 
          WHEN shop_record.shop_description IS NOT NULL THEN substring(shop_record.shop_description from 1 for 160)
          ELSE 'Discover unique products and services from this shop on Sheconomy.'
        END),
      meta_title = COALESCE(meta_title, shop_record.shop_name || ' - Shop on Sheconomy'),
      meta_description = COALESCE(meta_description,
        CASE 
          WHEN shop_record.shop_description IS NOT NULL THEN substring(shop_record.shop_description from 1 for 160)
          ELSE 'Discover unique products and services from this shop on Sheconomy.'
        END),
      open_graph_title = COALESCE(open_graph_title, shop_record.shop_name || ' on Sheconomy'),
      open_graph_description = COALESCE(open_graph_description,
        CASE 
          WHEN shop_record.shop_description IS NOT NULL THEN substring(shop_record.shop_description from 1 for 160)
          ELSE 'Discover unique products and services from this shop on Sheconomy.'
        END),
      open_graph_image = COALESCE(open_graph_image, shop_record.logo_url),
      twitter_title = COALESCE(twitter_title, shop_record.shop_name || ' | Shop on Sheconomy'),
      twitter_description = COALESCE(twitter_description,
        CASE 
          WHEN shop_record.shop_description IS NOT NULL THEN substring(shop_record.shop_description from 1 for 160)
          ELSE 'Discover unique products and services from this shop on Sheconomy.'
        END),
      twitter_image = COALESCE(twitter_image, shop_record.logo_url),
      canonical_url = COALESCE(canonical_url, 'https://www.sheconomy.in/shops/' || shop_record.slug),
      robots_index = CASE WHEN shop_record.is_active AND shop_record.verified THEN true ELSE false END,
      robots_follow = CASE WHEN shop_record.is_active AND shop_record.verified THEN true ELSE false END,
      updated_at = NOW()
    WHERE id = shop_record.id;
  END LOOP;
END;
$$ LANGUAGE plpgsql;



-- Create indexes for SEO columns
CREATE INDEX IF NOT EXISTS idx_shops_seo_title ON public.shops USING gin(to_tsvector('english', seo_title));
CREATE INDEX IF NOT EXISTS idx_shops_meta_title ON public.shops USING gin(to_tsvector('english', meta_title));
CREATE INDEX IF NOT EXISTS idx_shops_seo_keywords ON public.shops USING gin(seo_keywords);
CREATE INDEX IF NOT EXISTS idx_shops_robots_status ON public.shops(robots_index, robots_follow);
CREATE INDEX IF NOT EXISTS idx_shops_canonical_url ON public.shops(canonical_url);


-- Run this once to update all existing shops with SEO metadata
SELECT update_existing_shops_seo();

-- Function to get structured SEO data for shop pages
CREATE OR REPLACE FUNCTION get_shop_seo_data(shop_slug VARCHAR)
RETURNS TABLE (
  shop_id UUID,
  shop_name VARCHAR,
  seo_title TEXT,
  seo_description TEXT,
  seo_keywords TEXT[],
  meta_title TEXT,
  meta_description TEXT,
  open_graph_title TEXT,
  open_graph_description TEXT,
  open_graph_image TEXT,
  twitter_card_type TEXT,
  twitter_title TEXT,
  twitter_description TEXT,
  twitter_image TEXT,
  canonical_url TEXT,
  robots_index BOOLEAN,
  robots_follow BOOLEAN,
  structured_data JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.shop_name,
    COALESCE(s.seo_title, s.shop_name || ' | Shop on Sheconomy'),
    COALESCE(s.seo_description, 
      CASE 
        WHEN s.shop_description IS NOT NULL THEN substring(s.shop_description from 1 for 160)
        ELSE 'Discover unique products and services from this shop on Sheconomy.'
      END),
    COALESCE(s.seo_keywords, ARRAY['shop', 'sheconomy', 'online-store']),
    COALESCE(s.meta_title, s.shop_name || ' - Shop on Sheconomy'),
    COALESCE(s.meta_description,
      CASE 
        WHEN s.shop_description IS NOT NULL THEN substring(s.shop_description from 1 for 160)
        ELSE 'Discover unique products and services from this shop on Sheconomy.'
      END),
    COALESCE(s.open_graph_title, s.shop_name || ' on Sheconomy'),
    COALESCE(s.open_graph_description,
      CASE 
        WHEN s.shop_description IS NOT NULL THEN substring(s.shop_description from 1 for 160)
        ELSE 'Discover unique products and services from this shop on Sheconomy.'
      END),
    COALESCE(s.open_graph_image, s.logo_url),
    COALESCE(s.twitter_card_type, 'summary_large_image'),
    COALESCE(s.twitter_title, s.shop_name || ' | Shop on Sheconomy'),
    COALESCE(s.twitter_description,
      CASE 
        WHEN s.shop_description IS NOT NULL THEN substring(s.shop_description from 1 for 160)
        ELSE 'Discover unique products and services from this shop on Sheconomy.'
      END),
    COALESCE(s.twitter_image, s.logo_url),
    COALESCE(s.canonical_url, 'https://www.sheconomy.in/shops/' || s.slug),
    s.robots_index,
    s.robots_follow,
    jsonb_build_object(
      '@context', 'https://schema.org',
      '@type', 'Store',
      'name', s.shop_name,
      'description', s.shop_description,
      'url', 'https://www.sheconomy.in/shops/' || s.slug,
      'image', s.logo_url,
      'telephone', s.shop_phone_number,
      'email', s.shop_email,
      'address', (
        SELECT jsonb_build_object(
          '@type', 'PostalAddress',
          'streetAddress', a.street_address,
          'addressLocality', a.city,
          'addressRegion', a.state,
          'postalCode', a.postal_code,
          'addressCountry', a.country
        )
        FROM addresses a
        WHERE a.id = s.shop_address_id
      ),
      'openingHoursSpecification', s.shop_hours,
      'priceRange', '₹₹',
      'currenciesAccepted', s.shop_currency,
      'paymentAccepted', 'Cash, Credit Card, Debit Card, UPI',
      'sameAs', COALESCE(s.social_links->>'facebook', '') || 
                COALESCE(s.social_links->>'instagram', '') || 
                COALESCE(s.social_links->>'twitter', '')
    ) AS structured_data
  FROM public.shops s
  WHERE s.slug = shop_slug
    AND s.is_active = true;
END;
$$ LANGUAGE plpgsql;




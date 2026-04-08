-- Create categories system for SHEconomy marketplace
-- Hierarchical category structure with SEO support and multi-language capabilities

-- ===================================
-- CATEGORY STATUS ENUM
-- ===================================
CREATE TYPE public.category_status_enum AS ENUM ('A', 'D', 'H'); -- Active, Disabled, Hidden

-- ===================================
-- CATEGORIES TABLE
-- ===================================
CREATE TABLE public.categories (
  category_id TEXT PRIMARY KEY DEFAULT 'CAT_' || gen_random_uuid()::text,
  parent_id TEXT REFERENCES public.categories(category_id) ON DELETE CASCADE,
  
  -- Basic category information
  category TEXT NOT NULL,
  description TEXT,
  
  -- Hierarchy management
  id_path TEXT, -- Auto-generated hierarchy path (e.g., 'CAT_1/CAT_2/CAT_3')
  level INTEGER DEFAULT 0 CHECK (level >= 0),
  position INTEGER DEFAULT 0 CHECK (position >= 0),
  product_count INTEGER DEFAULT 0 CHECK (product_count >= 0),
  
  -- Status management
  status category_status_enum DEFAULT 'A' NOT NULL,
  
  -- SEO fields
  seo_name TEXT UNIQUE,
  seo_path TEXT,
  meta_keywords TEXT,
  meta_description TEXT,
  page_title TEXT,
  
  -- Multi-language support
  lang_code TEXT DEFAULT 'en' NOT NULL,
  
  -- Images and media (flexible JSON storage)
  main_pair JSONB DEFAULT '{}'::jsonb, -- {"icon": "url", "detailed": {"alt_text": "..."}}
  category_meta JSONB DEFAULT '{}'::jsonb, -- Additional metadata
  
  -- CS-Cart compatibility
  timestamp BIGINT DEFAULT extract(epoch from now()),
  
  -- Standard timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_category_name CHECK (length(trim(category)) >= 1),
  CONSTRAINT valid_seo_name CHECK (seo_name IS NULL OR (length(seo_name) >= 1 AND seo_name ~* '^[a-z0-9-_]+$')),
  CONSTRAINT valid_lang_code CHECK (lang_code ~* '^[a-z]{2}(-[A-Z]{2})?$'),
  CONSTRAINT no_self_reference CHECK (category_id != parent_id)
);

-- ===================================
-- CATEGORY TRANSLATIONS TABLE
-- ===================================
CREATE TABLE public.category_translations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id TEXT REFERENCES public.categories(category_id) ON DELETE CASCADE NOT NULL,
  lang_code TEXT NOT NULL,
  
  -- Translated fields
  category TEXT NOT NULL,
  description TEXT,
  meta_keywords TEXT,
  meta_description TEXT,
  page_title TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_translation_name CHECK (length(trim(category)) >= 1),
  CONSTRAINT valid_translation_lang CHECK (lang_code ~* '^[a-z]{2}(-[A-Z]{2})?$'),
  CONSTRAINT unique_category_translation UNIQUE (category_id, lang_code)
);

-- ===================================
-- CATEGORY ASSIGNMENTS TABLE
-- ===================================
CREATE TABLE public.category_assignments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id TEXT REFERENCES public.categories(category_id) ON DELETE CASCADE NOT NULL,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- Assignment metadata
  is_primary BOOLEAN DEFAULT false NOT NULL,
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_category_listing UNIQUE (category_id, listing_id)
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- Primary indexes for categories
CREATE INDEX idx_categories_parent_id ON public.categories(parent_id);
CREATE INDEX idx_categories_status ON public.categories(status);
CREATE INDEX idx_categories_level ON public.categories(level);
CREATE INDEX idx_categories_position ON public.categories(position);
CREATE INDEX idx_categories_lang_code ON public.categories(lang_code);
CREATE INDEX idx_categories_seo_name ON public.categories(seo_name);
CREATE INDEX idx_categories_created_at ON public.categories(created_at);

-- Composite indexes for common queries
CREATE INDEX idx_categories_status_level ON public.categories(status, level) WHERE status = 'A';
CREATE INDEX idx_categories_parent_status ON public.categories(parent_id, status, position) WHERE status = 'A';
CREATE INDEX idx_categories_lang_status ON public.categories(lang_code, status) WHERE status = 'A';

-- JSONB indexes
CREATE INDEX idx_categories_main_pair ON public.categories USING GIN (main_pair);
CREATE INDEX idx_categories_meta ON public.categories USING GIN (category_meta);

-- Full-text search index
CREATE INDEX idx_categories_search ON public.categories 
  USING GIN (to_tsvector('english', category || ' ' || COALESCE(description, '')));

-- Indexes for translations
CREATE INDEX idx_category_translations_category_id ON public.category_translations(category_id);
CREATE INDEX idx_category_translations_lang ON public.category_translations(lang_code);

-- Indexes for assignments
CREATE INDEX idx_category_assignments_category_id ON public.category_assignments(category_id);
CREATE INDEX idx_category_assignments_listing_id ON public.category_assignments(listing_id);
CREATE INDEX idx_category_assignments_primary ON public.category_assignments(listing_id, is_primary) WHERE is_primary = true;

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

-- Enable RLS on all tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_assignments ENABLE ROW LEVEL SECURITY;

-- ===================================
-- RLS POLICIES FOR CATEGORIES
-- ===================================

-- Public can view active categories
CREATE POLICY "Public can view active categories" ON public.categories
  FOR SELECT USING (status = 'A');

-- Authenticated users can view all categories
CREATE POLICY "Authenticated can view categories" ON public.categories
  FOR SELECT USING (auth.role() = 'authenticated');

-- Admin can manage all categories
CREATE POLICY "Admin can manage categories" ON public.categories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Vendors can create categories (pending approval)
CREATE POLICY "Vendors can create categories" ON public.categories
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('A', 'V')
    )
  );

-- ===================================
-- RLS POLICIES FOR TRANSLATIONS
-- ===================================

-- Public can view translations for active categories
CREATE POLICY "Public can view category translations" ON public.category_translations
  FOR SELECT USING (
    category_id IN (
      SELECT category_id FROM public.categories WHERE status = 'A'
    )
  );

-- Admin can manage all translations
CREATE POLICY "Admin can manage translations" ON public.category_translations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- ===================================
-- RLS POLICIES FOR ASSIGNMENTS
-- ===================================

-- Public can view assignments for active categories and listings
CREATE POLICY "Public can view category assignments" ON public.category_assignments
  FOR SELECT USING (
    category_id IN (SELECT category_id FROM public.categories WHERE status = 'A')
    AND listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE l.is_active = true AND s.verified = true
    )
  );

-- Users can manage assignments for their own listings
CREATE POLICY "Users can manage own listing assignments" ON public.category_assignments
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

-- Admin can manage all assignments
CREATE POLICY "Admin can manage all assignments" ON public.category_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- ===================================
-- TRIGGERS FOR UPDATED_AT
-- ===================================

-- Triggers for updated_at (reuse existing function)
CREATE TRIGGER handle_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_category_translations_updated_at
  BEFORE UPDATE ON public.category_translations
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ===================================
-- CUSTOM FUNCTIONS
-- ===================================

-- Function to generate SEO name from category name
CREATE OR REPLACE FUNCTION public.generate_category_seo_name(category_name TEXT)
RETURNS TEXT AS $$
DECLARE
  base_seo TEXT;
  final_seo TEXT;
  counter INTEGER := 1;
BEGIN
  -- Create base SEO name
  base_seo := lower(trim(regexp_replace(category_name, '[^a-zA-Z0-9\s]', '', 'g')));
  base_seo := regexp_replace(base_seo, '\s+', '-', 'g');
  base_seo := substring(base_seo from 1 for 50);
  
  final_seo := base_seo;
  
  -- Check for uniqueness and append counter if needed
  WHILE EXISTS (SELECT 1 FROM public.categories WHERE seo_name = final_seo) LOOP
    final_seo := base_seo || '-' || counter;
    counter := counter + 1;
  END LOOP;
  
  RETURN final_seo;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-generate SEO name and hierarchy path
CREATE OR REPLACE FUNCTION public.auto_generate_category_fields()
RETURNS TRIGGER AS $$
DECLARE
  parent_path TEXT := '';
  parent_level INTEGER := 0;
BEGIN
  -- Generate SEO name if not provided
  IF NEW.seo_name IS NULL OR NEW.seo_name = '' THEN
    NEW.seo_name := public.generate_category_seo_name(NEW.category);
  END IF;
  
  -- Calculate hierarchy path and level
  IF NEW.parent_id IS NOT NULL THEN
    SELECT COALESCE(id_path, category_id), level + 1
    INTO parent_path, parent_level
    FROM public.categories
    WHERE category_id = NEW.parent_id;
    
    NEW.id_path := parent_path || '/' || NEW.category_id;
    NEW.level := parent_level;
  ELSE
    NEW.id_path := NEW.category_id;
    NEW.level := 0;
  END IF;
  
  -- Generate SEO path from hierarchy
  NEW.seo_path := replace(NEW.id_path, '/', '-');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate fields
CREATE TRIGGER auto_generate_category_fields_trigger
  BEFORE INSERT OR UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.auto_generate_category_fields();

-- Function to update product counts in categories
CREATE OR REPLACE FUNCTION public.update_category_product_count()
RETURNS TRIGGER AS $$
DECLARE
  affected_category_id TEXT;
BEGIN
  -- Determine which category to update
  IF TG_OP = 'INSERT' THEN
    affected_category_id := NEW.category_id;
  ELSIF TG_OP = 'DELETE' THEN
    affected_category_id := OLD.category_id;
  ELSE -- UPDATE
    affected_category_id := NEW.category_id;
    -- If category changed, update both old and new
    IF OLD.category_id != NEW.category_id THEN
      UPDATE public.categories
      SET product_count = (
        SELECT COUNT(*)
        FROM public.category_assignments ca
        JOIN public.listings l ON ca.listing_id = l.id
        WHERE ca.category_id = OLD.category_id AND l.is_active = true
      )
      WHERE category_id = OLD.category_id;
    END IF;
  END IF;
  
  -- Update the affected category's product count
  UPDATE public.categories
  SET product_count = (
    SELECT COUNT(*)
    FROM public.category_assignments ca
    JOIN public.listings l ON ca.listing_id = l.id
    WHERE ca.category_id = affected_category_id AND l.is_active = true
  )
  WHERE category_id = affected_category_id;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to update product counts
CREATE TRIGGER update_category_product_count_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.category_assignments
  FOR EACH ROW EXECUTE FUNCTION public.update_category_product_count();

-- Function to ensure only one primary category per listing
CREATE OR REPLACE FUNCTION public.ensure_single_primary_category()
RETURNS TRIGGER AS $$
BEGIN
  -- If setting this assignment as primary, unset all other primary assignments for this listing
  IF NEW.is_primary = true THEN
    UPDATE public.category_assignments 
    SET is_primary = false 
    WHERE listing_id = NEW.listing_id AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to ensure single primary category
CREATE TRIGGER ensure_single_primary_category_trigger
  BEFORE INSERT OR UPDATE ON public.category_assignments
  FOR EACH ROW EXECUTE FUNCTION public.ensure_single_primary_category();

DROP FUNCTION IF EXISTS public.get_category_children;
-- Function to get category hierarchy (children)
CREATE OR REPLACE FUNCTION public.get_category_children(p_parent_id TEXT DEFAULT NULL)
RETURNS TABLE(
  category_id TEXT,
  category TEXT,
  description TEXT,
  level INTEGER,
  "position" INTEGER,
  product_count INTEGER,
  seo_name TEXT,
  main_pair JSONB,
  has_children BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  WITH RECURSIVE category_tree AS (
    -- Base case: direct children of parent
    SELECT 
      c.category_id,
      c.category,
      c.description,
      c.level,
      c."position",
      c.product_count,
      c.seo_name,
      c.main_pair,
      EXISTS(SELECT 1 FROM public.categories child WHERE child.parent_id = c.category_id AND child.status = 'A') as has_children
    FROM public.categories c
    WHERE (p_parent_id IS NULL AND c.parent_id IS NULL) 
       OR c.parent_id = p_parent_id
      AND c.status = 'A'
    
    UNION ALL
    
    -- Recursive case: children of children
    SELECT 
      c.category_id,
      c.category,
      c.description,
      c.level,
      c."position",
      c.product_count,
      c.seo_name,
      c.main_pair,
      EXISTS(SELECT 1 FROM public.categories child WHERE child.parent_id = c.category_id AND child.status = 'A') as has_children
    FROM public.categories c
    INNER JOIN category_tree ct ON c.parent_id = ct.category_id
    WHERE c.status = 'A'
  )
  SELECT * FROM category_tree
  ORDER BY level, "position", category;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get category path (breadcrumb)
CREATE OR REPLACE FUNCTION public.get_category_path(p_category_id TEXT)
RETURNS TABLE(
  category_id TEXT,
  category TEXT,
  seo_name TEXT,
  level INTEGER
) AS $$
BEGIN
  RETURN QUERY
  WITH RECURSIVE category_path AS (
    -- Start with the given category
    SELECT 
      c.category_id,
      c.category,
      c.seo_name,
      c.level,
      c.parent_id
    FROM public.categories c
    WHERE c.category_id = p_category_id
    
    UNION ALL
    
    -- Recursively get parent categories
    SELECT 
      c.category_id,
      c.category,
      c.seo_name,
      c.level,
      c.parent_id
    FROM public.categories c
    INNER JOIN category_path cp ON c.category_id = cp.parent_id
  )
  SELECT 
    cp.category_id,
    cp.category,
    cp.seo_name,
    cp.level
  FROM category_path cp
  ORDER BY cp.level;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant permissions to authenticated users
GRANT ALL ON public.categories TO authenticated;
GRANT ALL ON public.category_translations TO authenticated;
GRANT ALL ON public.category_assignments TO authenticated;

-- Grant select permissions to anonymous users for public viewing
GRANT SELECT ON public.categories TO anon;
GRANT SELECT ON public.category_translations TO anon;
GRANT SELECT ON public.category_assignments TO anon;

-- Grant usage on custom types
GRANT USAGE ON TYPE public.category_status_enum TO authenticated, anon;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.generate_category_seo_name TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_category_children TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_category_path TO authenticated, anon;
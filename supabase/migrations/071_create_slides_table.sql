-- Migration: 071_create_slides_table.sql
-- Description: Create slides table for homepage carousel/sliders

CREATE TABLE IF NOT EXISTS public.slides (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Slide content
  title VARCHAR(200) NOT NULL,
  subtitle TEXT,
  description TEXT,
  image_url TEXT NOT NULL,
  
  -- Link/action
  link_url TEXT,
  button_text VARCHAR(100),
  
  -- Display settings
  type VARCHAR(50) DEFAULT 'home' NOT NULL, -- 'home', 'category', 'promotion'
  is_active BOOLEAN DEFAULT true NOT NULL,
  sort_order INTEGER DEFAULT 0 NOT NULL,
  
  -- Styling
  text_color VARCHAR(20) DEFAULT '#FFFFFF',
  overlay_color VARCHAR(20) DEFAULT 'rgba(0,0,0,0.3)',
  position VARCHAR(20) DEFAULT 'center', -- 'left', 'center', 'right'
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_slides_active_type ON public.slides(is_active, type, sort_order) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_slides_type_order ON public.slides(type, sort_order);
CREATE INDEX IF NOT EXISTS idx_slides_active ON public.slides(is_active) WHERE is_active = true;

-- Enable Row Level Security
ALTER TABLE public.slides ENABLE ROW LEVEL SECURITY;

-- Create policies for slides
CREATE POLICY "Anyone can view active slides" ON public.slides
  FOR SELECT USING (is_active = true);

CREATE POLICY "Authenticated users can view all slides" ON public.slides
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Only admins can modify slides" ON public.slides
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'A'
    )
  );

-- Insert some default slides for testing
INSERT INTO public.slides (title, subtitle, description, image_url, type, sort_order, is_active) VALUES
  ('Welcome to SHEconomy', 'Empowering Women in Business', 'Discover amazing products and services from women entrepreneurs', '/images/slide1.jpg', 'home', 1, true),
  ('Shop Women-Owned Businesses', 'Support Female Entrepreneurs', 'Browse thousands of listings from verified women-owned businesses', '/images/slide2.jpg', 'home', 2, true),
  ('Join Our Community', 'Network & Grow Together', 'Connect with like-minded women entrepreneurs and grow your business', '/images/slide3.jpg', 'home', 3, true)
ON CONFLICT DO NOTHING;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_slides_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER update_slides_updated_at_trigger
  BEFORE UPDATE ON public.slides
  FOR EACH ROW
  EXECUTE FUNCTION update_slides_updated_at();

-- Add comments for documentation
COMMENT ON TABLE public.slides IS 'Slides for homepage carousel and promotional banners';
COMMENT ON COLUMN public.slides.type IS 'Type of slide: home, category, promotion';
COMMENT ON COLUMN public.slides.position IS 'Text position: left, center, right';
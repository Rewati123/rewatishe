-- ===================================
-- UPDATED CART SYSTEM WITH DISCOUNT STORAGE
-- ===================================

-- Cart status enum
CREATE TYPE public.cart_status_enum AS ENUM ('active', 'abandoned', 'converted', 'expired');

-- ===================================
-- MAIN CARTS TABLE
-- ===================================
CREATE TABLE public.carts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Cart identification
  session_id TEXT, -- For guest users
  
  -- Cart status and metadata
  status cart_status_enum DEFAULT 'active' NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR' NOT NULL,
  
  -- Pricing summary (cached for performance)
  items_subtotal NUMERIC(12,2) DEFAULT 0 NOT NULL,
  discount_amount NUMERIC(12,2) DEFAULT 0 NOT NULL,
  total_amount NUMERIC(12,2) DEFAULT 0 NOT NULL,
  
  -- Applied discount information
  applied_discount_id UUID REFERENCES public.discount_profiles(id),
  applied_discount_type VARCHAR(20),
  applied_discount_value NUMERIC(10,2) DEFAULT 0,
  applied_discount_name TEXT,
  
  -- Cart metadata
  cart_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Expiry and activity tracking
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '30 days') NOT NULL,
  last_activity_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_currency CHECK (length(currency) = 3),
  CONSTRAINT valid_cart_owner CHECK (
    (user_id IS NOT NULL AND session_id IS NULL) OR 
    (user_id IS NULL AND session_id IS NOT NULL)
  )
);

-- ===================================
-- CART ITEMS TABLE
-- ===================================
CREATE TABLE public.cart_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cart_id UUID REFERENCES public.carts(id) ON DELETE CASCADE NOT NULL,
  
  -- Product reference
  listing_id UUID REFERENCES public.listings(id) NOT NULL,
  variant_id UUID REFERENCES public.listing_variations(id),
  
  -- Item details
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  
  -- Pricing (snapshot at time of adding to cart)
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  total_price NUMERIC(12,2) GENERATED ALWAYS AS (unit_price * quantity) STORED,
  
  -- Product details snapshot
  title TEXT NOT NULL,
  image_url TEXT,
  shop_name TEXT NOT NULL,
  shop_id UUID REFERENCES public.shops(id) NOT NULL,
  
  -- Variation details snapshot
  variant_name TEXT,
  variant_value TEXT,
  variant_sku TEXT,
  
  -- Item metadata (can store item-specific discount info if needed)
  item_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_image_url CHECK (image_url IS NULL OR image_url ~* '^https?://'),
  CONSTRAINT unique_cart_listing_variant UNIQUE (cart_id, listing_id, variant_id)
);

-- ===================================
-- CART DISCOUNTS TABLE (For storing applied discounts)
-- ===================================
CREATE TABLE public.cart_discounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cart_id UUID REFERENCES public.carts(id) ON DELETE CASCADE NOT NULL,
  discount_profile_id UUID REFERENCES public.discount_profiles(id) NOT NULL,
  
  -- Discount details snapshot
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed', 'bogo', 'free_shipping')),
  discount_value NUMERIC(10,2) NOT NULL,
  discount_name TEXT NOT NULL,
  applies_to VARCHAR(20) NOT NULL CHECK (applies_to IN ('order', 'item', 'shipping', 'category')),
  
  -- Calculated discount amounts
  calculated_discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  
  -- Discount application scope (for item/category specific discounts)
  applied_to_listing_id UUID REFERENCES public.listings(id),
  applied_to_category TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_discount_per_cart UNIQUE (cart_id, discount_profile_id)
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- Carts table indexes
CREATE INDEX idx_carts_user_id ON public.carts(user_id);
CREATE INDEX idx_carts_session_id ON public.carts(session_id);
CREATE INDEX idx_carts_status ON public.carts(status);
CREATE INDEX idx_carts_expires_at ON public.carts(expires_at);
CREATE INDEX idx_carts_last_activity ON public.carts(last_activity_at);
CREATE INDEX idx_carts_applied_discount ON public.carts(applied_discount_id);

-- Cart items table indexes
CREATE INDEX idx_cart_items_cart_id ON public.cart_items(cart_id);
CREATE INDEX idx_cart_items_listing_id ON public.cart_items(listing_id);
CREATE INDEX idx_cart_items_variant_id ON public.cart_items(variant_id);
CREATE INDEX idx_cart_items_shop_id ON public.cart_items(shop_id);

-- Cart discounts table indexes
CREATE INDEX idx_cart_discounts_cart_id ON public.cart_discounts(cart_id);
CREATE INDEX idx_cart_discounts_profile_id ON public.cart_discounts(discount_profile_id);

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_discounts ENABLE ROW LEVEL SECURITY;

-- Cart Policies
CREATE POLICY "Users can manage own carts" ON public.carts
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Guests can manage session carts" ON public.carts
  FOR ALL USING (session_id IS NOT NULL AND user_id IS NULL);

-- Cart Items Policies
CREATE POLICY "Users can manage own cart items" ON public.cart_items
  FOR ALL USING (
    cart_id IN (SELECT id FROM public.carts WHERE user_id = auth.uid())
  );

CREATE POLICY "Guests can manage session cart items" ON public.cart_items
  FOR ALL USING (
    cart_id IN (SELECT id FROM public.carts WHERE session_id IS NOT NULL AND user_id IS NULL)
  );

-- Cart Discounts Policies
CREATE POLICY "Users can manage own cart discounts" ON public.cart_discounts
  FOR ALL USING (
    cart_id IN (SELECT id FROM public.carts WHERE user_id = auth.uid())
  );

CREATE POLICY "Guests can manage session cart discounts" ON public.cart_discounts
  FOR ALL USING (
    cart_id IN (SELECT id FROM public.carts WHERE session_id IS NOT NULL AND user_id IS NULL)
  );

-- ===================================
-- TRIGGERS
-- ===================================

CREATE TRIGGER handle_carts_updated_at
  BEFORE UPDATE ON public.carts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_cart_items_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_cart_discounts_updated_at
  BEFORE UPDATE ON public.cart_discounts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ===================================
-- UPDATED CART FUNCTIONS WITH DISCOUNT SUPPORT
-- ===================================

-- Function to get or create cart
CREATE OR REPLACE FUNCTION public.get_or_create_cart(
  p_user_id UUID DEFAULT NULL,
  p_session_id TEXT DEFAULT NULL
)
RETURNS public.carts AS $$
DECLARE
  v_cart public.carts;
BEGIN
  -- Validate input
  IF p_user_id IS NULL AND p_session_id IS NULL THEN
    RAISE EXCEPTION 'Either user_id or session_id must be provided';
  END IF;

  -- Try to find existing active cart
  IF p_user_id IS NOT NULL THEN
    SELECT * INTO v_cart 
    FROM public.carts 
    WHERE user_id = p_user_id AND status = 'active'
    ORDER BY created_at DESC 
    LIMIT 1;
  ELSE
    SELECT * INTO v_cart 
    FROM public.carts 
    WHERE session_id = p_session_id AND status = 'active'
    ORDER BY created_at DESC 
    LIMIT 1;
  END IF;

  -- Create new cart if not found
  IF v_cart.id IS NULL THEN
    INSERT INTO public.carts (user_id, session_id)
    VALUES (p_user_id, p_session_id)
    RETURNING * INTO v_cart;
  END IF;

  -- Update last activity
  UPDATE public.carts 
  SET last_activity_at = now() 
  WHERE id = v_cart.id;

  RETURN v_cart;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add item to cart
CREATE OR REPLACE FUNCTION public.add_to_cart(
  p_cart_id UUID,
  p_listing_id UUID,
  p_variant_id UUID DEFAULT NULL,
  p_quantity INTEGER DEFAULT 1
)
RETURNS public.cart_items AS $$
DECLARE
  v_listing_record RECORD;
  v_shop_record RECORD;
  v_variant public.listing_variations;
  v_cart_item public.cart_items;
  v_unit_price NUMERIC(12,2);
  v_variant_name TEXT;
  v_variant_value TEXT;
  v_variant_sku TEXT;
  v_image_url TEXT;
BEGIN
  -- Get listing and shop details using a single record
  SELECT l.*, s.shop_name, s.id as shop_id
  INTO v_listing_record
  FROM public.listings l
  JOIN public.shops s ON l.shop_id = s.id
  WHERE l.id = p_listing_id 
    AND l.is_active = true 
    AND l.listing_status = 'active'
    AND s.verified = true 
    AND s.is_active = true;
  
  IF v_listing_record.id IS NULL THEN
    RAISE EXCEPTION 'Listing not found or not available';
  END IF;

  -- Get variant details if provided
  IF p_variant_id IS NOT NULL THEN
    SELECT * INTO v_variant
    FROM public.listing_variations 
    WHERE id = p_variant_id 
      AND listing_id = p_listing_id 
      AND is_available = true;
    
    IF v_variant.id IS NULL THEN
      RAISE EXCEPTION 'Variant not found or not available';
    END IF;
    
    v_unit_price := v_listing_record.price + v_variant.price_adjustment;
    v_variant_name := v_variant.variation_name;
    v_variant_value := v_variant.variation_value;
    v_variant_sku := v_variant.sku;
  ELSE
    v_unit_price := v_listing_record.price;
    v_variant_name := NULL;
    v_variant_value := NULL;
    v_variant_sku := v_listing_record.sku;
  END IF;

  -- Get primary image URL
  SELECT image_url INTO v_image_url
  FROM public.listing_images 
  WHERE listing_id = p_listing_id AND is_primary = true 
  LIMIT 1;

  -- Insert or update cart item
  INSERT INTO public.cart_items (
    cart_id, listing_id, variant_id, quantity,
    unit_price, title, image_url, shop_name, shop_id,
    variant_name, variant_value, variant_sku
  )
  VALUES (
    p_cart_id, p_listing_id, p_variant_id, p_quantity,
    v_unit_price, v_listing_record.title, 
    v_image_url,
    v_listing_record.shop_name, v_listing_record.shop_id,
    v_variant_name, v_variant_value, v_variant_sku
  )
  ON CONFLICT (cart_id, listing_id, variant_id) 
  DO UPDATE SET 
    quantity = public.cart_items.quantity + p_quantity,
    updated_at = now()
  RETURNING * INTO v_cart_item;

  -- Update cart totals
  PERFORM public.update_cart_totals(p_cart_id);

  RETURN v_cart_item;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to apply discount to cart
CREATE OR REPLACE FUNCTION public.apply_discount_to_cart(
  p_cart_id UUID,
  p_discount_profile_id UUID,
  p_discount_amount NUMERIC(12,2) DEFAULT NULL -- Frontend calculated amount
)
RETURNS public.carts AS $$
DECLARE
  v_discount_profile public.discount_profiles;
  v_cart_record RECORD;
  v_calculated_amount NUMERIC(12,2);
  v_updated_cart public.carts;
BEGIN
  -- Get discount profile details
  SELECT * INTO v_discount_profile
  FROM public.discount_profiles 
  WHERE id = p_discount_profile_id AND is_active = true;
  
  IF v_discount_profile.id IS NULL THEN
    RAISE EXCEPTION 'Discount profile not found or not active';
  END IF;

  -- Get cart details
  SELECT * INTO v_cart_record FROM public.carts WHERE id = p_cart_id;
  IF v_cart_record.id IS NULL THEN
    RAISE EXCEPTION 'Cart not found';
  END IF;

  -- Use provided discount amount or calculate based on type
  IF p_discount_amount IS NOT NULL THEN
    v_calculated_amount := p_discount_amount;
  ELSE
    -- Basic calculation (frontend should handle complex logic)
    IF v_discount_profile.discount_type = 'percentage' THEN
      v_calculated_amount := (v_cart_record.items_subtotal * v_discount_profile.discount_value / 100);
      -- Apply max discount cap if exists
      IF v_discount_profile.max_discount_amount IS NOT NULL AND 
         v_calculated_amount > v_discount_profile.max_discount_amount THEN
        v_calculated_amount := v_discount_profile.max_discount_amount;
      END IF;
    ELSE
      v_calculated_amount := v_discount_profile.discount_value;
    END IF;
  END IF;

  -- Store discount application
  INSERT INTO public.cart_discounts (
    cart_id, discount_profile_id,
    discount_type, discount_value, discount_name, applies_to,
    calculated_discount_amount
  )
  VALUES (
    p_cart_id, p_discount_profile_id,
    v_discount_profile.discount_type, v_discount_profile.discount_value, 
    v_discount_profile.discount_name, v_discount_profile.applies_to,
    v_calculated_amount
  )
  ON CONFLICT (cart_id, discount_profile_id) 
  DO UPDATE SET 
    calculated_discount_amount = v_calculated_amount,
    updated_at = now();

  -- Update cart with discount information
  UPDATE public.carts 
  SET 
    applied_discount_id = p_discount_profile_id,
    applied_discount_type = v_discount_profile.discount_type,
    applied_discount_value = v_discount_profile.discount_value,
    applied_discount_name = v_discount_profile.discount_name,
    discount_amount = v_calculated_amount,
    updated_at = now()
  WHERE id = p_cart_id
  RETURNING * INTO v_updated_cart;

  -- Update cart totals
  PERFORM public.update_cart_totals(p_cart_id);

  RETURN v_updated_cart;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to remove discount from cart
-- Function to remove discount from cart
CREATE OR REPLACE FUNCTION public.remove_discount_from_cart(
  p_cart_id UUID
)
RETURNS public.carts AS $$
DECLARE
  v_updated_cart public.carts;
BEGIN
  -- Remove discount applications
  DELETE FROM public.cart_discounts 
  WHERE cart_id = p_cart_id;

  -- Update cart to remove discount
  UPDATE public.carts 
  SET 
    applied_discount_id = NULL,
    applied_discount_type = NULL,
    applied_discount_value = 0,
    applied_discount_name = NULL,
    discount_amount = 0,
    updated_at = now()
  WHERE id = p_cart_id
  RETURNING * INTO v_updated_cart;

  -- Update cart totals
  PERFORM public.update_cart_totals(p_cart_id);

  RETURN v_updated_cart;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update cart totals (with discount support)
CREATE OR REPLACE FUNCTION public.update_cart_totals(p_cart_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.carts 
  SET 
    items_subtotal = (
      SELECT COALESCE(SUM(total_price), 0)
      FROM public.cart_items 
      WHERE cart_id = p_cart_id
    ),
    total_amount = (
      SELECT COALESCE(SUM(total_price), 0) 
      FROM public.cart_items 
      WHERE cart_id = p_cart_id
    ) - COALESCE(discount_amount, 0),
    updated_at = now()
  WHERE id = p_cart_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to merge guest cart with user cart
CREATE OR REPLACE FUNCTION public.merge_carts(
  p_session_id TEXT,
  p_user_id UUID
)
RETURNS public.carts AS $$
DECLARE
  v_guest_cart public.carts;
  v_user_cart public.carts;
BEGIN
  -- Get guest cart
  SELECT * INTO v_guest_cart
  FROM public.carts
  WHERE session_id = p_session_id AND status = 'active';
  
  -- Get or create user cart
  SELECT * INTO v_user_cart
  FROM public.get_or_create_cart(p_user_id, NULL);
  
  -- If no guest cart, return user cart
  IF v_guest_cart.id IS NULL THEN
    RETURN v_user_cart;
  END IF;
  
  -- Transfer cart items from guest cart to user cart
  UPDATE public.cart_items 
  SET cart_id = v_user_cart.id
  WHERE cart_id = v_guest_cart.id;
  
  -- Transfer discounts from guest cart to user cart
  UPDATE public.cart_discounts 
  SET cart_id = v_user_cart.id
  WHERE cart_id = v_guest_cart.id;
  
  -- Mark guest cart as converted
  UPDATE public.carts 
  SET status = 'converted', converted_at = now()
  WHERE id = v_guest_cart.id;
  
  -- Update user cart totals
  PERFORM public.update_cart_totals(v_user_cart.id);
  
  -- Return updated user cart
  SELECT * INTO v_user_cart FROM public.carts WHERE id = v_user_cart.id;
  RETURN v_user_cart;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

GRANT ALL ON public.carts TO authenticated;
GRANT ALL ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_discounts TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_or_create_cart TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_to_cart TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_discount_to_cart TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_discount_from_cart TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_cart_totals TO authenticated;
GRANT EXECUTE ON FUNCTION public.merge_carts TO authenticated;

GRANT USAGE ON TYPE public.cart_status_enum TO authenticated;
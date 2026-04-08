-- Create functions for AI ranking dashboard

-- Function to get category interaction statistics
CREATE OR REPLACE FUNCTION public.get_category_interaction_stats(limit_count INTEGER DEFAULT 10)
RETURNS TABLE (
  category TEXT,
  interaction_count BIGINT,
  unique_users BIGINT,
  avg_rating NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.category,
    COUNT(ui.id) as interaction_count,
    COUNT(DISTINCT ui.user_id) as unique_users,
    COALESCE(AVG(pr.rating), 0) as avg_rating
  FROM public.user_interactions ui
  JOIN public.listings l ON ui.listing_id = l.id
  LEFT JOIN public.product_ratings pr ON l.id = pr.listing_id
  WHERE ui.created_at > NOW() - INTERVAL '30 days'
    AND l.category IS NOT NULL
  GROUP BY l.category
  ORDER BY interaction_count DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function to update product analytics (for interaction tracker)
CREATE OR REPLACE FUNCTION public.update_product_analytics(
  p_listing_id UUID,
  p_updates JSONB
)
RETURNS VOID AS $$
DECLARE
  analytics_exists BOOLEAN;
BEGIN
  -- Check if analytics record exists
  SELECT EXISTS(
    SELECT 1 FROM public.product_analytics 
    WHERE listing_id = p_listing_id
  ) INTO analytics_exists;
  
  -- Insert if doesn't exist
  IF NOT analytics_exists THEN
    INSERT INTO public.product_analytics (listing_id)
    VALUES (p_listing_id);
  END IF;
  
  -- Update based on interaction type
  IF p_updates ? 'total_views' THEN
    UPDATE public.product_analytics 
    SET 
      total_views = total_views + 1,
      unique_views = unique_views + 1,
      last_viewed_at = NOW(),
      updated_at = NOW()
    WHERE listing_id = p_listing_id;
  END IF;
  
  IF p_updates ? 'total_clicks' THEN
    UPDATE public.product_analytics 
    SET 
      total_clicks = total_clicks + 1,
      updated_at = NOW()
    WHERE listing_id = p_listing_id;
  END IF;
  
  IF p_updates ? 'cart_additions' THEN
    UPDATE public.product_analytics 
    SET 
      cart_additions = cart_additions + 1,
      updated_at = NOW()
    WHERE listing_id = p_listing_id;
  END IF;
  
  IF p_updates ? 'purchases' THEN
    UPDATE public.product_analytics 
    SET 
      purchases = purchases + 1,
      last_purchased_at = NOW(),
      updated_at = NOW()
    WHERE listing_id = p_listing_id;
  END IF;
  
  -- Recalculate scores
  UPDATE public.product_analytics 
  SET 
    popularity_score = public.calculate_popularity_score(p_listing_id),
    engagement_score = CASE 
      WHEN total_views > 0 THEN 
        ((total_clicks::NUMERIC / total_views) * 30) + 
        ((cart_additions::NUMERIC / GREATEST(total_views, 1)) * 50) +
        ((purchases::NUMERIC / GREATEST(total_views, 1)) * 100)
      ELSE 0 
    END
  WHERE listing_id = p_listing_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get user location-based product recommendations
CREATE OR REPLACE FUNCTION public.get_location_based_products(
  user_lat NUMERIC DEFAULT NULL,
  user_lng NUMERIC DEFAULT NULL,
  user_country TEXT DEFAULT 'IN',
  user_state TEXT DEFAULT NULL,
  user_city TEXT DEFAULT NULL,
  limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
  listing_id UUID,
  title TEXT,
  price NUMERIC,
  category TEXT,
  shop_name TEXT,
  shop_country TEXT,
  shop_state TEXT,
  shop_city TEXT,
  distance_score INTEGER,
  popularity_score NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.id as listing_id,
    l.title,
    l.price,
    l.category,
    s.shop_name,
    a.country as shop_country,
    a.state as shop_state,
    a.city as shop_city,
    CASE 
      WHEN a.city = user_city THEN 50
      WHEN a.state = user_state THEN 30
      WHEN a.country = user_country THEN 10
      ELSE 0
    END as distance_score,
    COALESCE(pa.popularity_score, 0) as popularity_score
  FROM public.listings l
  JOIN public.shops s ON l.shop_id = s.id
  LEFT JOIN public.addresses a ON s.shop_address_id = a.id
  LEFT JOIN public.product_analytics pa ON l.id = pa.listing_id
  WHERE l.is_active = true 
    AND l.listing_status = 'active'
    AND s.is_active = true
  ORDER BY 
    distance_score DESC,
    popularity_score DESC,
    l.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get user personalized recommendations
CREATE OR REPLACE FUNCTION public.get_personalized_recommendations(
  p_user_id UUID,
  limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
  listing_id UUID,
  title TEXT,
  price NUMERIC,
  category TEXT,
  shop_name TEXT,
  recommendation_score NUMERIC,
  reason TEXT
) AS $$
DECLARE
  user_prefs RECORD;
BEGIN
  -- Get user preferences
  SELECT * INTO user_prefs
  FROM public.user_preferences
  WHERE user_id = p_user_id;
  
  RETURN QUERY
  SELECT 
    l.id as listing_id,
    l.title,
    l.price,
    l.category,
    s.shop_name,
    (
      -- Category preference score
      CASE 
        WHEN user_prefs.preferred_categories @> jsonb_build_array(jsonb_build_object('category', l.category))
        THEN 40
        ELSE 0
      END +
      -- Price range score
      CASE 
        WHEN l.price BETWEEN COALESCE(user_prefs.price_range_min, 0) 
                         AND COALESCE(user_prefs.price_range_max, 999999)
        THEN 30
        ELSE 0
      END +
      -- Popularity score
      COALESCE(pa.popularity_score, 0) * 0.3
    ) as recommendation_score,
    CASE 
      WHEN user_prefs.preferred_categories @> jsonb_build_array(jsonb_build_object('category', l.category))
      THEN 'Based on your category preferences'
      WHEN l.price BETWEEN COALESCE(user_prefs.price_range_min, 0) 
                       AND COALESCE(user_prefs.price_range_max, 999999)
      THEN 'Within your price range'
      ELSE 'Popular in your area'
    END as reason
  FROM public.listings l
  JOIN public.shops s ON l.shop_id = s.id
  LEFT JOIN public.product_analytics pa ON l.id = pa.listing_id
  WHERE l.is_active = true 
    AND l.listing_status = 'active'
    AND s.is_active = true
    -- Exclude products user has already interacted with recently
    AND l.id NOT IN (
      SELECT ui.listing_id 
      FROM public.user_interactions ui 
      WHERE ui.user_id = p_user_id 
        AND ui.created_at > NOW() - INTERVAL '7 days'
        AND ui.interaction_type IN ('purchase', 'view')
    )
  ORDER BY recommendation_score DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Function to update user preferences automatically
CREATE OR REPLACE FUNCTION public.auto_update_user_preferences()
RETURNS TRIGGER AS $$
BEGIN
  -- Update user preferences based on new interaction
  IF NEW.interaction_type IN ('purchase', 'add_to_cart', 'view') THEN
    PERFORM public.update_user_preferences_from_interactions(NEW.user_id);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update user preferences on interactions
CREATE TRIGGER auto_update_preferences_trigger
  AFTER INSERT ON public.user_interactions
  FOR EACH ROW
  WHEN (NEW.user_id IS NOT NULL)
  EXECUTE FUNCTION public.auto_update_user_preferences();

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.get_category_interaction_stats TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.update_product_analytics TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_location_based_products TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_personalized_recommendations TO authenticated;
GRANT EXECUTE ON FUNCTION public.auto_update_user_preferences TO authenticated;
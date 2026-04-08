-- Migration: 037_fix_shop_reviews_rpc_functions.sql
-- Description: Fix shop review RPC functions to prevent structure mismatch errors
-- Dependencies: 035_create_shop_reviews_table.sql

-- Drop all existing problematic functions
DROP FUNCTION IF EXISTS public.get_shop_owner_reviews_safe(integer, integer, uuid, text);
DROP FUNCTION IF EXISTS public.get_shop_owner_reviews_basic(integer, integer, uuid, text);
DROP FUNCTION IF EXISTS public.get_shop_owner_reviews_with_details(integer, integer, uuid, text);
DROP FUNCTION IF EXISTS public.get_shop_reviews_filtered(uuid, integer, integer, text, integer, integer);

-- Create a simple and reliable function that returns JSONB
CREATE OR REPLACE FUNCTION public.get_shop_owner_reviews_simple(
  p_limit integer DEFAULT 10,
  p_page integer DEFAULT 1,
  p_shop_id uuid DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_owner_id uuid;
  v_status_enum review_status_enum;
  v_reviews JSONB;
  v_total_count integer;
  v_result JSONB;
  v_offset integer;
BEGIN
  -- Get the current authenticated user's UUID
  v_owner_id := auth.uid();
  
  -- Check if user is authenticated
  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Calculate offset
  v_offset := GREATEST((GREATEST(p_page, 1) - 1) * GREATEST(p_limit, 1), 0);
  
  -- Validate and cast the status parameter if provided
  IF p_status IS NOT NULL AND p_status != '' THEN
    BEGIN
      v_status_enum := p_status::review_status_enum;
    EXCEPTION WHEN OTHERS THEN
      -- If invalid status, return empty result
      RETURN jsonb_build_object(
        'success', false,
        'error', format('Invalid review status: %s. Valid values are: pending, approved, rejected, flagged, hidden', p_status),
        'reviews', '[]'::jsonb,
        'pagination', jsonb_build_object(
          'page', p_page,
          'limit', p_limit,
          'total', 0,
          'hasMore', false
        )
      );
    END;
  END IF;

  -- Get total count for pagination
  SELECT COUNT(*)
  INTO v_total_count
  FROM public.shop_reviews r
  JOIN public.shops s ON r.shop_id = s.id
  WHERE s.user_id = v_owner_id
    AND (p_shop_id IS NULL OR r.shop_id = p_shop_id)
    AND (p_status IS NULL OR p_status = '' OR r.review_status = v_status_enum);

  -- Get reviews with details
  SELECT jsonb_agg(
    jsonb_build_object(
      'review_id', r.id,
      'shop_id', s.id,
      'shop_name', s.shop_name,
      'reviewer_id', r.reviewer_id,
      'reviewer_name', COALESCE(p.full_name, p.username, 'Anonymous'),
      'reviewer_avatar', p.avatar_url,
      'rating', r.rating,
      'title', r.title,
      'review_text', r.review_text,
      'product_quality_rating', r.product_quality_rating,
      'customer_service_rating', r.customer_service_rating,
      'shipping_speed_rating', r.shipping_speed_rating,
      'value_for_money_rating', r.value_for_money_rating,
      'is_verified_purchase', r.is_verified_purchase,
      'review_status', r.review_status::text,
      'helpful_count', r.helpful_count,
      'not_helpful_count', r.not_helpful_count,
      'review_images', r.review_images,
      'review_metadata', r.review_metadata,
      'order_id', r.order_id,
      'created_at', r.created_at,
      'updated_at', r.updated_at
    )
  )
  INTO v_reviews
  FROM public.shop_reviews r
  JOIN public.shops s ON r.shop_id = s.id
  LEFT JOIN public.profiles p ON r.reviewer_id = p.id
  WHERE s.user_id = v_owner_id
    AND (p_shop_id IS NULL OR r.shop_id = p_shop_id)
    AND (p_status IS NULL OR p_status = '' OR r.review_status = v_status_enum)
  ORDER BY r.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET v_offset;

  -- Build result with pagination info
  v_result := jsonb_build_object(
    'success', true,
    'reviews', COALESCE(v_reviews, '[]'::jsonb),
    'pagination', jsonb_build_object(
      'page', p_page,
      'limit', p_limit,
      'total', v_total_count,
      'hasMore', (p_page * p_limit) < v_total_count
    )
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a simplified function for public shop reviews
CREATE OR REPLACE FUNCTION public.get_shop_reviews_public(
  p_shop_id uuid,
  p_limit integer DEFAULT 10,
  p_page integer DEFAULT 1,
  p_min_rating integer DEFAULT NULL,
  p_max_rating integer DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_reviews JSONB;
  v_total_count integer;
  v_result JSONB;
  v_offset integer;
BEGIN
  -- Calculate offset
  v_offset := GREATEST((GREATEST(p_page, 1) - 1) * GREATEST(p_limit, 1), 0);

  -- Validate shop_id
  IF p_shop_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Shop ID is required',
      'reviews', '[]'::jsonb,
      'pagination', jsonb_build_object(
        'page', p_page,
        'limit', p_limit,
        'total', 0,
        'hasMore', false
      )
    );
  END IF;

  -- Get total count for pagination
  SELECT COUNT(*)
  INTO v_total_count
  FROM public.shop_reviews r
  WHERE r.shop_id = p_shop_id
    AND r.review_status = 'approved'
    AND (p_min_rating IS NULL OR r.rating >= p_min_rating)
    AND (p_max_rating IS NULL OR r.rating <= p_max_rating);

  -- Get reviews with details
  SELECT jsonb_agg(
    jsonb_build_object(
      'review_id', r.id,
      'shop_id', r.shop_id,
      'reviewer_id', r.reviewer_id,
      'reviewer_name', COALESCE(p.full_name, p.username, 'Anonymous'),
      'reviewer_avatar', p.avatar_url,
      'rating', r.rating,
      'title', r.title,
      'review_text', r.review_text,
      'product_quality_rating', r.product_quality_rating,
      'customer_service_rating', r.customer_service_rating,
      'shipping_speed_rating', r.shipping_speed_rating,
      'value_for_money_rating', r.value_for_money_rating,
      'is_verified_purchase', r.is_verified_purchase,
      'review_status', r.review_status::text,
      'helpful_count', r.helpful_count,
      'not_helpful_count', r.not_helpful_count,
      'review_images', r.review_images,
      'created_at', r.created_at,
      'updated_at', r.updated_at,
      'has_response', (resp.id IS NOT NULL),
      'response_text', resp.response_text,
      'response_created_at', resp.created_at
    )
  )
  INTO v_reviews
  FROM public.shop_reviews r
  LEFT JOIN public.profiles p ON r.reviewer_id = p.id
  LEFT JOIN public.shop_review_responses resp ON r.id = resp.review_id AND resp.is_public = true
  WHERE r.shop_id = p_shop_id
    AND r.review_status = 'approved'
    AND (p_min_rating IS NULL OR r.rating >= p_min_rating)
    AND (p_max_rating IS NULL OR r.rating <= p_max_rating)
  ORDER BY r.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET v_offset;

  -- Build result with pagination info
  v_result := jsonb_build_object(
    'success', true,
    'reviews', COALESCE(v_reviews, '[]'::jsonb),
    'pagination', jsonb_build_object(
      'page', p_page,
      'limit', p_limit,
      'total', v_total_count,
      'hasMore', (p_page * p_limit) < v_total_count
    )
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get shop review statistics
CREATE OR REPLACE FUNCTION public.get_shop_review_stats(
  p_shop_id uuid
)
RETURNS JSONB AS $$
DECLARE
  v_stats JSONB;
  v_total_reviews integer;
  v_average_rating numeric;
  v_rating_distribution JSONB;
BEGIN
  -- Validate shop_id
  IF p_shop_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Shop ID is required'
    );
  END IF;

  -- Get total reviews count
  SELECT COUNT(*)
  INTO v_total_reviews
  FROM public.shop_reviews
  WHERE shop_id = p_shop_id AND review_status = 'approved';

  -- Get average rating
  SELECT COALESCE(AVG(rating), 0)
  INTO v_average_rating
  FROM public.shop_reviews
  WHERE shop_id = p_shop_id AND review_status = 'approved';

  -- Get rating distribution
  SELECT jsonb_build_object(
    '1', COUNT(*) FILTER (WHERE rating = 1),
    '2', COUNT(*) FILTER (WHERE rating = 2),
    '3', COUNT(*) FILTER (WHERE rating = 3),
    '4', COUNT(*) FILTER (WHERE rating = 4),
    '5', COUNT(*) FILTER (WHERE rating = 5)
  )
  INTO v_rating_distribution
  FROM public.shop_reviews
  WHERE shop_id = p_shop_id AND review_status = 'approved';

  -- Build result
  v_stats := jsonb_build_object(
    'success', true,
    'data', jsonb_build_object(
      'total_reviews', v_total_reviews,
      'average_rating', ROUND(v_average_rating, 1),
      'rating_distribution', v_rating_distribution
    )
  );

  RETURN v_stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions for all functions
GRANT EXECUTE ON FUNCTION public.get_shop_owner_reviews_simple(integer, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shop_reviews_public(uuid, integer, integer, integer, integer) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_shop_review_stats(uuid) TO authenticated, anon;

-- Add comments for documentation
COMMENT ON FUNCTION public.get_shop_owner_reviews_simple IS 'Get shop owner reviews with pagination - returns JSONB to avoid structure mismatch';
COMMENT ON FUNCTION public.get_shop_reviews_public IS 'Get public shop reviews with filtering and pagination - returns JSONB';
COMMENT ON FUNCTION public.get_shop_review_stats IS 'Get shop review statistics including total, average, and rating distribution';

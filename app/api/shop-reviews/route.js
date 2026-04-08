import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

/**
 * GET /api/shop-reviews
 * Get shop reviews with pagination and filtering
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get('shopId');
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const minRating = searchParams.get('minRating') ? parseInt(searchParams.get('minRating')) : null;
    const maxRating = searchParams.get('maxRating') ? parseInt(searchParams.get('maxRating')) : null;
    const status = searchParams.get('status') || 'approved';

    if (!shopId) {
      return NextResponse.json(
        { success: false, error: 'Shop ID is required' },
        { status: 400 }
      );
    }

    console.log('[API] Getting reviews for shop:', shopId, { page, limit, status });

    // Build query for approved reviews with related data
    let query = supabase
      .from('shop_reviews')
      .select(`
        *,
        profiles:reviewer_id(full_name, username, avatar_url),
        shop_review_responses(id, response_text, created_at, updated_at)
      `)
      .eq('shop_id', shopId)
      .eq('review_status', status);

    // Apply rating filters
    if (minRating !== null && minRating >= 1 && minRating <= 5) {
      query = query.gte('rating', minRating);
    }

    if (maxRating !== null && maxRating >= 1 && maxRating <= 5) {
      query = query.lte('rating', maxRating);
    }

    // Get total count for pagination
    const { count: totalCount } = await supabase
      .from('shop_reviews')
      .select('*', { count: 'exact', head: true })
      .eq('shop_id', shopId)
      .eq('review_status', status);

    // Apply pagination and ordering
    query = query
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    const { data, error } = await query;

    if (error) {
      console.error('[API] Query error:', error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    // Calculate pagination info
    const pagination = {
      page,
      limit,
      total: totalCount || 0,
      hasMore: (page * limit) < (totalCount || 0),
      totalPages: Math.ceil((totalCount || 0) / limit)
    };

    // Transform data to include response info
    const transformedReviews = (data || []).map(review => ({
      ...review,
      reviewer_name: review.profiles?.full_name || review.profiles?.username || 'Anonymous',
      reviewer_avatar: review.profiles?.avatar_url || null,
      has_response: (review.shop_review_responses || []).length > 0,
      response: (review.shop_review_responses || [])[0] || null
    }));

    console.log('[API] Successfully fetched reviews:', transformedReviews.length);

    return NextResponse.json({
      success: true,
      data: {
        reviews: transformedReviews,
        pagination
      },
      error: null
    });

  } catch (error) {
    console.error('[API] Unexpected error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

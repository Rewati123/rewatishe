import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';


/**
 * GET /api/shop-reviews/stats
 * Get shop review statistics
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const shopId = searchParams.get('shopId');

    if (!shopId) {
      return NextResponse.json(
        { success: false, error: 'Shop ID is required' },
        { status: 400 }
      );
    }

    console.log('[API] Getting review stats for shop:', shopId);

    // Get all approved reviews for the shop
    const { data: reviews, error } = await supabase
      .from('shop_reviews')
      .select('rating, review_status, is_verified_purchase')
      .eq('shop_id', shopId)
      .eq('review_status', 'approved');

    if (error) {
      console.error('[API] Query error:', error.message || error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    // Calculate statistics
    const totalReviews = reviews.length;
    const verifiedReviews = reviews.filter(r => r.is_verified_purchase).length;
    
    const averageRating = totalReviews > 0
      ? parseFloat((reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews).toFixed(1))
      : 0;

    const ratingDistribution = {
      1: reviews.filter(r => r.rating === 1).length,
      2: reviews.filter(r => r.rating === 2).length,
      3: reviews.filter(r => r.rating === 3).length,
      4: reviews.filter(r => r.rating === 4).length,
      5: reviews.filter(r => r.rating === 5).length,
    };

    // Calculate percentage distribution
    const ratingPercentages = {};
    Object.keys(ratingDistribution).forEach(rating => {
      ratingPercentages[rating] = totalReviews > 0 
        ? parseFloat(((ratingDistribution[rating] / totalReviews) * 100).toFixed(1))
        : 0;
    });

    const stats = {
      total_reviews: totalReviews,
      verified_reviews: verifiedReviews,
      average_rating: averageRating,
      rating_distribution: ratingDistribution,
      rating_percentages: ratingPercentages,
      verification_rate: totalReviews > 0 
        ? parseFloat(((verifiedReviews / totalReviews) * 100).toFixed(1))
        : 0
    };

    console.log('[API] Calculated stats:', stats);

    return NextResponse.json({
      success: true,
      data: stats,
      error: null
    });

  } catch (error) {
    console.error('[API] Unexpected error:', error.message || error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

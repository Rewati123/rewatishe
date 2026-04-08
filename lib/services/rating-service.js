import { supabase } from '@/lib/supabase';

export class RatingService {
  // Get ratings for a specific listing
  static async getListingRatings(listingId) {
    try {
      const { data, error } = await supabase
        .from('listing_reviews')
        .select(`
          id,
          rating,
          title,
          review_text,
          quality_rating,
          value_rating,
          shipping_rating,
          service_rating,
          is_verified_purchase,
          created_at,
          reviewer_id,
          profiles!reviewer_id (
            full_name,
            avatar_url
          )
        `)
        .eq('listing_id', listingId)
        .eq('review_status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching listing ratings:', error);
      return [];
    }
  }

  // Get ratings for a specific shop
  static async getShopRatings(shopId) {
    try {
      const { data, error } = await supabase
        .from('shop_reviews')
        .select(`
          id,
          rating,
          title,
          review_text,
          product_quality_rating,
          customer_service_rating,
          shipping_speed_rating,
          value_for_money_rating,
          is_verified_purchase,
          created_at,
          reviewer_id,
          profiles!reviewer_id (
            full_name,
            avatar_url
          )
        `)
        .eq('shop_id', shopId)
        .eq('review_status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching shop ratings:', error);
      return [];
    }
  }

  // Add a new listing review
  static async addListingReview(reviewData) {
    try {
      const { data, error } = await supabase
        .from('listing_reviews')
        .insert([{
          listing_id: reviewData.listingId,
          reviewer_id: reviewData.reviewerId,
          rating: reviewData.rating,
          title: reviewData.title,
          review_text: reviewData.reviewText,
          quality_rating: reviewData.qualityRating,
          value_rating: reviewData.valueRating,
          shipping_rating: reviewData.shippingRating,
          service_rating: reviewData.serviceRating,
          is_verified_purchase: reviewData.isVerifiedPurchase || false,
          review_status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding listing review:', error);
      throw error;
    }
  }

  // Add a new shop review
  static async addShopReview(reviewData) {
    try {
      const { data, error } = await supabase
        .from('shop_reviews')
        .insert([{
          shop_id: reviewData.shopId,
          reviewer_id: reviewData.reviewerId,
          rating: reviewData.rating,
          title: reviewData.title,
          review_text: reviewData.reviewText,
          product_quality_rating: reviewData.productQualityRating,
          customer_service_rating: reviewData.customerServiceRating,
          shipping_speed_rating: reviewData.shippingSpeedRating,
          value_for_money_rating: reviewData.valueForMoneyRating,
          is_verified_purchase: reviewData.isVerifiedPurchase || false,
          order_id: reviewData.orderId,
          review_status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding shop review:', error);
      throw error;
    }
  }

  // Get rating summary for a listing
  static async getListingRatingSummary(listingId) {
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('average_rating, total_reviews')
        .eq('id', listingId)
        .single();

      if (error) throw error;
      return {
        averageRating: data?.average_rating || 0,
        totalReviews: data?.total_reviews || 0
      };
    } catch (error) {
      console.error('Error fetching listing rating summary:', error);
      return { averageRating: 0, totalReviews: 0 };
    }
  }

  // Get rating summary for a shop
  static async getShopRatingSummary(shopId) {
    try {
      const { data, error } = await supabase
        .from('shops')
        .select('average_rating, total_reviews')
        .eq('id', shopId)
        .single();

      if (error) throw error;
      return {
        averageRating: data?.average_rating || 0,
        totalReviews: data?.total_reviews || 0
      };
    } catch (error) {
      console.error('Error fetching shop rating summary:', error);
      return { averageRating: 0, totalReviews: 0 };
    }
  }
}
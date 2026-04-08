import { supabase } from '@/lib/supabase';

export class RatingSyncService {
  // Update listing ratings from listing_reviews table
  static async updateListingRatings(listingId = null) {
    try {
      const query = `
        UPDATE listings 
        SET 
          average_rating = COALESCE((
            SELECT AVG(rating)::NUMERIC(3,2) 
            FROM listing_reviews 
            WHERE listing_id = listings.id 
            AND review_status = 'approved'
          ), 0),
          total_reviews = COALESCE((
            SELECT COUNT(*) 
            FROM listing_reviews 
            WHERE listing_id = listings.id 
            AND review_status = 'approved'
          ), 0)
        ${listingId ? 'WHERE id = $1' : ''}
      `;

      const { error } = listingId 
        ? await supabase.rpc('execute_sql', { query, params: [listingId] })
        : await supabase.rpc('execute_sql', { query });

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error updating listing ratings:', error);
      return { success: false, error };
    }
  }

  // Update shop ratings from listing_reviews table
  static async updateShopRatings(shopId = null) {
    try {
      const query = `
        UPDATE shops 
        SET 
          average_rating = COALESCE((
            SELECT AVG(lr.rating)::NUMERIC(3,2) 
            FROM listing_reviews lr
            JOIN listings l ON lr.listing_id = l.id
            WHERE l.shop_id = shops.id 
            AND lr.review_status = 'approved'
          ), 0),
          total_reviews = COALESCE((
            SELECT COUNT(*) 
            FROM listing_reviews lr
            JOIN listings l ON lr.listing_id = l.id
            WHERE l.shop_id = shops.id 
            AND lr.review_status = 'approved'
          ), 0)
        ${shopId ? 'WHERE id = $1' : ''}
      `;

      const { error } = shopId 
        ? await supabase.rpc('execute_sql', { query, params: [shopId] })
        : await supabase.rpc('execute_sql', { query });

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error updating shop ratings:', error);
      return { success: false, error };
    }
  }

  // Sync all ratings
  static async syncAllRatings() {
    try {
      await this.updateListingRatings();
      await this.updateShopRatings();
      return { success: true };
    } catch (error) {
      console.error('Error syncing all ratings:', error);
      return { success: false, error };
    }
  }
}
/**
 * Enhanced Shop Service
 * Handles shop details with ratings, reviews, and comprehensive shop data
 */

import { supabase } from "@/lib/supabase";

export const enhancedShopService = {
  /**
   * Get shop details with ratings and reviews
   * @param {string} shopId - Shop ID
   * @returns {Object} Shop details with aggregated data
   */
  async getShopWithDetails(shopId) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required");
      }

      // Fetch shop basic details
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select(
          `
          id,
          user_id,
          shop_name,
          shop_description,
          logo_url,
          website_url,
          shop_phone_number,
          shop_email,
          shop_categories,
          shop_hours,
          social_links,
          shop_currency,
          shop_metadata,
          is_active,
          verified,
          average_rating,
          total_reviews,
          created_at,
          updated_at
        `
        )
        .eq("id", shopId)
        .eq("is_active", true)
        .single();

      if (shopError) {
        console.error("Error fetching shop:", shopError);
        throw shopError;
      }

      if (!shop) {
        return { success: false, error: "Shop not found", data: null };
      }

      // Fetch shop reviews for recent reviews and rating distribution
      const { data: reviews, error: reviewsError } = await supabase
        .from("shop_reviews")
        .select(
          `
          id,
          rating,
          title,
          review_text,
          product_quality_rating,
          customer_service_rating,
          shipping_speed_rating,
          value_for_money_rating,
          is_verified_purchase,
          review_status,
          helpful_count,
          created_at,
          reviewer:profiles(id, username, full_name, avatar_url)
        `
        )
        .eq("shop_id", shopId)
        .eq("review_status", "approved")
        .order("created_at", { ascending: false })
        .limit(5);

      if (reviewsError) {
        console.warn("Error fetching reviews:", reviewsError);
      }

      // Calculate rating distribution and stats
      const { data: allReviews, error: allReviewsError } = await supabase
        .from("shop_reviews")
        .select("rating")
        .eq("shop_id", shopId)
        .eq("review_status", "approved");

      let ratingStats = {
        averageRating: shop.average_rating || 0,
        totalReviews: shop.total_reviews || 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };

      if (!allReviewsError && allReviews) {
        // Calculate rating distribution
        allReviews.forEach((review) => {
          if (review.rating >= 1 && review.rating <= 5) {
            ratingStats.ratingDistribution[review.rating]++;
          }
        });

        // Calculate average if not in shop data
        if (!shop.average_rating && allReviews.length > 0) {
          const totalRating = allReviews.reduce(
            (sum, review) => sum + review.rating,
            0
          );
          ratingStats.averageRating = totalRating / allReviews.length;
        }

        ratingStats.totalReviews = allReviews.length;
      }

      // Fetch recent listings count
      const { count: listingsCount } = await supabase
        .from("listings")
        .select("id", { count: "exact" })
        .eq("shop_id", shopId)
        .eq("is_active", true)
        .eq("listing_status", "active");

      // Fetch orders count for sales stats
      const { count: ordersCount } = await supabase
        .from("order_items")
        .select("id", { count: "exact" })
        .eq("vendor_id", shopId);

      return {
        success: true,
        data: {
          ...shop,
          recentReviews: reviews || [],
          ratingStats,
          stats: {
            activeListings: listingsCount || 0,
            totalOrders: ordersCount || 0,
          },
        },
        error: null,
      };
    } catch (error) {
      console.error("Enhanced shop service error:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  /**
   * Get multiple shops with basic details (for listings, cards, etc.)
   * @param {Array} shopIds - Array of shop IDs
   * @returns {Object} Map of shop details by shop ID
   */
  async getMultipleShopsDetails(shopIds) {
    try {
      if (!shopIds || shopIds.length === 0) {
        return { success: true, data: {}, error: null };
      }

      const { data: shops, error } = await supabase
        .from("shops")
        .select(
          `
          id,
          shop_name,
          logo_url,
          shop_currency,
          verified,
          average_rating,
          total_reviews,
          shop_categories
        `
        )
        .in("id", shopIds)
        .eq("is_active", true);

      if (error) {
        console.error("Error fetching multiple shops:", error);
        throw error;
      }

      // Convert to map for easy lookup
      const shopsMap = {};
      shops?.forEach((shop) => {
        shopsMap[shop.id] = shop;
      });

      return {
        success: true,
        data: shopsMap,
        error: null,
      };
    } catch (error) {
      console.error("Error in getMultipleShopsDetails:", error);
      return {
        success: false,
        error: error.message,
        data: {},
      };
    }
  },

  /**
   * Get shop details for a specific listing
   * @param {string} listingId - Listing ID
   * @returns {Object} Shop details for the listing
   */
  async getShopForListing(listingId) {
    try {
      if (!listingId) {
        throw new Error("Listing ID is required");
      }

      const { data: listing, error } = await supabase
        .from("listings")
        .select(
          `
          shop_id,
          shop:shops(
            id,
            shop_name,
            logo_url,
            shop_currency,
            verified,
            average_rating,
            total_reviews,
            shop_categories,
            social_links
          )
        `
        )
        .eq("id", listingId)
        .single();

      if (error) {
        console.error("Error fetching shop for listing:", error);
        throw error;
      }

      return {
        success: true,
        data: listing?.shop || null,
        error: null,
      };
    } catch (error) {
      console.error("Error in getShopForListing:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  /**
   * Search shops with filters
   * @param {Object} filters - Search filters
   * @returns {Object} Filtered shops list
   */
  async searchShops(filters = {}) {
    console.log("🔍 Enhanced shop search with filters:", filters);

    try {
      let query = supabase
        .from("shops")
        .select(
          `
          id,
          shop_name,
          shop_description,
          logo_url,
          shop_currency,
          shop_categories,
          verified,
          average_rating,
          total_reviews,
          created_at
        `
        )
        .eq("is_active", true);
      // Show all active shops, not just verified ones
      // .eq('verified', true)

      // Apply search term
      if (filters.searchTerm) {
        query = query.or(
          `shop_name.ilike.%${filters.searchTerm}%,shop_description.ilike.%${filters.searchTerm}%`
        );
      }

      // Apply category filter
      if (filters.category) {
        query = query.contains("shop_categories", [filters.category]);
      }

      // Apply rating filter
      if (filters.minRating) {
        query = query.gte("average_rating", filters.minRating);
      }

      // Apply sorting
      const sortBy = filters.sortBy || "created_at";
      const sortOrder = filters.sortOrder || "desc";
      query = query.order(sortBy, { ascending: sortOrder === "asc" });

      // Apply pagination
      if (filters.limit) {
        query = query.limit(filters.limit);
      }
      if (filters.offset) {
        query = query.range(
          filters.offset,
          filters.offset + (filters.limit || 20) - 1
        );
      }

      const { data: shops, error, count } = await query;

      if (error) {
        console.error("Error searching shops:", error);
        console.error("Error details:", {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
        });
        throw error;
      }

      console.log(`✅ Found ${shops?.length || 0} shops`);
      if (shops && shops.length > 0) {
        console.log("   Shop names:", shops.map((s) => s.shop_name).join(", "));
      }

      return {
        success: true,
        data: shops || [],
        count: count || 0,
        error: null,
      };
    } catch (error) {
      console.error("Error in searchShops:", error);
      return {
        success: false,
        error: error.message,
        data: [],
        count: 0,
      };
    }
  },

  /**
   * Get trending/featured shops
   * @param {number} limit - Number of shops to return
   * @returns {Object} Featured shops list
   */
  async getFeaturedShops(limit = 6) {
    console.log(`🎆 Getting featured shops (limit: ${limit})`);

    try {
      const { data: shops, error } = await supabase
        .from("shops")
        .select(
          `
          id,
          shop_name,
          shop_description,
          logo_url,
          shop_currency,
          shop_categories,
          verified,
          average_rating,
          total_reviews
        `
        )
        .eq("is_active", true)
        // Show all active shops, prioritize verified ones
        .order("verified", { ascending: false })
        .order("average_rating", { ascending: false })
        .order("total_reviews", { ascending: false })
        .limit(limit);

      if (error) {
        console.error("Error fetching featured shops:", error);
        console.error("Error details:", {
          message: error.message,
          code: error.code,
          details: error.details,
        });
        throw error;
      }

      console.log(`✅ Featured shops found: ${shops?.length || 0}`);
      return {
        success: true,
        data: shops || [],
        error: null,
      };
    } catch (error) {
      console.error("Error in getFeaturedShops:", error);
      return {
        success: false,
        error: error.message,
        data: [],
      };
    }
  },
};

export default enhancedShopService;

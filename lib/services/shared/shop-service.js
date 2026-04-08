/**
 * Shop Service
 * Handles shop CRUD operations
 */

import { supabase } from "@/lib/supabase";

export const shopService = {
  /**
   * Create a new shop
   * @param {string} userId - User ID from auth
   * @param {Object} shopData - Shop information
   * @returns {Object} Result with success/error status
   */
  async createShop(userId, shopData) {
    //console.log('🏪 ShopService.createShop - Creating shop for user:', userId)
    console.log("🏪 ShopService.createShop - Shop data:", shopData);

    try {
      // Validate required fields
      if (!userId) {
        throw new Error("User ID is required");
      }

      if (!shopData?.shop_name || shopData.shop_name.trim().length < 2) {
        throw new Error("Shop name must be at least 2 characters");
      }

      // Prepare shop data for insertion
      const insertData = {
        user_id: userId,
        shop_name: shopData.shop_name.trim(),
        shop_description: shopData.shop_description?.trim() || "",
        logo_url: shopData.logo_url || null,
        website_url: shopData.website_url || null,
        shop_phone_number: shopData.shop_phone_number || null,
        shop_email: shopData.shop_email || null,
        shop_address_id: shopData.shop_address_id || null,
        shop_categories: shopData.shop_categories || [],
        shop_hours: shopData.shop_hours || {},
        social_links: shopData.social_links || {},
        shop_currency: shopData.shop_currency || "INR",
        shop_metadata: shopData.shop_metadata || {},
        is_active: true,
        verified: false,
      };
      //console.log('🏪 ShopService.createShop - About to insert shop data:', insertData)

      // Insert shop into database
      const { data, error } = await supabase
        .from("shops")
        .insert([insertData])
        .select()
        .single();

      // console.log('🏪 ShopService.createShop - Database response:', { data, error })
      if (error) {
        // console.error('❌ Database error creating shop:', error)
        // console.error('❌ Database error details:', {
        //   message: error.message,
        //   code: error.code,
        //details: error.details,
        //hint: error.hint
        //})
        throw new Error(`Failed to create shop: ${error.message}`);
      }

      if (!data) {
        //console.error('❌ No data returned from database insert')
        throw new Error("No data returned from database");
      }

      //console.log('✅ Shop created successfully:', data.id)

      // Update user role to Vendor (V) after successful shop creation
      // console.log('🔄 ShopService.createShop - Updating user role to Vendor')
      const { error: roleUpdateError } = await supabase
        .from("profiles")
        .update({ role: "V" })
        .eq("id", userId);

      if (roleUpdateError) {
        console.error(
          "❌ Error updating user role to Vendor:",
          roleUpdateError
        );

        // Rollback: Delete the created shop since role update failed
        console.log(
          "🔄 ShopService.createShop - Rolling back shop creation due to role update failure"
        );
        const { error: deleteError } = await supabase
          .from("shops")
          .delete()
          .eq("id", data.id);

        if (deleteError) {
          console.error("❌ Failed to rollback shop creation:", deleteError);
        }

        throw new Error(
          `Failed to update user role to vendor: ${roleUpdateError.message}`
        );
      }

      //console.log('✅ User role updated to Vendor successfully')
      //console.log('✅ Shop data returned:', data)
      return {
        success: true,
        data: data,
        shop: data, // Add this for backwards compatibility
        message: "Shop created successfully and user role updated to vendor",
      };
    } catch (error) {
      console.error("❌ ShopService.createShop error:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  /**
   * Get current user's shop
   * @param {string} userId - Optional user ID, if not provided will get from auth
   * @returns {Object} Result with success/error status
   */
  async getMyShop(userId = null) {
    //console.log('🏪 ShopService.getMyShop - Getting current user shop')

    try {
      let user_id = userId;

      if (!user_id) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error("User not authenticated");
        }

        user_id = user.id;
      }

      const { data, error } = await supabase
        .from("shops")
        .select("*")
        .eq("user_id", user_id)
        .eq("is_active", true)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 is "no rows returned"
        console.error("❌ Database error getting shop:", error);
        throw new Error(`Failed to get shop: ${error.message}`);
      }

      //console.log('✅ Shop query completed:', { data, hasShop: !!data })
      return {
        success: true,
        data: data || null,
        error: null,
      };
    } catch (error) {
      console.error("❌ ShopService.getMyShop error:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  /**
   * Update shop
   * @param {string} shopId - Shop ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Result with success/error status
   */
  async updateShop(shopId, updateData) {
    //console.log('🏪 ShopService.updateShop - Updating shop:', shopId)

    try {
      const { data, error } = await supabase
        .from("shops")
        .update(updateData)
        .eq("id", shopId)
        .select()
        .single();

      if (error) {
        console.error("❌ Database error updating shop:", error);
        throw new Error(`Failed to update shop: ${error.message}`);
      }

      //console.log('✅ Shop updated successfully:', data.id)
      return {
        success: true,
        data: data,
        message: "Shop updated successfully",
      };
    } catch (error) {
      console.error("❌ ShopService.updateShop error:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  /**
   * Delete shop
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with success/error status
   */
  async deleteShop(shopId) {
    //console.log('🏪 ShopService.deleteShop - Deleting shop:', shopId)

    try {
      const { error } = await supabase
        .from("shops")
        .update({ is_active: false })
        .eq("id", shopId);

      if (error) {
        console.error("❌ Database error deleting shop:", error);
        throw new Error(`Failed to delete shop: ${error.message}`);
      }

      //console.log('✅ Shop deleted successfully:', shopId)
      return {
        success: true,
        message: "Shop deleted successfully",
      };
    } catch (error) {
      console.error("❌ ShopService.deleteShop error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  },

  /**
   * Get public shops
   * @param {Object} filters - Filter options
   * @returns {Object} Result with success/error status
   */
  async getPublicShops(filters = {}) {
    console.log(
      "🏪 ShopService.getPublicShops - Getting public shops with filters:",
      filters
    );

    try {
      let query = supabase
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
          is_active,
          verified,
          average_rating,
          total_reviews,
          created_at,
          updated_at
        `
        )
        .eq("is_active", true);
      // Remove verified requirement to show all active shops
      // .eq('verified', true)

      // Apply filters if provided
      if (filters.category) {
        query = query.contains("shop_categories", [filters.category]);
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) {
        console.error("❌ Database error getting public shops:", error);
        console.error("❌ Error details:", {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
        });
        throw new Error(`Failed to get shops: ${error.message}`);
      }

      console.log("✅ Public shops retrieved:", data?.length || 0);
      if (data) {
        console.log("   Shop names:", data.map((s) => s.shop_name).join(", "));
      }
      return {
        success: true,
        data: data || [],
        error: null,
      };
    } catch (error) {
      console.error("❌ ShopService.getPublicShops error:", error);
      return {
        success: false,
        error: error.message,
        data: [],
      };
    }
  },

  /**
   * Get shop by ID
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with success/error status
   */
  async getShopById(shopId) {
    console.log("🏪 ShopService.getShopById - Getting shop:", shopId);

    try {
      const { data, error } = await supabase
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

      if (error) {
        console.error("❌ Database error getting shop:", error);
        console.error("❌ Error details:", {
          message: error.message,
          code: error.code,
          details: error.details,
        });
        throw new Error(`Failed to get shop: ${error.message}`);
      }

      console.log("✅ Shop retrieved successfully:", data?.shop_name);
      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error("❌ ShopService.getShopById error:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  /**
   * Get shop with listings summary
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with success/error status and summary data
   */
  async getShopWithListingsSummary(shopId) {
    console.log(
      "🏪 ShopService.getShopWithListingsSummary - Getting shop with summary:",
      shopId
    );

    try {
      const { data, error } = await supabase
        .from("shop_listings_summary")
        .select("*")
        .eq("shop_id", shopId)
        .single();

      if (error) {
        console.error("❌ Database error getting shop summary:", error);
        throw new Error(`Failed to get shop summary: ${error.message}`);
      }

      console.log("✅ Shop summary retrieved successfully");
      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error("❌ ShopService.getShopWithListingsSummary error:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  /**
   * Get all shops with their listings summaries
   * @param {Object} filters - Optional filters
   * @returns {Object} Result with success/error status
   */
  async getShopsWithSummaries(filters = {}) {
    console.log(
      "🏪 ShopService.getShopsWithSummaries - Getting shops with summaries"
    );

    try {
      let query = supabase
        .from("shop_listings_summary")
        .select("*")
        .eq("is_active", true);

      // Apply filters
      if (filters.verified !== undefined) {
        query = query.eq("verified", filters.verified);
      }

      if (filters.minListings) {
        query = query.gte("total_active_listings", filters.minListings);
      }

      if (filters.hasFeatured) {
        query = query.gt("featured_count", 0);
      }

      // Order by total listings (most active shops first)
      query = query.order("total_active_listings", { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.error("❌ Database error getting shops with summaries:", error);
        throw new Error(`Failed to get shops summaries: ${error.message}`);
      }

      console.log("✅ Shops summaries retrieved:", data?.length || 0);
      return {
        success: true,
        data: data || [],
        error: null,
      };
    } catch (error) {
      console.error("❌ ShopService.getShopsWithSummaries error:", error);
      return {
        success: false,
        error: error.message,
        data: [],
      };
    }
  },
  /**
   * Get shop statistics using the summary view
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with success/error status
   */
  async getShopStats(shopId) {
    console.log("🏪 ShopService.getShopStats - Getting shop stats:", shopId);

    try {
      const { data, error } = await supabase
        .from("shop_listings_summary")
        .select("*")
        .eq("shop_id", shopId)
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("❌ Database error getting shop stats:", error);
        throw new Error(`Failed to get shop stats: ${error.message}`);
      }

      // Transform view data to stats format
      const stats = {
        totalListings: data?.total_active_listings || 0,
        physicalListings: data?.physical_count || 0,
        digitalListings: data?.digital_count || 0,
        serviceListings: data?.service_count || 0,
        featuredListings: data?.featured_count || 0,
        priceRange: {
          min: data?.min_price || 0,
          max: data?.max_price || 0,
          avg: data?.avg_price || 0,
        },
        latestListingDate: data?.latest_listing_date || null,
        isActive: data?.is_active || false,
        isVerified: data?.verified || false,
      };

      console.log("✅ Shop stats retrieved:", stats);
      return {
        success: true,
        data: stats,
        error: null,
      };
    } catch (error) {
      console.error("❌ ShopService.getShopStats error:", error);
      return {
        success: false,
        error: error.message,
        data: null,
      };
    }
  },

  // ==========================================
  // SHOP FOLLOW FUNCTIONS (using shop_follows table)
  // ==========================================

  /**
   * Follow a shop
   * @param {string} shopId - Shop ID to follow
   * @param {string} userId - User ID who is following
   * @returns {Object} Result with success/error status
   */
  async followShop(shopId, userId) {
    console.log("🏪 ShopService.followShop - Following shop:", {
      shopId,
      userId,
    });

    try {
      if (!shopId || !userId) {
        throw new Error("Shop ID and User ID are required");
      }

      // Get shop to verify it exists and get owner info
      const { data: shopData, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id, shop_name, logo_url, verified")
        .eq("id", shopId)
        .eq("is_active", true)
        .single();

      if (shopError || !shopData) {
        throw new Error("Shop not found");
      }

      // Prevent users from following their own shop
      if (shopData.user_id === userId) {
        return { success: false, error: "You cannot follow your own shop" };
      }

      // Check if already following
      const { data: existingFollow, error: checkError } = await supabase
        .from("shop_follows")
        .select("id, status")
        .eq("shop_id", shopId)
        .eq("user_id", userId)
        .maybeSingle();

      if (checkError) {
        console.error("Error checking existing follow:", checkError);
      }

      if (existingFollow) {
        // If exists but not active, reactivate it
        if (existingFollow.status !== "active") {
          const { data: updated, error: updateError } = await supabase
            .from("shop_follows")
            .update({ status: "active", updated_at: new Date().toISOString() })
            .eq("id", existingFollow.id)
            .select()
            .single();

          if (updateError) throw updateError;

          console.log("✅ Shop follow reactivated:", updated.id);
          return { success: true, data: updated, shop: shopData };
        }
        return { success: false, error: "Already following this shop" };
      }

      // Create new follow
      const { data: followData, error: followError } = await supabase
        .from("shop_follows")
        .insert({
          user_id: userId,
          shop_id: shopId,
          status: "active",
        })
        .select()
        .single();

      if (followError) {
        if (followError.code === "23505") {
          // Unique constraint violation
          return { success: false, error: "Already following this shop" };
        }
        throw followError;
      }

      console.log("✅ Shop followed successfully:", followData.id);

      // Create notification for shop owner
      try {
        const { data: followerProfile } = await supabase
          .from("profiles")
          .select("full_name, username, avatar_url")
          .eq("id", userId)
          .single();

        const followerName =
          followerProfile?.full_name || followerProfile?.username || "Someone";

        await supabase.rpc("create_notification", {
          p_user_id: shopData.user_id,
          p_actor_id: userId,
          p_type: "connection",
          p_title: "New Shop Follower",
          p_message: `${followerName} started following your shop "${shopData.shop_name}"`,
          p_data: {
            follower_id: userId,
            follower_name: followerName,
            follower_avatar: followerProfile?.avatar_url,
            shop_id: shopId,
            shop_name: shopData.shop_name,
            action_type: "shop_follow",
            action_url: `/shop/${shopId}`,
          },
        });
      } catch (notificationError) {
        console.warn(
          "Failed to create follow notification:",
          notificationError
        );
      }

      return { success: true, data: followData, shop: shopData };
    } catch (error) {
      console.error("❌ ShopService.followShop error:", error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Unfollow a shop
   * @param {string} shopId - Shop ID to unfollow
   * @param {string} userId - User ID who is unfollowing
   * @returns {Object} Result with success/error status
   */
  async unfollowShop(shopId, userId) {
    console.log("🏪 ShopService.unfollowShop - Unfollowing shop:", {
      shopId,
      userId,
    });

    try {
      if (!shopId || !userId) {
        throw new Error("Shop ID and User ID are required");
      }

      // Delete the follow record
      const { error } = await supabase
        .from("shop_follows")
        .delete()
        .eq("shop_id", shopId)
        .eq("user_id", userId);

      if (error) throw error;

      console.log("✅ Shop unfollowed successfully");
      return { success: true };
    } catch (error) {
      console.error("❌ ShopService.unfollowShop error:", error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Check if a user is following a shop
   * @param {string} shopId - Shop ID
   * @param {string} userId - User ID
   * @returns {Object} Result with isFollowing boolean
   */
  async checkIsFollowingShop(shopId, userId) {
    try {
      if (!shopId || !userId) {
        return { success: true, isFollowing: false };
      }

      const { data, error } = await supabase
        .from("shop_follows")
        .select("id")
        .eq("shop_id", shopId)
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle();

      if (error) {
        throw error;
      }

      return { success: true, isFollowing: !!data };
    } catch (error) {
      console.error("❌ ShopService.checkIsFollowingShop error:", error);
      return { success: false, isFollowing: false, error: error.message };
    }
  },

  /**
   * Get follower count for a shop
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with follower count
   */
  async getShopFollowerCount(shopId) {
    try {
      if (!shopId) {
        return { success: true, count: 0 };
      }

      const { count, error } = await supabase
        .from("shop_follows")
        .select("*", { count: "exact", head: true })
        .eq("shop_id", shopId)
        .eq("status", "active");

      if (error) throw error;

      return { success: true, count: count || 0 };
    } catch (error) {
      console.error("❌ ShopService.getShopFollowerCount error:", error);
      return { success: false, count: 0, error: error.message };
    }
  },

  /**
   * Get follower counts for multiple shops
   * @param {string[]} shopIds - Array of shop IDs
   * @returns {Object} Result with counts map
   */
  async getShopFollowerCounts(shopIds) {
    try {
      if (!shopIds || shopIds.length === 0) {
        return { success: true, counts: {} };
      }

      const validIds = shopIds.filter((id) => id && typeof id === "string");
      if (validIds.length === 0) {
        return { success: true, counts: {} };
      }

      const { data, error } = await supabase
        .from("shop_follows")
        .select("shop_id")
        .in("shop_id", validIds)
        .eq("status", "active");

      if (error) throw error;

      // Count followers per shop
      const counts = {};
      validIds.forEach((id) => (counts[id] = 0));
      data?.forEach((follow) => {
        counts[follow.shop_id] = (counts[follow.shop_id] || 0) + 1;
      });

      return { success: true, counts };
    } catch (error) {
      console.error("❌ ShopService.getShopFollowerCounts error:", error);
      return { success: false, counts: {}, error: error.message };
    }
  },

  /**
   * Get shops that a user is following
   * @param {string} userId - User ID
   * @returns {Object} Result with followed shops
   */
  async getFollowedShops(userId) {
    console.log(
      "🏪 ShopService.getFollowedShops - Getting followed shops for user:",
      userId
    );

    try {
      if (!userId) {
        return { success: true, data: [] };
      }

      const { data: follows, error: followsError } = await supabase
        .from("shop_follows")
        .select(
          `
          id,
          created_at,
          shop_id,
          shops (
            id,
            shop_name,
            shop_description,
            logo_url,
            verified,
            average_rating,
            total_reviews,
            shop_categories,
            is_active
          )
        `
        )
        .eq("user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (followsError) throw followsError;

      // Filter out inactive shops and map to shop data
      const shops =
        follows
          ?.filter((f) => f.shops?.is_active)
          .map((f) => ({
            ...f.shops,
            followed_at: f.created_at,
          })) || [];

      console.log("✅ Followed shops retrieved:", shops.length);
      return { success: true, data: shops };
    } catch (error) {
      console.error("❌ ShopService.getFollowedShops error:", error);
      return { success: false, data: [], error: error.message };
    }
  },

  /**
   * Get followers of a shop
   * @param {string} shopId - Shop ID
   * @param {Object} options - Pagination options
   * @returns {Object} Result with followers
   */
  async getShopFollowers(shopId, options = {}) {
    console.log(
      "🏪 ShopService.getShopFollowers - Getting followers for shop:",
      shopId
    );

    try {
      if (!shopId) {
        return { success: true, data: [], total: 0 };
      }

      const { limit = 20, offset = 0 } = options;

      // Get total count
      const { count, error: countError } = await supabase
        .from("shop_follows")
        .select("*", { count: "exact", head: true })
        .eq("shop_id", shopId)
        .eq("status", "active");

      if (countError) throw countError;

      // Get followers with profile info
      const { data: follows, error: followsError } = await supabase
        .from("shop_follows")
        .select(
          `
          id,
          created_at,
          user_id,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url
          )
        `
        )
        .eq("shop_id", shopId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (followsError) throw followsError;

      const followers =
        follows?.map((f) => ({
          ...f.profiles,
          followed_at: f.created_at,
        })) || [];

      console.log("✅ Shop followers retrieved:", followers.length);
      return { success: true, data: followers, total: count || 0 };
    } catch (error) {
      console.error("❌ ShopService.getShopFollowers error:", error);
      return { success: false, data: [], total: 0, error: error.message };
    }
  },

  /**
   * Update follow status (mute/block)
   * @param {string} shopId - Shop ID
   * @param {string} userId - User ID
   * @param {string} status - New status (active, muted, blocked)
   * @returns {Object} Result with success/error status
   */
  async updateFollowStatus(shopId, userId, status) {
    console.log("🏪 ShopService.updateFollowStatus:", {
      shopId,
      userId,
      status,
    });

    try {
      if (!shopId || !userId || !status) {
        throw new Error("Shop ID, User ID, and status are required");
      }

      const validStatuses = ["active", "muted", "blocked"];
      if (!validStatuses.includes(status)) {
        throw new Error(
          `Invalid status. Must be one of: ${validStatuses.join(", ")}`
        );
      }

      const { data, error } = await supabase
        .from("shop_follows")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("shop_id", shopId)
        .eq("user_id", userId)
        .select()
        .single();

      if (error) throw error;

      console.log("✅ Follow status updated:", data.id);
      return { success: true, data };
    } catch (error) {
      console.error("❌ ShopService.updateFollowStatus error:", error);
      return { success: false, error: error.message };
    }
  },
};

// Export individual functions for backward compatibility
export const createShop = shopService.createShop;
export const getMyShop = shopService.getMyShop;
export const updateShop = shopService.updateShop;
export const deleteShop = shopService.deleteShop;
export const getPublicShops = shopService.getPublicShops;
export const getShopById = shopService.getShopById;
export const getShopStats = shopService.getShopStats;

// Shop follow exports
export const followShop = shopService.followShop;
export const unfollowShop = shopService.unfollowShop;
export const checkIsFollowingShop = shopService.checkIsFollowingShop;
export const getShopFollowerCount = shopService.getShopFollowerCount;
export const getShopFollowerCounts = shopService.getShopFollowerCounts;
export const getFollowedShops = shopService.getFollowedShops;
export const getShopFollowers = shopService.getShopFollowers;
export const updateFollowStatus = shopService.updateFollowStatus;

// Default export
export default shopService;

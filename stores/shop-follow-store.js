"use client";

import { create } from "zustand";
import shopService from "@/lib/services/shared/shop-service";

/**
 * Shop Follow Store - Manages shop following functionality
 * Uses the shop_follows table via shop-service
 */
const useShopFollowStore = create((set, get) => ({
  // State
  followedShops: [],
  shopFollowers: {},
  isLoading: false,
  error: null,

  /**
   * Check if user follows a specific shop (from local state)
   */
  isFollowingShop: (shopId) => {
    const state = get();
    return state.followedShops.some((shop) => shop.id === shopId);
  },

  /**
   * Check if user follows a shop (async - from database)
   */
  checkIsFollowingShop: async (shopId, userId) => {
    if (!shopId || !userId) return false;

    try {
      const result = await shopService.checkIsFollowingShop(shopId, userId);
      return result.isFollowing;
    } catch (error) {
      console.error("Error checking follow status:", error);
      return false;
    }
  },

  /**
   * Get follower count for a shop (from local state)
   */
  getShopFollowerCount: (shopId) => {
    const state = get();
    return state.shopFollowers[shopId] || 0;
  },

  /**
   * Follow a shop
   */
  followShop: async (shopId, userId) => {
    console.log("followShop called with:", { shopId, userId });

    set({ isLoading: true, error: null });

    try {
      const result = await shopService.followShop(shopId, userId);

      if (!result.success) {
        set({ isLoading: false });
        return result;
      }

      // Update local state
      const shopData = result.shop || {
        id: shopId,
        shop_name: "",
        logo_url: null,
        verified: false,
      };

      set((state) => ({
        followedShops: [...state.followedShops, shopData],
        shopFollowers: {
          ...state.shopFollowers,
          [shopId]: (state.shopFollowers[shopId] || 0) + 1,
        },
        isLoading: false,
      }));

      return { success: true, data: result.data, shop: shopData };
    } catch (error) {
      console.error("Error following shop:", error);
      const errorMessage = error.message || "Failed to follow shop";
      set({ isLoading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Unfollow a shop
   */
  unfollowShop: async (shopId, userId) => {
    console.log("unfollowShop called with:", { shopId, userId });

    set({ isLoading: true, error: null });

    try {
      const result = await shopService.unfollowShop(shopId, userId);

      if (!result.success) {
        set({ isLoading: false });
        return result;
      }

      // Update local state
      set((state) => ({
        followedShops: state.followedShops.filter((shop) => shop.id !== shopId),
        shopFollowers: {
          ...state.shopFollowers,
          [shopId]: Math.max((state.shopFollowers[shopId] || 1) - 1, 0),
        },
        isLoading: false,
      }));

      return { success: true };
    } catch (error) {
      console.error("Error unfollowing shop:", error);
      const errorMessage = error.message || "Failed to unfollow shop";
      set({ isLoading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Fetch shops that a user follows
   */
  fetchFollowedShops: async (userId) => {
    if (!userId) {
      set({ followedShops: [], isLoading: false });
      return { success: true, data: [] };
    }

    set({ isLoading: true, error: null });

    try {
      const result = await shopService.getFollowedShops(userId);

      if (!result.success) {
        set({ isLoading: false, error: result.error });
        return result;
      }

      set({
        followedShops: result.data || [],
        isLoading: false,
      });

      return { success: true, data: result.data };
    } catch (error) {
      console.error("Error fetching followed shops:", error);
      const errorMessage = error.message || "Failed to fetch followed shops";
      set({ isLoading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Fetch follower counts for multiple shops
   */
  fetchShopFollowerCounts: async (shopIds) => {
    if (!shopIds || shopIds.length === 0) {
      return { success: true, data: {} };
    }

    try {
      const result = await shopService.getShopFollowerCounts(shopIds);

      if (!result.success) {
        return result;
      }

      set((state) => ({
        shopFollowers: {
          ...state.shopFollowers,
          ...result.counts,
        },
      }));

      return { success: true, data: result.counts };
    } catch (error) {
      console.error("Error fetching follower counts:", error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Fetch single shop follower count
   */
  fetchShopFollowerCount: async (shopId) => {
    if (!shopId) return { success: true, count: 0 };

    try {
      const result = await shopService.getShopFollowerCount(shopId);

      if (result.success) {
        set((state) => ({
          shopFollowers: {
            ...state.shopFollowers,
            [shopId]: result.count,
          },
        }));
      }

      return result;
    } catch (error) {
      console.error("Error fetching follower count:", error);
      return { success: false, count: 0, error: error.message };
    }
  },

  /**
   * Get shop followers with profile info
   */
  getShopFollowers: async (shopId, options = {}) => {
    try {
      return await shopService.getShopFollowers(shopId, options);
    } catch (error) {
      console.error("Error getting shop followers:", error);
      return { success: false, data: [], total: 0, error: error.message };
    }
  },

  /**
   * Update follow status (mute/block)
   */
  updateFollowStatus: async (shopId, userId, status) => {
    try {
      const result = await shopService.updateFollowStatus(
        shopId,
        userId,
        status
      );

      if (result.success && status !== "active") {
        // Remove from followed shops if muted or blocked
        set((state) => ({
          followedShops: state.followedShops.filter(
            (shop) => shop.id !== shopId
          ),
        }));
      }

      return result;
    } catch (error) {
      console.error("Error updating follow status:", error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Get shop follow suggestions
   */
  getShopSuggestions: async (userId, limit = 10) => {
    set({ isLoading: true, error: null });

    try {
      // Get shops user is not already following
      const { followedShops } = get();
      const followedIds = followedShops.map((s) => s.id);

      const result = await shopService.getPublicShops();

      if (!result.success) {
        set({ isLoading: false, error: result.error });
        return result;
      }

      // Filter out already followed shops and limit results
      const suggestions = (result.data || [])
        .filter((shop) => !followedIds.includes(shop.id))
        .slice(0, limit);

      set({ isLoading: false });
      return { success: true, data: suggestions };
    } catch (error) {
      console.error("Error fetching shop suggestions:", error);
      const errorMessage = error.message || "Failed to fetch shop suggestions";
      set({ isLoading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  /**
   * Reset store
   */
  reset: () => {
    set({
      followedShops: [],
      shopFollowers: {},
      isLoading: false,
      error: null,
    });
  },
}));

export default useShopFollowStore;

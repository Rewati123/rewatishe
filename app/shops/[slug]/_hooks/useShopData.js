"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { batchAPIClient } from "@/lib/performance/batch-api-client";
import { cacheUtils } from "@/lib/performance/cache-manager";
import { generateShopSlug } from "@/lib/utils/shop-utils";
import ShopReviewService from "@/lib/services/shared/reviews/shop/shop-review";
import useShopFollowStore from "@/stores/shop-follow-store";
import useAuthStore from "@/stores/authStore";

/**
 * Custom hook for efficiently fetching and managing shop data
 * Uses batch API and caching for optimal performance
 */
export function useShopData(slug) {
  const { user } = useAuthStore();
  const { fetchFollowedShops, fetchShopFollowerCounts, getShopFollowerCount } =
    useShopFollowStore();

  // Core shop data
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({
    total_reviews: 0,
    average_rating: 0,
    rating_distribution: {},
    rating_percentages: {},
  });

  // Loading states
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Filter states
  const [sortBy, setSortBy] = useState("newest");
  const [listingType, setListingType] = useState(null);

  // Error state
  const [error, setError] = useState(null);

  // Check if slug is UUID
  const isUUID = useMemo(() => {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      slug
    );
  }, [slug]);

  /**
   * Fetch shop by slug using cached call
   */
  const fetchShopBySlug = useCallback(async (slugValue) => {
    const cacheKey = `shop:slug:${slugValue}`;

    return cacheUtils.cachedCall(
      cacheKey,
      async () => {
        const { data: allShops, error: fetchError } = await supabase
          .from("shops")
          .select("*")
          .eq("is_active", true);

        if (fetchError) throw fetchError;

        const foundShop = allShops?.find(
          (s) => generateShopSlug(s.shop_name) === slugValue
        );

        if (!foundShop) {
          throw new Error("Shop not found");
        }

        return foundShop;
      },
      5 * 60 * 1000 // 5 minutes cache
    );
  }, []);

  /**
   * Fetch shop by ID using batch API caching
   */
  const fetchShopById = useCallback(async (shopId) => {
    const cacheKey = `shop:id:${shopId}`;

    return cacheUtils.cachedCall(
      cacheKey,
      async () => {
        const { data: shopData, error: fetchError } = await supabase
          .from("shops")
          .select("*")
          .eq("id", shopId)
          .single();

        if (fetchError) throw fetchError;
        return shopData;
      },
      5 * 60 * 1000 // 5 minutes cache
    );
  }, []);

  /**
   * Fetch shop products with caching - uses batch API
   */
  const fetchShopProducts = useCallback(
    async (shopId, sort = "newest", type = null) => {
      if (!shopId) return [];

      setProductsLoading(true);
      try {
        // Use batch API client for products
        const result = await batchAPIClient.getListings({
          shop_id: shopId,
          listing_type: type,
          limit: 100,
        });

        let listings = result.data || [];

        // Transform listings to include listing_images array for ProductCard compatibility
        listings = listings.map((listing) => ({
          ...listing,
          // Create listing_images array from primary_image_url if not present
          listing_images:
            listing.listing_images ||
            (listing.primary_image_url
              ? [
                  {
                    id: `${listing.id}-primary`,
                    image_url: listing.primary_image_url,
                    is_primary: true,
                    display_order: 0,
                  },
                ]
              : []),
          // Ensure shops object exists for ShopBadge component
          shops: listing.shops || {
            shop_name: listing.shop_name,
            logo_url: listing.logo_url,
            verified: listing.shop_verified,
            shop_currency: listing.shop_currency,
          },
        }));

        // Apply sorting on client side for more complex sorts
        switch (sort) {
          case "newest":
            listings = listings.sort(
              (a, b) => new Date(b.created_at) - new Date(a.created_at)
            );
            break;
          case "price-low":
            listings = listings.sort((a, b) => (a.price || 0) - (b.price || 0));
            break;
          case "price-high":
            listings = listings.sort((a, b) => (b.price || 0) - (a.price || 0));
            break;
          case "popular":
            listings = listings.sort(
              (a, b) => (b.sold_count || 0) - (a.sold_count || 0)
            );
            break;
        }

        // Sort featured first
        listings = listings.sort((a, b) => {
          if (a.is_featured && !b.is_featured) return -1;
          if (!a.is_featured && b.is_featured) return 1;
          return 0;
        });

        setProducts(listings);
        return listings;
      } catch (err) {
        console.error("Error fetching shop products:", err);
        return [];
      } finally {
        setProductsLoading(false);
      }
    },
    []
  );

  /**
   * Fetch shop reviews with caching
   */
  const fetchShopReviews = useCallback(async (shopId) => {
    if (!shopId) return;

    setReviewsLoading(true);
    try {
      const result = await ShopReviewService.getShopReviews(shopId, {
        limit: 10,
        status: "approved",
      });
      if (result.success) {
        setReviews(result.data.reviews || []);
      }
    } catch (err) {
      console.error("Error fetching shop reviews:", err);
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  /**
   * Fetch shop review stats with caching
   */
  const fetchShopReviewStats = useCallback(async (shopId) => {
    if (!shopId) return;

    try {
      const result = await ShopReviewService.getShopReviewStats(shopId);
      if (result.success) {
        setReviewStats(result.data);
      } else {
        setReviewStats({
          total_reviews: 0,
          verified_reviews: 0,
          average_rating: 0,
          rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          rating_percentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          verification_rate: 0,
        });
      }
    } catch (err) {
      console.error("Error fetching shop review stats:", err);
      setReviewStats({
        total_reviews: 0,
        verified_reviews: 0,
        average_rating: 0,
        rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        rating_percentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        verification_rate: 0,
      });
    }
  }, []);

  /**
   * Main data loading effect
   */
  useEffect(() => {
    const loadShopData = async () => {
      if (!slug) return;

      setLoading(true);
      setError(null);

      try {
        let shopData = null;

        // Fetch shop by UUID or slug
        if (isUUID) {
          shopData = await fetchShopById(slug);
        } else {
          shopData = await fetchShopBySlug(slug);
        }

        if (!shopData) {
          setError("Shop not found");
          return;
        }

        setShop(shopData);

        // Parallel fetch all shop data for better performance
        await Promise.all([
          fetchShopProducts(shopData.id, sortBy, listingType),
          fetchShopReviews(shopData.id),
          fetchShopReviewStats(shopData.id),
          user ? fetchShopFollowerCounts([shopData.id]) : Promise.resolve(),
        ]);
      } catch (err) {
        console.error("Error loading shop data:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadShopData();
  }, [
    slug,
    isUUID,
    fetchShopById,
    fetchShopBySlug,
    fetchShopProducts,
    fetchShopReviews,
    fetchShopReviewStats,
    user,
    fetchShopFollowerCounts,
    sortBy,
    listingType,
  ]);

  /**
   * Fetch followed shops on user change
   */
  useEffect(() => {
    if (user) {
      fetchFollowedShops(user.id);
    }
  }, [user, fetchFollowedShops]);

  /**
   * Refetch products when filters change
   */
  useEffect(() => {
    if (shop?.id) {
      fetchShopProducts(shop.id, sortBy, listingType);
    }
  }, [shop?.id, sortBy, listingType, fetchShopProducts]);

  /**
   * Get listing counts by type
   */
  const getListingTypeCount = useCallback(
    (type) => {
      if (!products.length) return 0;

      if (!type) return products.length;

      return products.filter((p) => p.listing_type === type).length;
    },
    [products]
  );

  /**
   * Get follower count for shop
   */
  const followerCount = useMemo(() => {
    return shop ? getShopFollowerCount(shop.id) : 0;
  }, [shop, getShopFollowerCount]);

  /**
   * Calculate years since shop creation
   */
  const yearsSinceCreation = useMemo(() => {
    if (!shop?.created_at) return 1; // Default to 1 year if no date
    try {
      const created = new Date(shop.created_at);
      if (isNaN(created.getTime())) return 1; // Invalid date
      const now = new Date();
      const years = now.getFullYear() - created.getFullYear();
      return Math.max(1, years); // At least 1 year
    } catch {
      return 1;
    }
  }, [shop]);

  /**
   * Redirect URL if UUID was used
   */
  const seoRedirectUrl = useMemo(() => {
    if (isUUID && shop) {
      return `/shops/${generateShopSlug(shop.shop_name)}`;
    }
    return null;
  }, [isUUID, shop]);

  return {
    // Data
    shop,
    products,
    reviews,
    reviewStats,
    followerCount,
    yearsSinceCreation,
    seoRedirectUrl,

    // Loading states
    loading,
    productsLoading,
    reviewsLoading,

    // Error state
    error,

    // Filters
    sortBy,
    setSortBy,
    listingType,
    setListingType,

    // Utilities
    getListingTypeCount,

    // Refetch functions
    refetchProducts: () =>
      shop && fetchShopProducts(shop.id, sortBy, listingType),
    refetchReviews: () => shop && fetchShopReviews(shop.id),
  };
}

export default useShopData;

"use client";

import { useState, useEffect, useCallback } from 'react';
import { enhancedShopService } from '@/lib/services/shared/enhanced-shop-service';

/**
 * Custom hook for fetching shop details
 * @param {string} shopId - Shop ID to fetch details for
 * @param {Object} options - Options for the hook
 * @returns {Object} Shop data, loading state, and error
 */
export function useShopDetails(shopId, options = {}) {
  const {
    autoFetch = true,
    includeReviews = true,
    includeStats = true
  } = options;

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchShopDetails = useCallback(async (id = shopId) => {
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      const result = await enhancedShopService.getShopWithDetails(id);
      
      if (result.success) {
        setShop(result.data);
      } else {
        setError(result.error);
        setShop(null);
      }
    } catch (err) {
      setError(err.message);
      setShop(null);
    } finally {
      setLoading(false);
    }
  }, [shopId]);

  useEffect(() => {
    if (autoFetch && shopId) {
      fetchShopDetails();
    }
  }, [shopId, autoFetch, fetchShopDetails]);

  return {
    shop,
    loading,
    error,
    refetch: fetchShopDetails,
    clearError: () => setError(null)
  };
}

/**
 * Custom hook for fetching multiple shop details
 * @param {Array} shopIds - Array of shop IDs
 * @param {Object} options - Options for the hook
 * @returns {Object} Shops map, loading state, and error
 */
export function useMultipleShopDetails(shopIds = [], options = {}) {
  const { autoFetch = true } = options;

  const [shops, setShops] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchMultipleShops = useCallback(async (ids = shopIds) => {
    if (!ids || ids.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const result = await enhancedShopService.getMultipleShopsDetails(ids);
      
      if (result.success) {
        setShops(result.data);
      } else {
        setError(result.error);
        setShops({});
      }
    } catch (err) {
      setError(err.message);
      setShops({});
    } finally {
      setLoading(false);
    }
  }, [shopIds]);

  useEffect(() => {
    if (autoFetch && shopIds && shopIds.length > 0) {
      fetchMultipleShops();
    }
  }, [shopIds, autoFetch, fetchMultipleShops]);

  return {
    shops,
    loading,
    error,
    refetch: fetchMultipleShops,
    clearError: () => setError(null),
    getShop: (shopId) => shops[shopId] || null
  };
}

/**
 * Custom hook for fetching shop details for a specific listing
 * @param {string} listingId - Listing ID
 * @param {Object} options - Options for the hook
 * @returns {Object} Shop data, loading state, and error
 */
export function useListingShopDetails(listingId, options = {}) {
  const { autoFetch = true } = options;

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchListingShop = useCallback(async (id = listingId) => {
    if (!id) return;

    setLoading(true);
    setError(null);

    try {
      const result = await enhancedShopService.getShopForListing(id);
      
      if (result.success) {
        setShop(result.data);
      } else {
        setError(result.error);
        setShop(null);
      }
    } catch (err) {
      setError(err.message);
      setShop(null);
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    if (autoFetch && listingId) {
      fetchListingShop();
    }
  }, [listingId, autoFetch, fetchListingShop]);

  return {
    shop,
    loading,
    error,
    refetch: fetchListingShop,
    clearError: () => setError(null)
  };
}

/**
 * Custom hook for searching shops
 * @param {Object} filters - Search filters
 * @param {Object} options - Options for the hook
 * @returns {Object} Shops array, loading state, and error
 */
export function useShopSearch(filters = {}, options = {}) {
  const { autoFetch = false } = options;

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [count, setCount] = useState(0);

  const searchShops = useCallback(async (searchFilters = filters) => {
    setLoading(true);
    setError(null);

    try {
      const result = await enhancedShopService.searchShops(searchFilters);
      
      if (result.success) {
        setShops(result.data);
        setCount(result.count || 0);
      } else {
        setError(result.error);
        setShops([]);
        setCount(0);
      }
    } catch (err) {
      setError(err.message);
      setShops([]);
      setCount(0);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (autoFetch) {
      searchShops();
    }
  }, [autoFetch, searchShops]);

  return {
    shops,
    count,
    loading,
    error,
    search: searchShops,
    clearError: () => setError(null)
  };
}

/**
 * Custom hook for fetching featured shops
 * @param {number} limit - Number of shops to fetch
 * @param {Object} options - Options for the hook
 * @returns {Object} Featured shops array, loading state, and error
 */
export function useFeaturedShops(limit = 6, options = {}) {
  const { autoFetch = true } = options;

  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchFeaturedShops = useCallback(async (fetchLimit = limit) => {
    setLoading(true);
    setError(null);

    try {
      const result = await enhancedShopService.getFeaturedShops(fetchLimit);
      
      if (result.success) {
        setShops(result.data);
      } else {
        setError(result.error);
        setShops([]);
      }
    } catch (err) {
      setError(err.message);
      setShops([]);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    if (autoFetch) {
      fetchFeaturedShops();
    }
  }, [autoFetch, fetchFeaturedShops]);

  return {
    shops,
    loading,
    error,
    refetch: fetchFeaturedShops,
    clearError: () => setError(null)
  };
}

export default {
  useShopDetails,
  useMultipleShopDetails,
  useListingShopDetails,
  useShopSearch,
  useFeaturedShops
};

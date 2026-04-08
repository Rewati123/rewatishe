"use client";

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

/**
 * Shared data fetching utility for home page sections
 * Reduces code duplication and provides consistent error handling
 */

// Simple cache to avoid repeated requests
const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export class HomeSectionDataFetcher {
  constructor() {
    this.abortController = null;
  }

  /**
   * Fetch products with caching and error handling
   */
  async fetchProducts(options = {}) {
    const {
      activeVariant = 'products',
      featured = false,
      onSale = false,
      limit = 20,
      cacheKey = null
    } = options;

    try {
      // Check cache first
      if (cacheKey) {
        const cached = cache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
          return { data: cached.data, error: null, fromCache: true };
        }
      }

      // Cancel any previous request
      if (this.abortController) {
        this.abortController.abort();
      }
      
      // Create new abort controller
      this.abortController = new AbortController();
      
      let query = supabase
        .from('listings')
        .select(`
          id, title, price, sale_price, slug, listing_type,
          shops(id, shop_name, shop_currency, verified, average_rating, total_reviews, logo_url),
          listing_images(image_url, is_primary)
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .not('price', 'is', null)
        .gt('price', 0)
        .limit(limit);

      // Apply filters
      if (activeVariant === 'products') {
        query = query.neq('listing_type', 'service');
      } else {
        query = query.eq('listing_type', 'service');
      }

      if (featured) {
        query = query.eq('is_featured', true);
      }

      if (onSale) {
        query = query.not('sale_price', 'is', null).gt('sale_price', 0);
      }

      const { data, error: queryError } = await query.order('created_at', { ascending: false });
      
      // Check if request was aborted
      if (this.abortController?.signal.aborted) {
        return { data: null, error: null, aborted: true };
      }
      
      if (queryError) throw queryError;
      
      // Cache the result
      if (cacheKey && data) {
        cache.set(cacheKey, {
          data,
          timestamp: Date.now()
        });
      }
      
      return { data: data || [], error: null };
    } catch (err) {
      if (err.name === 'AbortError') {
        return { data: null, error: null, aborted: true };
      }
      
      console.error('Error fetching products:', err);
      return { data: null, error: err.message || 'Failed to load products' };
    }
  }

  /**
   * Abort any ongoing requests
   */
  abort() {
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  /**
   * Clear cache
   */
  static clearCache() {
    cache.clear();
  }

  /**
   * Get cache stats
   */
  static getCacheStats() {
    return {
      size: cache.size,
      keys: Array.from(cache.keys())
    };
  }
}

/**
 * React hook for fetching home section data
 */
export function useHomeSectionData(options = {}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetcherRef = useRef();

  useEffect(() => {
    fetcherRef.current = new HomeSectionDataFetcher();
    fetchData();
    
    return () => {
      if (fetcherRef.current) {
        fetcherRef.current.abort();
      }
    };
  }, [options.activeVariant, options.featured, options.onSale]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    const result = await fetcherRef.current.fetchProducts(options);
    
    if (result.aborted) return;
    
    if (result.error) {
      setError(result.error);
    } else {
      setProducts(result.data);
    }
    
    setLoading(false);
  };

  const refetch = () => {
    fetchData();
  };

  return {
    products,
    loading,
    error,
    refetch,
    fromCache: false // Could be enhanced to return this info
  };
}

/**
 * Preload data for better performance
 */
export function preloadHomeSectionData(options = {}) {
  const fetcher = new HomeSectionDataFetcher();
  return fetcher.fetchProducts(options);
}

export default HomeSectionDataFetcher;

/**
 * Database Query Optimizer
 * Optimizes Supabase queries for better performance
 */

import { supabase } from '@/lib/supabase';
import { cacheManager, cacheKeys } from './cache-manager';

class DatabaseOptimizer {
  constructor() {
    this.queryCache = new Map();
    this.batchQueue = new Map();
    this.batchTimeout = 50; // ms
  }

  /**
   * Optimized batch listing query
   */
  async getOptimizedListings(filters = {}) {
    const cacheKey = `optimized_listings_${JSON.stringify(filters)}`;
    
    // Check cache first
    const cached = cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const {
        category = null,
        shop_id = null,
        listing_type = null,
        is_featured = null,
        limit = 20,
        offset = 0,
        search_term = null
      } = filters;

      // Build optimized query with minimal data transfer
      let query = supabase
        .from('listings')
        .select(`
          id,
          title,
          price,
          slug,
          listing_type,
          average_rating,
          total_reviews,
          shop_id,
          shops!inner(
            id,
            shop_name,
            shop_currency,
            verified,
            logo_url
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .not('price', 'is', null);

      // Apply filters efficiently
      if (category) query = query.eq('category', category);
      if (shop_id) query = query.eq('shop_id', shop_id);
      if (listing_type) query = query.eq('listing_type', listing_type);
      if (is_featured !== null) query = query.eq('is_featured', is_featured);
      
      // Apply search with full-text search
      if (search_term) {
        query = query.textSearch('title', search_term, { type: 'websearch' });
      }

      // Optimize ordering
      if (is_featured) {
        query = query.order('is_featured', { ascending: false });
      }
      query = query.order('created_at', { ascending: false });

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data: listings, error } = await query;

      if (error) throw error;

      // Get images separately in batch
      const listingIds = listings?.map(l => l.id) || [];
      const images = await this.getBatchImages(listingIds);
      
      // Combine data efficiently
      const result = listings?.map(listing => ({
        ...listing,
        listing_images: images.get(listing.id) || []
      })) || [];

      // Cache result
      cacheManager.set(cacheKey, result, 5 * 60 * 1000); // 5 minutes

      return result;
    } catch (error) {
      console.error('Optimized listings query failed:', error);
      return [];
    }
  }

  /**
   * Batch fetch images for multiple listings
   */
  async getBatchImages(listingIds) {
    if (!listingIds.length) return new Map();

    try {
      const { data: images, error } = await supabase
        .from('listing_images')
        .select('listing_id, image_url, is_primary')
        .in('listing_id', listingIds)
        .order('is_primary', { ascending: false });

      if (error) throw error;

      // Group images by listing_id
      const imageMap = new Map();
      images?.forEach(img => {
        if (!imageMap.has(img.listing_id)) {
          imageMap.set(img.listing_id, []);
        }
        imageMap.get(img.listing_id).push(img);
      });

      return imageMap;
    } catch (error) {
      console.error('Batch images query failed:', error);
      return new Map();
    }
  }

  /**
   * Optimized categories with images query
   */
  async getOptimizedCategories() {
    const cacheKey = cacheKeys.categories();
    
    // Check cache first
    const cached = cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      // Single optimized query for categories
      const { data: categories, error } = await supabase
        .from('categories')
        .select(`
          category_id,
          category,
          description,
          product_count,
          seo_name,
          position
        `)
        .eq('status', 'A')
        .eq('level', 0)
        .gt('product_count', 0)
        .order('position')
        .limit(20);

      if (error) throw error;

      if (!categories?.length) {
        return [];
      }

      // Batch fetch sample images
      const categoryIds = categories.map(c => c.category_id);
      const sampleImages = await this.getBatchCategoryImages(categoryIds);

      // Combine data
      const result = categories
        .map(category => ({
          ...category,
          sampleImage: sampleImages.get(category.category_id)
        }))
        .filter(category => category.sampleImage);

      // Cache result for 10 minutes
      cacheManager.set(cacheKey, result, 10 * 60 * 1000);

      return result;
    } catch (error) {
      console.error('Optimized categories query failed:', error);
      return [];
    }
  }

  /**
   * Batch fetch category sample images
   */
  async getBatchCategoryImages(categoryIds) {
    if (!categoryIds.length) return new Map();

    try {
      // Use a single query with DISTINCT ON for better performance
      const { data: results, error } = await supabase
        .rpc('get_category_sample_images', {
          category_ids: categoryIds
        })
        .limit(categoryIds.length);

      if (!error && results) {
        return new Map(results.map(r => [r.category_id, r.image_url]));
      }

      // Fallback to individual queries if RPC doesn't exist
      const imagePromises = categoryIds.map(async (categoryId) => {
        const { data } = await supabase
          .from('listings')
          .select(`
            listing_images!inner(image_url)
          `)
          .eq('category', categoryId)
          .eq('is_active', true)
          .eq('listing_status', 'active')
          .limit(1)
          .maybeSingle();

        return [categoryId, data?.listing_images?.[0]?.image_url];
      });

      const imageResults = await Promise.all(imagePromises);
      return new Map(imageResults.filter(([_, img]) => img));
    } catch (error) {
      console.error('Batch category images query failed:', error);
      return new Map();
    }
  }

  /**
   * Optimized shops query
   */
  async getOptimizedShops(limit = 12) {
    const cacheKey = `optimized_shops_${limit}`;
    
    // Check cache first
    const cached = cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const { data: shops, error } = await supabase
        .from('shops')
        .select(`
          id,
          shop_name,
          shop_description,
          logo_url,
          shop_categories,
          shop_currency,
          verified,
          average_rating,
          total_reviews,
          created_at
        `)
        .eq('is_active', true)
        .order('average_rating', { ascending: false })
        .order('total_reviews', { ascending: false })
        .limit(limit);

      if (error) throw error;

      const result = shops || [];

      // Cache for 10 minutes
      cacheManager.set(cacheKey, result, 10 * 60 * 1000);

      return result;
    } catch (error) {
      console.error('Optimized shops query failed:', error);
      return [];
    }
  }

  /**
   * Batch query for category listings
   */
  async getBatchCategoryListings(categories, itemsPerCategory = 6) {
    if (!categories.length) return [];

    try {
      const categoryIds = categories.map(c => c.category_id);
      
      // Single query to get all listings for all categories
      const { data: allListings, error } = await supabase
        .from('listings')
        .select(`
          id,
          title,
          price,
          slug,
          category,
          listing_type,
          shops!inner(
            id,
            shop_name,
            verified,
            logo_url
          )
        `)
        .in('category', categoryIds)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .not('price', 'is', null)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get all listing IDs for batch image fetch
      const listingIds = allListings?.map(l => l.id) || [];
      const images = await this.getBatchImages(listingIds);

      // Group listings by category and limit per category
      const listingsByCategory = new Map();
      allListings?.forEach(listing => {
        const categoryId = listing.category;
        if (!listingsByCategory.has(categoryId)) {
          listingsByCategory.set(categoryId, []);
        }
        
        const categoryListings = listingsByCategory.get(categoryId);
        if (categoryListings.length < itemsPerCategory) {
          categoryListings.push({
            ...listing,
            listing_images: images.get(listing.id) || []
          });
        }
      });

      // Convert back to the expected format
      return categories.map(category => ({
        category: category.category,
        categoryId: category.category_id,
        listings: listingsByCategory.get(category.category_id) || []
      }));
    } catch (error) {
      console.error('Batch category listings query failed:', error);
      return categories.map(category => ({
        category: category.category,
        categoryId: category.category_id,
        listings: []
      }));
    }
  }

  /**
   * Clear query cache
   */
  clearCache() {
    this.queryCache.clear();
    cacheManager.clear();
  }

  /**
   * Get performance stats
   */
  getStats() {
    return {
      cacheSize: this.queryCache.size,
      batchQueueSize: this.batchQueue.size,
      cacheStats: cacheManager.getStats()
    };
  }
}

// Create global instance
export const databaseOptimizer = new DatabaseOptimizer();
export default databaseOptimizer;

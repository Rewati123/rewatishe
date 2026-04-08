/**
 * Batch API Client for Efficient Data Loading
 * Optimized to use type-specific views for better performance
 * Updated: Uses service_listings_view, digital_listings_view, physical_listings_view
 */

import { supabase } from "@/lib/supabase";
import { cacheManager, cacheKeys, cacheUtils } from "./cache-manager";

class BatchAPIClient {
  constructor() {
    this.requestQueue = new Map();
    this.batchTimeout = 50; // ms to wait before executing batch
  }

  /**
   * Get the appropriate view name based on listing type
   */
  getViewName(listingType) {
    const viewMap = {
      service: "service_listings_view",
      digital: "digital_listings_view",
      physical: "physical_listings_view",
    };
    return viewMap[listingType] || "active_listings_view";
  }

  /**
   * Get categories with cached images
   */
  async getCategories() {
    return cacheUtils.cachedCall(
      cacheKeys.categories(),
      async () => {
        try {
          // Single optimized query to get categories with sample images
          const { data: categories, error } = await supabase
            .from("categories")
            .select(
              `
              category_id,
              category,
              description,
              product_count,
              seo_name,
              position
            `
            )
            .eq("status", "A")
            .eq("level", 0)
            .gt("product_count", 0)
            .order("position")
            .limit(20);

          if (error) {
            console.warn("[BatchAPIClient] Category fetch error:", error);
            throw error;
          }

          if (!categories || categories.length === 0) {
            console.warn("[BatchAPIClient] No categories found");
            return { data: [], error: null };
          }

          // Batch fetch sample images for all categories using active_listings_view
          const categoryIds = categories.map((c) => c.category_id);

          const imagePromises = categoryIds.map(async (categoryId) => {
            try {
              // Query active_listings_view and filter by tags containing category_id
              // Tags format: ["category_641", "type_physical", "company_158"]
              const { data: listings, error: listingsError } = await supabase
                .from("active_listings_view")
                .select("id, tags, primary_image_url")
                .contains("tags", [`category_${categoryId}`])
                .not("primary_image_url", "is", null)
                .limit(10);

              if (listingsError) {
                return { categoryId, image: null };
              }

              // Pick a random image from available listings
              if (listings && listings.length > 0) {
                const randomIndex = Math.floor(Math.random() * listings.length);
                const selectedImage = listings[randomIndex].primary_image_url;

                return {
                  categoryId,
                  image: selectedImage,
                };
              }

              return { categoryId, image: null };
            } catch (error) {
              return { categoryId, image: null };
            }
          });

          const images = await Promise.all(imagePromises);
          const imageMap = new Map(
            images.map((img) => [img.categoryId, img.image])
          );

          // Combine categories with their images
          const categoriesWithImages = categories
            .map((category) => ({
              ...category,
              sampleImage: imageMap.get(category.category_id),
            }))
            .filter((category) => category.sampleImage);

          return { data: categoriesWithImages, error: null };
        } catch (error) {
          return { data: [], error: error.message };
        }
      },
      10 * 60 * 1000 // 10 minutes cache
    );
  }

  /**
   * Get optimized listings using type-specific views
   * Now supports service_listings_view, digital_listings_view, physical_listings_view
   */
  async getListings(filters = {}) {
    const key = cacheKeys.listings(filters);

    return cacheUtils.cachedCall(
      key,
      async () => {
        try {
          const {
            category = null,
            shop_id = null,
            listing_type = null,
            is_featured = null,
            limit = 20,
            offset = 0,
          } = filters;

          // Determine which view to use based on listing_type
          const viewName = listing_type
            ? this.getViewName(listing_type)
            : "active_listings_view";

          // Build query on the appropriate view
          let query = supabase
            .from(viewName)
            .select("*")
            .not("price", "is", null);

          // Only filter out null images for physical/digital products
          // Services may not have images
          if (listing_type !== "service") {
            query = query.not("primary_image_url", "is", null);
          }

          // Apply filters
          if (category)
            query = query.contains("tags", [`category_${category}`]);
          if (shop_id) query = query.eq("shop_id", shop_id);
          if (is_featured !== null)
            query = query.eq("is_featured", is_featured);

          // Optimize ordering
          if (is_featured) {
            query = query.order("is_featured", { ascending: false });
          }
          query = query.order("created_at", { ascending: false });

          // Apply pagination
          query = query.range(offset, offset + limit - 1);

          const { data: listings, error } = await query;

          if (error) throw error;

          return { data: listings || [], error: null };
        } catch (error) {
          return { data: [], error: error.message };
        }
      },
      5 * 60 * 1000 // 5 minutes cache
    );
  }

  /**
   * Get multiple listing types efficiently (parallel fetching)
   * Example: getListingsByTypes(['service', 'digital'], { limit: 10 })
   */
  async getListingsByTypes(
    types = ["physical", "service", "digital"],
    filters = {}
  ) {
    try {
      // Fetch all types in parallel for better performance
      const promises = types.map((type) =>
        this.getListings({ ...filters, listing_type: type })
      );

      const results = await Promise.all(promises);

      // Combine results with type labels
      const combined = results.reduce((acc, result, index) => {
        if (result.data) {
          acc[types[index]] = result.data;
        }
        return acc;
      }, {});

      return { data: combined, error: null };
    } catch (error) {
      return { data: {}, error: error.message };
    }
  }

  /**
   * Get all active listings (mixed types) efficiently
   * This is useful when you want products + services + digital together
   */
  async getAllListings(filters = {}) {
    const key = `all-listings:${JSON.stringify(filters)}`;

    return cacheUtils.cachedCall(
      key,
      async () => {
        try {
          const {
            limit = 20,
            offset = 0,
            category = null,
            is_featured = null,
          } = filters;

          // Use active_listings_view for mixed results
          let query = supabase
            .from("active_listings_view")
            .select("*")
            .not("price", "is", null);

          // Apply filters
          if (category)
            query = query.contains("tags", [`category_${category}`]);
          if (is_featured !== null)
            query = query.eq("is_featured", is_featured);

          // Ordering
          if (is_featured) {
            query = query.order("is_featured", { ascending: false });
          }
          query = query.order("created_at", { ascending: false });

          // Pagination
          query = query.range(offset, offset + limit - 1);

          const { data: listings, error } = await query;

          if (error) throw error;

          return { data: listings || [], error: null };
        } catch (error) {
          return { data: [], error: error.message };
        }
      },
      5 * 60 * 1000
    );
  }

  /**
   * Get featured shops with optimized query
   */
  async getFeaturedShops(limit = 12) {
    return cacheUtils.cachedCall(
      "shops:featured",
      async () => {
        try {
          const { data: shops, error } = await supabase
            .from("shops")
            .select(
              `
              id,
              user_id,
              shop_name,
              shop_description,
              logo_url,
              website_url,
              shop_categories,
              shop_currency,
              is_active,
              verified,
              average_rating,
              total_reviews,
              created_at,
              updated_at
            `
            )
            .eq("is_active", true)
            .order("average_rating", { ascending: false })
            .order("total_reviews", { ascending: false })
            .limit(limit);

          if (error) throw error;

          return { data: shops || [], error: null };
        } catch (error) {
          return { data: [], error: error.message };
        }
      },
      10 * 60 * 1000 // 10 minutes cache
    );
  }

  /**
   * Get slides with caching
   */
  async getSlides(type = "home") {
    return cacheUtils.cachedCall(
      `slides:${type}`,
      async () => {
        try {
          const { data: slides, error } = await supabase
            .from("slides")
            .select("*")
            .eq("is_active", true)
            .eq("type", type)
            .order("sort_order");

          if (error) throw error;

          return { data: slides || [], error: null };
        } catch (error) {
          return { data: [], error: error.message };
        }
      },
      15 * 60 * 1000 // 15 minutes cache
    );
  }

  /**
   * Preload essential data for faster navigation
   */
  async preloadEssentialData() {
    const preloadTasks = [
      {
        key: cacheKeys.categories(),
        apiCall: () => this.getCategories(),
        ttl: 10 * 60 * 1000,
      },
      {
        key: cacheKeys.slides(),
        apiCall: () => this.getSlides(),
        ttl: 15 * 60 * 1000,
      },
      {
        key: "shops:featured",
        apiCall: () => this.getFeaturedShops(),
        ttl: 10 * 60 * 1000,
      },
      {
        key: cacheKeys.featuredListings(),
        apiCall: () => this.getListings({ is_featured: true, limit: 20 }),
        ttl: 5 * 60 * 1000,
      },
    ];

    await cacheUtils.batchPreload(preloadTasks);
  }

  /**
   * Get category-specific listings efficiently using type-specific views
   */
  async getCategoryListings(categories, limit = 8, listingType = null) {
    const promises = categories.map(async (category) => {
      const key = `category:${category.category_id}:listings:${
        listingType || "all"
      }`;

      return cacheUtils.cachedCall(
        key,
        async () => {
          const viewName = listingType
            ? this.getViewName(listingType)
            : "active_listings_view";

          // Use type-specific view
          let query = supabase
            .from(viewName)
            .select("*")
            .contains("tags", [`category_${category.category_id}`])
            .not("price", "is", null);

          // Only filter images for non-service types
          if (listingType !== "service") {
            query = query.not("primary_image_url", "is", null);
          }

          query = query
            .order("is_featured", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(limit);

          const { data: listings } = await query;

          return {
            category: category.category,
            categoryId: category.category_id,
            listings: listings || [],
          };
        },
        5 * 60 * 1000
      );
    });

    return Promise.all(promises);
  }

  /**
   * Search with optimized caching using appropriate views
   */
  async search(searchTerm, filters = {}) {
    const key = `search:${searchTerm}:${JSON.stringify(filters)}`;

    return cacheUtils.cachedCall(
      key,
      async () => {
        try {
          const { listing_type = null, limit = 20 } = filters;

          const viewName = listing_type
            ? this.getViewName(listing_type)
            : "active_listings_view";

          let query = supabase
            .from(viewName)
            .select("*")
            .textSearch("title", searchTerm, { type: "websearch" });

          // Only filter images for non-service types
          if (listing_type !== "service") {
            query = query.not("primary_image_url", "is", null);
          }

          query = query.limit(limit);

          const { data: listings, error } = await query;

          if (error) throw error;

          return { data: listings || [], error: null };
        } catch (error) {
          return { data: [], error: error.message };
        }
      },
      2 * 60 * 1000 // 2 minutes cache for search
    );
  }

  /**
   * Get categories with fresh random images (no cache for images)
   * Use this instead of getCategories() if you want different images on each refresh
   */
  async getCategoriesWithFreshImages() {
    return cacheUtils.cachedCall(
      cacheKeys.categories("fresh"),
      async () => {
        try {
          // Get categories (cached)
          const { data: categories, error } = await supabase
            .from("categories")
            .select(
              `
              category_id,
              category,
              description,
              product_count,
              seo_name,
              position
            `
            )
            .eq("status", "A")
            .eq("level", 0)
            .gt("product_count", 0)
            .order("position")
            .limit(20);

          if (error) throw error;

          // Get fresh random images for each category (not cached)
          const imagePromises = categories.map(async (category) => {
            const randomImage = await this.getRandomCategoryImage(
              category.category_id
            );
            return {
              ...category,
              sampleImage: randomImage,
            };
          });

          const categoriesWithImages = await Promise.all(imagePromises);

          // Filter out categories without images
          const validCategories = categoriesWithImages.filter(
            (category) => category.sampleImage
          );

          return { data: validCategories, error: null };
        } catch (error) {
          return { data: [], error: error.message };
        }
      },
      30 * 1000 // Very short cache (30 seconds) for fresh images
    );
  }

  /**
   * Get random sample image for a category using active_listings_view
   * Only returns images from listings with non-null primary_image_url
   */
  async getRandomCategoryImage(categoryId) {
    try {
      // Use active_listings_view with tags filter
      const { data: listings } = await supabase
        .from("active_listings_view")
        .select("id, primary_image_url")
        .contains("tags", [`category_${categoryId}`])
        .not("primary_image_url", "is", null)
        .limit(20);

      if (listings && listings.length > 0) {
        const randomIndex = Math.floor(Math.random() * listings.length);
        return listings[randomIndex].primary_image_url;
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Invalidate cache when data changes
   */
  invalidateCache(type) {
    switch (type) {
      case "listings":
        cacheUtils.invalidate("listings");
        cacheUtils.invalidate("category");
        cacheUtils.invalidate("all-listings");
        break;
      case "categories":
        cacheManager.delete(cacheKeys.categories());
        cacheUtils.invalidate("category");
        break;
      case "shops":
        cacheUtils.invalidate("shops");
        break;
      default:
        cacheManager.clear();
    }
  }
}

export const batchAPIClient = new BatchAPIClient();
export default batchAPIClient;

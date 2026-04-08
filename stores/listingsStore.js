/**
 * Listings Store
 * Zustand store for managing marketplace listings state
 * Updated to align with listing-service.js functions
 */

import { create } from "zustand";
import { listingService } from "@/lib/services/shared/listing-service";
import { listingPublishOrchestrator } from "@/lib/services/shared/listing-publish-orchestrator";
import {
  listingImagesService,
  listingVariationsService,
  listingAttributesService,
} from "@/lib/services/shared/listing-images-service";
import { shopSectionsService } from "@/lib/services/shared/shop-sections-service";
import { supabase } from "@/lib/supabase";

// Main listings store
export const useListingsStore = create((set, get) => ({
  // State
  listings: [],
  currentListing: null,
  featuredListings: [],
  popularTags: [],
  recommendations: [],
  shopSections: [],
  isLoading: false,
  error: null,

  // Pagination and filters
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    hasMore: true,
  },

  filters: {
    listing_type: null,
    shop_id: null,
    min_price: null,
    max_price: null,
    tags: [],
    is_featured: null,
    search_term: null,
    is_active: null,
    listing_status: null,
  },

  // Actions

  /**
   * Fetch listings for a specific shop
   * @param {string} shopId - Shop ID
   * @param {Object} options - Query options
   */
  fetchShopListings: async (shopId, options = {}) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getShopListings(shopId, {
        listing_type: options.listingType,
        is_active: options.isActive !== undefined ? options.isActive : null,
        is_online: options.isOnline,
        limit: options.limit || 50,
        offset: options.offset || 0,
        search_term: options.searchTerm,
        min_price: options.minPrice,
        max_price: options.maxPrice,
        listing_status: options.listingStatus,
        similarity_threshold: options.similarityThreshold || 0.3,
        include_images: options.includeImages,
        include_variations: options.includeVariations,
      });

      if (result.success) {
        set({
          listings: result.listings || [],
          pagination: {
            ...get().pagination,
            total: result.count || 0,
            hasMore: result.has_more || false,
            limit: options.limit || 50,
            offset: options.offset || 0,
          },
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch all listings for admin (includes all statuses)
   * @param {Object} options - Query options
   * @returns {Object} Result with listings array
   */
  fetchAdminListings: async (options = {}) => {
    set({ isLoading: true, error: null });

    try {
      const {
        search_term = null,
        listing_type = null,
        listing_status = null,
        shop_id = null,
        limit = 20,
        offset = 0,
      } = options;

      // Build direct query to listings table (admin sees all)
      let query = supabase
        .from("listings")
        .select(
          `
          *,
          shops:shop_id(
            id,
            shop_name,
            shop_currency,
            verified
          )
        `,
          { count: "exact" }
        )
        .order("created_at", { ascending: false });

      // Apply filters
      if (listing_type && listing_type !== "all") {
        query = query.eq("listing_type", listing_type);
      }
      if (listing_status && listing_status !== "all") {
        query = query.eq("listing_status", listing_status);
      }
      if (shop_id) {
        query = query.eq("shop_id", shop_id);
      }
      if (search_term) {
        // Use ilike for case-insensitive partial match
        query = query.or(
          `title.ilike.%${search_term}%,sku.ilike.%${search_term}%,description.ilike.%${search_term}%`
        );
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data: listings, error: queryError, count } = await query;

      if (queryError) {
        set({ error: queryError.message });
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      set({
        listings: listings || [],
        pagination: {
          ...get().pagination,
          total: count || 0,
          hasMore: (listings?.length || 0) === limit,
          limit,
          offset,
        },
        error: null,
      });

      return {
        success: true,
        listings: listings || [],
        count: count || 0,
        has_more: (listings?.length || 0) === limit,
      };
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch public listings with filters
   * @param {Object} filters - Filter options
   * @param {boolean} reset - Reset pagination
   */
  fetchPublicListings: async (filters = {}, reset = false) => {
    if (reset) {
      set({
        isLoading: true,
        error: null,
        pagination: { ...get().pagination, page: 1, hasMore: true },
      });
    } else {
      set({ isLoading: true, error: null });
    }

    try {
      const currentPagination = get().pagination;
      const currentFilters = get().filters;

      const searchParams = {
        ...currentFilters,
        ...filters,
        limit: currentPagination.limit,
        offset: reset
          ? 0
          : (currentPagination.page - 1) * currentPagination.limit,
      };

      const result = await listingService.getPublicListings(searchParams);

      if (result.success) {
        const newListings = result.listings || [];

        set((state) => ({
          listings: reset ? newListings : [...state.listings, ...newListings],
          filters: { ...state.filters, ...filters },
          pagination: {
            ...state.pagination,
            page: reset ? 2 : state.pagination.page + 1,
            total: result.count || newListings.length,
            hasMore: result.has_more || false,
          },
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch listings for current user's shops
   * @param {Object} options - Query options
   */
  fetchMyListings: async (options = {}) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getMyListings(options);

      if (result.success) {
        set({
          listings: result.listings || [],
          pagination: {
            ...get().pagination,
            total: result.count || 0,
            hasMore: result.has_more || false,
          },
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch single listing with details
   * @param {string} listingId - Listing ID
   * @param {string} slug - Optional slug for public access
   */
  fetchListingDetails: async (listingId, slug = null) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getListingDetails(listingId, slug);

      if (result.success) {
        set({
          currentListing: result.listing,
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Get single listing (alias for fetchListingDetails)
   * @param {string} listingId - Listing ID
   */
  fetchListing: async (listingId) => {
    return get().fetchListingDetails(listingId);
  },

  /**
   * Fetch multiple listings by their IDs
   * Useful for fetching BOGO free item names, related products, etc.
   * @param {string[]} listingIds - Array of listing IDs
   * @param {Object} options - Query options (e.g., fields to select)
   * @returns {Object} Result with listings array
   */
  fetchListingsByIds: async (listingIds, options = {}) => {
    try {
      if (!listingIds || listingIds.length === 0) {
        return { success: true, listings: [] };
      }

      const result = await listingService.getListingsByIds(listingIds, options);

      if (result.success) {
        return {
          success: true,
          listings: result.listings || [],
        };
      } else {
        return result;
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
    }
  },

  /**
   * Create listing
   * - Draft: creates main listing record directly (images optional)
   * - Active: uses publish orchestrator (full publish workflow)
   * @param {Object} listingData - Listing payload
   * @param {Object} options - Optional publish options
   */
  createListing: async (listingData, options = {}) => {
    set({ isLoading: true, error: null });

    try {
      const isDraft = listingData?.listing_status === "draft";
      const normalizedImages = Array.isArray(listingData?.images)
        ? listingData.images
        : Array.isArray(listingData?.listing_metadata?.images)
          ? listingData.listing_metadata.images
          : [];

      const normalizedData = {
        ...listingData,
        images: normalizedImages,
      };

      let listing = null;

      if (isDraft) {
        const slugBase = (
          normalizedData?.slug ||
          normalizedData?.title ||
          `draft-${Date.now()}`
        )
          .toString()
          .toLowerCase()
          .trim()
          .replace(/[^\w\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-");

        const listingPayload = {
          shop_id: normalizedData.shop_id,
          title: (normalizedData.title || "Untitled Draft").trim(),
          description: normalizedData.description?.trim() || null,
          slug: `${slugBase || "draft"}-${Date.now()}`,
          listing_type: normalizedData.listing_type || "physical",
          price: Number.isFinite(parseFloat(normalizedData.price))
            ? parseFloat(normalizedData.price)
            : 0,
          quantity: parseInt(normalizedData.quantity, 10) || 1,
          is_featured: !!normalizedData.is_featured,
          is_active: false,
          listing_status: "draft",
          meta_title: normalizedData.meta_title || null,
          meta_description: normalizedData.meta_description || null,
          listing_metadata: normalizedData.listing_metadata || {},
          published_at: null,
        };

        if (listingPayload.listing_type === "physical") {
          listingPayload.stock = parseInt(normalizedData.stock, 10) || 0;
          listingPayload.sku = normalizedData.sku || null;
          listingPayload.weight = normalizedData.weight
            ? parseFloat(normalizedData.weight)
            : null;
          listingPayload.dimensions = normalizedData.dimensions || {};
          listingPayload.shipping_required =
            normalizedData.shipping_required !== false;
        } else if (listingPayload.listing_type === "digital") {
          listingPayload.digital_file_url =
            normalizedData.digital_file_url || null;
          listingPayload.digital_file_size =
            normalizedData.digital_file_size || null;
          listingPayload.digital_file_type =
            normalizedData.digital_file_type || null;
          listingPayload.download_limit = normalizedData.download_limit || null;
        } else if (listingPayload.listing_type === "service") {
          listingPayload.is_online = !!normalizedData.is_online;
          listingPayload.booking_duration_minutes =
            parseInt(normalizedData.booking_duration_minutes, 10) || null;
          listingPayload.max_attendees =
            parseInt(normalizedData.max_attendees, 10) || 1;
          listingPayload.requires_approval = !!normalizedData.requires_approval;
        }

        const { data, error } = await supabase
          .from("listings")
          .insert(listingPayload)
          .select()
          .single();

        if (error || !data) {
          return {
            success: false,
            error: error?.message || "Failed to save draft",
            error_code: "DRAFT_CREATION_ERROR",
          };
        }

        listing = data;

        if (
          Array.isArray(normalizedData.categories) &&
          normalizedData.categories.length > 0
        ) {
          const categoryRows = normalizedData.categories
            .filter((item) => item?.category_id)
            .slice(0, 10)
            .map((item, index) => ({
              listing_id: listing.id,
              category_id: item.category_id,
              is_primary: index === 0 || !!item.is_primary,
            }));

          if (categoryRows.length > 0) {
            await supabase.from("category_assignments").insert(categoryRows);
          }
        }
      } else {
        const publishResult = await listingPublishOrchestrator.publishListing(
          normalizedData,
          {
            publishImmediately: true,
            rollbackOnFailure: true,
            ...options,
          },
        );

        if (!publishResult?.success || !publishResult?.listing_id) {
          return {
            success: false,
            error: publishResult?.error_details || "Failed to create listing",
            error_code: "PUBLISH_ORCHESTRATION_ERROR",
            details: publishResult,
          };
        }

        listing = publishResult?.detailed_results?.main_listing?.result
          ?.listing ||
          publishResult?.detailed_results?.main_listing?.listing || {
            id: publishResult.listing_id,
            ...normalizedData,
            listing_status: "active",
            is_active: true,
          };
      }

      set((state) => ({
        listings: [listing, ...state.listings],
        currentListing: listing,
        error: null,
      }));

      return {
        success: true,
        listing,
        listing_id: listing.id,
      };
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Update listing
   * @param {string} listingId - Listing ID
   * @param {Object} updateData - Data to update
   */
  updateListing: async (listingId, updateData, onProgress = null) => {
    set({ isLoading: true, error: null });

    try {
      // Check if updateData contains child tables (images, variations, attributes, materials)
      const hasChildTables =
        (updateData.images && Array.isArray(updateData.images)) ||
        (updateData.variations && Array.isArray(updateData.variations)) ||
        (updateData.attributes && Array.isArray(updateData.attributes)) ||
        (updateData.materials && Array.isArray(updateData.materials));

      let result;

      if (hasChildTables) {
        // Use comprehensive update for updates that include child tables
        console.log("🔄 Using comprehensive update with child tables");
        result = await listingService.updateListingWithDetails(
          listingId,
          updateData,
          onProgress,
        );
      } else {
        // Use simple update for main listing fields only
        console.log("🔄 Using simple update for main fields only");
        result = await listingService.updateListing(listingId, updateData);
      }

      if (result.success) {
        // Update in local state
        set((state) => ({
          listings: state.listings.map((listing) =>
            listing.id === listingId ? result.listing : listing,
          ),
          currentListing:
            state.currentListing?.id === listingId
              ? result.listing
              : state.currentListing,
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Delete listing
   * @param {string} listingId - Listing ID
   */
  deleteListing: async (listingId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.deleteListing(listingId);

      if (result.success) {
        // Remove from local state
        set((state) => ({
          listings: state.listings.filter(
            (listing) => listing.id !== listingId,
          ),
          currentListing:
            state.currentListing?.id === listingId
              ? null
              : state.currentListing,
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Update listing stock
   * @param {string} listingId - Listing ID
   * @param {number} quantityChange - Stock change
   * @param {string} variationId - Optional variation ID
   */
  updateListingStock: async (listingId, quantityChange, variationId = null) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.updateStock(
        listingId,
        quantityChange,
        variationId,
      );

      if (result.success) {
        // Update stock in local state if needed
        set((state) => ({
          listings: state.listings.map((listing) => {
            if (listing.id === listingId) {
              // Update stock information based on result
              return {
                ...listing,
                stock_quantity:
                  result.stock_info?.new_stock || listing.stock_quantity,
              };
            }
            return listing;
          }),
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch featured listings
   * @param {number} limit - Number of featured listings to fetch
   */
  fetchFeaturedListings: async (limit = 12) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getFeaturedListings(limit);

      if (result.success) {
        set({
          featuredListings: result.listings || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch popular tags
   * @param {number} limit - Number of tags to fetch
   */
  fetchPopularTags: async (limit = 20) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getPopularTags(limit);

      if (result.success) {
        set({
          popularTags: result.tags || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch listing recommendations
   * @param {string} listingId - Base listing ID
   * @param {number} limit - Number of recommendations
   */
  fetchRecommendations: async (listingId, limit = 6) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getRecommendations(listingId, limit);

      if (result.success) {
        set({
          recommendations: result.recommendations || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch shop sections with counts
   * @param {string} shopId - Shop ID
   */
  fetchShopSectionsWithCounts: async (shopId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getShopSectionsWithCounts(shopId);

      if (result.success) {
        set({
          shopSections: result.sections || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Fetch listings by type
   * @param {string} listingType - Type of listings
   * @param {number} limit - Number of listings
   * @param {number} offset - Offset for pagination
   */
  fetchListingsByType: async (listingType, limit = 20, offset = 0) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingService.getListingsByType(
        listingType,
        limit,
        offset,
      );

      if (result.success) {
        set({
          listings: result.listings || [],
          pagination: {
            ...get().pagination,
            total: result.count || 0,
            hasMore: result.has_more || false,
          },
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Set filters
   * @param {Object} newFilters - Filters to apply
   */
  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    }));
  },

  /**
   * Clear filters
   */
  clearFilters: () => {
    set({
      filters: {
        listing_type: null,
        shop_id: null,
        min_price: null,
        max_price: null,
        tags: [],
        is_featured: null,
        search_term: null,
        is_active: null,
        listing_status: null,
      },
    });
  },

  /**
   * Reset pagination
   */
  resetPagination: () => {
    set({
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        hasMore: true,
      },
    });
  },

  /**
   * Clear listings state
   */
  clearListings: () => {
    set({
      listings: [],
      currentListing: null,
      error: null,
      isLoading: false,
    });
  },

  /**
   * Clear all data
   */
  clearAllData: () => {
    set({
      listings: [],
      currentListing: null,
      featuredListings: [],
      popularTags: [],
      recommendations: [],
      shopSections: [],
      error: null,
      isLoading: false,
    });
  },

  /**
   * Clear error state
   */
  clearError: () => {
    set({ error: null });
  },

  /**
   * Reset entire store
   */
  reset: () => {
    set({
      listings: [],
      currentListing: null,
      featuredListings: [],
      popularTags: [],
      recommendations: [],
      shopSections: [],
      isLoading: false,
      error: null,
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        hasMore: true,
      },
      filters: {
        listing_type: null,
        shop_id: null,
        min_price: null,
        max_price: null,
        tags: [],
        is_featured: null,
        search_term: null,
        is_active: null,
        listing_status: null,
      },
    });
  },
}));

// Store for managing listing images
export const useListingImagesStore = create((set, get) => ({
  // State
  images: [],
  isLoading: false,
  error: null,

  // Actions
  /**
   * Fetch images for a listing
   * @param {string} listingId - Listing ID
   */
  fetchImages: async (listingId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingImagesService.getImages(listingId);

      if (result.success) {
        set({
          images: result.images || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Add image to listing
   * @param {string} listingId - Listing ID
   * @param {Object} imageData - Image information
   */
  addImage: async (listingId, imageData) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingImagesService.addImage(listingId, imageData);

      if (result.success) {
        set((state) => ({
          images: [...state.images, result.image],
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Update image
   * @param {string} imageId - Image ID
   * @param {Object} updateData - Data to update
   */
  updateImage: async (imageId, updateData) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingImagesService.updateImage(
        imageId,
        updateData,
      );

      if (result.success) {
        set((state) => ({
          images: state.images.map((image) =>
            image.id === imageId ? result.image : image,
          ),
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Delete image
   * @param {string} imageId - Image ID
   */
  deleteImage: async (imageId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingImagesService.deleteImage(imageId);

      if (result.success) {
        set((state) => ({
          images: state.images.filter((image) => image.id !== imageId),
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Reorder images
   * @param {string} listingId - Listing ID
   * @param {Array} imageOrder - Array of image IDs in desired order
   */
  reorderImages: async (listingId, imageOrder) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingImagesService.reorderImages(
        listingId,
        imageOrder,
      );

      if (result.success) {
        // Reorder images in local state
        const reorderedImages = imageOrder
          .map((imageId) => get().images.find((image) => image.id === imageId))
          .filter(Boolean);

        set({
          images: reorderedImages,
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Clear images state
   */
  clearImages: () => {
    set({
      images: [],
      error: null,
      isLoading: false,
    });
  },

  /**
   * Clear error state
   */
  clearError: () => {
    set({ error: null });
  },
}));

// Store for managing listing variations
export const useListingVariationsStore = create((set, get) => ({
  // State
  variations: [],
  isLoading: false,
  error: null,

  // Actions
  /**
   * Fetch variations for a listing
   * @param {string} listingId - Listing ID
   */
  fetchVariations: async (listingId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingVariationsService.getVariations(listingId);

      if (result.success) {
        set({
          variations: result.variations || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Add variation to listing
   * @param {string} listingId - Listing ID
   * @param {Object} variationData - Variation information
   */
  addVariation: async (listingId, variationData) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingVariationsService.addVariation(
        listingId,
        variationData,
      );

      if (result.success) {
        set((state) => ({
          variations: [...state.variations, result.variation],
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Update variation
   * @param {string} variationId - Variation ID
   * @param {Object} updateData - Data to update
   */
  updateVariation: async (variationId, updateData) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingVariationsService.updateVariation(
        variationId,
        updateData,
      );

      if (result.success) {
        set((state) => ({
          variations: state.variations.map((variation) =>
            variation.id === variationId ? result.variation : variation,
          ),
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Delete variation
   * @param {string} variationId - Variation ID
   */
  deleteVariation: async (variationId) => {
    set({ isLoading: true, error: null });

    try {
      const result =
        await listingVariationsService.deleteVariation(variationId);

      if (result.success) {
        set((state) => ({
          variations: state.variations.filter(
            (variation) => variation.id !== variationId,
          ),
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Clear variations state
   */
  clearVariations: () => {
    set({
      variations: [],
      error: null,
      isLoading: false,
    });
  },

  /**
   * Clear error state
   */
  clearError: () => {
    set({ error: null });
  },
}));

// Store for managing listing attributes
export const useListingAttributesStore = create((set, get) => ({
  // State
  attributes: [],
  isLoading: false,
  error: null,

  // Actions
  /**
   * Fetch attributes for a listing
   * @param {string} listingId - Listing ID
   */
  fetchAttributes: async (listingId) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingAttributesService.getAttributes(listingId);

      if (result.success) {
        set({
          attributes: result.attributes || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Add attribute to listing
   * @param {string} listingId - Listing ID
   * @param {Object} attributeData - Attribute information
   */
  addAttribute: async (listingId, attributeData) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingAttributesService.addAttribute(
        listingId,
        attributeData,
      );

      if (result.success) {
        set((state) => ({
          attributes: [...state.attributes, result.attribute],
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Update attribute
   * @param {string} attributeId - Attribute ID
   * @param {Object} updateData - Data to update
   */
  updateAttribute: async (attributeId, updateData) => {
    set({ isLoading: true, error: null });

    try {
      const result = await listingAttributesService.updateAttribute(
        attributeId,
        updateData,
      );

      if (result.success) {
        set((state) => ({
          attributes: state.attributes.map((attribute) =>
            attribute.id === attributeId ? result.attribute : attribute,
          ),
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Delete attribute
   * @param {string} attributeId - Attribute ID
   */
  deleteAttribute: async (attributeId) => {
    set({ isLoading: true, error: null });

    try {
      const result =
        await listingAttributesService.deleteAttribute(attributeId);

      if (result.success) {
        set((state) => ({
          attributes: state.attributes.filter(
            (attribute) => attribute.id !== attributeId,
          ),
          error: null,
        }));
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      const errorResult = {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
      set({ error: error.message });
      return errorResult;
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Clear attributes state
   */
  clearAttributes: () => {
    set({
      attributes: [],
      error: null,
      isLoading: false,
    });
  },

  /**
   * Clear error state
   */
  clearError: () => {
    set({ error: null });
  },
}));

// Store for managing shop sections
export const useShopSectionsStore = create((set, get) => ({
  // State
  sections: [],
  isLoading: false,
  error: null,

  // Actions
  /**
   * Fetch sections for a business
   * @param {string} businessId - Business ID
   * @param {boolean} activeOnly - Only return active sections
   */
  fetchSections: async (businessId, activeOnly = true) => {
    set({ isLoading: true, error: null });

    try {
      const result = await shopSectionsService.getBusinessSections(
        businessId,
        activeOnly,
      );

      if (result.success) {
        set({
          sections: result.sections || [],
          error: null,
        });
      } else {
        set({ error: result.error });
      }

      return result;
    } catch (error) {
      set({ error: error.message });
      return {
        success: false,
        error: error.message,
        error_code: "STORE_ERROR",
      };
    } finally {
      set({ isLoading: false });
    }
  },

  /**
   * Clear sections state
   */
  clearSections: () => {
    set({
      sections: [],
      error: null,
      isLoading: false,
    });
  },

  /**
   * Clear error state
   */
  clearError: () => {
    set({ error: null });
  },
}));

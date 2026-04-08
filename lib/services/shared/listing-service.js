/**
 * Marketplace Listing Service
 * Comprehensive service for managing marketplace listings (physical, digital, service)
 *
 * Note: Listing creation is now handled by listing-publish-orchestrator.js
 * This service focuses on reading, updating, and managing existing listings
 *  * Database Schema: Aligned with public.listings table and related marketplace tables
 * Uses database views (active_listings_view, listing_details_view, featured_listings_view)
 * and functions (get_shop_listings, search_listings, get_popular_tags, etc.)
 *
 * Core Functions:
 * - getShopListings: Get listings for a specific shop using get_shop_listings()
 * - searchListings: Search listings using search_listings() function
 * - getPublicListings: Get public listings with filtering/search
 * - getListingDetails: Get detailed listing using listing_details_view
 * - updateListing: Update existing listing
 * - deleteListing: Delete listing
 * - getFeaturedListings: Get featured listings using featured_listings_view
 * - getPopularTags: Get popular tags using get_popular_tags()
 * - getRecommendations: Get listing recommendations using get_listing_recommendations()
 * - updateStock: Update stock using update_listing_stock() function
 */

import { supabase } from "@/lib/supabase";
import { listingImagesService } from "./listing-images-service";
import { USER_ROLES } from "@/lib/constants";

export const listingService = {
  /**
   * Check whether a user has admin role.
   * @param {string} userId
   * @returns {Promise<boolean>}
   */
  async _isAdminUser(userId) {
    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      if (error) return false;

      return (
        profile?.role === USER_ROLES.ADMIN ||
        profile?.role === "admin" ||
        profile?.role === "ADMIN"
      );
    } catch {
      return false;
    }
  },

  /**
   * Verify listing management access for owner/admin.
   * @param {string} listingId
   * @param {string} userId
   * @returns {Promise<Object>}
   */
  async _verifyListingManageAccess(listingId, userId) {
    const { data: ownerListing, error: ownerError } = await supabase
      .from("listings")
      .select(
        `
          id,
          shop_id,
          shops!inner(user_id)
        `,
      )
      .eq("id", listingId)
      .eq("shops.user_id", userId)
      .maybeSingle();

    if (ownerListing) {
      return {
        success: true,
        listing: ownerListing,
        access_type: "owner",
      };
    }

    const isAdmin = await this._isAdminUser(userId);
    if (!isAdmin) {
      return {
        success: false,
        error: ownerError?.message || "Listing not found or access denied",
        error_code: "LISTING_ACCESS_DENIED",
      };
    }

    const { data: listing, error: listingError } = await supabase
      .from("listings")
      .select("id, shop_id")
      .eq("id", listingId)
      .maybeSingle();

    if (listingError || !listing) {
      return {
        success: false,
        error: "Listing not found",
        error_code: "LISTING_NOT_FOUND",
      };
    }

    return {
      success: true,
      listing,
      access_type: "admin",
    };
  },

  /**
   * Get listings for a shop
   * @param {string} shopId - Shop ID
   * @param {Object} options - Query options (type, status, limit, offset)
   * @returns {Object} Result with listings array
   */
  async getShopListings(shopId, options = {}) {
    try {
      const {
        listing_type = null,
        is_active = true,
        is_online = null,
        limit = 50,
        offset = 0,
        search_term = null,
        min_price = null,
        max_price = null,
        listing_status = null,
        similarity_threshold = 0.3,
        include_images = false,
        include_variations = false,
      } = options;

      // Get current user to check ownership
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the shop
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", shopId)
        .eq("user_id", user.id)
        .single();

      if (shopError || !shop) {
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      // Use database function for optimized queries
      let listings, queryError;

      try {
        const { data: functionResult, error: functionError } =
          await supabase.rpc("get_shop_listings", {
            p_shop_id: shopId,
            p_listing_type: listing_type,
            p_is_active: is_active,
            p_is_online: is_online,
            p_limit: limit,
            p_offset: offset,
            p_search_term: search_term,
            p_min_price: min_price,
            p_max_price: max_price,
            p_listing_status: listing_status,
            p_similarity_threshold: similarity_threshold,
          });

        if (!functionError) {
          listings = functionResult;
        } else {
          throw functionError;
        }
      } catch (dbFunctionError) {
        // Fallback to direct query if function doesn't exist or fails
        let query = supabase
          .from("listings")
          .select(
            `
          *,
          ${include_images ? "listing_images:listing_images(*)," : ""}
          ${
            include_variations
              ? "listing_variations:listing_variations(*),"
              : ""
          }
          shop:shops(shop_name, verified, shop_currency)
        `,
          )
          .eq("shop_id", shopId)
          .order("is_featured", { ascending: false })
          .order("created_at", { ascending: false });

        // Apply filters
        if (listing_type) {
          query = query.eq("listing_type", listing_type);
        }
        if (is_active !== null) {
          query = query.eq("is_active", is_active);
        }
        if (is_online !== null) {
          query = query.eq("is_online", is_online);
        }
        if (min_price) {
          query = query.gte("price", min_price);
        }
        if (max_price) {
          query = query.lte("price", max_price);
        }
        if (listing_status) {
          query = query.eq("listing_status", listing_status);
        }
        if (search_term) {
          query = query.textSearch("title", search_term, {
            type: "plain",
            config: "english",
          });
        }

        // Apply pagination
        query = query.range(offset, offset + limit - 1);

        const { data: fallbackListings, error: fallbackError } = await query;
        listings = fallbackListings;
        queryError = fallbackError;
      }

      if (queryError) {
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      return {
        success: true,
        listings: listings || [],
        count: listings.length,
        has_more: listings.length === limit,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get public listings (for marketplace display)
   * @param {Object} filters - Search and filter options
   * @returns {Object} Result with listings array
   */
  async getPublicListings(filters = {}) {
    //console.log('🌐 ListingService.getPublicListings - Fetching public listings')

    try {
      const {
        search_term = null,
        listing_type = null,
        shop_id = null,
        min_price = null,
        max_price = null,
        tags = null,
        is_featured = null,
        limit = 50,
        offset = 0,
        sort_by = "created_at",
        sort_order = "desc",
      } = filters;

      // Use the search function if search term is provided
      if (search_term) {
        const { data: listings, error: searchError } = await supabase.rpc(
          "search_listings",
          {
            p_search_term: search_term,
            p_listing_type: listing_type,
            p_shop_id: shop_id,
            p_min_price: min_price,
            p_max_price: max_price,
            p_tags: tags,
            p_is_featured: is_featured,
            p_limit: limit,
            p_offset: offset,
          },
        );

        if (searchError) {
          //console.error('🌐 ListingService.getPublicListings - Search error:', searchError)
          return {
            success: false,
            error: searchError.message,
            error_code: "SEARCH_ERROR",
          };
        }

        return {
          success: true,
          listings: listings || [],
          count: listings.length,
          has_more: listings.length === limit,
        };
      }

      // Build regular query for listings
      let query = supabase.from("active_listings_view").select("*"); // Apply filters
      if (listing_type) {
        query = query.eq("listing_type", listing_type);
      }
      if (shop_id) {
        query = query.eq("shop_id", shop_id);
      }
      if (min_price !== null) {
        query = query.gte("price", min_price);
      }
      if (max_price !== null) {
        query = query.lte("price", max_price);
      }
      if (is_featured !== null) {
        query = query.eq("is_featured", is_featured);
      }
      if (tags && tags.length > 0) {
        query = query.overlaps("tags", tags);
      }

      // Apply sorting
      const ascending = sort_order === "asc";
      if (sort_by === "price") {
        query = query.order("price", { ascending });
      } else if (sort_by === "title") {
        query = query.order("title", { ascending });
      } else {
        query = query
          .order("is_featured", { ascending: false })
          .order("created_at", { ascending });
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data: listings, error: queryError } = await query;

      if (queryError) {
        console.error(
          "🌐 ListingService.getPublicListings - Query error:",
          queryError,
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log(`🌐 ListingService.getPublicListings - Found ${listings.length} listings`)

      return {
        success: true,
        listings: listings || [],
        count: listings.length,
        has_more: listings.length === limit,
      };
    } catch (error) {
      console.error(
        "🌐 ListingService.getPublicListings - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get detailed listing information
   * @param {string} listingId - Listing ID
   * @param {string} slug - Optional slug for public access
   * @returns {Object} Result with detailed listing info
   */
  async getListingDetails(listingId, slug = null) {
    //console.log('🔍 ListingService.getListingDetails - Fetching listing:', listingId || slug)

    try {
      let query = supabase.from("listing_details_view").select("*");

      if (listingId) {
        query = query.eq("id", listingId);
      } else if (slug) {
        query = query.eq("slug", slug);
      } else {
        return {
          success: false,
          error: "Either listingId or slug must be provided",
          error_code: "MISSING_IDENTIFIER",
        };
      }

      const { data: listing, error: queryError } = await query.single();

      if (queryError) {
        if (queryError.code === "PGRST116") {
          return {
            success: false,
            error: "Listing not found",
            error_code: "LISTING_NOT_FOUND",
          };
        }
        console.error(
          "🔍 ListingService.getListingDetails - Query error:",
          queryError,
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Fetch category_assignments separately as they're not in listing_details_view
      const { data: categoryAssignments, error: categoryError } = await supabase
        .from("category_assignments")
        .select("category_id, is_primary")
        .eq("listing_id", listing.id);

      if (categoryError) {
        console.error(
          "🔍 ListingService.getListingDetails - Category fetch error:",
          categoryError,
        );
      }

      // Add category_assignments to listing
      listing.category_assignments = categoryAssignments || [];

      //console.log('🔍 ListingService.getListingDetails - Listing found:', listing.title)

      return {
        success: true,
        listing: listing,
      };
    } catch (error) {
      //console.error('🔍 ListingService.getListingDetails - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get multiple listings by their IDs
   * Useful for fetching BOGO free item names, related products, etc.
   * @param {string[]} listingIds - Array of listing IDs
   * @param {Object} options - Query options (fields: fields to select)
   * @returns {Object} Result with listings array
   */
  async getListingsByIds(listingIds, options = {}) {
    try {
      if (!listingIds || listingIds.length === 0) {
        return {
          success: true,
          listings: [],
        };
      }

      // Include slug by default for generating product URLs
      const { fields = "id, title, slug" } = options;

      // Try active_listings_view first (public, active listings)
      const { data: activeListings, error: activeError } = await supabase
        .from("active_listings_view")
        .select(fields)
        .in("id", listingIds);

      if (activeError) {
        return {
          success: false,
          error: activeError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      const foundIds = new Set((activeListings || []).map((l) => String(l.id)));
      const missingIds = listingIds.filter((id) => !foundIds.has(String(id)));

      // Fallback to listings table for any missing (inactive/draft items)
      let fallbackListings = [];
      if (missingIds.length > 0) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from("listings")
          .select(fields)
          .in("id", missingIds);

        if (!fallbackError && fallbackData) {
          fallbackListings = fallbackData;
        }
      }

      const allListings = [...(activeListings || []), ...fallbackListings];

      return {
        success: true,
        listings: allListings,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update listing
   * @param {string} listingId - Listing ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated listing
   */
  async updateListing(listingId, updateData) {
    //console.log('✏️ ListingService.updateListing - Updating listing:', listingId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify owner/admin access without strict single-row assumptions
      const accessCheck = await this._verifyListingManageAccess(
        listingId,
        user.id,
      );
      if (!accessCheck.success) {
        return accessCheck;
      }

      // Clean update data (remove undefined values)
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined),
      );

      //console.log('✏️ ListingService.updateListing - Update payload:', cleanUpdateData)

      // Update the listing
      const { data: updatedListing, error: updateError } = await supabase
        .from("listings")
        .update(cleanUpdateData)
        .eq("id", listingId)
        .select()
        .single();

      if (updateError) {
        console.error(
          "✏️ ListingService.updateListing - Update error:",
          updateError,
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log('✏️ ListingService.updateListing - Listing updated successfully')

      return {
        success: true,
        listing: updatedListing,
        message: "Listing updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ ListingService.updateListing - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Delete listing
   * @param {string} listingId - Listing ID
   * @returns {Object} Result with success/error status
   */
  async deleteListing(listingId) {
    //console.log('🗑️ ListingService.deleteListing - Deleting listing:', listingId)

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing
      const { data: listing, error: listingError } = await supabase
        .from("listings")
        .select(
          `
                id,
                title,
                shop_id,
                shops!inner(user_id)
              `,
        )
        .eq("id", listingId)
        .eq("shops.user_id", user.id)
        .single();

      if (listingError || !listing) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      // Delete the listing (cascade will handle related records)
      const { error: deleteError } = await supabase
        .from("listings")
        .delete()
        .eq("id", listingId);

      if (deleteError) {
        console.error(
          "🗑️ ListingService.deleteListing - Delete error:",
          deleteError,
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log('🗑️ ListingService.deleteListing - Listing deleted successfully:', listing.title)

      return {
        success: true,
        message: `Listing "${listing.title}" deleted successfully`,
      };
    } catch (error) {
      //console.error('🗑️ ListingService.deleteListing - Unexpected error:', error)
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get featured listings using database view
   * @param {number} limit - Number of listings to fetch
   * @returns {Object} Result with featured listings
   */
  async getFeaturedListings(limit = 12) {
    //console.log('⭐ ListingService.getFeaturedListings - Fetching featured listings')

    try {
      const { data: listings, error: queryError } = await supabase
        .from("featured_listings_view")
        .select("*")
        .limit(limit);

      if (queryError) {
        console.error(
          "⭐ ListingService.getFeaturedListings - Query error:",
          queryError,
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log(`⭐ ListingService.getFeaturedListings - Found ${listings?.length || 0} featured listings`)

      return {
        success: true,
        listings: listings || [],
      };
    } catch (error) {
      console.error(
        "⭐ ListingService.getFeaturedListings - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get popular tags using database function
   * @param {number} limit - Number of tags to fetch
   * @returns {Object} Result with popular tags
   */
  async getPopularTags(limit = 20) {
    //console.log('🏷️ ListingService.getPopularTags - Fetching popular tags')

    try {
      // Try RPC first (if function exists in DB)
      const { data: rpcTags, error: rpcError } = await supabase.rpc(
        "get_popular_tags",
        {
          p_limit: limit,
        },
      );

      if (!rpcError && Array.isArray(rpcTags)) {
        return {
          success: true,
          tags: rpcTags || [],
        };
      }

      // Fallback: derive popular tags from listing_tags table
      const { data: tagRows, error: tagError } = await supabase
        .from("listing_tags")
        .select("tag_name")
        .limit(2000);

      if (tagError) {
        console.error(
          "🏷️ ListingService.getPopularTags - Fallback query error:",
          tagError,
        );
        return {
          success: false,
          error: tagError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      const counts = new Map();
      for (const row of tagRows || []) {
        const t = (row.tag_name || "").trim();
        if (!t) continue;
        counts.set(t, (counts.get(t) || 0) + 1);
      }
      const sorted = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([name]) => name);

      return {
        success: true,
        tags: sorted,
      };
    } catch (error) {
      console.error(
        "🏷️ ListingService.getPopularTags - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get listing recommendations using database function
   * @param {string} listingId - Base listing ID for recommendations
   * @param {number} limit - Number of recommendations
   * @returns {Object} Result with recommended listings
   */
  async getRecommendations(listingId, limit = 6) {
    //console.log('💡 ListingService.getRecommendations - Getting recommendations for:', listingId)

    try {
      const { data: recommendations, error: queryError } = await supabase.rpc(
        "get_listing_recommendations",
        {
          p_listing_id: listingId,
          p_limit: limit,
        },
      );

      if (queryError) {
        console.error(
          "💡 ListingService.getRecommendations - Query error:",
          queryError,
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log(`💡 ListingService.getRecommendations - Found ${recommendations?.length || 0} recommendations`)

      return {
        success: true,
        recommendations: recommendations || [],
      };
    } catch (error) {
      console.error(
        "💡 ListingService.getRecommendations - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update listing stock using database function
   * @param {string} listingId - Listing ID
   * @param {number} quantityChange - Stock change (positive to add, negative to subtract)
   * @param {string} variationId - Optional variation ID
   * @returns {Object} Result with stock update info
   */
  async updateStock(listingId, quantityChange, variationId = null) {
    //console.log('📦 ListingService.updateStock - Updating stock for listing:', listingId)

    try {
      const { data: result, error: updateError } = await supabase.rpc(
        "update_listing_stock",
        {
          p_listing_id: listingId,
          p_quantity_change: quantityChange,
          p_variation_id: variationId,
        },
      );

      if (updateError) {
        console.error(
          "📦 ListingService.updateStock - Update error:",
          updateError,
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "STOCK_UPDATE_ERROR",
        };
      }

      // Parse the JSONB result
      const updateResult =
        typeof result === "string" ? JSON.parse(result) : result;

      if (!updateResult.success) {
        return {
          success: false,
          error: updateResult.error,
          error_code: "STOCK_UPDATE_FAILED",
        };
      }

      //console.log('📦 ListingService.updateStock - Stock updated successfully')

      return {
        success: true,
        result: updateResult,
      };
    } catch (error) {
      console.error("📦 ListingService.updateStock - Unexpected error:", error);
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get shop sections with listing counts using database function
   * @param {string} shopId - Shop ID
   * @returns {Object} Result with shop sections and counts
   */
  async getShopSectionsWithCounts(shopId) {
    //console.log('📂 ListingService.getShopSectionsWithCounts - Getting sections for shop:', shopId)

    try {
      const { data: sections, error: queryError } = await supabase.rpc(
        "get_shop_sections_with_counts",
        {
          p_shop_id: shopId,
        },
      );

      if (queryError) {
        console.error(
          "📂 ListingService.getShopSectionsWithCounts - Query error:",
          queryError,
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log(`📂 ListingService.getShopSectionsWithCounts - Found ${sections?.length || 0} sections`)

      return {
        success: true,
        sections: sections || [],
      };
    } catch (error) {
      console.error(
        "📂 ListingService.getShopSectionsWithCounts - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get listings by type using database views
   * @param {string} listingType - Type of listings ('physical', 'digital', 'service')
   * @param {number} limit - Number of listings to fetch
   * @param {number} offset - Offset for pagination
   * @returns {Object} Result with listings of specified type
   */
  async getListingsByType(listingType, limit = 20, offset = 0) {
    //console.log(`📋 ListingService.getListingsByType - Fetching ${listingType} listings`)

    try {
      // Validate listing type
      const validTypes = ["physical", "digital", "service"];
      if (!validTypes.includes(listingType)) {
        return {
          success: false,
          error: "Invalid listing type. Must be physical, digital, or service",
          error_code: "INVALID_LISTING_TYPE",
        };
      }

      // Use type-specific views for better performance
      const viewName = `${listingType}_listings_view`;

      const { data: listings, error: queryError } = await supabase
        .from(viewName)
        .select("*")
        .range(offset, offset + limit - 1);

      if (queryError) {
        console.error(
          `📋 ListingService.getListingsByType - Query error for ${listingType}:`,
          queryError,
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log(`📋 ListingService.getListingsByType - Found ${listings?.length || 0} ${listingType} listings`)

      return {
        success: true,
        listings: listings || [],
        count: listings?.length || 0,
        has_more: (listings?.length || 0) === limit,
        listing_type: listingType,
      };
    } catch (error) {
      console.error(
        `📋 ListingService.getListingsByType - Unexpected error for ${listingType}:`,
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get listings for current user's shops (alias for getMyListings)
   * @param {Object} options - Query options
   * @returns {Object} Result with user's listings
   */
  async getMyListings(options = {}) {
    //console.log('👤 ListingService.getMyListings - Fetching current user listings')

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      const {
        listing_type = null,
        listing_status = null,
        is_active = null,
        limit = 50,
        offset = 0,
      } = options;

      // Get user's shops first
      const { data: shops, error: shopsError } = await supabase
        .from("shops")
        .select("id")
        .eq("user_id", user.id);

      if (shopsError) {
        console.error(
          "👤 ListingService.getMyListings - Shops error:",
          shopsError,
        );
        return {
          success: false,
          error: shopsError.message,
          error_code: "SHOPS_ERROR",
        };
      }

      if (!shops || shops.length === 0) {
        return {
          success: true,
          listings: [],
          count: 0,
          has_more: false,
        };
      }

      // Get listings for all user's shops
      const shopIds = shops.map((shop) => shop.id);
      let query = supabase
        .from("listings")
        .select(
          `
          *,
          listing_images:listing_images(*),
          shop:shops(shop_name, verified, shop_currency)
        `,
        )
        .in("shop_id", shopIds)
        .order("created_at", { ascending: false });

      // Apply filters
      if (listing_type) {
        query = query.eq("listing_type", listing_type);
      }
      if (is_active !== null) {
        query = query.eq("is_active", is_active);
      }
      if (listing_status) {
        query = query.eq("listing_status", listing_status);
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data: listings, error: queryError } = await query;

      if (queryError) {
        console.error(
          "👤 ListingService.getMyListings - Query error:",
          queryError,
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      //console.log(`👤 ListingService.getMyListings - Found ${listings?.length || 0} listings`)

      return {
        success: true,
        listings: listings || [],
        count: listings?.length || 0,
        has_more: (listings?.length || 0) === limit,
      };
    } catch (error) {
      console.error(
        "👤 ListingService.getMyListings - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get single listing (alias for getListingDetails)
   * @param {string} listingId - Listing ID
   * @returns {Object} Result with listing details
   */
  async getListing(listingId) {
    return this.getListingDetails(listingId);
  },

  /**
   * Update listing with all related data (images, variations, attributes, materials)
   * Comprehensive update that handles main listing and all child tables
   * @param {string} listingId - Listing ID
   * @param {Object} updateData - Complete update data including child tables
   * @param {Function} onProgress - Optional progress callback for image verification
   * @returns {Object} Result with updated listing
   */
  async updateListingWithDetails(listingId, updateData, onProgress = null) {
    console.log(
      "✏️ ListingService.updateListingWithDetails - Starting comprehensive update:",
      listingId,
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify owner/admin access without strict single-row assumptions
      const accessCheck = await this._verifyListingManageAccess(
        listingId,
        user.id,
      );
      if (!accessCheck.success) {
        return accessCheck;
      }

      const updateResults = {
        listing: null,
        images: { updated: 0, added: 0, deleted: 0 },
        variations: { updated: 0, added: 0, deleted: 0 },
        attributes: { updated: 0, added: 0, deleted: 0 },
        materials: { updated: 0, added: 0, deleted: 0 },
        categories: { assigned: 0, deleted: 0 },
      };

      // Step 1: Update main listing fields
      // Filter out related table fields that shouldn't be sent to listings table
      const listingFields = { ...updateData };
      delete listingFields.images;
      delete listingFields.variations;
      delete listingFields.attributes;
      delete listingFields.materials;
      delete listingFields.categories; // Categories are stored in category_assignments table

      const cleanListingData = Object.fromEntries(
        Object.entries(listingFields).filter(
          ([_, value]) => value !== undefined,
        ),
      );

      if (Object.keys(cleanListingData).length > 0) {
        const { data: updatedListing, error: updateError } = await supabase
          .from("listings")
          .update(cleanListingData)
          .eq("id", listingId)
          .select()
          .single();

        if (updateError) {
          console.error(
            "✏️ ListingService.updateListingWithDetails - Main listing update error:",
            updateError,
          );
          return {
            success: false,
            error: updateError.message,
            error_code: "DATABASE_ERROR",
          };
        }

        updateResults.listing = updatedListing;
        console.log("✅ Main listing updated");
      }

      // Step 2: Update images if provided
      if (updateData.images && Array.isArray(updateData.images)) {
        const imagesResult = await this._updateListingImages(
          listingId,
          updateData.images,
          onProgress,
        );
        updateResults.images = imagesResult;
        console.log("✅ Images updated:", imagesResult);
      }

      // Step 3: Update variations if provided
      if (updateData.variations && Array.isArray(updateData.variations)) {
        const variationsResult = await this._updateListingVariations(
          listingId,
          updateData.variations,
        );
        updateResults.variations = variationsResult;
        console.log("✅ Variations updated:", variationsResult);
      }

      // Step 4: Update attributes if provided
      if (updateData.attributes && Array.isArray(updateData.attributes)) {
        const attributesResult = await this._updateListingAttributes(
          listingId,
          updateData.attributes,
        );
        updateResults.attributes = attributesResult;
        console.log("✅ Attributes updated:", attributesResult);
      }

      // Step 5: Update materials if provided
      if (updateData.materials && Array.isArray(updateData.materials)) {
        const materialsResult = await this._updateListingMaterials(
          listingId,
          updateData.materials,
        );
        updateResults.materials = materialsResult;
        console.log("✅ Materials updated:", materialsResult);
      }

      // Step 6: Update categories if provided (uses category_assignments table)
      if (updateData.categories && Array.isArray(updateData.categories)) {
        const categoriesResult = await this._updateListingCategories(
          listingId,
          updateData.categories,
        );
        updateResults.categories = categoriesResult;
        console.log("✅ Categories updated:", categoriesResult);
      }

      console.log(
        "✏️ ListingService.updateListingWithDetails - Complete update results:",
        updateResults,
      );

      return {
        success: true,
        listing: updateResults.listing,
        updateResults,
        message: "Listing and related data updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ ListingService.updateListingWithDetails - Unexpected error:",
        error,
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update listing images - delete old, add new with NSFW verification
   * Uses listingImagesService for consistent validation and storage management
   * @param {string} listingId - Listing ID
   * @param {Array} newImages - New images array (can include File objects or existing image records)
   * @param {Function} onProgress - Optional progress callback (status, details)
   * @returns {Object} Update result
   * @private
   */
  async _updateListingImages(listingId, newImages, onProgress = null) {
    const result = { updated: 0, added: 0, deleted: 0, errors: [] };

    try {
      console.log("🔍 _updateListingImages called with:", {
        listingId,
        imageCount: newImages.length,
        imageTypes: newImages.map((img) => {
          if (img instanceof File) return "File";
          if (img.id) return "Existing (has id)";
          if (img.url || img.image_url) return "URL only";
          return "Unknown";
        }),
      });

      // Get existing images using the service
      const response = await listingImagesService.getImages(listingId);
      const existingImagesInDb = response.success ? response.images || [] : [];
      const existingImageIds = existingImagesInDb.map((img) => img.id);
      const newImageIds = newImages
        .filter((img) => img.id)
        .map((img) => img.id);

      // Delete images that are no longer in the new list
      const imagesToDelete = existingImageIds.filter(
        (id) => !newImageIds.includes(id),
      );

      for (const imageId of imagesToDelete) {
        try {
          await listingImagesService.deleteImage(imageId);
          result.deleted++;
        } catch (error) {
          result.errors.push(`Delete error: ${error.message}`);
        }
      }

      // Separate new file uploads from existing images
      // New images can be:
      // 1. Direct File objects (from drag-drop)
      // 2. Objects with a 'file' property (from ListingImages component)
      // 3. Objects with blob/data URLs that have the File stored
      const newFileUploads = [];
      const existingImages = [];

      for (const img of newImages) {
        // Case 1: Direct File object
        if (img instanceof File) {
          newFileUploads.push(img);
        }
        // Case 2: Object with file property (from ListingImages component)
        else if (img.file && img.file instanceof File) {
          newFileUploads.push(img.file);
        }
        // Case 3: Existing image with valid URL and ID
        else if (img.id && !img.id.startsWith("temp_")) {
          existingImages.push(img);
        }
        // Case 4: Object with valid http/https URL (no file to upload)
        else {
          const url = img.url || img.image_url;
          if (
            url &&
            (url.startsWith("http://") || url.startsWith("https://"))
          ) {
            existingImages.push(img);
          } else {
            console.warn("⚠️ Skipping image with invalid data:", {
              hasId: !!img.id,
              hasFile: !!img.file,
              url: url?.substring(0, 50),
            });
            result.errors.push(`Skipped invalid image data`);
          }
        }
      }

      console.log("📊 Image categorization:", {
        newFiles: newFileUploads.length,
        existing: existingImages.length,
        total: newImages.length,
      });

      // Upload new files with NSFW verification via batchUploadImages
      if (newFileUploads.length > 0) {
        try {
          // Pass progress callback to batchUploadImages for real-time updates
          const uploadResults = await listingImagesService.batchUploadImages(
            newFileUploads,
            listingId,
            onProgress, // Pass through the progress callback
          );

          if (uploadResults.success) {
            const uploadedImages = uploadResults.images || [];

            // Add uploaded images to database
            for (const uploadedImage of uploadedImages) {
              try {
                console.log("📝 Preparing to add image to DB:", {
                  url: uploadedImage.url,
                  fileSize: uploadedImage.fileSize,
                  fileType: uploadedImage.fileType,
                  width: uploadedImage.width,
                  height: uploadedImage.height,
                });

                const addResult = await listingImagesService.addImage(
                  listingId,
                  {
                    image_url: uploadedImage.url,
                    alt_text: null,
                    is_primary: false,
                    display_order: 0,
                    file_size: uploadedImage.fileSize,
                    width: uploadedImage.width,
                    height: uploadedImage.height,
                    image_type: uploadedImage.fileType,
                  },
                );

                if (addResult.success) {
                  result.added++;
                  console.log("✅ Image added to DB successfully");
                } else {
                  console.error(
                    "❌ Failed to add image to DB:",
                    addResult.error,
                  );
                  result.errors.push(
                    `Failed to add image to DB: ${addResult.error}`,
                  );
                }
              } catch (dbError) {
                console.error("❌ Database error:", dbError);
                result.errors.push(`Database error: ${dbError.message}`);
              }
            }
          } else {
            // NSFW verification failed
            if (onProgress) {
              onProgress("failed", {
                message: uploadResults.error || "Image verification failed",
              });
            }
            result.errors.push(uploadResults.error || "Upload failed");
          }
        } catch (error) {
          if (onProgress) {
            onProgress("error", {
              message: error.message,
            });
          }
          result.errors.push(`Batch upload error: ${error.message}`);
        }
      }

      // Update or add existing images (no NSFW check needed for URL-only updates)
      for (const imageData of existingImages) {
        try {
          if (imageData.id && existingImageIds.includes(imageData.id)) {
            // Update existing image metadata
            console.log("📝 Updating existing image metadata:", imageData.id);
            await listingImagesService.updateImage(imageData.id, {
              alt_text: imageData.alt || imageData.alt_text || null,
              is_primary: imageData.isPrimary || imageData.is_primary || false,
              display_order:
                imageData.displayOrder !== undefined
                  ? imageData.displayOrder
                  : imageData.display_order !== undefined
                    ? imageData.display_order
                    : 0,
            });
            result.updated++;
          } else if (imageData.url || imageData.image_url) {
            // Validate URL before attempting to add
            const urlToAdd = imageData.url || imageData.image_url;

            if (
              !urlToAdd.startsWith("http://") &&
              !urlToAdd.startsWith("https://")
            ) {
              console.error("❌ Skipping invalid URL:", urlToAdd);
              result.errors.push(
                `Invalid URL format: ${urlToAdd.substring(0, 50)}...`,
              );
              continue;
            }

            // Add new image record (URL already exists)
            console.log(
              "➕ Adding new image with URL:",
              urlToAdd.substring(0, 80),
            );
            const addResult = await listingImagesService.addImage(listingId, {
              image_url: urlToAdd,
              alt_text: imageData.alt || imageData.alt_text || null,
              is_primary: imageData.isPrimary || imageData.is_primary || false,
              display_order:
                imageData.displayOrder !== undefined
                  ? imageData.displayOrder
                  : imageData.display_order !== undefined
                    ? imageData.display_order
                    : 0,
              width: imageData.width || null,
              height: imageData.height || null,
              file_size: imageData.fileSize || imageData.file_size || null,
              image_type: imageData.type || imageData.image_type || null,
            });

            if (addResult.success) {
              result.added++;
            } else {
              result.errors.push(`Failed to add image: ${addResult.error}`);
            }
          } else {
            console.warn("⚠️ Skipping image with no ID or URL:", imageData);
          }
        } catch (error) {
          result.errors.push(`Image operation error: ${error.message}`);
        }
      }

      return result;
    } catch (error) {
      result.errors.push(error.message);
      return result;
    }
  },

  /**
   * Update listing variations - replace all variations
   * @param {string} listingId - Listing ID
   * @param {Array} newVariations - New variations array
   * @returns {Object} Update result
   * @private
   */
  async _updateListingVariations(listingId, newVariations) {
    const result = { updated: 0, added: 0, deleted: 0, errors: [] };

    try {
      // Delete all existing variations
      const { error: deleteError } = await supabase
        .from("listing_variations")
        .delete()
        .eq("listing_id", listingId);

      if (deleteError) {
        result.errors.push(`Delete error: ${deleteError.message}`);
        return result;
      }

      result.deleted = "all";

      // Insert new variations
      if (newVariations.length > 0) {
        const variationsToInsert = newVariations.map((variation) => ({
          listing_id: listingId,
          variation_name: variation.variation_name || "",
          variation_value: variation.variation_value || "",
          price_adjustment: parseFloat(variation.price_adjustment) || 0,
          stock: parseInt(variation.stock) || null,
          sku: variation.sku || null,
          weight: parseFloat(variation.weight) || null,
          display_order: variation.display_order || 0,
          is_available: variation.is_available !== false,
          variation_metadata: variation.variation_metadata || {},
        }));

        const { data: inserted, error: insertError } = await supabase
          .from("listing_variations")
          .insert(variationsToInsert)
          .select();

        if (insertError) {
          result.errors.push(`Insert error: ${insertError.message}`);
        } else {
          result.added = inserted?.length || 0;
        }
      }

      return result;
    } catch (error) {
      result.errors.push(error.message);
      return result;
    }
  },

  /**
   * Update listing attributes - replace all attributes
   * @param {string} listingId - Listing ID
   * @param {Array} newAttributes - New attributes array
   * @returns {Object} Update result
   * @private
   */
  async _updateListingAttributes(listingId, newAttributes) {
    const result = { updated: 0, added: 0, deleted: 0, errors: [] };

    try {
      // Delete all existing attributes
      const { error: deleteError } = await supabase
        .from("listing_attributes")
        .delete()
        .eq("listing_id", listingId);

      if (deleteError) {
        result.errors.push(`Delete error: ${deleteError.message}`);
        return result;
      }

      result.deleted = "all";

      // Insert new attributes
      if (newAttributes.length > 0) {
        const attributesToInsert = newAttributes.map((attribute) => ({
          listing_id: listingId,
          attribute_name: attribute.attribute_name || "",
          attribute_value: attribute.attribute_value || "",
          attribute_type: attribute.attribute_type || "text",
          display_order: attribute.display_order || 0,
          is_filterable: attribute.is_filterable || false,
        }));

        const { data: inserted, error: insertError } = await supabase
          .from("listing_attributes")
          .insert(attributesToInsert)
          .select();

        if (insertError) {
          result.errors.push(`Insert error: ${insertError.message}`);
        } else {
          result.added = inserted?.length || 0;
        }
      }

      return result;
    } catch (error) {
      result.errors.push(error.message);
      return result;
    }
  },

  /**
   * Update listing materials - replace all materials
   * @param {string} listingId - Listing ID
   * @param {Array} newMaterials - New materials array
   * @returns {Object} Update result
   * @private
   */
  async _updateListingMaterials(listingId, newMaterials) {
    const result = { updated: 0, added: 0, deleted: 0, errors: [] };

    try {
      // Delete all existing materials
      const { error: deleteError } = await supabase
        .from("listing_materials")
        .delete()
        .eq("listing_id", listingId);

      if (deleteError) {
        result.errors.push(`Delete error: ${deleteError.message}`);
        return result;
      }

      result.deleted = "all";

      // Insert new materials
      if (newMaterials.length > 0) {
        const materialsToInsert = newMaterials.map((material) => ({
          listing_id: listingId,
          material_name: material.material_name || "",
          percentage: parseFloat(material.percentage) || null,
          is_primary: material.is_primary || false,
          is_sustainable: material.is_sustainable || false,
          certification: material.certification || null,
        }));

        const { data: inserted, error: insertError } = await supabase
          .from("listing_materials")
          .insert(materialsToInsert)
          .select();

        if (insertError) {
          result.errors.push(`Insert error: ${insertError.message}`);
        } else {
          result.added = inserted?.length || 0;
        }
      }

      return result;
    } catch (error) {
      result.errors.push(error.message);
      return result;
    }
  },

  /**
   * Update listing categories via category_assignments table
   * Replaces all existing category assignments with new ones
   * @param {string} listingId - Listing ID
   * @param {Array<{category_id: string, is_primary: boolean}>} categories - Categories to assign
   * @returns {Object} Update result with assigned/deleted counts
   * @private
   */
  async _updateListingCategories(listingId, categories = []) {
    const result = { assigned: 0, deleted: 0, errors: [] };

    try {
      // Get current user for assigned_by field
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.warn(
          "⚠️ Could not get user for category assignment:",
          userError.message,
        );
      }

      const userId = user?.id || null;

      // Delete existing category assignments for this listing
      const { data: deletedData, error: deleteError } = await supabase
        .from("category_assignments")
        .delete()
        .eq("listing_id", listingId)
        .select("id");

      if (deleteError) {
        console.warn(
          "⚠️ Error deleting existing categories:",
          deleteError.message,
        );
        result.errors.push(`Delete error: ${deleteError.message}`);
      } else {
        result.deleted = deletedData?.length || 0;
      }

      // If no new categories, we're done
      if (!categories || categories.length === 0) {
        return result;
      }

      // Validate and normalize categories
      const validCategories = categories.filter(
        (cat) => cat && cat.category_id && typeof cat.category_id === "string",
      );

      if (validCategories.length === 0) {
        return result;
      }

      // Ensure exactly one primary category
      const hasPrimary = validCategories.some((c) => c.is_primary);
      if (!hasPrimary) {
        validCategories[0].is_primary = true;
      }

      // Try RPC function first (atomic operation)
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "assign_categories_to_listing",
        {
          p_listing_id: listingId,
          p_categories: validCategories.map((c) => ({
            category_id: c.category_id,
            is_primary: c.is_primary || false,
          })),
          p_user_id: userId,
        },
      );

      if (!rpcError) {
        result.assigned = validCategories.length;
        return result;
      }

      // Fallback to direct insert if RPC fails
      console.warn(
        "⚠️ RPC assign_categories_to_listing failed, using direct insert:",
        rpcError.message,
      );

      // Prepare category assignments for insert
      const assignmentsToInsert = validCategories.map((cat) => ({
        listing_id: listingId,
        category_id: cat.category_id,
        is_primary: cat.is_primary || false,
        assigned_by: userId,
      }));

      const { data: inserted, error: insertError } = await supabase
        .from("category_assignments")
        .insert(assignmentsToInsert)
        .select();

      if (insertError) {
        result.errors.push(`Insert error: ${insertError.message}`);
      } else {
        result.assigned = inserted?.length || 0;
      }

      return result;
    } catch (error) {
      console.error("❌ Category update error:", error);
      result.errors.push(error.message);
      return result;
    }
  },
};

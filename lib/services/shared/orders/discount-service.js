/**
 * Discount Service
 * Discount and promotion management operations
 * Updated with race condition fixes and request deduplication
 */

import { supabase } from "@/lib/supabase.js";
import { validateDiscountData } from "@/lib/utils/orders/validators.js";
import {
  generatePosterSlug,
  validateImageDimensions,
} from "@/lib/utils/orders/discountUtils";
import {
  ALLOWED_POSTER_DIMENSIONS,
  POSTER_CONFIG,
} from "@/lib/schemas/discounts-schema";

const POSTER_BUCKET = POSTER_CONFIG.BUCKET_NAME;

// Query timeout configuration (in milliseconds)
const QUERY_TIMEOUT = 10000; // 10 seconds

// Request deduplication cache
const pendingRequests = new Map();

/**
 * Create a timeout promise for queries
 * @param {Promise} promise - The query promise
 * @param {number} timeout - Timeout in milliseconds
 * @returns {Promise} Race between query and timeout
 */
const withTimeout = (promise, timeout = QUERY_TIMEOUT) => {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Query timeout exceeded")), timeout),
    ),
  ]);
};

/**
 * Deduplicate concurrent requests
 * @param {string} key - Unique key for the operation
 * @param {Function} operation - Async operation to execute
 * @returns {Promise} Result of the operation
 */
const deduplicateRequest = async (key, operation) => {
  // Check if request is already pending
  if (pendingRequests.has(key)) {
    console.log(`⏳ Deduplicating request: ${key}`);
    return pendingRequests.get(key);
  }

  // Execute operation and cache promise
  const promise = operation().finally(() => {
    // Remove from pending requests after completion
    pendingRequests.delete(key);
  });

  pendingRequests.set(key, promise);
  return promise;
};

/**
 * Retry logic for failed queries
 * @param {Function} operation - Async operation to retry
 * @param {number} maxRetries - Maximum retry attempts
 * @param {number} delay - Delay between retries in ms
 * @returns {Promise} Result of the operation
 */
const retryOperation = async (operation, maxRetries = 3, delay = 1000) => {
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      console.warn(
        `⚠️ Attempt ${attempt}/${maxRetries} failed:`,
        error.message,
      );

      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, delay * attempt));
      }
    }
  }

  throw lastError;
};

export const discountService = {
  /**
   * Create discount profile
   * @param {Object} discountData - Discount creation data
   * @returns {Object} Result with success/error status
   */
  async createDiscountProfile(discountData) {
    console.log(
      "🎫 DiscountService.createDiscountProfile - Creating discount:",
      discountData,
    );

    const requestKey = `create-discount-${discountData.shop_id}-${discountData.discount_name}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        // Validate discount data
        const validation = validateDiscountData(discountData);
        if (!validation.isValid) {
          return {
            success: false,
            data: null,
            error: validation.errors.join(", "),
          };
        }

        const insertData = {
          shop_id: discountData.shop_id,
          discount_name: discountData.discount_name.trim(),
          description: discountData.description?.trim(),
          discount_code: discountData.discount_code?.trim().toUpperCase(),
          discount_type: discountData.discount_type,
          discount_value:
            discountData.discount_type === "bogo"
              ? 0
              : discountData.discount_value,
          max_discount_amount: discountData.max_discount_amount,
          applies_to:
            discountData.discount_type === "bogo"
              ? "item"
              : discountData.applies_to,
          eligible_categories: discountData.eligible_categories || [],
          eligible_listings: discountData.eligible_listings || [],
          min_order_amount: discountData.min_order_amount,
          max_uses_total: discountData.max_uses_total,
          max_uses_per_customer: discountData.max_uses_per_customer,
          valid_from: discountData.valid_from,
          valid_until: discountData.valid_until,
          is_active: discountData.is_active !== false,
          created_by: discountData.created_by,
        };

        const { data, error } = await withTimeout(
          supabase.from("discount_profiles").insert(insertData).select(),
        );

        if (error) {
          console.error(
            "❌ DiscountService.createDiscountProfile - Database error:",
            error,
          );
          return {
            success: false,
            data: null,
            error: error.message || "Failed to create discount profile",
          };
        }

        console.log(
          "✅ DiscountService.createDiscountProfile - Discount created successfully",
        );
        return {
          success: true,
          data: data[0],
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.createDiscountProfile - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while creating discount profile",
        };
      }
    });
  },

  /**
   * Update discount profile
   * @param {string} discountId - Discount ID
   * @param {Object} updateData - Update data
   * @returns {Object} Result with success/error status
   */
  async updateDiscountProfile(discountId, updateData) {
    console.log(
      "🔄 DiscountService.updateDiscountProfile - Updating discount:",
      discountId,
    );

    const requestKey = `update-discount-${discountId}-${Date.now()}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountId) {
          return {
            success: false,
            data: null,
            error: "Discount ID is required",
          };
        }

        // Prepare update data
        const cleanUpdateData = {};

        if (updateData.discount_name) {
          cleanUpdateData.discount_name = updateData.discount_name.trim();
        }
        if (updateData.description !== undefined) {
          cleanUpdateData.description = updateData.description?.trim();
        }
        if (updateData.discount_code !== undefined) {
          cleanUpdateData.discount_code = updateData.discount_code
            ?.trim()
            .toUpperCase();
        }
        if (updateData.discount_value !== undefined) {
          cleanUpdateData.discount_value = updateData.discount_value;
        }
        if (updateData.max_discount_amount !== undefined) {
          cleanUpdateData.max_discount_amount = updateData.max_discount_amount;
        }
        if (updateData.min_order_amount !== undefined) {
          cleanUpdateData.min_order_amount = updateData.min_order_amount;
        }
        if (updateData.max_uses_total !== undefined) {
          cleanUpdateData.max_uses_total = updateData.max_uses_total;
        }
        if (updateData.max_uses_per_customer !== undefined) {
          cleanUpdateData.max_uses_per_customer =
            updateData.max_uses_per_customer;
        }
        if (updateData.valid_from !== undefined) {
          cleanUpdateData.valid_from = updateData.valid_from;
        }
        if (updateData.valid_until !== undefined) {
          cleanUpdateData.valid_until = updateData.valid_until;
        }
        if (updateData.is_active !== undefined) {
          cleanUpdateData.is_active = updateData.is_active;
        }
        if (updateData.eligible_categories !== undefined) {
          cleanUpdateData.eligible_categories = updateData.eligible_categories;
        }
        if (updateData.eligible_listings !== undefined) {
          cleanUpdateData.eligible_listings = updateData.eligible_listings;
        }

        cleanUpdateData.updated_at = new Date().toISOString();

        const { data, error } = await withTimeout(
          supabase
            .from("discount_profiles")
            .update(cleanUpdateData)
            .eq("id", discountId)
            .select(),
        );

        if (error) {
          console.error(
            "❌ DiscountService.updateDiscountProfile - Database error:",
            error,
          );
          return {
            success: false,
            data: null,
            error: error.message || "Failed to update discount profile",
          };
        }

        if (!data || data.length === 0) {
          return {
            success: false,
            data: null,
            error: "Discount not found or no changes made",
          };
        }

        console.log(
          "✅ DiscountService.updateDiscountProfile - Discount updated successfully",
        );
        return {
          success: true,
          data: data[0],
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.updateDiscountProfile - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while updating discount profile",
        };
      }
    });
  },

  /**
   * Delete a discount profile (cascades to bogo_rules, listing_discounts)
   * @param {string} discountId - Discount profile ID to delete
   * @returns {Object} Result with success flag
   */
  async deleteDiscountProfile(discountId) {
    console.log(
      "🗑️ DiscountService.deleteDiscountProfile - Deleting discount:",
      discountId,
    );

    const requestKey = `delete-discount-${discountId}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountId) {
          return {
            success: false,
            data: null,
            error: "Discount ID is required",
          };
        }

        const { error } = await withTimeout(
          supabase.from("discount_profiles").delete().eq("id", discountId),
        );

        if (error) {
          console.error(
            "❌ DiscountService.deleteDiscountProfile - Database error:",
            error,
          );
          return {
            success: false,
            data: null,
            error: error.message || "Failed to delete discount profile",
          };
        }

        console.log(
          "✅ DiscountService.deleteDiscountProfile - Discount deleted successfully",
        );
        return {
          success: true,
          data: null,
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.deleteDiscountProfile - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while deleting discount profile",
        };
      }
    });
  },

  /**
   * Get shop discounts
   * @param {string} shopId - Shop ID
   * @param {Object} options - Query options
   * @returns {Object} Result with discounts data
   */
  async getShopDiscounts(shopId, options = {}) {
    console.log(
      "🔍 DiscountService.getShopDiscounts - Fetching shop discounts:",
      shopId,
      options,
    );

    try {
      if (!shopId) {
        return {
          success: false,
          data: null,
          error: "Shop ID is required",
        };
      }

      const {
        page = 1,
        limit = 20,
        active_only = false,
        include_expired = false,
        discount_type = null,
        applies_to = null,
        search = null,
        sort_by = "created_at",
        sort_order = "desc",
        source = null, // 'manual' | 'event' | null (all)
      } = options;

      const offset = (page - 1) * limit;

      let query = supabase
        .from("discount_profiles")
        .select(
          `*, event_offers!event_offer_id( id, offer_name, event_id, sale_events( id, event_name, event_slug, start_date, end_date, status ) ), bogo_rules( id, buy_listing_ids, buy_categories, buy_quantity, get_listing_ids, get_categories, get_quantity, get_discount_type, get_discount_value )`,
          { count: "exact" },
        )
        .eq("shop_id", shopId);

      // Apply search filter - search in discount_name and discount_code
      if (search && search.trim()) {
        query = query.or(
          `discount_name.ilike.%${search.trim()}%,discount_code.ilike.%${search.trim()}%,description.ilike.%${search.trim()}%`,
        );
      }

      // Apply source filter
      if (source === "event") {
        query = query.eq("source", "event");
      } else if (source === "manual") {
        query = query.or("source.is.null,source.neq.event");
      }

      // Apply discount_type filter
      if (discount_type) {
        query = query.eq("discount_type", discount_type);
      }

      // Apply applies_to filter
      if (applies_to) {
        query = query.eq("applies_to", applies_to);
      }

      // Apply active filter
      if (active_only) {
        query = query.eq("is_active", true);
        query = query.lte("valid_from", new Date().toISOString());

        if (!include_expired) {
          query = query.or(
            "valid_until.is.null,valid_until.gte." + new Date().toISOString(),
          );
        }
      }

      // Apply sorting and pagination
      query = query
        .order(sort_by, { ascending: sort_order === "asc" })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await withTimeout(query);

      if (error) {
        console.error(
          "❌ DiscountService.getShopDiscounts - Database error:",
          error,
        );
        return {
          success: false,
          data: null,
          error: error.message || "Failed to fetch shop discounts",
        };
      }

      console.log(
        "✅ DiscountService.getShopDiscounts - Discounts fetched successfully:",
        data?.length,
      );

      // Normalize bogo_rules array to single bogo_rule object
      const processedDiscounts = (data || []).map((d) => ({
        ...d,
        bogo_rule: Array.isArray(d.bogo_rules)
          ? d.bogo_rules[0] || null
          : d.bogo_rules || null,
      }));

      return {
        success: true,
        data: {
          discounts: processedDiscounts,
          pagination: {
            page: page,
            limit: limit,
            total: count || 0,
            total_pages: count ? Math.ceil(count / limit) : 0,
            has_more: count ? offset + limit < count : false,
          },
        },
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DiscountService.getShopDiscounts - Unexpected error:",
        error,
      );
      return {
        success: false,
        data: null,
        error:
          error.message === "Query timeout exceeded"
            ? "Request timeout - please try again"
            : "An unexpected error occurred while fetching shop discounts",
      };
    }
  },

  /**
   * Validate discount code
   * @param {string} discountCode - Discount code to validate
   * @param {Object} orderData - Order data for validation
   * @returns {Object} Result with validation status
   */
  async validateDiscountCode(discountCode, orderData = {}) {
    console.log(
      "✅ DiscountService.validateDiscountCode - Validating code:",
      discountCode,
    );

    const requestKey = `validate-${discountCode}-${
      orderData.user_id || "guest"
    }`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountCode) {
          return {
            success: false,
            data: null,
            error: "Discount code is required",
          };
        }

        const { data, error } = await withTimeout(
          supabase
            .from("discount_profiles")
            .select("*")
            .eq("discount_code", discountCode.trim().toUpperCase())
            .eq("is_active", true)
            .lte("valid_from", new Date().toISOString())
            .or(
              "valid_until.is.null,valid_until.gte." + new Date().toISOString(),
            )
            .single(),
        );

        if (error) {
          return {
            success: false,
            data: null,
            error: "Invalid or expired discount code",
          };
        }

        // Check usage limits
        if (data.max_uses_total && data.total_uses >= data.max_uses_total) {
          return {
            success: false,
            data: null,
            error: "Discount code usage limit exceeded",
          };
        }

        // Check minimum order amount
        if (
          data.min_order_amount &&
          orderData.order_total < data.min_order_amount
        ) {
          return {
            success: false,
            data: null,
            error: `Minimum order amount of ${data.min_order_amount} required`,
          };
        }

        // Check customer usage limit if user is provided
        if (data.max_uses_per_customer && orderData.user_id) {
          const { count: customerUsage } = await withTimeout(
            supabase
              .from("order_discounts")
              .select("id", { count: "exact", head: true })
              .eq("discount_profile_id", data.id)
              .eq("order_items.orders.user_id", orderData.user_id),
          );

          if (customerUsage >= data.max_uses_per_customer) {
            return {
              success: false,
              data: null,
              error: "Customer usage limit exceeded for this discount",
            };
          }
        }

        console.log(
          "✅ DiscountService.validateDiscountCode - Code validated successfully",
        );
        return {
          success: true,
          data: data,
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.validateDiscountCode - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while validating discount code",
        };
      }
    });
  },

  /**
   * Link discount to listings (with proper race condition handling)
   * @param {string} discountId - Discount profile ID
   * @param {Array} listingIds - Array of listing IDs
   * @returns {Object} Result with success/error status
   */
  async linkDiscountToListings(discountId, listingIds) {
    console.log(
      "🔗 DiscountService.linkDiscountToListings - Linking discount to listings:",
      { discountId, listingIds },
    );

    const requestKey = `link-discount-${discountId}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (
          !discountId ||
          !Array.isArray(listingIds) ||
          listingIds.length === 0
        ) {
          return {
            success: false,
            data: null,
            error: "Discount ID and listing IDs are required",
          };
        }

        // Use retry logic for profile fetch
        const profile = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("discount_profiles")
              .select("applies_to, is_active")
              .eq("id", discountId)
              .single(),
          );

          if (error) throw error;
          return data;
        });

        if (!profile) {
          return {
            success: false,
            data: null,
            error: "Discount profile not found",
          };
        }

        if (profile.applies_to !== "item") {
          return {
            success: false,
            data: null,
            error: `Discount cannot be linked to individual listings (applies to: ${profile.applies_to})`,
          };
        }

        // Get existing links with retry
        const existingLinks = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("listing_discounts")
              .select("listing_id")
              .eq("discount_profile_id", discountId),
          );

          if (error) throw error;
          return data || [];
        });

        const existingListingIds = new Set(
          existingLinks.map((link) => link.listing_id),
        );

        // Filter out already-linked listings to avoid duplicate key errors
        const newListingIds = listingIds.filter(
          (listingId) => !existingListingIds.has(listingId),
        );

        // If all listings are already linked, return success with message
        if (newListingIds.length === 0) {
          console.log(
            "ℹ️ DiscountService.linkDiscountToListings - All listings already linked",
          );
          return {
            success: true,
            data: [],
            message: "All listings are already linked to this discount",
          };
        }

        // Create new links only (additive) with retry
        const linkData = newListingIds.map((listingId) => ({
          listing_id: listingId,
          discount_profile_id: discountId,
        }));

        const insertedLinks = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase.from("listing_discounts").insert(linkData).select(),
          );

          if (error) throw error;
          return data;
        });

        console.log(
          "✅ DiscountService.linkDiscountToListings - Discount linked successfully",
        );
        return {
          success: true,
          data: insertedLinks,
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.linkDiscountToListings - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : error.message ||
                "An unexpected error occurred while linking discount to listings",
        };
      }
    });
  },

  /**
   * Unlink discount from specific listings
   * @param {string} discountId - Discount profile ID
   * @param {Array<string>} listingIds - Array of listing IDs to unlink
   * @returns {Promise<Object>} Operation result
   */
  async unlinkDiscountFromListings(discountId, listingIds) {
    console.log(
      "🔓 DiscountService.unlinkDiscountFromListings - Unlinking discount from listings:",
      { discountId, listingIds },
    );

    const requestKey = `unlink-discount-${discountId}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (
          !discountId ||
          !Array.isArray(listingIds) ||
          listingIds.length === 0
        ) {
          return {
            success: false,
            data: null,
            error: "Discount ID and listing IDs are required",
          };
        }

        // Delete specific links with retry
        const deletedLinks = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("listing_discounts")
              .delete()
              .eq("discount_profile_id", discountId)
              .in("listing_id", listingIds)
              .select(),
          );

          if (error) throw error;
          return data;
        });

        console.log(
          "✅ DiscountService.unlinkDiscountFromListings - Discount unlinked successfully",
        );
        return {
          success: true,
          data: deletedLinks,
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.unlinkDiscountFromListings - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while unlinking discount from listings",
        };
      }
    });
  },

  /**
   * Get discount analytics (OPTIMIZED VERSION)
   * @param {string} shopId - Shop ID
   * @param {Object} filters - Analytics filters
   * @returns {Object} Result with analytics data
   */
  async getDiscountAnalytics(shopId, filters = {}) {
    console.log(
      "📊 DiscountService.getDiscountAnalytics - Fetching discount analytics:",
      shopId,
    );

    try {
      if (!shopId) {
        return {
          success: false,
          data: null,
          error: "Shop ID is required",
        };
      }

      const { date_from, date_to } = filters;

      // STEP 1: Get discount profile IDs for this shop (fast query)
      const { data: shopDiscounts, error: profileError } = await withTimeout(
        supabase
          .from("discount_profiles")
          .select("id, discount_name, discount_type, discount_code")
          .eq("shop_id", shopId),
        5000,
      );

      if (profileError) {
        console.error(
          "❌ DiscountService.getDiscountAnalytics - Profile fetch error:",
          profileError,
        );
        return {
          success: false,
          data: null,
          error: profileError.message || "Failed to fetch discount profiles",
        };
      }

      if (!shopDiscounts || shopDiscounts.length === 0) {
        // No discounts for this shop
        return {
          success: true,
          data: {
            total_discounts_applied: 0,
            total_discount_amount: 0,
            by_discount: {},
            by_type: {},
            unique_customers: 0,
            orders_with_discounts: 0,
          },
          error: null,
        };
      }

      const discountProfileIds = shopDiscounts.map((d) => d.id);
      const discountNameMap = new Map(
        shopDiscounts.map((d) => [d.id, d.discount_name]),
      );
      const discountTypeMap = new Map(
        shopDiscounts.map((d) => [d.id, d.discount_type]),
      );

      // STEP 2: Fetch order_discounts with minimal joins
      let analyticsQuery = supabase
        .from("order_discounts")
        .select(
          `
        discount_amount,
        discount_profile_id,
        order_item_id,
        applied_at
      `,
        )
        .in("discount_profile_id", discountProfileIds);

      // Apply date filters
      if (date_from) {
        analyticsQuery = analyticsQuery.gte("applied_at", date_from);
      }
      if (date_to) {
        analyticsQuery = analyticsQuery.lte("applied_at", date_to);
      }

      const { data: discountData, error: discountError } = await withTimeout(
        analyticsQuery,
        20000, // 20 second timeout for analytics
      );

      if (discountError) {
        console.error(
          "❌ DiscountService.getDiscountAnalytics - Discount data error:",
          discountError,
        );
        return {
          success: false,
          data: null,
          error: discountError.message || "Failed to fetch discount data",
        };
      }

      if (!discountData || discountData.length === 0) {
        // No discount usage yet
        return {
          success: true,
          data: {
            total_discounts_applied: 0,
            total_discount_amount: 0,
            by_discount: {},
            by_type: {},
            unique_customers: 0,
            orders_with_discounts: 0,
          },
          error: null,
        };
      }

      // STEP 3: Get order_item_ids to fetch orders separately
      const orderItemIds = [
        ...new Set(discountData.map((d) => d.order_item_id)),
      ];

      // Fetch order_items in batches to get order IDs and user IDs
      const batchSize = 500;
      const orderItemBatches = [];

      for (let i = 0; i < orderItemIds.length; i += batchSize) {
        const batch = orderItemIds.slice(i, i + batchSize);
        orderItemBatches.push(batch);
      }

      let allOrderItems = [];
      for (const batch of orderItemBatches) {
        const { data: items, error: itemError } = await withTimeout(
          supabase.from("order_items").select("id, order_id").in("id", batch),
          10000,
        );

        if (itemError) {
          console.error("Error fetching order items batch:", itemError);
          continue;
        }

        if (items) {
          allOrderItems = allOrderItems.concat(items);
        }
      }

      // Create map of order_item_id -> order_id
      const orderItemToOrderMap = new Map(
        allOrderItems.map((item) => [item.id, item.order_id]),
      );

      // Get unique order IDs
      const orderIds = [...new Set(allOrderItems.map((item) => item.order_id))];

      // Fetch orders in batches to get user IDs
      const orderBatches = [];
      for (let i = 0; i < orderIds.length; i += batchSize) {
        const batch = orderIds.slice(i, i + batchSize);
        orderBatches.push(batch);
      }

      let allOrders = [];
      for (const batch of orderBatches) {
        const { data: orders, error: orderError } = await withTimeout(
          supabase.from("orders").select("id, user_id").in("id", batch),
          10000,
        );

        if (orderError) {
          console.error("Error fetching orders batch:", orderError);
          continue;
        }

        if (orders) {
          allOrders = allOrders.concat(orders);
        }
      }

      // Create map of order_id -> user_id
      const orderToUserMap = new Map(
        allOrders.map((order) => [order.id, order.user_id]),
      );

      // STEP 4: Process analytics data (client-side aggregation)
      const analytics = {
        total_discounts_applied: discountData.length,
        total_discount_amount: 0,
        by_discount: {},
        by_type: {},
        unique_customers: new Set(),
        orders_with_discounts: new Set(),
      };

      discountData.forEach((discount) => {
        const discountName =
          discountNameMap.get(discount.discount_profile_id) || "Unknown";
        const discountType =
          discountTypeMap.get(discount.discount_profile_id) || "Unknown";

        // Sum total discount amount
        analytics.total_discount_amount += discount.discount_amount || 0;

        // Group by discount name
        analytics.by_discount[discountName] =
          (analytics.by_discount[discountName] || 0) +
          (discount.discount_amount || 0);

        // Group by discount type
        analytics.by_type[discountType] =
          (analytics.by_type[discountType] || 0) +
          (discount.discount_amount || 0);

        // Track orders and customers
        const orderId = orderItemToOrderMap.get(discount.order_item_id);
        if (orderId) {
          analytics.orders_with_discounts.add(orderId);

          const userId = orderToUserMap.get(orderId);
          if (userId) {
            analytics.unique_customers.add(userId);
          }
        }
      });

      // Convert sets to counts
      analytics.unique_customers = analytics.unique_customers.size;
      analytics.orders_with_discounts = analytics.orders_with_discounts.size;

      console.log(
        "✅ DiscountService.getDiscountAnalytics - Analytics calculated successfully",
      );
      return {
        success: true,
        data: analytics,
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DiscountService.getDiscountAnalytics - Unexpected error:",
        error,
      );
      return {
        success: false,
        data: null,
        error:
          error.message === "Query timeout exceeded"
            ? "Analytics request timeout - please try again or narrow date range"
            : "An unexpected error occurred while calculating discount analytics",
      };
    }
  },

  /**
   * Get discounts for a specific listing
   * @param {string} listingId - Listing ID
   * @param {boolean} activeOnly - Return only active discounts
   * @returns {Object} Result with discount data
   */
  async getListingDiscounts(listingId, activeOnly = true) {
    console.log(
      "🔍 DiscountService.getListingDiscounts - Fetching discounts for listing:",
      listingId,
    );

    try {
      if (!listingId) {
        return {
          success: false,
          data: null,
          error: "Listing ID is required",
        };
      }

      let query = supabase
        .from("listing_discounts")
        .select(
          `
          id,
          listing_id,
          discount_profile_id,
          discount_profiles (
            id,
            discount_name,
            discount_code,
            description,
            discount_type,
            discount_value,
            max_discount_amount,
            applies_to,
            min_order_amount,
            max_uses_total,
            max_uses_per_customer,
            total_uses,
            is_active,
            valid_from,
            valid_until,
            created_at
          )
        `,
        )
        .eq("listing_id", listingId);

      const { data, error } = await withTimeout(query);

      if (error) {
        console.error(
          "❌ DiscountService.getListingDiscounts - Database error:",
          error,
        );
        return {
          success: false,
          data: null,
          error: error.message || "Failed to fetch listing discounts",
        };
      }

      // Extract discount profiles and filter if needed
      let discounts = data
        .map((ld) => ld.discount_profiles)
        .filter((d) => d !== null);

      // Filter active discounts
      if (activeOnly) {
        const now = new Date();
        discounts = discounts.filter((discount) => {
          if (!discount.is_active) return false;

          const validFrom = discount.valid_from
            ? new Date(discount.valid_from)
            : null;
          const validUntil = discount.valid_until
            ? new Date(discount.valid_until)
            : null;

          if (validFrom && validFrom > now) return false;
          if (validUntil && validUntil < now) return false;

          return true;
        });
      }

      console.log(
        "✅ DiscountService.getListingDiscounts - Discounts fetched successfully",
      );
      return {
        success: true,
        data: discounts,
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DiscountService.getListingDiscounts - Unexpected error:",
        error,
      );
      return {
        success: false,
        data: null,
        error:
          error.message === "Query timeout exceeded"
            ? "Request timeout - please try again"
            : "An unexpected error occurred while fetching listing discounts",
      };
    }
  },

  /**
   * Get cart-eligible discounts for checkout
   * Returns order-level discounts + item-level discounts linked to cart listings
   * @param {string} shopId - Shop ID
   * @param {Array<string>} listingIds - Array of listing IDs in cart
   * @returns {Promise<Object>} Result with eligible discounts
   */
  async getCartEligibleDiscounts(shopId, listingIds = []) {
    const cacheKey = `cart-discounts-${shopId}-${JSON.stringify(
      listingIds.sort(),
    )}`;

    return deduplicateRequest(cacheKey, async () => {
      console.log(
        "🛒 DiscountService.getCartEligibleDiscounts - Fetching cart-eligible discounts:",
        { shopId, listingIds },
      );

      try {
        if (!shopId) {
          return {
            success: false,
            data: null,
            error: "Shop ID is required",
          };
        }

        const now = new Date().toISOString();
        const eligibleDiscounts = [];

        // 1. Fetch all ORDER-level active discounts for the shop (with event details)
        const { data: orderDiscounts, error: orderError } = await withTimeout(
          supabase
            .from("discount_profiles")
            .select(
              `*, event_offers!event_offer_id( id, offer_name, event_id, sale_events( id, event_name, event_slug, start_date, end_date, status ) ), bogo_rules( id, buy_listing_ids, buy_categories, buy_quantity, get_listing_ids, get_categories, get_quantity, get_discount_type, get_discount_value )`,
            )
            .eq("shop_id", shopId)
            .eq("applies_to", "order")
            .eq("is_active", true)
            .lte("valid_from", now)
            .or(`valid_until.is.null,valid_until.gte.${now}`),
        );

        if (orderError) {
          console.error(
            "❌ DiscountService.getCartEligibleDiscounts - Order discounts error:",
            orderError,
          );
        } else if (orderDiscounts) {
          eligibleDiscounts.push(...orderDiscounts);
        }

        // 2. Fetch ITEM-level discounts linked to cart listings
        if (listingIds.length > 0) {
          // Fetch all active item-level discount profiles for this shop
          const { data: activeDiscounts, error: discountError } =
            await withTimeout(
              supabase
                .from("discount_profiles")
                .select(
                  `*, event_offers!event_offer_id( id, offer_name, event_id, sale_events( id, event_name, event_slug, start_date, end_date, status ) ), bogo_rules( id, buy_listing_ids, buy_categories, buy_quantity, get_listing_ids, get_categories, get_quantity, get_discount_type, get_discount_value )`,
                )
                .eq("shop_id", shopId)
                .eq("applies_to", "item")
                .eq("is_active", true)
                .lte("valid_from", now)
                .or(`valid_until.is.null,valid_until.gte.${now}`),
            );

          if (discountError) {
            console.error(
              "❌ DiscountService.getCartEligibleDiscounts - Active discounts error:",
              discountError,
            );
          } else if (activeDiscounts && activeDiscounts.length > 0) {
            // Split into BOGO and regular item discounts — they use different linkage mechanisms
            const bogoDiscounts = activeDiscounts.filter(
              (d) => d.discount_type === "bogo",
            );
            const regularDiscounts = activeDiscounts.filter(
              (d) => d.discount_type !== "bogo",
            );

            console.log(
              "🔍 DiscountService.getCartEligibleDiscounts - item-level discounts found:",
              {
                total: activeDiscounts.length,
                bogo: bogoDiscounts.length,
                regular: regularDiscounts.length,
              },
            );

            // Regular item discounts: must have a row in listing_discounts linking them to a cart item
            if (regularDiscounts.length > 0) {
              const regularIds = regularDiscounts.map((d) => d.id);
              const { data: listingLinks, error: linkError } =
                await withTimeout(
                  supabase
                    .from("listing_discounts")
                    .select("discount_profile_id")
                    .in("listing_id", listingIds)
                    .in("discount_profile_id", regularIds),
                );

              if (linkError) {
                console.error(
                  "❌ DiscountService.getCartEligibleDiscounts - Listing links error:",
                  linkError,
                );
              } else if (listingLinks && listingLinks.length > 0) {
                const linkedDiscountIds = new Set(
                  listingLinks.map((link) => link.discount_profile_id),
                );
                const linkedDiscounts = regularDiscounts.filter((d) =>
                  linkedDiscountIds.has(d.id),
                );
                eligibleDiscounts.push(...linkedDiscounts);
              }
            }

            // BOGO discounts: eligible if cart items match buy or get conditions
            // Supports both product-based and category-based BOGO rules
            const cartListingSet = new Set(listingIds);
            for (const bogoDiscount of bogoDiscounts) {
              const rule = Array.isArray(bogoDiscount.bogo_rules)
                ? bogoDiscount.bogo_rules[0]
                : bogoDiscount.bogo_rules;
              if (!rule) continue;

              // Check product-based eligibility
              const hasProductMatch =
                (rule.buy_listing_ids || []).some((id) =>
                  cartListingSet.has(id),
                ) ||
                (rule.get_listing_ids || []).some((id) =>
                  cartListingSet.has(id),
                );

              // Check category-based eligibility
              // For category-based BOGO, we include the discount if categories are configured
              // The actual eligibility check happens at cart calculation time with full item data
              const hasCategoryConfig =
                (rule.buy_categories && rule.buy_categories.length > 0) ||
                (rule.get_categories && rule.get_categories.length > 0);

              console.log(
                "🎁 DiscountService.getCartEligibleDiscounts - BOGO check:",
                {
                  discount_id: bogoDiscount.id,
                  discount_name: bogoDiscount.discount_name,
                  buy_listing_ids: rule.buy_listing_ids,
                  buy_categories: rule.buy_categories,
                  get_listing_ids: rule.get_listing_ids,
                  get_categories: rule.get_categories,
                  cart_listing_ids: listingIds,
                  hasProductMatch,
                  hasCategoryConfig,
                },
              );

              // Include if product match OR has category config
              // Category-based BOGOs are included to be evaluated with full cart data
              if (hasProductMatch || hasCategoryConfig) {
                eligibleDiscounts.push(bogoDiscount);
              }
            }
          }
        }

        // 3. Remove duplicates by discount ID
        const uniqueEligibleDiscounts = Array.from(
          new Map(eligibleDiscounts.map((d) => [d.id, d])).values(),
        );

        // 4. Normalize bogo_rules to bogo_rule (singular)
        const normalizedDiscounts = uniqueEligibleDiscounts.map((d) => ({
          ...d,
          bogo_rule: Array.isArray(d.bogo_rules)
            ? d.bogo_rules[0] || null
            : d.bogo_rules || null,
        }));

        console.log(
          "✅ DiscountService.getCartEligibleDiscounts - Fetched successfully:",
          uniqueEligibleDiscounts.length,
        );
        return {
          success: true,
          data: normalizedDiscounts,
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.getCartEligibleDiscounts - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while fetching cart-eligible discounts",
        };
      }
    });
  },

  /**
   * Upload discount poster
   * @param {string} discountId - Discount profile ID
   * @param {File} file - Image file to upload
   * @param {string} posterName - SEO-friendly name for the poster
   * @returns {Promise<Object>} Result with poster metadata
   */
  async uploadDiscountPoster(discountId, file, posterName) {
    console.log("🖼️ DiscountService.uploadDiscountPoster - Uploading poster:", {
      discountId,
      posterName,
    });

    const requestKey = `upload-poster-${discountId}-${Date.now()}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountId || !file || !posterName) {
          return {
            success: false,
            data: null,
            error: "Discount ID, file, and poster name are required",
          };
        }

        // Validate image dimensions
        const validation = await validateImageDimensions(
          file,
          ALLOWED_POSTER_DIMENSIONS,
        );
        if (!validation.isValid) {
          return {
            success: false,
            data: null,
            error: validation.message,
          };
        }

        // Generate slug and file path
        const slug = generatePosterSlug(posterName);
        const fileExt = file.name.split(".").pop();
        const fileName = `${discountId}/${slug}-${Date.now()}.${fileExt}`;

        // Upload to Supabase storage with retry
        const uploadData = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase.storage.from(POSTER_BUCKET).upload(fileName, file, {
              cacheControl: "3600",
              upsert: false,
            }),
          );

          if (error) throw error;
          return data;
        });

        // Get public URL
        const {
          data: { publicUrl },
        } = supabase.storage.from(POSTER_BUCKET).getPublicUrl(fileName);

        // Create poster metadata
        const posterMetadata = {
          id: Date.now().toString(), // Unique ID for this poster
          name: posterName,
          slug: slug,
          file_path: fileName,
          url: publicUrl,
          width: validation.width,
          height: validation.height,
          size: file.size,
          uploaded_at: new Date().toISOString(),
        };

        // Fetch current discount_poster array with retry
        const currentDiscount = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("discount_profiles")
              .select("discount_poster")
              .eq("id", discountId)
              .single(),
          );

          if (error) throw error;
          return data;
        });

        // Append new poster to existing array
        const existingPosters = currentDiscount?.discount_poster || [];
        const updatedPosters = [...existingPosters, posterMetadata];

        // Update discount profile with new poster
        const updateData = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("discount_profiles")
              .update({ discount_poster: updatedPosters })
              .eq("id", discountId)
              .select(),
          );

          if (error) throw error;
          return data;
        });

        console.log(
          "✅ DiscountService.uploadDiscountPoster - Poster uploaded successfully",
        );
        return {
          success: true,
          data: posterMetadata,
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.uploadDiscountPoster - Unexpected error:",
          error,
        );

        // Clean up uploaded file on error (best effort)
        try {
          const slug = generatePosterSlug(posterName);
          const fileExt = file.name.split(".").pop();
          const fileName = `${discountId}/${slug}-${Date.now()}.${fileExt}`;
          await supabase.storage.from(POSTER_BUCKET).remove([fileName]);
        } catch (cleanupError) {
          console.error("Failed to cleanup uploaded file:", cleanupError);
        }

        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while uploading poster",
        };
      }
    });
  },

  /**
   * Delete discount poster
   * @param {string} discountId - Discount profile ID
   * @param {string} posterId - Poster ID to delete
   * @returns {Promise<Object>} Result with success status
   */
  async deleteDiscountPoster(discountId, posterId) {
    console.log("🗑️ DiscountService.deleteDiscountPoster - Deleting poster:", {
      discountId,
      posterId,
    });

    const requestKey = `delete-poster-${discountId}-${posterId}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountId || !posterId) {
          return {
            success: false,
            data: null,
            error: "Discount ID and poster ID are required",
          };
        }

        // Fetch current posters with retry
        const currentDiscount = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("discount_profiles")
              .select("discount_poster")
              .eq("id", discountId)
              .single(),
          );

          if (error) throw error;
          return data;
        });

        const existingPosters = currentDiscount?.discount_poster || [];
        const posterToDelete = existingPosters.find((p) => p.id === posterId);

        if (!posterToDelete) {
          return {
            success: false,
            data: null,
            error: "Poster not found",
          };
        }

        // Delete from storage (best effort - don't fail if this errors)
        try {
          await withTimeout(
            supabase.storage
              .from(POSTER_BUCKET)
              .remove([posterToDelete.file_path]),
          );
        } catch (storageError) {
          console.error(
            "❌ DiscountService.deleteDiscountPoster - Storage delete error:",
            storageError,
          );
          // Continue with DB update even if storage delete fails
        }

        // Update discount profile (remove poster from array) with retry
        const updatedPosters = existingPosters.filter((p) => p.id !== posterId);

        await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("discount_profiles")
              .update({ discount_poster: updatedPosters })
              .eq("id", discountId)
              .select(),
          );

          if (error) throw error;
          return data;
        });

        console.log(
          "✅ DiscountService.deleteDiscountPoster - Poster deleted successfully",
        );
        return {
          success: true,
          data: { deletedPosterId: posterId },
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.deleteDiscountPoster - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while deleting poster",
        };
      }
    });
  },

  /**
   * Update poster metadata (name/slug)
   * @param {string} discountId - Discount profile ID
   * @param {string} posterId - Poster ID to update
   * @param {string} newName - New poster name
   * @returns {Promise<Object>} Result with updated poster
   */
  async updatePosterMetadata(discountId, posterId, newName) {
    console.log(
      "✏️ DiscountService.updatePosterMetadata - Updating poster metadata:",
      { discountId, posterId, newName },
    );

    const requestKey = `update-poster-${discountId}-${posterId}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountId || !posterId || !newName) {
          return {
            success: false,
            data: null,
            error: "Discount ID, poster ID, and new name are required",
          };
        }

        // Fetch current posters with retry
        const currentDiscount = await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("discount_profiles")
              .select("discount_poster")
              .eq("id", discountId)
              .single(),
          );

          if (error) throw error;
          return data;
        });

        const existingPosters = currentDiscount?.discount_poster || [];
        const posterIndex = existingPosters.findIndex((p) => p.id === posterId);

        if (posterIndex === -1) {
          return {
            success: false,
            data: null,
            error: "Poster not found",
          };
        }

        // Update poster metadata
        const updatedPoster = {
          ...existingPosters[posterIndex],
          name: newName,
          slug: generatePosterSlug(newName),
          updated_at: new Date().toISOString(),
        };

        const updatedPosters = [...existingPosters];
        updatedPosters[posterIndex] = updatedPoster;

        // Update discount profile with retry
        await retryOperation(async () => {
          const { data, error } = await withTimeout(
            supabase
              .from("discount_profiles")
              .update({ discount_poster: updatedPosters })
              .eq("id", discountId)
              .select(),
          );

          if (error) throw error;
          return data;
        });

        console.log(
          "✅ DiscountService.updatePosterMetadata - Metadata updated successfully",
        );
        return {
          success: true,
          data: updatedPoster,
          error: null,
        };
      } catch (error) {
        console.error(
          "❌ DiscountService.updatePosterMetadata - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while updating poster metadata",
        };
      }
    });
  },

  /**
   * Get event-sourced discounts for a shop with full event context
   * @param {string} shopId - Shop ID
   * @returns {Promise<Object>} Result with event discount data
   */
  async getEventDiscountsForShop(shopId) {
    console.log(
      "🎉 DiscountService.getEventDiscountsForShop - Fetching event discounts:",
      shopId,
    );

    const requestKey = `event-discounts-${shopId}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!shopId) {
          return { success: false, data: null, error: "Shop ID is required" };
        }

        const { data, error } = await withTimeout(
          supabase
            .from("discount_profiles")
            .select(
              `*, event_offers!event_offer_id(
                id, offer_name, event_id,
                sale_events( id, event_name, event_slug, description, start_date, end_date, banner_image, status )
              )`,
            )
            .eq("shop_id", shopId)
            .eq("source", "event")
            .order("created_at", { ascending: false }),
        );

        if (error) {
          console.error(
            "❌ DiscountService.getEventDiscountsForShop - Database error:",
            error,
          );
          return {
            success: false,
            data: null,
            error: error.message || "Failed to fetch event discounts",
          };
        }

        console.log(
          "✅ DiscountService.getEventDiscountsForShop - Fetched:",
          data?.length,
        );
        return { success: true, data: data || [], error: null };
      } catch (error) {
        console.error(
          "❌ DiscountService.getEventDiscountsForShop - Unexpected error:",
          error,
        );
        return {
          success: false,
          data: null,
          error:
            error.message === "Query timeout exceeded"
              ? "Request timeout - please try again"
              : "An unexpected error occurred while fetching event discounts",
        };
      }
    });
  },

  // ============================================================================
  // BOGO RULES OPERATIONS
  // ============================================================================

  /**
   * Create BOGO rule for a discount profile
   * @param {string} discountProfileId - The parent discount profile ID
   * @param {Object} bogoData - BOGO rule configuration
   * @returns {Object} Result with success/error status
   */
  async createBogoRule(discountProfileId, bogoData) {
    console.log(
      "🎁 DiscountService.createBogoRule - Creating BOGO rule for:",
      discountProfileId,
    );

    const requestKey = `create-bogo-rule-${discountProfileId}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountProfileId) {
          return {
            success: false,
            data: null,
            error: "Discount profile ID is required",
          };
        }

        const insertData = {
          discount_profile_id: discountProfileId,
          buy_listing_ids: bogoData.buy_listing_ids || [],
          buy_categories: bogoData.buy_categories || [],
          buy_quantity: bogoData.buy_quantity || 1,
          get_listing_ids: bogoData.get_listing_ids || [],
          get_categories: bogoData.get_categories || [],
          get_quantity: bogoData.get_quantity || 1,
          get_discount_type: bogoData.get_discount_type || "free",
          get_discount_value:
            bogoData.get_discount_type === "free"
              ? 100
              : bogoData.get_discount_value || 100,
        };

        const { data, error } = await withTimeout(
          supabase.from("bogo_rules").insert(insertData).select(),
        );

        if (error) {
          console.error(
            "❌ DiscountService.createBogoRule - Database error:",
            error,
          );
          return {
            success: false,
            data: null,
            error: error.message || "Failed to create BOGO rule",
          };
        }

        console.log(
          "✅ DiscountService.createBogoRule - BOGO rule created successfully",
        );
        return { success: true, data: data[0], error: null };
      } catch (error) {
        console.error(
          "❌ DiscountService.createBogoRule - Unexpected error:",
          error,
        );
        return { success: false, data: null, error: error.message };
      }
    });
  },

  /**
   * Update BOGO rule for a discount profile
   * @param {string} discountProfileId - The parent discount profile ID
   * @param {Object} bogoData - BOGO rule update data
   * @returns {Object} Result with success/error status
   */
  async updateBogoRule(discountProfileId, bogoData) {
    console.log(
      "🔄 DiscountService.updateBogoRule - Updating BOGO rule for:",
      discountProfileId,
    );

    const requestKey = `update-bogo-rule-${discountProfileId}-${Date.now()}`;

    return deduplicateRequest(requestKey, async () => {
      try {
        if (!discountProfileId) {
          return {
            success: false,
            data: null,
            error: "Discount profile ID is required",
          };
        }

        const updateData = {};
        if (bogoData.buy_listing_ids !== undefined)
          updateData.buy_listing_ids = bogoData.buy_listing_ids;
        if (bogoData.buy_categories !== undefined)
          updateData.buy_categories = bogoData.buy_categories;
        if (bogoData.buy_quantity !== undefined)
          updateData.buy_quantity = bogoData.buy_quantity;
        if (bogoData.get_listing_ids !== undefined)
          updateData.get_listing_ids = bogoData.get_listing_ids;
        if (bogoData.get_categories !== undefined)
          updateData.get_categories = bogoData.get_categories;
        if (bogoData.get_quantity !== undefined)
          updateData.get_quantity = bogoData.get_quantity;
        if (bogoData.get_discount_type !== undefined) {
          updateData.get_discount_type = bogoData.get_discount_type;
          updateData.get_discount_value =
            bogoData.get_discount_type === "free"
              ? 100
              : bogoData.get_discount_value || 100;
        }
        updateData.updated_at = new Date().toISOString();

        const { data, error } = await withTimeout(
          supabase
            .from("bogo_rules")
            .update(updateData)
            .eq("discount_profile_id", discountProfileId)
            .select(),
        );

        if (error) {
          console.error(
            "❌ DiscountService.updateBogoRule - Database error:",
            error,
          );
          return {
            success: false,
            data: null,
            error: error.message || "Failed to update BOGO rule",
          };
        }

        console.log(
          "✅ DiscountService.updateBogoRule - BOGO rule updated successfully",
        );
        return { success: true, data: data?.[0] || null, error: null };
      } catch (error) {
        console.error(
          "❌ DiscountService.updateBogoRule - Unexpected error:",
          error,
        );
        return { success: false, data: null, error: error.message };
      }
    });
  },

  /**
   * Get BOGO rule for a discount profile
   * @param {string} discountProfileId - The parent discount profile ID
   * @returns {Object} Result with BOGO rule data
   */
  async getBogoRule(discountProfileId) {
    try {
      if (!discountProfileId) {
        return {
          success: false,
          data: null,
          error: "Discount profile ID is required",
        };
      }

      const { data, error } = await withTimeout(
        supabase
          .from("bogo_rules")
          .select("*")
          .eq("discount_profile_id", discountProfileId)
          .single(),
      );

      if (error) {
        return { success: false, data: null, error: error.message };
      }

      return { success: true, data, error: null };
    } catch (error) {
      return { success: false, data: null, error: error.message };
    }
  },

  /**
   * Delete BOGO rule for a discount profile
   * @param {string} discountProfileId - The parent discount profile ID
   * @returns {Object} Result with success/error status
   */
  async deleteBogoRule(discountProfileId) {
    try {
      if (!discountProfileId) {
        return { success: false, error: "Discount profile ID is required" };
      }

      const { error } = await withTimeout(
        supabase
          .from("bogo_rules")
          .delete()
          .eq("discount_profile_id", discountProfileId),
      );

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Clear pending request cache (useful for cleanup or testing)
   */
  clearRequestCache() {
    pendingRequests.clear();
    console.log("🧹 DiscountService - Request cache cleared");
  },
};

// Export allowed dimensions for UI components (re-export from schema)
export { ALLOWED_POSTER_DIMENSIONS as ALLOWED_DIMENSIONS } from "@/lib/schemas/discounts-schema";

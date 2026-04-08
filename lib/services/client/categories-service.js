/**
 * Categories Service - Complete CRUD operations for categories
 * Supports both server-side and client-side operations with real-time updates
 * Follows SHEconomy coding standards with max 20 lines per function
 */

import { supabase } from "@/lib/supabase";
import { logger } from "@/lib/log/logger.js";
import {
  validateCategoryOperation,
  transformCategoryData,
  CONSTANTS,
} from "@/lib/schemas/categories-schema.js";

class CategoriesService {
  /**
   * Create a new category
   * @param {Object} categoryData - Category data
   * @param {string} userId - User ID creating the category
   * @returns {Promise<Object>} Result with success/error status
   */
  static async createCategory(categoryData, userId) {
    try {
      // Validate input data
      const validation = validateCategoryOperation(categoryData, "create");
      if (!validation.isValid) {
        return {
          success: false,
          error: "Validation failed",
          details: validation.errors,
        };
      }

      const transformedData = transformCategoryData(validation.data);

      // Check user permissions
      const hasPermission = await this.checkCategoryPermissions(
        userId,
        "create",
      );
      if (!hasPermission.allowed) {
        return { success: false, error: hasPermission.reason };
      }

      // Insert category
      const { data, error } = await supabase
        .from("categories")
        .insert(transformedData)
        .select()
        .single();

      if (error) throw error;

      logger?.info(
        { userId, categoryId: data.category_id },
        "Category created successfully",
      );
      return { success: true, data };
    } catch (error) {
      logger?.error(
        { error: error.message, userId },
        "Failed to create category",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Update an existing category
   * @param {string} categoryId - Category ID to update
   * @param {Object} updateData - Update data
   * @param {string} userId - User ID performing update
   * @returns {Promise<Object>} Result with success/error status
   */
  static async updateCategory(categoryId, updateData, userId) {
    try {
      const validation = validateCategoryOperation(
        { category_id: categoryId, ...updateData },
        "update",
      );
      if (!validation.isValid) {
        return {
          success: false,
          error: "Validation failed",
          details: validation.errors,
        };
      }

      // Check permissions and existence
      const hasPermission = await this.checkCategoryPermissions(
        userId,
        "update",
        categoryId,
      );
      if (!hasPermission.allowed) {
        return { success: false, error: hasPermission.reason };
      }

      const transformedData = transformCategoryData(validation.data);
      delete transformedData.category_id; // Remove ID from update data

      const { data, error } = await supabase
        .from("categories")
        .update(transformedData)
        .eq("category_id", categoryId)
        .select()
        .single();

      if (error) throw error;
      if (!data) return { success: false, error: "Category not found" };

      logger?.info({ userId, categoryId }, "Category updated successfully");
      return { success: true, data };
    } catch (error) {
      logger?.error(
        { error: error.message, userId, categoryId },
        "Failed to update category",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete a category
   * @param {string} categoryId - Category ID to delete
   * @param {string} userId - User ID performing deletion
   * @returns {Promise<Object>} Result with success/error status
   */
  static async deleteCategory(categoryId, userId) {
    try {
      // Check permissions
      const hasPermission = await this.checkCategoryPermissions(
        userId,
        "delete",
        categoryId,
      );
      if (!hasPermission.allowed) {
        return { success: false, error: hasPermission.reason };
      }

      // Check if category has children or products
      const canDelete = await this.checkCategoryDeletion(categoryId);
      if (!canDelete.allowed) {
        return { success: false, error: canDelete.reason };
      }

      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("category_id", categoryId);

      if (error) throw error;

      logger?.info({ userId, categoryId }, "Category deleted successfully");
      return { success: true };
    } catch (error) {
      logger?.error(
        { error: error.message, userId, categoryId },
        "Failed to delete category",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Get categories with optional filtering
   * @param {Object} filters - Query filters
   * @returns {Promise<Object>} Result with categories data
   */
  static async getCategories(filters = {}) {
    try {
      const validation = validateCategoryOperation(filters, "query");
      if (!validation.isValid) {
        return {
          success: false,
          error: "Invalid filters",
          details: validation.errors,
        };
      }

      let query = supabase.from("categories").select(`
          category_id,
          category,
          description,
          parent_id,
          level,
          position,
          product_count,
          status,
          seo_name,
          main_pair,
          created_at
        `);

      // Apply filters
      query = this.applyFiltersToQuery(query, validation.data);

      const { data, error, count } = await query;
      if (error) throw error;

      return { success: true, data, count };
    } catch (error) {
      logger?.error(
        { error: error.message, filters },
        "Failed to get categories",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Get categories with real-time subscription
   * @param {Object} filters - Query filters
   * @param {Function} onUpdate - Callback for real-time updates
   * @returns {Promise<Object>} Result with categories data and subscription
   */
  static async getCategoriesWithRealtime(filters = {}, onUpdate = null) {
    try {
      console.log(
        "CategoriesService: Fetching categories with filters:",
        filters,
      );

      const validation = validateCategoryOperation(filters, "query");
      if (!validation.isValid) {
        console.error(
          "CategoriesService: Validation failed:",
          validation.errors,
        );
        return {
          success: false,
          error: "Invalid filters",
          details: validation.errors,
        };
      }

      let query = supabase
        .from("categories")
        .select(
          `
          category_id,
          category,
          description,
          parent_id,
          level,
          position,
          product_count,
          status,
          seo_name,
          main_pair,
          created_at
        `,
          { count: "exact" },
        )
        .eq("status", "A")
        .order("position")
        .order("category");

      // Apply filters
      if (filters.parent_id !== undefined) {
        if (filters.parent_id === null) {
          query = query.is("parent_id", null);
        } else {
          query = query.eq("parent_id", filters.parent_id);
        }
      }
      if (filters.level !== undefined) {
        if (filters.level === null) {
          query = query.is("level", null);
        } else {
          query = query.eq("level", filters.level);
        }
      }
      if (filters.search_term) {
        query = query.or(
          `category.ilike.%${filters.search_term}%,description.ilike.%${filters.search_term}%`,
        );
      }

      // Apply pagination
      query = query.range(
        filters.offset || 0,
        (filters.offset || 0) + (filters.limit || 20) - 1,
      );

      console.log("CategoriesService: Executing query...");
      const { data, error, count } = await query;

      if (error) {
        console.error("CategoriesService: Query error:", error);
        throw error;
      }

      console.log(
        "CategoriesService: Query successful, fetched",
        data?.length || 0,
        "categories",
      );

      // Set up real-time subscription if callback provided
      let subscription = null;
      if (onUpdate) {
        subscription = this.subscribeToCategories(filters, onUpdate);
      }

      return { success: true, data, count, subscription };
    } catch (error) {
      console.error("CategoriesService: Failed to get categories:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get category by ID with full details
   * @param {string} categoryId - Category ID
   * @returns {Promise<Object>} Result with category data
   */
  static async getCategoryById(categoryId) {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select(
          `
          *,
          parent:parent_id(category_id, category, seo_name),
          children:categories!parent_id(category_id, category, product_count, status)
        `,
        )
        .eq("category_id", categoryId)
        .single();

      if (error) throw error;
      if (!data) return { success: false, error: "Category not found" };

      return { success: true, data };
    } catch (error) {
      logger?.error(
        { error: error.message, categoryId },
        "Failed to get category",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Get category hierarchy (children)
   * @param {string|null} parentId - Parent category ID (null for root)
   * @returns {Promise<Object>} Result with hierarchy data
   */
  static async getCategoryHierarchy(parentId = null) {
    try {
      const { data, error } = await supabase.rpc("get_category_children", {
        p_parent_id: parentId,
      });

      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      logger?.error(
        { error: error.message, parentId },
        "Failed to get category hierarchy",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Get category breadcrumb path
   * @param {string} categoryId - Category ID
   * @returns {Promise<Object>} Result with path data
   */
  static async getCategoryPath(categoryId) {
    try {
      const { data, error } = await supabase.rpc("get_category_path", {
        p_category_id: categoryId,
      });

      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      logger?.error(
        { error: error.message, categoryId },
        "Failed to get category path",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Move category to new parent/position
   * @param {string} categoryId - Category to move
   * @param {Object} moveData - Move parameters
   * @param {string} userId - User performing move
   * @returns {Promise<Object>} Result with success/error status
   */
  static async moveCategory(categoryId, moveData, userId) {
    try {
      const validation = validateCategoryOperation(
        { category_id: categoryId, ...moveData },
        "move",
      );
      if (!validation.isValid) {
        return {
          success: false,
          error: "Invalid move data",
          details: validation.errors,
        };
      }

      // Check permissions
      const hasPermission = await this.checkCategoryPermissions(
        userId,
        "update",
        categoryId,
      );
      if (!hasPermission.allowed) {
        return { success: false, error: hasPermission.reason };
      }

      // Validate move doesn't create circular reference
      const canMove = await this.validateCategoryMove(
        categoryId,
        moveData.new_parent_id,
      );
      if (!canMove.allowed) {
        return { success: false, error: canMove.reason };
      }

      const result = await this.updateCategory(
        categoryId,
        {
          parent_id: moveData.new_parent_id,
          position: moveData.new_position,
        },
        userId,
      );

      if (result.success) {
        logger?.info(
          { userId, categoryId, moveData },
          "Category moved successfully",
        );
      }

      return result;
    } catch (error) {
      logger?.error(
        { error: error.message, userId, categoryId },
        "Failed to move category",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Assign categories to listing
   * @param {string} listingId - Listing ID
   * @param {Array} categories - Category assignments
   * @param {string} userId - User performing assignment
   * @returns {Promise<Object>} Result with success/error status
   */
  static async assignCategoriesToListing(listingId, categories, userId) {
    try {
      const validation = validateCategoryOperation(
        { listing_id: listingId, categories },
        "bulk-assignment",
      );
      if (!validation.isValid) {
        return {
          success: false,
          error: "Invalid assignment data",
          details: validation.errors,
        };
      }

      // Check listing ownership
      const canAssign = await this.checkListingOwnership(listingId, userId);
      if (!canAssign.allowed) {
        return { success: false, error: canAssign.reason };
      }

      // Use transaction for atomic operation
      const result = await supabase.rpc("assign_categories_to_listing", {
        p_listing_id: listingId,
        p_categories: validation.data.categories,
        p_user_id: userId,
      });

      if (result.error) throw result.error;

      logger?.info(
        { userId, listingId, categoryCount: categories.length },
        "Categories assigned to listing",
      );
      return { success: true, data: result.data };
    } catch (error) {
      logger?.error(
        { error: error.message, userId, listingId },
        "Failed to assign categories",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Search categories by name or description
   * @param {string} searchTerm - Search term
   * @param {Object} filters - Additional filters
   * @returns {Promise<Object>} Result with search results
   */
  static async searchCategories(searchTerm, filters = {}) {
    try {
      if (!searchTerm || searchTerm.trim().length < 2) {
        return { success: true, data: [] };
      }

      let query = supabase
        .from("categories")
        .select(
          "category_id, category, description, seo_name, level, product_count",
        )
        .or(`category.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
        .eq("status", "A")
        .order("product_count", { ascending: false })
        .limit(filters.limit || 20);

      if (filters.level !== undefined) {
        query = query.eq("level", filters.level);
      }

      const { data, error } = await query;
      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      logger?.error(
        { error: error.message, searchTerm },
        "Failed to search categories",
      );
      return { success: false, error: error.message };
    }
  }

  /**
   * Get popular categories based on product count
   * @param {number} limit - Number of categories to return
   * @returns {Promise<Object>} Result with popular categories
   */
  static async getPopularCategories(limit = 10) {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("category_id, category, seo_name, product_count, main_pair")
        .eq("status", "A")
        .gt("product_count", 0)
        .order("product_count", { ascending: false })
        .limit(limit);

      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      console.error("Failed to get popular categories:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get categories assigned to a listing
   * @param {string} listingId - Listing ID
   * @returns {Promise<Object>} Result with assigned categories
   */
  static async getListingCategories(listingId) {
    try {
      const { data, error } = await supabase
        .from("category_assignments")
        .select(
          `
          is_primary,
          categories!inner(
            category_id,
            category,
            seo_name,
            level
          )
        `,
        )
        .eq("listing_id", listingId);

      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      console.error("Failed to get listing categories:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get listings in a category with pagination
   * @param {string} categoryId - Category ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Result with listings in category
   */
  static async getCategoryListings(categoryId, options = {}) {
    try {
      let query = supabase
        .from("category_assignments")
        .select(
          `
          listings!inner(
            id,
            title,
            price,
            slug,
            is_featured,
            created_at,
            shops!inner(shop_name, verified)
          )
        `,
        )
        .eq("category_id", categoryId);

      // Apply filters
      if (options.min_price) {
        query = query.gte("listings.price", options.min_price);
      }
      if (options.max_price) {
        query = query.lte("listings.price", options.max_price);
      }
      if (options.featured_only) {
        query = query.eq("listings.is_featured", true);
      }

      // Apply sorting
      const sortBy = options.sort_by || "created_at";
      const sortOrder =
        options.sort_order === "asc"
          ? { ascending: true }
          : { ascending: false };
      query = query.order(`listings.${sortBy}`, sortOrder);

      // Apply pagination
      const offset = options.offset || 0;
      const limit = options.limit || 20;
      query = query.range(offset, offset + limit - 1);

      const { data, error, count } = await query;
      if (error) throw error;

      return { success: true, data, count };
    } catch (error) {
      console.error("Failed to get category listings:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Subscribe to real-time category updates
   * @param {Object} filters - Subscription filters
   * @param {Function} onUpdate - Update callback
   * @returns {Object} Subscription object
   */
  static subscribeToCategories(filters = {}, onUpdate) {
    let channel = supabase
      .channel("categories-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "categories",
          filter: filters.parent_id
            ? `parent_id=eq.${filters.parent_id}`
            : undefined,
        },
        (payload) => {
          if (onUpdate) {
            onUpdate({
              event: payload.eventType,
              data: payload.new || payload.old,
              timestamp: new Date(),
            });
          }
        },
      )
      .subscribe();

    return channel;
  }

  /**
   * Subscribe to category assignment changes
   * @param {string} listingId - Listing ID to monitor
   * @param {Function} onUpdate - Update callback
   * @returns {Object} Subscription object
   */
  static subscribeToListingCategories(listingId, onUpdate) {
    let channel = supabase
      .channel(`listing-categories-${listingId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "category_assignments",
          filter: `listing_id=eq.${listingId}`,
        },
        (payload) => {
          if (onUpdate) {
            onUpdate({
              event: payload.eventType,
              data: payload.new || payload.old,
              timestamp: new Date(),
            });
          }
        },
      )
      .subscribe();

    return channel;
  }

  /**
   * Unsubscribe from real-time updates
   * @param {Object} subscription - Subscription to remove
   * @returns {Promise<void>}
   */
  static async unsubscribeFromCategories(subscription) {
    if (subscription) {
      await subscription.unsubscribe();
    }
  }

  /**
   * Optimistically update category data in UI
   * @param {string} categoryId - Category ID
   * @param {Object} updateData - Update data
   * @param {Function} updateCallback - UI update callback
   * @returns {Object} Rollback function for error handling
   */
  static optimisticUpdateCategory(categoryId, updateData, updateCallback) {
    // Store original state for rollback
    const originalState = { categoryId, timestamp: Date.now() };

    // Apply optimistic update
    if (updateCallback) {
      updateCallback({ type: "UPDATE", categoryId, data: updateData });
    }

    // Return rollback function
    return {
      rollback: () => {
        if (updateCallback) {
          updateCallback({ type: "ROLLBACK", categoryId, originalState });
        }
      },
      confirm: () => {
        if (updateCallback) {
          updateCallback({ type: "CONFIRM", categoryId });
        }
      },
    };
  }

  // Helper methods (internal use)

  /**
   * Check user permissions for category operations
   * @param {string} userId - User ID
   * @param {string} operation - Operation type
   * @param {string} categoryId - Category ID (for specific operations)
   * @returns {Promise<Object>} Permission check result
   */
  static async checkCategoryPermissions(userId, operation, categoryId = null) {
    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();

      if (error || !profile) {
        return { allowed: false, reason: "User not found" };
      }

      // Admin can do everything
      if (profile.role === "A") {
        return { allowed: true };
      }

      // Vendors can create categories (pending approval)
      if (operation === "create" && profile.role === "V") {
        return { allowed: true };
      }

      // Other operations require admin privileges
      return { allowed: false, reason: "Insufficient permissions" };
    } catch (error) {
      return { allowed: false, reason: "Permission check failed" };
    }
  }

  /**
   * Apply filters to category query
   * @param {Object} query - Supabase query object
   * @param {Object} filters - Validated filters
   * @returns {Object} Modified query
   */
  static applyFiltersToQuery(query, filters) {
    if (filters.parent_id !== undefined) {
      if (filters.parent_id === null) {
        query = query.is("parent_id", null);
      } else {
        query = query.eq("parent_id", filters.parent_id);
      }
    }

    if (filters.status) {
      query = query.eq("status", filters.status);
    } else {
      query = query.eq("status", "A"); // Default to active only
    }

    if (filters.level !== undefined) {
      if (filters.level === null) {
        query = query.is("level", null);
      } else {
        query = query.eq("level", filters.level);
      }
    }

    if (filters.search_term) {
      query = query.or(
        `category.ilike.%${filters.search_term}%,description.ilike.%${filters.search_term}%`,
      );
    }

    // Apply ordering
    query = query.order("position").order("category");

    // Apply pagination with proper defaults
    const offset = filters.offset ?? 0;
    const limit = filters.limit ?? 20;
    query = query.range(offset, offset + limit - 1);

    return query;
  }

  /**
   * Check if category can be deleted
   * @param {string} categoryId - Category ID
   * @returns {Promise<Object>} Deletion check result
   */
  static async checkCategoryDeletion(categoryId) {
    try {
      // Check for children
      const { data: children } = await supabase
        .from("categories")
        .select("category_id")
        .eq("parent_id", categoryId)
        .limit(1);

      if (children && children.length > 0) {
        return { allowed: false, reason: "Category has subcategories" };
      }

      // Check for product assignments
      const { data: assignments } = await supabase
        .from("category_assignments")
        .select("id")
        .eq("category_id", categoryId)
        .limit(1);

      if (assignments && assignments.length > 0) {
        return { allowed: false, reason: "Category has product assignments" };
      }

      return { allowed: true };
    } catch (error) {
      return { allowed: false, reason: "Deletion check failed" };
    }
  }

  /**
   * Validate category move operation
   * @param {string} categoryId - Category being moved
   * @param {string} newParentId - New parent ID
   * @returns {Promise<Object>} Validation result
   */
  static async validateCategoryMove(categoryId, newParentId) {
    if (!newParentId) return { allowed: true }; // Moving to root is always allowed

    try {
      // Check if new parent is a descendant of current category (circular reference)
      const { data: path } = await supabase.rpc("get_category_path", {
        p_category_id: newParentId,
      });

      const isCircular = path?.some((p) => p.category_id === categoryId);
      if (isCircular) {
        return {
          allowed: false,
          reason: "Cannot move category to its descendant",
        };
      }

      return { allowed: true };
    } catch (error) {
      return { allowed: false, reason: "Move validation failed" };
    }
  }

  /**
   * Check listing ownership for category assignment
   * @param {string} listingId - Listing ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Ownership check result
   */
  static async checkListingOwnership(listingId, userId) {
    try {
      const { data, error } = await supabase
        .from("listings")
        .select("shop_id, shops!inner(user_id)")
        .eq("id", listingId)
        .single();

      if (error || !data) {
        return { allowed: false, reason: "Listing not found" };
      }

      if (data.shops.user_id !== userId) {
        return { allowed: false, reason: "Not listing owner" };
      }

      return { allowed: true };
    } catch (error) {
      return { allowed: false, reason: "Ownership check failed" };
    }
  }
}

/**
 * Cache management for categories
 */
export const categoryCache = {
  /**
   * Get cached category data
   * @param {string} key - Cache key
   * @returns {Object|null} Cached data
   */
  get: (key) => {
    try {
      const cached = localStorage.getItem(`categories_${key}`);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        // Cache expires after 5 minutes
        if (Date.now() - timestamp < 5 * 60 * 1000) {
          return data;
        }
        localStorage.removeItem(`categories_${key}`);
      }
      return null;
    } catch {
      return null;
    }
  },

  /**
   * Set category data in cache
   * @param {string} key - Cache key
   * @param {Object} data - Data to cache
   */
  set: (key, data) => {
    try {
      const cacheData = {
        data,
        timestamp: Date.now(),
      };
      localStorage.setItem(`categories_${key}`, JSON.stringify(cacheData));
    } catch (error) {
      // Handle specific localStorage errors
      if (error.name === "QuotaExceededError") {
        console.warn(
          "Categories cache: Storage quota exceeded, clearing old entries",
        );
        // Clear expired entries to make space
        this.clearExpired();
        // Try again after clearing
        try {
          localStorage.setItem(
            `categories_${key}`,
            JSON.stringify({
              data,
              timestamp: Date.now(),
            }),
          );
        } catch (retryError) {
          console.error(
            "Categories cache: Failed to set cache after cleanup",
            retryError,
          );
        }
      } else if (error.name === "SecurityError") {
        console.warn(
          "Categories cache: Storage access denied (private browsing mode)",
        );
      } else {
        console.error("Categories cache: Failed to set cache", error);
      }
    }
  },

  /**
   * Clear category cache
   * @param {string} key - Specific key to clear (optional)
   */
  clear: (key = null) => {
    try {
      if (key) {
        localStorage.removeItem(`categories_${key}`);
      } else {
        // Clear all category cache entries
        const keysToRemove = Object.keys(localStorage).filter((k) =>
          k.startsWith("categories_"),
        );

        keysToRemove.forEach((k) => {
          try {
            localStorage.removeItem(k);
          } catch (removeError) {
            console.warn(
              `Categories cache: Failed to remove key ${k}`,
              removeError,
            );
          }
        });
      }
    } catch (error) {
      if (error.name === "SecurityError") {
        console.warn(
          "Categories cache: Storage access denied for clear operation",
        );
      } else {
        console.error("Categories cache: Failed to clear cache", error);
      }
    }
  },

  /**
   * Clear expired cache entries
   */
  clearExpired: () => {
    try {
      const now = Date.now();
      const expiredKeys = [];

      Object.keys(localStorage)
        .filter((k) => k.startsWith("categories_"))
        .forEach((k) => {
          try {
            const cached = localStorage.getItem(k);
            if (cached) {
              const { timestamp } = JSON.parse(cached);
              // Remove entries older than 5 minutes
              if (now - timestamp >= 5 * 60 * 1000) {
                expiredKeys.push(k);
              }
            }
          } catch (parseError) {
            // If we can't parse it, it's probably corrupted, mark for removal
            expiredKeys.push(k);
          }
        });

      // Remove expired entries
      expiredKeys.forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch (removeError) {
          console.warn(
            `Categories cache: Failed to remove expired key ${k}`,
            removeError,
          );
        }
      });

      if (expiredKeys.length > 0) {
        console.log(
          `Categories cache: Cleared ${expiredKeys.length} expired entries`,
        );
      }
    } catch (error) {
      console.error("Categories cache: Failed to clear expired entries", error);
    }
  },

  /**
   * Get cache statistics
   * @returns {Object} Cache statistics
   */
  getStats: () => {
    try {
      const stats = {
        totalEntries: 0,
        totalSize: 0,
        expiredEntries: 0,
        validEntries: 0,
      };

      const now = Date.now();

      Object.keys(localStorage)
        .filter((k) => k.startsWith("categories_"))
        .forEach((k) => {
          try {
            const item = localStorage.getItem(k);
            if (item) {
              stats.totalEntries++;
              stats.totalSize += item.length;

              const { timestamp } = JSON.parse(item);
              if (now - timestamp >= 5 * 60 * 1000) {
                stats.expiredEntries++;
              } else {
                stats.validEntries++;
              }
            }
          } catch (parseError) {
            stats.totalEntries++;
            stats.expiredEntries++; // Corrupted entries count as expired
          }
        });

      return stats;
    } catch (error) {
      console.error("Categories cache: Failed to get cache statistics", error);
      return {
        totalEntries: 0,
        totalSize: 0,
        expiredEntries: 0,
        validEntries: 0,
      };
    }
  },
};

export default CategoriesService;

import { supabase } from "@/lib/supabase";
import { updateShopRatings } from "./update-shop-ratings";
import supabaseConnectionService from "@/lib/services/supabase-connection-service";
import {
  isNetworkError,
  getNetworkErrorMessage,
  logNetworkError,
} from "@/lib/utils/network-utils";

/**
 * Shop Review Service - Complete CRUD operations for shop reviews
 * Supports review management, moderation, and analytics with proper role-based access
 * All queries are direct SQL without RPC functions for better performance and control
 */
class ShopReviewService {
  /**
   * Get all reviews for a specific shop with pagination and filtering
   * @param {string} shopId - Shop ID to get reviews for
   * @param {Object} options - Query options (page, limit, status, rating)
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async getShopReviews(shopId, options = {}) {
    console.log("[ShopReviewService] getShopReviews called with:", {
      shopId,
      options,
    });
    try {
      if (!shopId) {
        console.error("[ShopReviewService] Error: Shop ID is required");
        return { success: false, data: null, error: "Shop ID is required" };
      }

      const {
        page = 1,
        limit = 10,
        minRating = null,
        maxRating = null,
        status = "approved",
      } = options;

      console.log(
        "[ShopReviewService] Building robust query for shop reviews with options:",
        {
          shopId,
          page,
          limit,
          minRating,
          maxRating,
          status,
        }
      );

      // Use robust connection service for the main query
      const queryFn = () => {
        let query = supabase
          .from("shop_reviews")
          .select(
            `
            *,
            profiles:reviewer_id(full_name, username, avatar_url),
            shop_review_responses(id, response_text, created_at, updated_at)
          `
          )
          .eq("shop_id", shopId)
          .eq("review_status", status);

        // Apply rating filters
        if (minRating !== null && minRating >= 1 && minRating <= 5) {
          query = query.gte("rating", minRating);
        }

        if (maxRating !== null && maxRating >= 1 && maxRating <= 5) {
          query = query.lte("rating", maxRating);
        }

        // Apply pagination and ordering
        query = query
          .order("created_at", { ascending: false })
          .range((page - 1) * limit, page * limit - 1);

        return query;
      };

      // Use robust connection service for the count query
      const countQueryFn = () => {
        return supabase
          .from("shop_reviews")
          .select("*", { count: "exact", head: true })
          .eq("shop_id", shopId)
          .eq("review_status", status);
      };

      console.log(
        "[ShopReviewService] Executing robust queries for reviews and count"
      );

      // Execute both queries with retry logic
      const [reviewsResult, countResult] = await Promise.allSettled([
        supabaseConnectionService.executeQuery(queryFn, {
          context: `Shop Reviews for ${shopId}`,
          retryAttempts: 2,
          timeout: 12000,
        }),
        supabaseConnectionService.executeQuery(countQueryFn, {
          context: `Shop Reviews Count for ${shopId}`,
          retryAttempts: 2,
          timeout: 8000,
        }),
      ]);

      // Check if main query failed
      if (reviewsResult.status === "rejected" || !reviewsResult.value.success) {
        const error =
          reviewsResult.reason ||
          reviewsResult.value.error ||
          "Failed to fetch reviews";
        console.error("[ShopReviewService] Reviews query failed:", error);
        return { success: false, data: null, error };
      }

      const data = reviewsResult.value.data || [];

      // Get count (fallback to 0 if count query fails)
      let totalCount = 0;
      if (countResult.status === "fulfilled" && countResult.value.success) {
        totalCount = countResult.value.data?.count || 0;
      } else {
        console.warn(
          "[ShopReviewService] Count query failed, using data length as fallback"
        );
        totalCount = data.length;
      }

      // Calculate pagination info
      const pagination = {
        page,
        limit,
        total: totalCount || 0,
        hasMore: page * limit < (totalCount || 0),
        totalPages: Math.ceil((totalCount || 0) / limit),
      };

      // Transform data to include response info
      const transformedReviews = (data || []).map((review) => ({
        ...review,
        reviewer_name:
          review.profiles?.full_name ||
          review.profiles?.username ||
          "Anonymous",
        reviewer_avatar: review.profiles?.avatar_url || null,
        has_response: (review.shop_review_responses || []).length > 0,
        response: (review.shop_review_responses || [])[0] || null,
      }));

      console.log(
        "[ShopReviewService] Successfully fetched reviews:",
        transformedReviews.length
      );

      return {
        success: true,
        data: {
          reviews: transformedReviews,
          pagination,
        },
        error: null,
      };
    } catch (error) {
      const errorInfo = logNetworkError(
        "ShopReviewService.getShopReviews",
        error,
        {
          shopId,
          options,
          connectionStatus: supabaseConnectionService.getConnectionStatus(),
        }
      );

      const userMessage = getNetworkErrorMessage(error);
      console.error("[ShopReviewService] Unexpected error:", userMessage);

      return {
        success: false,
        data: null,
        error: userMessage,
      };
    }
  }

  /**
   * Get reviews by current user
   * @param {Object} options - Query options
   * @returns {Promise<{success: boolean, data: Array|null, error: string|null}>}
   */
  static async getUserReviews(options = {}) {
    console.log(
      "[ShopReviewService] getUserReviews called with options:",
      options
    );
    try {
      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      const { page = 1, limit = 10, status = null } = options;

      console.log("[ShopReviewService] Building direct query for user reviews");

      // Build the query directly
      let query = supabase
        .from("shop_reviews")
        .select(
          `
          *,
          shops:shop_id(id, shop_name, user_id),
          profiles:reviewer_id(full_name, username, avatar_url),
          shop_review_responses(id, response_text, created_at)
        `
        )
        .eq("reviewer_id", user.id);

      if (status) {
        query = query.eq("review_status", status);
      }

      // Get total count for pagination
      const { count: totalCount } = await supabase
        .from("shop_reviews")
        .select("*", { count: "exact", head: true })
        .eq("reviewer_id", user.id);

      query = query
        .order("created_at", { ascending: false })
        .range((page - 1) * limit, page * limit - 1);

      const { data, error } = await query;

      if (error) {
        console.error("[ShopReviewService] Query Error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      // Transform data to include additional info
      const transformedData = (data || []).map((review) => ({
        ...review,
        shop_name: review.shops?.shop_name || "Unknown Shop",
        has_response: (review.shop_review_responses || []).length > 0,
        response: (review.shop_review_responses || [])[0] || null,
      }));

      console.log(
        "[ShopReviewService] Successfully fetched user reviews:",
        transformedData?.length
      );

      return {
        success: true,
        data: transformedData,
        pagination: {
          page,
          limit,
          total: totalCount || 0,
          hasMore: page * limit < (totalCount || 0),
        },
        error: null,
      };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return {
        success: false,
        data: null,
        error: "Failed to fetch user reviews",
      };
    }
  }

  /**
   * Create a new review
   * @param {Object} reviewData - Review information
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async createReview(reviewData) {
    console.log("[ShopReviewService] createReview called with:", reviewData);
    try {
      const validation = this._validateReviewData(reviewData);
      if (!validation.isValid) {
        console.error(
          "[ShopReviewService] Validation error:",
          validation.error
        );
        return { success: false, data: null, error: validation.error };
      }

      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      // Check if user has already reviewed this shop
      console.log(
        "[ShopReviewService] Checking for existing review by user:",
        user.id,
        "for shop:",
        reviewData.shopId
      );
      const { data: existingReview, error: existingError } = await supabase
        .from("shop_reviews")
        .select("id")
        .eq("shop_id", reviewData.shopId)
        .eq("reviewer_id", user.id)
        .maybeSingle();

      // maybeSingle returns null if no rows found, doesn't throw error
      if (existingReview) {
        console.error(
          "[ShopReviewService] User has already reviewed this shop"
        );
        return {
          success: false,
          data: null,
          error: "You have already reviewed this shop",
        };
      }

      // If there was an actual error (not just "no rows"), handle it
      if (existingError) {
        console.error(
          "[ShopReviewService] Error checking existing review:",
          existingError.message
        );
        return {
          success: false,
          data: null,
          error: "Failed to check existing review",
        };
      }

      const newReview = {
        shop_id: reviewData.shopId,
        reviewer_id: user.id,
        rating: reviewData.rating,
        title: reviewData.title?.trim() || null,
        review_text: reviewData.reviewText?.trim() || null,
        product_quality_rating: reviewData.productQualityRating || null,
        customer_service_rating: reviewData.customerServiceRating || null,
        shipping_speed_rating: reviewData.shippingSpeedRating || null,
        value_for_money_rating: reviewData.valueForMoneyRating || null,
        is_verified_purchase: reviewData.isVerifiedPurchase || false,
        order_id: reviewData.orderId || null,
        review_images: reviewData.reviewImages || [],
        review_metadata: reviewData.reviewMetadata || {},
      };

      console.log("[ShopReviewService] Creating new review:", newReview);
      const { data, error } = await supabase
        .from("shop_reviews")
        .insert([newReview])
        .select(
          `
          *,
          shops:shop_id(shop_name),
          profiles:reviewer_id(full_name, avatar_url)
        `
        )
        .single();

      if (error) {
        console.error("[ShopReviewService] Insert error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      console.log("[ShopReviewService] Successfully created review:", data);

      // Update shop ratings asynchronously (don't wait for it to complete)
      updateShopRatings(reviewData.shopId).catch((error) => {
        console.warn(
          "[ShopReviewService] Failed to update shop ratings after review creation:",
          error
        );
      });

      return { success: true, data, error: null };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return { success: false, data: null, error: "Failed to create review" };
    }
  }

  /**
   * Update an existing review (only by review owner and pending status)
   * Only users can update their own reviews, vendors cannot update user reviews
   * @param {string} reviewId - Review ID to update
   * @param {Object} updateData - Updated review information
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async updateReview(reviewId, updateData) {
    console.log("[ShopReviewService] updateReview called with:", {
      reviewId,
      updateData,
    });
    try {
      if (!reviewId) {
        console.error("[ShopReviewService] Error: Review ID is required");
        return { success: false, data: null, error: "Review ID is required" };
      }

      const validation = this._validateReviewData(updateData, false);
      if (!validation.isValid) {
        console.error(
          "[ShopReviewService] Validation error:",
          validation.error
        );
        return { success: false, data: null, error: validation.error };
      }

      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      // Verify ownership and review status before update
      console.log("[ShopReviewService] Checking review ownership and status");
      const { data: existingReview, error: checkError } = await supabase
        .from("shop_reviews")
        .select("id, reviewer_id, review_status")
        .eq("id", reviewId)
        .eq("reviewer_id", user.id) // Ensure only the reviewer can update
        .eq("review_status", "pending") // Only pending reviews can be updated
        .single();

      if (checkError || !existingReview) {
        console.error(
          "[ShopReviewService] Review not found or cannot be updated:",
          checkError?.message
        );
        return {
          success: false,
          data: null,
          error:
            "Review not found or cannot be updated. Only pending reviews can be modified.",
        };
      }

      const updateFields = {};
      const allowedFields = [
        "rating",
        "title",
        "reviewText",
        "productQualityRating",
        "customerServiceRating",
        "shippingSpeedRating",
        "valueForMoneyRating",
        "reviewImages",
        "reviewMetadata",
      ];

      // Map camelCase to snake_case and filter valid fields
      Object.entries(updateData).forEach(([key, value]) => {
        if (allowedFields.includes(key) && value !== undefined) {
          const snakeKey = key.replace(/([A-Z])/g, "_$1").toLowerCase();
          updateFields[snakeKey] = value;
        }
      });

      if (Object.keys(updateFields).length === 0) {
        console.error("[ShopReviewService] Error: No valid fields to update");
        return {
          success: false,
          data: null,
          error: "No valid fields to update",
        };
      }

      // Add updated timestamp
      updateFields.updated_at = new Date().toISOString();

      console.log(
        "[ShopReviewService] Updating review with fields:",
        updateFields
      );

      const { data, error } = await supabase
        .from("shop_reviews")
        .update(updateFields)
        .eq("id", reviewId)
        .eq("reviewer_id", user.id) // Double-check ownership
        .select(
          `
          *,
          shops:shop_id(id, shop_name, user_id),
          profiles:reviewer_id(full_name, username, avatar_url),
          shop_review_responses(id, response_text, created_at)
        `
        )
        .single();

      if (error) {
        console.error("[ShopReviewService] Update error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      if (!data) {
        console.error(
          "[ShopReviewService] Review not found or cannot be updated"
        );
        return {
          success: false,
          data: null,
          error: "Review not found or cannot be updated",
        };
      }

      console.log("[ShopReviewService] Successfully updated review:", data);
      return { success: true, data, error: null };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return { success: false, data: null, error: "Failed to update review" };
    }
  }

  /**
   * Delete a review (soft delete by setting status to hidden)
   * Users can delete their own reviews, vendors can delete reviews for their shops
   * @param {string} reviewId - Review ID to delete
   * @returns {Promise<{success: boolean, message: string}>}
   */
  static async deleteReview(reviewId) {
    console.log("[ShopReviewService] deleteReview called with:", reviewId);
    try {
      if (!reviewId) {
        console.error("[ShopReviewService] Error: Review ID is required");
        return { success: false, message: "Review ID is required" };
      }

      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          message: "User authentication required",
        };
      }

      // Check if user is the reviewer OR the shop owner
      console.log("[ShopReviewService] Checking deletion permissions");
      const { data: reviewData, error: checkError } = await supabase
        .from("shop_reviews")
        .select(
          `
          id, 
          reviewer_id, 
          shop_id,
          shops:shop_id(user_id)
        `
        )
        .eq("id", reviewId)
        .single();

      if (checkError || !reviewData) {
        console.error(
          "[ShopReviewService] Review not found:",
          checkError?.message
        );
        return { success: false, message: "Review not found" };
      }

      // Check if user can delete: either the reviewer or the shop owner
      const canDelete =
        reviewData.reviewer_id === user.id || // User is the reviewer
        reviewData.shops?.user_id === user.id; // User is the shop owner

      if (!canDelete) {
        console.error(
          "[ShopReviewService] User not authorized to delete this review"
        );
        return {
          success: false,
          message: "Not authorized to delete this review",
        };
      }

      // Soft delete by updating status to hidden
      const { data, error } = await supabase
        .from("shop_reviews")
        .update({
          review_status: "hidden",
          updated_at: new Date().toISOString(),
        })
        .eq("id", reviewId)
        .select("id")
        .single();

      if (error) {
        console.error("[ShopReviewService] Update error:", error.message);
        return { success: false, message: error.message };
      }

      if (!data) {
        return { success: false, message: "Review not found" };
      }

      console.log("[ShopReviewService] Successfully deleted review:", data.id);

      // Update shop ratings asynchronously after review deletion
      updateShopRatings(reviewData.shop_id).catch((error) => {
        console.warn(
          "[ShopReviewService] Failed to update shop ratings after review deletion:",
          error
        );
      });

      return { success: true, message: "Review deleted successfully" };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return { success: false, message: "Failed to delete review" };
    }
  }

  /**
   * Get review by ID with related data
   * @param {string} reviewId - Review ID
   * @param {boolean} includeResponse - Include shop owner response
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async getReviewById(reviewId, includeResponse = true) {
    console.log("[ShopReviewService] getReviewById called with:", {
      reviewId,
      includeResponse,
    });
    try {
      if (!reviewId) {
        console.error("[ShopReviewService] Error: Review ID is required");
        return { success: false, data: null, error: "Review ID is required" };
      }

      console.log("[ShopReviewService] Building query for review:", reviewId);
      let selectQuery = `
        *,
        shops:shop_id(shop_name, user_id),
        profiles:reviewer_id(full_name, avatar_url)
      `;

      if (includeResponse) {
        selectQuery = `
          *,
          shops:shop_id(shop_name, user_id),
          profiles:reviewer_id(full_name, avatar_url),
          shop_review_responses(*)
        `;
      }

      const { data, error } = await supabase
        .from("shop_reviews")
        .select(selectQuery)
        .eq("id", reviewId)
        .single();

      if (error) {
        console.error("[ShopReviewService] Query error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      console.log("[ShopReviewService] Successfully fetched review:", data?.id);
      return { success: true, data, error: null };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return { success: false, data: null, error: "Failed to fetch review" };
    }
  }

  /**
   * Vote on review helpfulness
   * @param {string} reviewId - Review ID
   * @param {boolean} isHelpful - Whether the vote is helpful or not
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async voteReviewHelpfulness(reviewId, isHelpful) {
    console.log("[ShopReviewService] voteReviewHelpfulness called with:", {
      reviewId,
      isHelpful,
    });
    try {
      if (!reviewId) {
        console.error("[ShopReviewService] Error: Review ID is required");
        return { success: false, data: null, error: "Review ID is required" };
      }

      if (typeof isHelpful !== "boolean") {
        console.error("[ShopReviewService] Error: Vote value must be boolean");
        return {
          success: false,
          data: null,
          error: "Vote value must be boolean",
        };
      }

      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      // Use upsert to handle existing votes
      const { data, error } = await supabase
        .from("shop_review_helpfulness")
        .upsert(
          {
            review_id: reviewId,
            user_id: user.id,
            is_helpful: isHelpful,
          },
          { onConflict: "review_id,user_id" }
        )
        .select()
        .single();

      if (error) {
        console.error("[ShopReviewService] Upsert error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      console.log("[ShopReviewService] Vote successful:", data);
      return { success: true, data, error: null };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return { success: false, data: null, error: "Failed to vote on review" };
    }
  }

  /**
   * Report a review for inappropriate content
   * @param {string} reviewId - Review ID to report
   * @param {Object} reportData - Report information
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async reportReview(reviewId, reportData) {
    console.log("[ShopReviewService] reportReview called with:", {
      reviewId,
      reportData,
    });
    try {
      if (!reviewId) {
        console.error("[ShopReviewService] Error: Review ID is required");
        return { success: false, data: null, error: "Review ID is required" };
      }

      const validation = this._validateReportData(reportData);
      if (!validation.isValid) {
        console.error(
          "[ShopReviewService] Validation error:",
          validation.error
        );
        return { success: false, data: null, error: validation.error };
      }

      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      const newReport = {
        review_id: reviewId,
        reporter_id: user.id,
        report_reason: reportData.reason,
        report_description: reportData.description?.trim() || null,
      };

      console.log("[ShopReviewService] Creating new report:", newReport);
      const { data, error } = await supabase
        .from("shop_review_reports")
        .insert([newReport])
        .select()
        .single();

      if (error) {
        console.error("[ShopReviewService] Insert error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      console.log("[ShopReviewService] Successfully created report:", data);
      return { success: true, data, error: null };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return { success: false, data: null, error: "Failed to report review" };
    }
  }

  /**
   * Get shop review statistics with robust error handling
   * @param {string} shopId - Shop ID
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async getShopReviewStats(shopId) {
    console.log("[ShopReviewService] getShopReviewStats called with:", shopId);

    try {
      if (!shopId) {
        console.error("[ShopReviewService] Error: Shop ID is required");
        return { success: false, data: null, error: "Shop ID is required" };
      }

      // Use robust connection service to execute the query
      const queryFn = () => {
        return supabase
          .from("shop_reviews")
          .select("rating, review_status, is_verified_purchase")
          .eq("shop_id", shopId)
          .eq("review_status", "approved");
      };

      console.log(
        "[ShopReviewService] Executing robust query for review stats"
      );

      const queryResult = await supabaseConnectionService.executeQuery(
        queryFn,
        {
          context: `Shop Review Stats for ${shopId}`,
          retryAttempts: 3,
          timeout: 15000,
        }
      );

      if (!queryResult.success) {
        console.error("[ShopReviewService] Query failed:", queryResult.error);
        return {
          success: false,
          data: null,
          error: queryResult.error || "Failed to fetch review data",
        };
      }

      const reviews = queryResult.data || [];
      console.log(
        `[ShopReviewService] Retrieved ${reviews.length} reviews for stats calculation`
      );

      // Calculate statistics
      const totalReviews = reviews.length;
      const verifiedReviews = reviews.filter(
        (r) => r.is_verified_purchase
      ).length;

      const averageRating =
        totalReviews > 0
          ? parseFloat(
              (
                reviews.reduce((sum, review) => sum + review.rating, 0) /
                totalReviews
              ).toFixed(1)
            )
          : 0;

      const ratingDistribution = {
        1: reviews.filter((r) => r.rating === 1).length,
        2: reviews.filter((r) => r.rating === 2).length,
        3: reviews.filter((r) => r.rating === 3).length,
        4: reviews.filter((r) => r.rating === 4).length,
        5: reviews.filter((r) => r.rating === 5).length,
      };

      // Calculate percentage distribution
      const ratingPercentages = {};
      Object.keys(ratingDistribution).forEach((rating) => {
        ratingPercentages[rating] =
          totalReviews > 0
            ? parseFloat(
                ((ratingDistribution[rating] / totalReviews) * 100).toFixed(1)
              )
            : 0;
      });

      const stats = {
        total_reviews: totalReviews,
        verified_reviews: verifiedReviews,
        average_rating: averageRating,
        rating_distribution: ratingDistribution,
        rating_percentages: ratingPercentages,
        verification_rate:
          totalReviews > 0
            ? parseFloat(((verifiedReviews / totalReviews) * 100).toFixed(1))
            : 0,
      };

      console.log("[ShopReviewService] Successfully calculated stats:", stats);
      return { success: true, data: stats, error: null };
    } catch (error) {
      const errorInfo = logNetworkError(
        "ShopReviewService.getShopReviewStats",
        error,
        {
          shopId,
          connectionStatus: supabaseConnectionService.getConnectionStatus(),
        }
      );

      const userMessage = getNetworkErrorMessage(error);
      console.error("[ShopReviewService] Unexpected error:", userMessage);

      return {
        success: false,
        data: null,
        error: userMessage,
      };
    }
  }

  /**
   * Create shop owner response to a review
   * @param {string} reviewId - Review ID to respond to
   * @param {string} responseText - Response text
   * @returns {Promise<{success: boolean, data: Object|null, error: string|null}>}
   */
  static async createReviewResponse(reviewId, responseText) {
    console.log("[ShopReviewService] createReviewResponse called with:", {
      reviewId,
      responseText,
    });
    try {
      if (!reviewId) {
        console.error("[ShopReviewService] Error: Review ID is required");
        return { success: false, data: null, error: "Review ID is required" };
      }

      if (!responseText || responseText.trim().length < 10) {
        console.error("[ShopReviewService] Error: Response text too short");
        return {
          success: false,
          data: null,
          error: "Response must be at least 10 characters long",
        };
      }

      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      const newResponse = {
        review_id: reviewId,
        shop_owner_id: user.id,
        response_text: responseText.trim(),
      };

      console.log("[ShopReviewService] Creating new response:", newResponse);
      const { data, error } = await supabase
        .from("shop_review_responses")
        .insert([newResponse])
        .select()
        .single();

      if (error) {
        console.error("[ShopReviewService] Insert error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      console.log("[ShopReviewService] Successfully created response:", data);
      return { success: true, data, error: null };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return { success: false, data: null, error: "Failed to create response" };
    }
  }

  /**
   * Get reviews for shops owned by current user
   * Vendors can only update review status, not the review content
   * @param {Object} options - Query options
   * @returns {Promise<{success: boolean, data: Array|null, error: string|null}>}
   */
  static async getShopOwnerReviews(options = {}) {
    console.log(
      "[ShopReviewService] getShopOwnerReviews called with options:",
      options
    );
    try {
      console.log("[ShopReviewService] Getting current user");
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error(
          "[ShopReviewService] User authentication error:",
          userError?.message || "No user found"
        );
        return {
          success: false,
          data: null,
          error: "User authentication required",
        };
      }

      const { page = 1, limit = 10, status = null, shopId = null } = options;

      console.log("[ShopReviewService] Building query for shop owner reviews");

      // STEP 1: First get shop IDs owned by current user
      let shopIds = [];
      if (shopId) {
        // If specific shop ID provided, verify ownership
        const { data: shopData, error: shopError } = await supabase
          .from("shops")
          .select("id")
          .eq("id", shopId)
          .eq("user_id", user.id)
          .single();

        if (shopError || !shopData) {
          console.error(
            "[ShopReviewService] Shop not found or not owned by user:",
            shopError?.message
          );
          return {
            success: false,
            data: null,
            error: "Shop not found or access denied",
          };
        }
        shopIds = [shopData.id];
      } else {
        // Get all shop IDs owned by user
        const { data: shopsData, error: shopsError } = await supabase
          .from("shops")
          .select("id")
          .eq("user_id", user.id);

        if (shopsError) {
          console.error(
            "[ShopReviewService] Error fetching user shops:",
            shopsError.message
          );
          return {
            success: false,
            data: null,
            error: "Failed to fetch shops",
          };
        }

        shopIds = shopsData?.map((s) => s.id) || [];
      }

      // If no shops found, return empty result
      if (shopIds.length === 0) {
        console.log("[ShopReviewService] User has no shops");
        return {
          success: true,
          data: [],
          error: null,
          pagination: {
            page,
            limit,
            total: 0,
            totalPages: 0,
          },
        };
      }

      console.log("[ShopReviewService] Found shop IDs:", shopIds);

      // STEP 2: Query reviews for these shop IDs
      let query = supabase
        .from("shop_reviews")
        .select(
          `
          *,
          shops!inner(id, shop_name, user_id),
          profiles:reviewer_id(full_name, username, avatar_url),
          shop_review_responses(id, response_text, created_at, updated_at)
        `
        )
        .in("shop_id", shopIds);

      if (status) {
        query = query.eq("review_status", status);
      }

      // Get total count for pagination
      const countQuery = supabase
        .from("shop_reviews")
        .select("*", { count: "exact", head: true })
        .in("shop_id", shopIds);

      if (status) {
        countQuery.eq("review_status", status);
      }

      const { count: totalCount } = await countQuery;

      query = query
        .order("created_at", { ascending: false })
        .range((page - 1) * limit, page * limit - 1);

      const { data, error } = await query;

      if (error) {
        console.error("[ShopReviewService] Query error:", error.message);
        return { success: false, data: null, error: error.message };
      }

      // Transform data to match expected format
      const transformedData = (data || []).map((review) => ({
        review_id: review.id,
        shop_id: review.shop_id,
        shop_name: review.shops?.shop_name || "Unknown Shop",
        reviewer_id: review.reviewer_id,
        reviewer_name:
          review.profiles?.full_name ||
          review.profiles?.username ||
          "Anonymous",
        reviewer_avatar: review.profiles?.avatar_url || null,
        rating: review.rating,
        title: review.title,
        review_text: review.review_text,
        product_quality_rating: review.product_quality_rating,
        customer_service_rating: review.customer_service_rating,
        shipping_speed_rating: review.shipping_speed_rating,
        value_for_money_rating: review.value_for_money_rating,
        is_verified_purchase: review.is_verified_purchase,
        review_status: review.review_status,
        helpful_count: review.helpful_count,
        not_helpful_count: review.not_helpful_count,
        review_images: review.review_images,
        created_at: review.created_at,
        updated_at: review.updated_at,
        has_response: (review.shop_review_responses || []).length > 0,
        response: (review.shop_review_responses || [])[0] || null,
      }));

      console.log(
        "[ShopReviewService] Successfully fetched shop owner reviews:",
        transformedData.length
      );

      return {
        success: true,
        data: transformedData,
        pagination: {
          page,
          limit,
          total: totalCount || 0,
          hasMore: page * limit < (totalCount || 0),
        },
        error: null,
      };
    } catch (err) {
      console.error("[ShopReviewService] Unexpected error:", err);
      return {
        success: false,
        data: null,
        error: "Failed to fetch shop owner reviews",
      };
    }
  }

  /**
   * Validate review data
   * @private
   * @param {Object} reviewData - Review data to validate
   * @param {boolean} isCreate - Whether this is for creation
   * @returns {Object} Validation result
   */
  static _validateReviewData(reviewData, isCreate = true) {
    console.log("[ShopReviewService] _validateReviewData called with:", {
      reviewData,
      isCreate,
    });
    if (!reviewData || typeof reviewData !== "object") {
      console.error(
        "[ShopReviewService] Validation error: Review data is required"
      );
      return { isValid: false, error: "Review data is required" };
    }

    const requiredFields = isCreate ? ["shopId", "rating"] : [];

    for (const field of requiredFields) {
      if (!reviewData[field]) {
        const errorMsg = `${field
          .replace(/([A-Z])/g, " $1")
          .toLowerCase()} is required`;
        console.error("[ShopReviewService] Validation error:", errorMsg);
        return {
          isValid: false,
          error: errorMsg,
        };
      }
    }

    // Validate rating
    if (reviewData.rating !== undefined) {
      if (
        !Number.isInteger(reviewData.rating) ||
        reviewData.rating < 1 ||
        reviewData.rating > 5
      ) {
        console.error(
          "[ShopReviewService] Validation error: Rating must be between 1 and 5"
        );
        return {
          isValid: false,
          error: "Rating must be an integer between 1 and 5",
        };
      }
    }

    // Validate individual ratings
    const ratingFields = [
      "productQualityRating",
      "customerServiceRating",
      "shippingSpeedRating",
      "valueForMoneyRating",
    ];

    for (const field of ratingFields) {
      if (reviewData[field] !== undefined && reviewData[field] !== null) {
        if (
          !Number.isInteger(reviewData[field]) ||
          reviewData[field] < 1 ||
          reviewData[field] > 5
        ) {
          const errorMsg = `${field
            .replace(/([A-Z])/g, " $1")
            .toLowerCase()} must be an integer between 1 and 5`;
          console.error("[ShopReviewService] Validation error:", errorMsg);
          return {
            isValid: false,
            error: errorMsg,
          };
        }
      }
    }

    // Validate text fields
    if (reviewData.title && reviewData.title.trim().length < 3) {
      console.error("[ShopReviewService] Validation error: Title too short");
      return {
        isValid: false,
        error: "Title must be at least 3 characters long",
      };
    }

    if (reviewData.reviewText && reviewData.reviewText.trim().length < 10) {
      console.error(
        "[ShopReviewService] Validation error: Review text too short"
      );
      return {
        isValid: false,
        error: "Review text must be at least 10 characters long",
      };
    }

    // Validate string length limits
    const stringLimits = {
      title: 200,
      reviewText: 5000,
    };

    for (const [field, limit] of Object.entries(stringLimits)) {
      if (reviewData[field] && reviewData[field].length > limit) {
        const errorMsg = `${field
          .replace(/([A-Z])/g, " $1")
          .toLowerCase()} must be ${limit} characters or less`;
        console.error("[ShopReviewService] Validation error:", errorMsg);
        return {
          isValid: false,
          error: errorMsg,
        };
      }
    }

    console.log("[ShopReviewService] Validation successful");
    return { isValid: true, error: null };
  }

  /**
   * Validate report data
   * @private
   * @param {Object} reportData - Report data to validate
   * @returns {Object} Validation result
   */
  static _validateReportData(reportData) {
    console.log(
      "[ShopReviewService] _validateReportData called with:",
      reportData
    );
    if (!reportData || typeof reportData !== "object") {
      console.error(
        "[ShopReviewService] Validation error: Report data is required"
      );
      return { isValid: false, error: "Report data is required" };
    }

    if (!reportData.reason) {
      console.error(
        "[ShopReviewService] Validation error: Report reason is required"
      );
      return { isValid: false, error: "Report reason is required" };
    }

    const validReasons = [
      "spam",
      "inappropriate_language",
      "fake_review",
      "personal_attack",
      "off_topic",
      "copyright_violation",
      "other",
    ];

    if (!validReasons.includes(reportData.reason)) {
      const errorMsg = `Report reason must be one of: ${validReasons.join(
        ", "
      )}`;
      console.error("[ShopReviewService] Validation error:", errorMsg);
      return {
        isValid: false,
        error: errorMsg,
      };
    }

    if (reportData.description && reportData.description.length > 1000) {
      console.error(
        "[ShopReviewService] Validation error: Description too long"
      );
      return {
        isValid: false,
        error: "Report description must be 1000 characters or less",
      };
    }

    console.log("[ShopReviewService] Report validation successful");
    return { isValid: true, error: null };
  }
}

export default ShopReviewService;

// Constants
export const REVIEW_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  FLAGGED: "flagged",
  HIDDEN: "hidden",
};

export const REPORT_REASONS = {
  SPAM: "spam",
  INAPPROPRIATE_LANGUAGE: "inappropriate_language",
  FAKE_REVIEW: "fake_review",
  PERSONAL_ATTACK: "personal_attack",
  OFF_TOPIC: "off_topic",
  COPYRIGHT_VIOLATION: "copyright_violation",
  OTHER: "other",
};

export const RATING_CATEGORIES = {
  PRODUCT_QUALITY: "productQualityRating",
  CUSTOMER_SERVICE: "customerServiceRating",
  SHIPPING_SPEED: "shippingSpeedRating",
  VALUE_FOR_MONEY: "valueForMoneyRating",
};

// Export individual methods for selective importing
export const {
  getShopReviews,
  getUserReviews,
  createReview,
  updateReview,
  deleteReview,
  getReviewById,
  voteReviewHelpfulness,
  reportReview,
  getShopReviewStats,
  createReviewResponse,
  getShopOwnerReviews,
} = ShopReviewService;

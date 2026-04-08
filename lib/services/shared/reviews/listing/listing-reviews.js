// lib/services/shared/reviews.ts

import { createBrowserSupabaseClient } from "@/lib/supabase";
import {
  CreateReviewSchema,
  ReviewFilterSchema,
  CreateReplySchema,
  validateWithSchema,
  safeValidate,
} from "@/lib/schemas/reviews/listing-review";

// Simple console logger for client-side (winston is server-side only)
const logger = {
  info: (message, meta) => console.log(`[INFO] ${message}`, meta || ""),
  warn: (message, meta) => console.warn(`[WARN] ${message}`, meta || ""),
  error: (message, meta) => console.error(`[ERROR] ${message}`, meta || ""),
};

const SERVICE_CONFIG = {
  MAX_RETRIES: 3,
  CACHE_TTL: 5 * 60 * 1000,
  BATCH_SIZE: 50,
  MAX_IMAGES: 5,
  MAX_VIDEOS: 2,
};

class ReviewsService {
  constructor() {
    this.supabase = createBrowserSupabaseClient();
    this.cache = new Map();
  }

  // ========== AUTH / PERMISSIONS ==========

  async getCurrentUser() {
    try {
      const {
        data: { user },
        error,
      } = await this.supabase.auth.getUser();

      if (error) {
        logger.error("Failed to get current user", { error: error.message });
        throw error;
      }

      return { user, error: null };
    } catch (error) {
      return { user: null, error };
    }
  }

  async validatePermissions(operation, context = {}) {
    try {
      const { user } = await this.getCurrentUser();

      if (!user) {
        return { allowed: false, reason: "Authentication required" };
      }

      switch (operation) {
        case "create_review":
          return await this.canUserReview(context.listing_id);

        case "moderate_review": {
          // Admin?
          const { data: profile } = await this.supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

          if (profile?.role === "A") {
            return { allowed: true };
          }

          // Vendor owner?
          const { data: listing } = await this.supabase
            .from("listings")
            .select("shop:shops(user_id)")
            .eq("id", context.listing_id)
            .single();

          return {
            allowed: listing?.shop?.user_id === user.id,
            reason: "Only listing owners and admins can moderate reviews",
          };
        }

        default:
          return { allowed: true };
      }
    } catch (error) {
      logger.error("Permission validation failed", {
        operation,
        error: error.message,
      });
      return { allowed: false, reason: "Permission check failed" };
    }
  }

  // ========== CACHE UTILS ==========

  async getCachedData(key, fetchFn, ttl = SERVICE_CONFIG.CACHE_TTL) {
    const cached = this.cache.get(key);

    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }

    try {
      const data = await fetchFn();
      this.cache.set(key, { data, timestamp: Date.now() });
      return data;
    } catch (error) {
      if (cached) {
        logger.warn("Using stale cache data due to fetch error", {
          key,
          error: error.message,
        });
        return cached.data;
      }
      throw error;
    }
  }

  clearCache(pattern = "") {
    if (!pattern) {
      this.cache.clear();
      return;
    }

    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  // ======================================
  // CREATE REVIEW (tables, not view)
  // ======================================

  async createReview(reviewData) {
    try {
      const validation = validateWithSchema(reviewData, CreateReviewSchema);
      if (!validation.success) {
        logger.warn("Review validation failed", { errors: validation.errors });
        return { data: null, error: new Error("Invalid review data") };
      }

      const permissions = await this.validatePermissions("create_review", {
        listing_id: validation.data.listing_id,
      });

      if (!permissions.allowed) {
        logger.warn("Review creation denied", { reason: permissions.reason });
        return { data: null, error: new Error(permissions.reason) };
      }

      const { user } = await this.getCurrentUser();
      if (!user) {
        return { data: null, error: new Error("Authentication required") };
      }

      const { data, error } = await this.supabase
        .from("listing_reviews")
        .insert({
          ...validation.data,
          reviewer_id: user.id,
        })
        .select(
          `
          *,
          listing:listings(id, title, listing_type),
          reviewer:profiles(id, username, avatar_url)
        `
        )
        .single();

      if (error) {
        logger.error("Review creation failed", {
          error: error.message,
          data: validation.data,
        });
        throw error;
      }

      this.clearCache(`reviews_listing_${validation.data.listing_id}`);

      logger.info("Review created successfully", {
        review_id: data.id,
        listing_id: validation.data.listing_id,
      });

      return { data, error: null };
    } catch (error) {
      logger.error("Error creating review", { error: error.message });
      return { data: null, error };
    }
  }

  // ======================================
  // CUSTOMER-FACING READS: use VIEWS
  // ======================================

  applyFiltersToPublicView(query, filters) {
    if (filters.listing_ids) {
      query = query.in("listing_id", filters.listing_ids);
    }

    if (filters.shop_id) {
      query = query.eq("shop_id", filters.shop_id);
    }

    if (filters.rating) {
      query = query.in("rating", filters.rating);
    }

    // status is fixed to 'approved' in view, so ignore status for public

    if (filters.verified_only) {
      query = query.eq("is_verified_purchase", true);
    }

    if (filters.sentiment) {
      query = query.in("auto_sentiment", filters.sentiment);
    }

    if (filters.date_from) {
      query = query.gte("created_at", filters.date_from);
    }

    if (filters.date_to) {
      query = query.lte("created_at", filters.date_to);
    }

    if (filters.search_term) {
      query = query.or(
        `title.ilike.%${filters.search_term}%,review_text.ilike.%${filters.search_term}%`
      );
    }

    if (filters.has_images) {
      query = query.not("review_images", "eq", "[]");
    }

    if (filters.min_helpfulness) {
      query = query.gte("helpful_count", filters.min_helpfulness);
    }

    return query;
  }

  applySorting(query, filters) {
    const sortColumn =
      filters.sort_by === "helpfulness" ? "helpful_count" : filters.sort_by;

    return query.order(sortColumn, { ascending: filters.sort_order === "asc" });
  }

  applyPagination(query, filters) {
    return query.range(filters.offset, filters.offset + filters.limit - 1);
  }

  /**
   * Public reviews for product/listing pages (view-based)
   */
  async getPublicReviews(filters = {}) {
    try {
      const validatedFilters = safeValidate(filters, ReviewFilterSchema, {
        limit: 20,
        offset: 0,
        sort_by: "created_at",
        sort_order: "desc",
      });

      const cacheKey = `public_reviews_${JSON.stringify(validatedFilters)}`;

      return await this.getCachedData(cacheKey, async () => {
        let query = this.supabase
          .from("listing_reviews_public_view")
          .select("*", { count: "exact" });

        query = this.applyFiltersToPublicView(query, validatedFilters);
        query = this.applySorting(query, validatedFilters);
        query = this.applyPagination(query, validatedFilters);

        const { data, error, count } = await query;

        if (error) {
          logger.error("Failed to fetch public reviews", {
            error: error.message,
            filters: validatedFilters,
          });
          throw error;
        }

        logger.info("Public reviews fetched successfully", {
          count,
          filters: validatedFilters,
        });

        return { data, error: null, count };
      });
    } catch (error) {
      logger.error("Error fetching public reviews", { error: error.message });
      return { data: null, error, count: null };
    }
  }

  /**
   * Public single review (view-based)
   */
  async getPublicReviewById(reviewId) {
    try {
      const { data, error } = await this.supabase
        .from("listing_reviews_public_view")
        .select("*")
        .eq("id", reviewId)
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error fetching public review:", error);
      return { data: null, error };
    }
  }

  /**
   * Review summary using materialized view (optional)
   */
  async getReviewSummaryFromView(listingIds) {
    try {
      if (!listingIds || listingIds.length === 0) {
        return { data: [], error: null };
      }

      const { data, error } = await this.supabase
        .from("listing_review_summary_mv")
        .select("*")
        .in("listing_id", listingIds);

      if (error) throw error;

      // ensure all listingIds returned (fill empty)
      const map = new Map(data.map((row) => [row.listing_id, row]));
      const summary = listingIds.map((listingId) => {
        const row = map.get(listingId);
        if (!row) {
          return {
            listing_id: listingId,
            total_reviews: 0,
            average_rating: 0,
            rating_1_count: 0,
            rating_2_count: 0,
            rating_3_count: 0,
            rating_4_count: 0,
            rating_5_count: 0,
            verified_percentage: 0,
            latest_review_date: null,
            total_helpful_votes: 0,
          };
        }
        return row;
      });

      return { data: summary, error: null };
    } catch (error) {
      console.error("Error fetching review summary from view:", error);
      return { data: null, error };
    }
  }

  // ======================================
  // OLD TABLE-BASED READS (VENDOR/ADMIN)
  // ======================================

  async getReviewById(reviewId) {
    try {
      const { data, error } = await this.supabase
        .from("listing_reviews")
        .select(
          `
          *,
          listing:listings(
            id, title, listing_type, slug, price,
            shop:shops(id, shop_name, logo_url, verified, user_id)
          ),
          reviewer:profiles(id, username, avatar_url),
          variation:listing_variations(id, variation_name, variation_value),
          replies:listing_review_replies(
            id, reply_text, is_vendor_reply, is_pinned, created_at,
            replier:profiles(id, username, avatar_url),
            parent_reply:listing_review_replies(id, reply_text, replier:profiles(username))
          ),
          helpfulness_votes:listing_review_helpfulness(id, is_helpful, user_id)
        `
        )
        .eq("id", reviewId)
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error fetching review:", error);
      return { data: null, error };
    }
  }

  async getReviews(filters = {}) {
    // keep this version for vendor/admin tools if you need full joins.
    // you can keep your existing implementation here.
    return this.getPublicReviews(filters); // or keep as-is, depending on usage
  }

  async deleteReview(reviewId) {
    try {
      const { user } = await this.getCurrentUser();

      if (!user) {
        return { data: null, error: new Error("Authentication required") };
      }

      const { data, error } = await this.supabase
        .from("listing_reviews")
        .delete()
        .eq("id", reviewId)
        .eq("reviewer_id", user.id)
        .eq("review_status", "pending")
        .select()
        .single();

      if (error) {
        logger.error("Review deletion failed", {
          error: error.message,
          reviewId,
        });
        throw error;
      }

      this.clearCache(`reviews_`);

      logger.info("Review deleted successfully", { reviewId, userId: user.id });

      return { data, error: null };
    } catch (error) {
      logger.error("Error deleting review", { error: error.message, reviewId });
      return { data: null, error };
    }
  }

  // ======================================
  // REPLIES / HELPFULNESS / REPORTS (tables)
  // ======================================

  async addReply(replyData) {
    try {
      const validation = validateWithSchema(replyData, CreateReplySchema);
      if (!validation.success) {
        return { data: null, error: new Error("Invalid reply data") };
      }

      const { user } = await this.getCurrentUser();
      if (!user) {
        return { data: null, error: new Error("Authentication required") };
      }

      const isVendorReply = await this.checkVendorStatus(
        validation.data.review_id,
        user.id
      );

      const { data, error } = await this.supabase
        .from("listing_review_replies")
        .insert({
          ...validation.data,
          replier_id: user.id,
          is_vendor_reply: isVendorReply,
        })
        .select(
          `
          *,
          replier:profiles(id, username, avatar_url),
          parent_reply:listing_review_replies(id, reply_text, replier:profiles(username))
        `
        )
        .single();

      if (error) {
        logger.error("Reply creation failed", {
          error: error.message,
          data: validation.data,
        });
        throw error;
      }

      logger.info("Reply created successfully", {
        replyId: data.id,
        reviewId: validation.data.review_id,
        isVendorReply,
      });

      return { data, error: null };
    } catch (error) {
      logger.error("Error adding reply", { error: error.message });
      return { data: null, error };
    }
  }

  async checkVendorStatus(reviewId, userId) {
    try {
      const { data } = await this.supabase
        .from("listing_reviews")
        .select(
          `
          listing:listings(shop:shops(user_id))
        `
        )
        .eq("id", reviewId)
        .single();

      return data?.listing?.shop?.user_id === userId;
    } catch (error) {
      logger.warn("Failed to check vendor status", {
        reviewId,
        userId,
        error: error.message,
      });
      return false;
    }
  }

  async updateReply(replyId, updateData) {
    try {
      const allowedFields = ["reply_text", "is_public", "is_pinned"];
      const updates = {};

      allowedFields.forEach((field) => {
        if (updateData[field] !== undefined) {
          updates[field] = updateData[field];
        }
      });

      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      const { data, error } = await this.supabase
        .from("listing_review_replies")
        .update(updates)
        .eq("id", replyId)
        .eq("replier_id", user?.id)
        .select(
          `
          *,
          replier:profiles(id, username, avatar_url)
        `
        )
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error updating reply:", error);
      return { data: null, error };
    }
  }

  async deleteReply(replyId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      const { data, error } = await this.supabase
        .from("listing_review_replies")
        .delete()
        .eq("id", replyId)
        .eq("replier_id", user?.id)
        .select()
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error deleting reply:", error);
      return { data: null, error };
    }
  }

  async voteHelpfulness(reviewId, isHelpful) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      const { data, error } = await this.supabase
        .from("listing_review_helpfulness")
        .upsert({
          review_id: reviewId,
          user_id: user?.id,
          is_helpful: isHelpful,
        })
        .select()
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error voting helpfulness:", error);
      return { data: null, error };
    }
  }

  async removeHelpfulnessVote(reviewId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      const { data, error } = await this.supabase
        .from("listing_review_helpfulness")
        .delete()
        .eq("review_id", reviewId)
        .eq("user_id", user?.id)
        .select()
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error removing helpfulness vote:", error);
      return { data: null, error };
    }
  }

  // ======================================
  // ANALYTICS / VENDOR (tables/RPC)
  // ======================================

  async reportReview(reportData) {
    try {
      const validatedData = ReportSchema.parse(reportData);

      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      const { data, error } = await this.supabase
        .from("listing_review_reports")
        .insert({
          ...validatedData,
          reporter_id: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error reporting review:", error);
      return { data: null, error };
    }
  }

  async getReviewAnalytics(analyticsParams = {}) {
    try {
      const { data, error } = await this.supabase.rpc(
        "get_listing_review_analytics",
        {
          p_listing_ids: analyticsParams.listing_ids || null,
          p_shop_id: analyticsParams.shop_id || null,
          p_date_from: analyticsParams.date_from || null,
          p_date_to: analyticsParams.date_to || null,
          p_rating_filter: analyticsParams.rating_filter || null,
          p_status_filter: analyticsParams.status_filter || null,
          p_verified_only: analyticsParams.verified_only || false,
          p_sentiment_filter: analyticsParams.sentiment_filter || null,
          p_group_by: analyticsParams.group_by || "listing",
          p_include_trends: analyticsParams.include_trends !== false,
        }
      );

      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      console.error("Error fetching review analytics:", error);
      return { data: null, error };
    }
  }

  async getReviewSummary(listingIds) {
    // you can either keep your old JS aggregation or switch callers to getReviewSummaryFromView
    return this.getReviewSummaryFromView(listingIds);
  }

  async getVendorReviews(shopId, filters = {}) {
    try {
      const { data: listingIds } = await this.supabase
        .from("listings")
        .select("id")
        .eq("shop_id", shopId);

      if (!listingIds || listingIds.length === 0) {
        return { data: [], error: null, count: 0 };
      }

      const listingIdArray = listingIds.map((l) => l.id);

      return await this.getReviews({
        ...filters,
        listing_ids: listingIdArray,
        status: filters.status || [
          "pending",
          "approved",
          "rejected",
          "flagged",
        ],
      });
    } catch (error) {
      console.error("Error fetching vendor reviews:", error);
      return { data: null, error, count: null };
    }
  }

  async getVendorDashboard(shopId, timeframe = {}) {
    try {
      const { date_from, date_to } = timeframe;

      const analyticsResult = await this.getReviewAnalytics({
        shop_id: shopId,
        date_from,
        date_to,
        include_trends: true,
      });

      if (analyticsResult.error) {
        throw analyticsResult.error;
      }

      const { data: listingRows } = await this.supabase
        .from("listings")
        .select("id")
        .eq("shop_id", shopId);

      const listingIds = listingRows?.map((l) => l.id) || [];

      const { count: pendingCount } = await this.supabase
        .from("listing_reviews")
        .select("*", { count: "exact", head: true })
        .in("listing_id", listingIds)
        .eq("review_status", "pending");

      const recentReviews = await this.getVendorReviews(shopId, {
        limit: 5,
        sort_by: "created_at",
        sort_order: "desc",
      });

      const dashboardData = {
        analytics: analyticsResult.data,
        pending_reviews_count: pendingCount || 0,
        recent_reviews: recentReviews.data || [],
        timeframe: {
          from: date_from,
          to: date_to,
        },
      };

      return { data: dashboardData, error: null };
    } catch (error) {
      console.error("Error fetching vendor dashboard:", error);
      return { data: null, error };
    }
  }

  // ======================================
  // UTILITY
  // ======================================

  async canUserReview(listingId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      if (!user) {
        return { canReview: false, reason: "User not authenticated" };
      }

      const { data: listing } = await this.supabase
        .from("listings")
        .select(
          `
          id, is_active, listing_status,
          shop:shops(user_id)
        `
        )
        .eq("id", listingId)
        .single();

      if (!listing) {
        return { canReview: false, reason: "Listing not found" };
      }

      if (!listing.is_active || listing.listing_status !== "active") {
        return { canReview: false, reason: "Listing is not active" };
      }

      if (listing.shop.user_id === user.id) {
        return { canReview: false, reason: "Cannot review own listing" };
      }

      const { data: existingReview } = await this.supabase
        .from("listing_reviews")
        .select("id")
        .eq("listing_id", listingId)
        .eq("reviewer_id", user.id)
        .single();

      if (existingReview) {
        return { canReview: false, reason: "Already reviewed this listing" };
      }

      return { canReview: true };
    } catch (error) {
      console.error("Error checking review eligibility:", error);
      return { canReview: false, reason: "Error checking eligibility" };
    }
  }

  async getUserReview(listingId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      if (!user) {
        return { data: null, error: new Error("User not authenticated") };
      }

      const { data, error } = await this.supabase
        .from("listing_reviews")
        .select(
          `
          *,
          listing:listings(id, title, listing_type),
          helpfulness_votes:listing_review_helpfulness(id, is_helpful)
        `
        )
        .eq("listing_id", listingId)
        .eq("reviewer_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      return { data: data || null, error: null };
    } catch (error) {
      console.error("Error fetching user review:", error);
      return { data: null, error };
    }
  }
}

export const reviewsService = new ReviewsService();
export default reviewsService;

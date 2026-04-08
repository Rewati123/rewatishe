/**
 * Reviews Store - Zustand state management for reviews
 * Location: stores/reviews.js
 *
 * This store manages review state following SHEconomy standards:
 * - Review data and filtering with optimistic updates
 * - Vendor analytics and dashboard with caching
 * - UI state for review components with accessibility
 * - Security-first design with permission checks
 * - Performance optimization with selective updates
 */

import { create } from "zustand";
import { devtools, subscribeWithSelector } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import reviewsService from "@/lib/services/shared/reviews/listing/listing-reviews";
import {
  ReviewFilterSchema,
  safeValidate,
  validateWithSchema,
} from "@/lib/schemas/reviews/listing-review";

// Simple console logger for client-side (winston is server-side only)
const logger = {
  info: (message, meta) => console.log(`[INFO] ${message}`, meta || ""),
  warn: (message, meta) => console.warn(`[WARN] ${message}`, meta || ""),
  error: (message, meta) => console.error(`[ERROR] ${message}`, meta || ""),
};

// ===================================
// STORE CONFIGURATION
// ===================================

const STORE_CONFIG = {
  CACHE_TTL: 5 * 60 * 1000, // 5 minutes
  MAX_REVIEWS_CACHE: 1000,
  OPTIMISTIC_UPDATE_TIMEOUT: 30000, // 30 seconds
  RETRY_ATTEMPTS: 3,
};

// ===================================
// INITIAL STATE
// ===================================

const initialState = {
  // Core review data
  reviews: [],
  reviewsById: {},
  currentReview: null,

  // Pagination and filtering (validated)
  filters: safeValidate({}, ReviewFilterSchema, {
    listing_ids: null,
    shop_id: null,
    rating: null,
    status: null,
    verified_only: false,
    sentiment: null,
    date_from: null,
    date_to: null,
    search_term: "",
    has_images: false,
    has_replies: false,
    min_helpfulness: null,
    sort_by: "created_at",
    sort_order: "desc",
    limit: 20,
    offset: 0,
  }),

  // Pagination info
  pagination: {
    total: 0,
    hasMore: false,
    isLoading: false,
  },

  // Analytics data
  analytics: {
    summary: null,
    trends: null,
    isLoading: false,
    lastUpdated: null,
  },

  // Vendor dashboard
  vendorDashboard: {
    data: null,
    isLoading: false,
    lastUpdated: null,
    pendingReviewsCount: 0,
  },

  // UI state
  ui: {
    activeFilters: [],
    selectedReviews: [],
    showReplyModal: false,
    showReportModal: false,
    showAnalyticsPanel: false,
    currentReplyReviewId: null,
    currentReportReviewId: null,
    reviewFormData: {},
    isSubmittingReview: false,
    isSubmittingReply: false,
    toast: null,
  },

  // Cache management
  cache: {
    reviewSummaries: {},
    userReviews: {},
    lastFetch: {},
  },

  // Loading states
  loading: {
    reviews: false,
    analytics: false,
    dashboard: false,
    submission: false,
  },

  // Error states
  errors: {
    reviews: null,
    analytics: null,
    dashboard: null,
    submission: null,
  },

  // Performance metrics (initialize to avoid undefined access)
  performance: {
    averageResponseTime: 0,
    errorCount: 0,
    successCount: 0,
    lastFetchTime: null,
  },
};

// ===================================
// REVIEWS STORE
// ===================================

export const useReviewsStore = create()(
  devtools(
    subscribeWithSelector(
      immer((set, get) => ({
        ...initialState,

        // ===================================
        // REVIEW ACTIONS
        // ===================================

        /**
         * Fetch reviews with comprehensive error handling and caching
         */
        fetchReviews: async (resetOffset = false) => {
          const state = get();
          const startTime = performance.now();

          try {
            // Validate filters before making request
            const validationResult = validateWithSchema(
              state.filters,
              ReviewFilterSchema
            );
            if (!validationResult.success) {
              logger.warn("Invalid filters detected", {
                errors: validationResult.errors,
              });
              return;
            }

            if (resetOffset) {
              set((draft) => {
                draft.filters.offset = 0;
                draft.reviews = [];
                draft.reviewsById = {};
              });
            }

            set((draft) => {
              draft.loading.reviews = true;
              draft.errors.reviews = null;
            });

            const { data, error, count } = await reviewsService.getReviews(
              state.filters
            );

            if (error) {
              throw error;
            }

            const responseTime = performance.now() - startTime;

            set((draft) => {
              // Update reviews data
              if (resetOffset || state.filters.offset === 0) {
                draft.reviews = data || [];
                draft.reviewsById = {};
              } else {
                draft.reviews = [...draft.reviews, ...(data || [])];
              }

              // Update reviewsById index for fast lookups
              (data || []).forEach((review) => {
                draft.reviewsById[review.id] = review;
              });

              // Update pagination
              draft.pagination = {
                total: count || 0,
                hasMore: (data?.length || 0) === state.filters.limit,
                isLoading: false,
              };

              // Update performance metrics
              draft.performance = {
                lastFetchTime: Date.now(),
                averageResponseTime:
                  (draft.performance.averageResponseTime + responseTime) / 2,
                errorCount: draft.performance.errorCount,
                successCount: draft.performance.successCount + 1,
              };

              draft.loading.reviews = false;
              draft.cache.lastFetch.reviews = Date.now();
            });

            logger.info("Reviews fetched successfully", {
              count: data?.length,
              total: count,
              responseTime: `${responseTime.toFixed(2)}ms`,
            });
          } catch (error) {
            const responseTime = performance.now() - startTime;

            set((draft) => {
              draft.errors.reviews = error.message;
              draft.loading.reviews = false;
              draft.performance.errorCount += 1;
            });

            logger.error("Failed to fetch reviews", {
              error: error.message,
              responseTime: `${responseTime.toFixed(2)}ms`,
              filters: state.filters,
            });
          }
        },

        /**
         * Load more reviews (pagination)
         */
        loadMoreReviews: async () => {
          const state = get();

          if (!state.pagination.hasMore || state.loading.reviews) {
            return;
          }

          set((draft) => {
            draft.filters.offset += draft.filters.limit;
          });

          await get().fetchReviews(false);
        },

        /**
         * Update review filters
         */
        updateFilters: (newFilters) => {
          set((draft) => {
            draft.filters = { ...draft.filters, ...newFilters };

            // Update active filters for UI
            draft.ui.activeFilters = Object.entries(draft.filters)
              .filter(([key, value]) => {
                if (
                  key === "limit" ||
                  key === "offset" ||
                  key === "sort_by" ||
                  key === "sort_order"
                ) {
                  return false;
                }
                return (
                  value !== null &&
                  value !== "" &&
                  value !== false &&
                  !(Array.isArray(value) && value.length === 0)
                );
              })
              .map(([key, value]) => ({ key, value }));
          });
        },

        /**
         * Clear all filters
         */
        clearFilters: () => {
          set((draft) => {
            draft.filters = {
              ...initialState.filters,
              limit: draft.filters.limit, // Keep current limit
            };
            draft.ui.activeFilters = [];
          });
        },

        /**
         * Create a new review
         */
        createReview: async (reviewData) => {
          set((draft) => {
            draft.ui.isSubmittingReview = true;
            draft.errors.submission = null;
          });

          try {
            const { data, error } = await reviewsService.createReview(
              reviewData
            );

            if (error) throw error;

            set((draft) => {
              // Add to reviews if it matches current filters
              if (
                data.review_status === "approved" ||
                draft.filters.status?.includes(data.review_status)
              ) {
                draft.reviews.unshift(data);
                draft.reviewsById[data.id] = data;
                draft.pagination.total += 1;
              }

              draft.ui.isSubmittingReview = false;
              draft.ui.reviewFormData = {};
              draft.ui.toast = {
                type: "success",
                message: "Review submitted successfully!",
              };
            });

            return { success: true, data };
          } catch (error) {
            set((draft) => {
              draft.errors.submission = error.message;
              draft.ui.isSubmittingReview = false;
              draft.ui.toast = {
                type: "error",
                message: "Failed to submit review. Please try again.",
              };
            });

            return { success: false, error };
          }
        },

        /**
         * Delete a review
         */
        deleteReview: async (reviewId) => {
          try {
            const { data, error } = await reviewsService.deleteReview(reviewId);

            if (error) throw error;

            set((draft) => {
              draft.reviews = draft.reviews.filter((r) => r.id !== reviewId);
              delete draft.reviewsById[reviewId];
              draft.pagination.total = Math.max(0, draft.pagination.total - 1);

              draft.ui.toast = {
                type: "success",
                message: "Review deleted successfully",
              };
            });

            return { success: true };
          } catch (error) {
            set((draft) => {
              draft.ui.toast = {
                type: "error",
                message: "Failed to delete review",
              };
            });

            return { success: false, error };
          }
        },

        /**
         * Add reply to review
         */
        addReply: async (replyData) => {
          set((draft) => {
            draft.ui.isSubmittingReply = true;
          });

          try {
            const { data, error } = await reviewsService.addReply(replyData);

            if (error) throw error;

            set((draft) => {
              // Update the review in state
              const review = draft.reviewsById[replyData.review_id];
              if (review) {
                if (!review.replies) review.replies = [];
                review.replies.push(data);
                review.reply_count += 1;

                // Update in reviews array
                const reviewIndex = draft.reviews.findIndex(
                  (r) => r.id === replyData.review_id
                );
                if (reviewIndex !== -1) {
                  draft.reviews[reviewIndex] = review;
                }
              }

              draft.ui.isSubmittingReply = false;
              draft.ui.showReplyModal = false;
              draft.ui.currentReplyReviewId = null;

              draft.ui.toast = {
                type: "success",
                message: "Reply added successfully!",
              };
            });

            return { success: true, data };
          } catch (error) {
            set((draft) => {
              draft.ui.isSubmittingReply = false;
              draft.ui.toast = {
                type: "error",
                message: "Failed to add reply",
              };
            });

            return { success: false, error };
          }
        },

        /**
         * Vote on review helpfulness
         */
        voteHelpfulness: async (reviewId, isHelpful) => {
          try {
            const { data, error } = await reviewsService.voteHelpfulness(
              reviewId,
              isHelpful
            );

            if (error) throw error;

            set((draft) => {
              const review = draft.reviewsById[reviewId];
              if (review) {
                // Optimistic update
                const existingVote = review.helpfulness_votes?.find(
                  (v) => v.user_id === data.user_id
                );

                if (existingVote) {
                  // Update existing vote
                  if (existingVote.is_helpful !== isHelpful) {
                    review.helpful_count += isHelpful ? 1 : -1;
                    review.not_helpful_count += isHelpful ? -1 : 1;
                    existingVote.is_helpful = isHelpful;
                  }
                } else {
                  // Add new vote
                  review.helpful_count += isHelpful ? 1 : 0;
                  review.not_helpful_count += isHelpful ? 0 : 1;

                  if (!review.helpfulness_votes) review.helpfulness_votes = [];
                  review.helpfulness_votes.push(data);
                }

                // Update in reviews array
                const reviewIndex = draft.reviews.findIndex(
                  (r) => r.id === reviewId
                );
                if (reviewIndex !== -1) {
                  draft.reviews[reviewIndex] = review;
                }
              }
            });

            return { success: true };
          } catch (error) {
            set((draft) => {
              draft.ui.toast = {
                type: "error",
                message: "Failed to record vote",
              };
            });

            return { success: false, error };
          }
        },

        /**
         * Report a review
         */
        reportReview: async (reportData) => {
          try {
            const { data, error } = await reviewsService.reportReview(
              reportData
            );

            if (error) throw error;

            set((draft) => {
              draft.ui.showReportModal = false;
              draft.ui.currentReportReviewId = null;

              draft.ui.toast = {
                type: "success",
                message:
                  "Review reported successfully. Thank you for helping keep our community safe.",
              };
            });

            return { success: true };
          } catch (error) {
            set((draft) => {
              draft.ui.toast = {
                type: "error",
                message: "Failed to report review",
              };
            });

            return { success: false, error };
          }
        },

        // ===================================
        // ANALYTICS ACTIONS
        // ===================================

        /**
         * Fetch review analytics
         */
        fetchAnalytics: async (params = {}) => {
          set((draft) => {
            draft.loading.analytics = true;
            draft.errors.analytics = null;
          });

          try {
            const { data, error } = await reviewsService.getReviewAnalytics(
              params
            );

            if (error) throw error;

            set((draft) => {
              draft.analytics = {
                summary: data,
                trends: data.trends || null,
                isLoading: false,
                lastUpdated: Date.now(),
              };

              draft.loading.analytics = false;
            });
          } catch (error) {
            set((draft) => {
              draft.errors.analytics = error.message;
              draft.loading.analytics = false;
            });
          }
        },

        /**
         * Fetch vendor dashboard data
         */
        fetchVendorDashboard: async (shopId, timeframe = {}) => {
          set((draft) => {
            draft.loading.dashboard = true;
            draft.errors.dashboard = null;
          });

          try {
            const { data, error } = await reviewsService.getVendorDashboard(
              shopId,
              timeframe
            );

            if (error) throw error;

            set((draft) => {
              draft.vendorDashboard = {
                data,
                isLoading: false,
                lastUpdated: Date.now(),
                pendingReviewsCount: data.pending_reviews_count,
              };

              draft.loading.dashboard = false;
            });
          } catch (error) {
            set((draft) => {
              draft.errors.dashboard = error.message;
              draft.loading.dashboard = false;
            });
          }
        },

        // ===================================
        // UI ACTIONS
        // ===================================

        /**
         * Set current review for viewing
         */
        setCurrentReview: (review) => {
          set((draft) => {
            draft.currentReview = review;
          });
        },

        /**
         * Show reply modal
         */
        showReplyModal: (reviewId) => {
          set((draft) => {
            draft.ui.showReplyModal = true;
            draft.ui.currentReplyReviewId = reviewId;
          });
        },

        /**
         * Hide reply modal
         */
        hideReplyModal: () => {
          set((draft) => {
            draft.ui.showReplyModal = false;
            draft.ui.currentReplyReviewId = null;
            draft.ui.isSubmittingReply = false;
          });
        },

        /**
         * Show report modal
         */
        showReportModal: (reviewId) => {
          set((draft) => {
            draft.ui.showReportModal = true;
            draft.ui.currentReportReviewId = reviewId;
          });
        },

        /**
         * Hide report modal
         */
        hideReportModal: () => {
          set((draft) => {
            draft.ui.showReportModal = false;
            draft.ui.currentReportReviewId = null;
          });
        },

        /**
         * Toggle analytics panel
         */
        toggleAnalyticsPanel: () => {
          set((draft) => {
            draft.ui.showAnalyticsPanel = !draft.ui.showAnalyticsPanel;
          });
        },

        /**
         * Update review form data
         */
        updateReviewFormData: (formData) => {
          set((draft) => {
            draft.ui.reviewFormData = {
              ...draft.ui.reviewFormData,
              ...formData,
            };
          });
        },

        /**
         * Clear review form data
         */
        clearReviewFormData: () => {
          set((draft) => {
            draft.ui.reviewFormData = {};
          });
        },

        /**
         * Set toast message
         */
        setToast: (toast) => {
          set((draft) => {
            draft.ui.toast = toast;
          });
        },

        /**
         * Clear toast message
         */
        clearToast: () => {
          set((draft) => {
            draft.ui.toast = null;
          });
        },

        /**
         * Select/deselect reviews (for bulk operations)
         */
        toggleReviewSelection: (reviewId) => {
          set((draft) => {
            const index = draft.ui.selectedReviews.indexOf(reviewId);
            if (index > -1) {
              draft.ui.selectedReviews.splice(index, 1);
            } else {
              draft.ui.selectedReviews.push(reviewId);
            }
          });
        },

        /**
         * Clear review selection
         */
        clearReviewSelection: () => {
          set((draft) => {
            draft.ui.selectedReviews = [];
          });
        },

        // ===================================
        // UTILITY ACTIONS
        // ===================================

        /**
         * Reset store to initial state
         */
        reset: () => {
          set(initialState);
        },

        /**
         * Clear cache for specific keys
         */
        clearCache: (keys = []) => {
          set((draft) => {
            if (keys.length === 0) {
              draft.cache = initialState.cache;
            } else {
              keys.forEach((key) => {
                if (draft.cache[key]) {
                  draft.cache[key] = {};
                }
              });
            }
          });
        },

        /**
         * Get cached review summary for listings
         */
        getCachedReviewSummary: (listingId) => {
          const state = get();
          return state.cache.reviewSummaries[listingId] || null;
        },

        /**
         * Cache review summary
         */
        cacheReviewSummary: (listingId, summary) => {
          set((draft) => {
            draft.cache.reviewSummaries[listingId] = {
              ...summary,
              cachedAt: Date.now(),
            };
          });
        },

        /**
         * Check if data needs refresh
         */
        needsRefresh: (key, maxAge = 5 * 60 * 1000) => {
          // 5 minutes default
          const state = get();
          const lastFetch = state.cache.lastFetch[key];
          return !lastFetch || Date.now() - lastFetch > maxAge;
        },
      })),
      {
        name: "reviews-store",
        version: 1,
      }
    )
  )
);

// ===================================
// SELECTORS
// ===================================

// Memoized selectors for better performance
export const reviewsSelectors = {
  // Get reviews with computed properties
  getEnhancedReviews: (state) => {
    return state.reviews.map((review) => ({
      ...review,
      helpfulness_ratio:
        review.helpful_count + review.not_helpful_count > 0
          ? review.helpful_count /
            (review.helpful_count + review.not_helpful_count)
          : 0,
      has_vendor_reply: review.replies?.some((r) => r.is_vendor_reply) || false,
      is_recent:
        Date.now() - new Date(review.created_at).getTime() <
        7 * 24 * 60 * 60 * 1000, // 7 days
    }));
  },

  // Get filtered reviews by rating
  getReviewsByRating: (state, rating) => {
    return state.reviews.filter((review) => review.rating === rating);
  },

  // Get vendor reviews with status counts
  getVendorReviewsCounts: (state) => {
    const counts = state.reviews.reduce((acc, review) => {
      acc[review.review_status] = (acc[review.review_status] || 0) + 1;
      return acc;
    }, {});

    return {
      pending: counts.pending || 0,
      approved: counts.approved || 0,
      rejected: counts.rejected || 0,
      flagged: counts.flagged || 0,
      total: state.reviews.length,
    };
  },

  // Get active filters summary
  getActiveFiltersCount: (state) => {
    return state.ui.activeFilters.length;
  },

  // Check if current user has voted on review
  hasUserVoted: (state, reviewId, userId) => {
    const review = state.reviewsById[reviewId];
    return (
      review?.helpfulness_votes?.some((vote) => vote.user_id === userId) ||
      false
    );
  },
};

export default useReviewsStore;

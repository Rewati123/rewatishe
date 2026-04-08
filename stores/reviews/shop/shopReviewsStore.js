import { create } from "zustand";
import { devtools, subscribeWithSelector } from "zustand/middleware";
import ShopReviewService from "@/lib/services/shared/reviews/shop/shop-review";
import { 
  REVIEW_STATUS,
  REPORT_REASONS, 
  RATING_CATEGORIES 
} from "@/lib/services/shared/reviews/shop/shop-review";
import {
  formatReviewForDisplay,
  calculateAverageRating,
  getRatingDistribution,
  sortReviews,
  filterReviews,
  generateReviewSummary,
  canEditReview,
  canRespondToReview,
  getReviewStatusBadge,
} from "@/lib/utils/reviews/shop-reviews";
import {
  validateCreateReview,
  validateUpdateReview,
  validateReviewResponse,
  validateReportReview,
  validateReviewFilters,
} from "@/lib/schemas/reviews/shop-review";

const useShopReviewStore = create()(
  devtools(
    subscribeWithSelector((set, get) => ({
      // State
      reviews: [],
      userReviews: [],
      shopOwnerReviews: [],
      currentReview: null,
      reviewStats: null,
      helpfulnessVotes: new Map(),
      reportedReviews: new Set(),
      flaggedReviews: new Set(),

      // Loading states
      isLoading: false,
      isSubmitting: false,
      isVoting: false,
      isReporting: false,
      isInitialized: false,
      isRefreshing: false,

      // Pagination
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        hasMore: false,
      },

      // Filters
      filters: {
        status: REVIEW_STATUS.APPROVED,
        minRating: null,
        maxRating: null,
        sortBy: "created_at",
        sortOrder: "desc",
        searchQuery: "",
        category: null,
        verifiedOnly: false,
      },

      // Error handling
      error: null,
      validationErrors: {},

      // Cache tracking
      lastFetched: null,
      cacheExpiry: 5 * 60 * 1000, // 5 minutes cache

      /**
       * Initialize the store
       */
      initialize: () => {
        console.log('[ShopReviewStore] Initializing store');
        set({ isInitialized: true });
      },

      /**
       * Load reviews for a shop with caching and refresh control
       */
      loadShopReviews: async (shopId, options = {}) => {
        console.log('[ShopReviewStore] Loading shop reviews for:', shopId, 'with options:', options);
        
        if (!shopId) {
          const errorMsg = "Shop ID is required";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        // Validate filters
        const filtersValidation = validateReviewFilters(options);
        if (!filtersValidation.success) {
          const errorMsg = "Invalid filter options";
          console.error('[ShopReviewStore] Validation error:', errorMsg, filtersValidation.error);
          set({
            error: errorMsg,
            validationErrors: filtersValidation.error.flatten(),
          });
          return { success: false, error: errorMsg };
        }

        // Check cache if not forcing refresh
        const state = get();
        if (!options.forceRefresh && 
            state.lastFetched && 
            Date.now() - state.lastFetched < state.cacheExpiry &&
            state.reviews.length > 0) {
          console.log('[ShopReviewStore] Using cached reviews');
          return { success: true, data: { reviews: state.reviews } };
        }

        set({ 
          isLoading: !options.append, 
          isRefreshing: options.forceRefresh,
          error: null 
        });

        try {
          const currentFilters = state.filters;
          const currentPagination = state.pagination;

          const queryOptions = {
            ...currentFilters,
            ...filtersValidation.data,
            page: options.page || currentPagination.page,
            limit: options.limit || currentPagination.limit,
          };

          console.log('[ShopReviewStore] Making API request with:', queryOptions);
          const result = await ShopReviewService.getShopReviews(
            shopId,
            queryOptions
          );

          if (result.success) {
            console.log('[ShopReviewStore] Received successful response:', result.data);
            const { reviews, pagination } = result.data;

            const formattedReviews = reviews.map(formatReviewForDisplay);
            const newPagination = {
              ...currentPagination,
              ...pagination,
              page: queryOptions.page,
            };

            set({
              reviews: options.append
                ? [...state.reviews, ...formattedReviews]
                : formattedReviews,
              pagination: newPagination,
              isLoading: false,
              isRefreshing: false,
              lastFetched: Date.now(),
            });

            return { success: true, data: result.data };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            set({ 
              error: result.error, 
              isLoading: false,
              isRefreshing: false,
            });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to load shop reviews";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          set({ 
            error: errorMsg, 
            isLoading: false,
            isRefreshing: false,
          });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Create a new review with validation and optimistic UI
       */
      createReview: async (reviewData) => {
        console.log('[ShopReviewStore] Creating review with data:', reviewData);
        
        const validation = validateCreateReview(reviewData);
        if (!validation.success) {
          const errorMsg = "Invalid review data";
          console.error('[ShopReviewStore] Validation error:', errorMsg, validation.error);
          set({
            error: errorMsg,
            validationErrors: validation.error.flatten().fieldErrors,
            isSubmitting: false,
          });
          return { success: false, error: errorMsg };
        }

        set({ isSubmitting: true, error: null, validationErrors: {} });

        // Optimistic update
        const optimisticReview = {
          ...validation.data,
          id: 'temp-' + Date.now(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          review_status: REVIEW_STATUS.PENDING,
          isOptimistic: true,
        };

        const formattedReview = formatReviewForDisplay(optimisticReview);

        set((state) => ({
          reviews: [formattedReview, ...state.reviews],
          userReviews: [formattedReview, ...state.userReviews],
        }));

        try {
          console.log('[ShopReviewStore] Submitting review to service');
          const result = await ShopReviewService.createReview(validation.data);

          if (result.success) {
            console.log('[ShopReviewStore] Review created successfully:', result.data);
            const actualReview = formatReviewForDisplay(result.data);

            set((state) => ({
              reviews: state.reviews.map(r => 
                r.id === formattedReview.id ? actualReview : r
              ),
              userReviews: state.userReviews.map(r => 
                r.id === formattedReview.id ? actualReview : r
              ),
              isSubmitting: false,
            }));

            // Update stats
            get().loadShopReviewStats(reviewData.shopId);

            return { success: true, data: actualReview };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            // Rollback optimistic update
            set((state) => ({
              reviews: state.reviews.filter(r => r.id !== formattedReview.id),
              userReviews: state.userReviews.filter(r => r.id !== formattedReview.id),
              isSubmitting: false,
            }));
            set({ error: result.error });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to create review";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          // Rollback optimistic update
          set((state) => ({
            reviews: state.reviews.filter(r => r.id !== formattedReview.id),
            userReviews: state.userReviews.filter(r => r.id !== formattedReview.id),
            isSubmitting: false,
          }));
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Update a review with validation and optimistic UI
       */
      updateReview: async (reviewId, updateData) => {
        console.log('[ShopReviewStore] Updating review:', reviewId, 'with data:', updateData);
        
        if (!reviewId) {
          const errorMsg = "Review ID is required";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        const validation = validateUpdateReview(updateData);
        if (!validation.success) {
          const errorMsg = "Invalid update data";
          console.error('[ShopReviewStore] Validation error:', errorMsg, validation.error);
          set({
            error: errorMsg,
            validationErrors: validation.error.flatten().fieldErrors,
            isSubmitting: false,
          });
          return { success: false, error: errorMsg };
        }

        set({ isSubmitting: true, error: null, validationErrors: {} });

        // Optimistic update
        const currentReview = get().getReviewById(reviewId);
        const optimisticReview = currentReview 
          ? { 
              ...currentReview, 
              ...updateData, 
              updated_at: new Date().toISOString(),
              isUpdating: true 
            }
          : null;

        if (optimisticReview) {
          set((state) => ({
            reviews: state.reviews.map(r => 
              r.id === reviewId ? optimisticReview : r
            ),
            userReviews: state.userReviews.map(r => 
              r.id === reviewId ? optimisticReview : r
            ),
            currentReview: state.currentReview?.id === reviewId 
              ? optimisticReview 
              : state.currentReview,
          }));
        }

        try {
          console.log('[ShopReviewStore] Submitting update to service');
          const result = await ShopReviewService.updateReview(
            reviewId,
            validation.data
          );

          if (result.success) {
            console.log('[ShopReviewStore] Review updated successfully:', result.data);
            const formattedReview = formatReviewForDisplay(result.data);

            set((state) => ({
              reviews: state.reviews.map(r =>
                r.id === reviewId ? formattedReview : r
              ),
              userReviews: state.userReviews.map(r =>
                r.id === reviewId ? formattedReview : r
              ),
              currentReview: state.currentReview?.id === reviewId
                ? formattedReview
                : state.currentReview,
              isSubmitting: false,
            }));

            return { success: true, data: formattedReview };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            // Revert optimistic update on error
            if (currentReview) {
              set((state) => ({
                reviews: state.reviews.map(r => 
                  r.id === reviewId ? currentReview : r
                ),
                userReviews: state.userReviews.map(r => 
                  r.id === reviewId ? currentReview : r
                ),
                currentReview: state.currentReview?.id === reviewId 
                  ? currentReview 
                  : state.currentReview,
              }));
            }
            set({ error: result.error, isSubmitting: false });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to update review";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          // Revert optimistic update on error
          if (currentReview) {
            set((state) => ({
              reviews: state.reviews.map(r => 
                r.id === reviewId ? currentReview : r
              ),
              userReviews: state.userReviews.map(r => 
                r.id === reviewId ? currentReview : r
              ),
              currentReview: state.currentReview?.id === reviewId 
                ? currentReview 
                : state.currentReview,
            }));
          }
          set({ error: errorMsg, isSubmitting: false });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Delete a review with confirmation
       */
      deleteReview: async (reviewId) => {
        console.log('[ShopReviewStore] Deleting review:', reviewId);
        
        if (!reviewId) {
          const errorMsg = "Review ID is required";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        set({ isSubmitting: true, error: null });

        // Optimistic removal
        const reviewToDelete = get().getReviewById(reviewId);
        set((state) => ({
          reviews: state.reviews.filter(r => r.id !== reviewId),
          userReviews: state.userReviews.filter(r => r.id !== reviewId),
          shopOwnerReviews: state.shopOwnerReviews.filter(r => r.id !== reviewId),
          currentReview: state.currentReview?.id === reviewId ? null : state.currentReview,
        }));

        try {
          console.log('[ShopReviewStore] Submitting delete to service');
          const result = await ShopReviewService.deleteReview(reviewId);

          if (result.success) {
            console.log('[ShopReviewStore] Review deleted successfully');
            set({ isSubmitting: false });
            return { success: true };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            // Re-add the review if deletion failed
            if (reviewToDelete) {
              set((state) => ({
                reviews: [...state.reviews, reviewToDelete],
                userReviews: [...state.userReviews, reviewToDelete],
                isSubmitting: false,
              }));
            }
            set({ error: result.error });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to delete review";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          // Re-add the review if deletion failed
          if (reviewToDelete) {
            set((state) => ({
              reviews: [...state.reviews, reviewToDelete],
              userReviews: [...state.userReviews, reviewToDelete],
              isSubmitting: false,
            }));
          }
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Report a review with duplicate prevention
       */
      reportReview: async (reviewId, reportData) => {
        console.log('[ShopReviewStore] Reporting review:', reviewId, 'with data:', reportData);
        
        if (!reviewId) {
          const errorMsg = "Review ID is required";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        // Check if already reported
        if (get().reportedReviews.has(reviewId)) {
          const errorMsg = "You have already reported this review";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        const validation = validateReportReview(reportData);
        if (!validation.success) {
          const errorMsg = "Invalid report data";
          console.error('[ShopReviewStore] Validation error:', errorMsg, validation.error);
          set({
            error: errorMsg,
            validationErrors: validation.error.flatten().fieldErrors,
            isReporting: false,
          });
          return { success: false, error: errorMsg };
        }

        set({ isReporting: true, error: null });

        // Optimistic update
        set((state) => ({
          reportedReviews: new Set(state.reportedReviews).add(reviewId),
          reviews: state.reviews.map(r => 
            r.id === reviewId ? { ...r, isFlagged: true } : r
          ),
        }));

        try {
          console.log('[ShopReviewStore] Submitting report to service');
          const result = await ShopReviewService.reportReview(
            reviewId,
            validation.data
          );

          if (result.success) {
            console.log('[ShopReviewStore] Review reported successfully');
            set({ isReporting: false });
            return { success: true, data: result.data };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            // Revert optimistic update
            set((state) => {
              const newReported = new Set(state.reportedReviews);
              newReported.delete(reviewId);
              return {
                reportedReviews: newReported,
                reviews: state.reviews.map(r => 
                  r.id === reviewId ? { ...r, isFlagged: false } : r
                ),
                isReporting: false,
              };
            });
            set({ error: result.error });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to report review";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          // Revert optimistic update
          set((state) => {
            const newReported = new Set(state.reportedReviews);
            newReported.delete(reviewId);
            return {
              reportedReviews: newReported,
              reviews: state.reviews.map(r => 
                r.id === reviewId ? { ...r, isFlagged: false } : r
              ),
              isReporting: false,
            };
          });
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Create a response to a review
       */
      createResponse: async (reviewId, responseText) => {
        console.log('[ShopReviewStore] Creating response for review:', reviewId);
        
        if (!reviewId) {
          const errorMsg = "Review ID is required";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        const validation = validateReviewResponse({ responseText });
        if (!validation.success) {
          const errorMsg = "Invalid response data";
          console.error('[ShopReviewStore] Validation error:', errorMsg, validation.error);
          set({
            error: errorMsg,
            validationErrors: validation.error.flatten().fieldErrors,
            isSubmitting: false,
          });
          return { success: false, error: errorMsg };
        }

        set({ isSubmitting: true, error: null });

        // Optimistic update
        const optimisticResponse = {
          id: 'temp-' + Date.now(),
          review_id: reviewId,
          response_text: responseText,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          isOptimistic: true,
        };

        set((state) => ({
          reviews: state.reviews.map(r => 
            r.id === reviewId 
              ? { ...r, shop_review_responses: [optimisticResponse], hasResponse: true }
              : r
          ),
          shopOwnerReviews: state.shopOwnerReviews.map(r => 
            r.id === reviewId 
              ? { ...r, shop_review_responses: [optimisticResponse], hasResponse: true }
              : r
          ),
        }));

        try {
          console.log('[ShopReviewStore] Submitting response to service');
          const result = await ShopReviewService.createReviewResponse(
            reviewId,
            validation.data.responseText
          );

          if (result.success) {
            console.log('[ShopReviewStore] Response created successfully');
            const response = result.data;

            set((state) => ({
              reviews: state.reviews.map(r =>
                r.id === reviewId
                  ? {
                      ...r,
                      shop_review_responses: [response],
                      hasResponse: true,
                    }
                  : r
              ),
              shopOwnerReviews: state.shopOwnerReviews.map(r =>
                r.id === reviewId
                  ? {
                      ...r,
                      shop_review_responses: [response],
                      hasResponse: true,
                    }
                  : r
              ),
              isSubmitting: false,
            }));

            return { success: true, data: response };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            // Revert optimistic update
            set((state) => ({
              reviews: state.reviews.map(r =>
                r.id === reviewId
                  ? {
                      ...r,
                      shop_review_responses: [],
                      hasResponse: false,
                    }
                  : r
              ),
              shopOwnerReviews: state.shopOwnerReviews.map(r =>
                r.id === reviewId
                  ? {
                      ...r,
                      shop_review_responses: [],
                      hasResponse: false,
                    }
                  : r
              ),
              isSubmitting: false,
            }));
            set({ error: result.error });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to create response";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          // Revert optimistic update
          set((state) => ({
            reviews: state.reviews.map(r =>
              r.id === reviewId
                ? {
                    ...r,
                    shop_review_responses: [],
                    hasResponse: false,
                  }
                : r
            ),
            shopOwnerReviews: state.shopOwnerReviews.map(r =>
              r.id === reviewId
                ? {
                    ...r,
                    shop_review_responses: [],
                    hasResponse: false,
                  }
                : r
            ),
            isSubmitting: false,
          }));
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Vote on review helpfulness
       */
      voteHelpfulness: async (reviewId, isHelpful) => {
        console.log('[ShopReviewStore] Voting on review:', reviewId, 'as helpful:', isHelpful);
        
        if (!reviewId) {
          const errorMsg = "Review ID is required";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        set({ isVoting: true, error: null });

        // Get current vote if exists
        const currentVote = get().helpfulnessVotes.get(reviewId);
        const review = get().getReviewById(reviewId);

        // Optimistic update
        const newHelpfulCount = isHelpful 
          ? (review?.helpful_count || 0) + 1 
          : (review?.helpful_count || 0) - (currentVote === true ? 1 : 0);
        
        const newUnhelpfulCount = !isHelpful 
          ? (review?.unhelpful_count || 0) + 1 
          : (review?.unhelpful_count || 0) - (currentVote === false ? 1 : 0);

        set((state) => ({
          reviews: state.reviews.map(r =>
            r.id === reviewId
              ? {
                  ...r,
                  helpful_count: newHelpfulCount,
                  unhelpful_count: newUnhelpfulCount,
                }
              : r
          ),
          helpfulnessVotes: new Map(state.helpfulnessVotes).set(reviewId, isHelpful),
        }));

        try {
          console.log('[ShopReviewStore] Submitting vote to service');
          const result = await ShopReviewService.voteReviewHelpfulness(
            reviewId,
            isHelpful
          );

          if (result.success) {
            console.log('[ShopReviewStore] Vote submitted successfully');
            const { vote, helpfulCount, unhelpfulCount } = result.data;

            set((state) => ({
              reviews: state.reviews.map(r =>
                r.id === reviewId
                  ? {
                      ...r,
                      helpful_count: helpfulCount,
                      unhelpful_count: unhelpfulCount,
                    }
                  : r
              ),
              helpfulnessVotes: new Map(state.helpfulnessVotes).set(reviewId, vote),
              isVoting: false,
            }));

            return { success: true, data: result.data };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            // Revert optimistic update
            if (review) {
              set((state) => ({
                reviews: state.reviews.map(r =>
                  r.id === reviewId
                    ? {
                        ...r,
                        helpful_count: review.helpful_count || 0,
                        unhelpful_count: review.unhelpful_count || 0,
                      }
                    : r
                ),
                helpfulnessVotes: new Map(state.helpfulnessVotes).set(reviewId, currentVote),
                isVoting: false,
              }));
            }
            set({ error: result.error });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to vote on review";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          // Revert optimistic update
          if (review) {
            set((state) => ({
              reviews: state.reviews.map(r =>
                r.id === reviewId
                  ? {
                      ...r,
                      helpful_count: review.helpful_count || 0,
                      unhelpful_count: review.unhelpful_count || 0,
                    }
                    : r
              ),
              helpfulnessVotes: new Map(state.helpfulnessVotes).set(reviewId, currentVote),
              isVoting: false,
            }));
          }
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Load user's reviews
       */
      loadUserReviews: async (options = {}) => {
        console.log('[ShopReviewStore] Loading user reviews with options:', options);
        
        set({ isLoading: true, error: null });

        try {
          console.log('[ShopReviewStore] Fetching user reviews from service');
          const result = await ShopReviewService.getUserReviews(options);

          if (result.success) {
            console.log('[ShopReviewStore] Successfully loaded user reviews');
            const formattedReviews = result.data.map(formatReviewForDisplay);

            set({
              userReviews: formattedReviews,
              isLoading: false,
            });

            return { success: true, data: { reviews: result.data, pagination: result.pagination } };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            set({ error: result.error, isLoading: false });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to load user reviews";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          set({ error: errorMsg, isLoading: false });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Load shop owner's reviews
       */
      loadShopOwnerReviews: async (options = {}) => {
        console.log('[ShopReviewStore] Loading shop owner reviews with options:', options);
        
        set({ isLoading: true, error: null });

        try {
          console.log('[ShopReviewStore] Fetching shop owner reviews from service');
          const result = await ShopReviewService.getShopOwnerReviews(options);

          if (result.success) {
            console.log('[ShopReviewStore] Successfully loaded shop owner reviews');
            const formattedReviews = result.data.map(formatReviewForDisplay);

            set({
              shopOwnerReviews: formattedReviews,
              isLoading: false,
            });

            return { success: true, data: { reviews: result.data, pagination: result.pagination } };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            set({ error: result.error, isLoading: false });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to fetch shop owner reviews";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          set({ error: errorMsg, isLoading: false });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Load shop review statistics
       */
      loadShopReviewStats: async (shopId) => {
        console.log('[ShopReviewStore] Loading review stats for shop:', shopId);
        
        if (!shopId) {
          const errorMsg = "Shop ID is required";
          console.error('[ShopReviewStore] Error:', errorMsg);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }

        try {
          console.log('[ShopReviewStore] Fetching review stats from service');
          const result = await ShopReviewService.getShopReviewStats(shopId);

          if (result.success) {
            console.log('[ShopReviewStore] Successfully loaded review stats');
            set({ reviewStats: result.data });
            return { success: true, data: result.data };
          } else {
            console.error('[ShopReviewStore] API error:', result.error);
            set({ error: result.error });
            return { success: false, error: result.error };
          }
        } catch (err) {
          const errorMsg = "Failed to load shop review stats";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          set({ error: errorMsg });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Apply client-side filters and sorting
       */
      applyFiltersAndSort: () => {
        console.log('[ShopReviewStore] Applying filters and sorting');
        const state = get();
        const { reviews, filters } = state;

        let processedReviews = [...reviews];

        // Apply filters
        processedReviews = filterReviews(processedReviews, filters);

        // Apply sorting
        processedReviews = sortReviews(
          processedReviews,
          filters.sortBy,
          filters.sortOrder
        );

        set({ reviews: processedReviews });
      },

      /**
       * Generate and update review summary
       */
      generateSummary: () => {
        console.log('[ShopReviewStore] Generating review summary');
        const state = get();
        const summary = generateReviewSummary(state.reviews);

        set({ reviewStats: { ...state.reviewStats, summary } });
        return summary;
      },

      /**
       * Refresh all data
       */
      refreshAll: async (shopId) => {
        console.log('[ShopReviewStore] Refreshing all data for shop:', shopId);
        set({ isRefreshing: true });

        try {
          await Promise.all([
            get().loadShopReviews(shopId, { forceRefresh: true }),
            get().loadShopReviewStats(shopId),
          ]);
          set({ isRefreshing: false });
          return { success: true };
        } catch (err) {
          const errorMsg = "Failed to refresh data";
          console.error('[ShopReviewStore] Exception:', errorMsg, err);
          set({ error: errorMsg, isRefreshing: false });
          return { success: false, error: errorMsg };
        }
      },

      /**
       * Clear all reviews and reset state
       */
      clearReviews: () => {
        console.log('[ShopReviewStore] Resetting store');
        set({
          reviews: [],
          userReviews: [],
          shopOwnerReviews: [],
          currentReview: null,
          reviewStats: null,
          helpfulnessVotes: new Map(),
          reportedReviews: new Set(),
          isLoading: false,
          isSubmitting: false,
          isVoting: false,
          isReporting: false,
          isRefreshing: false,
          pagination: {
            page: 1,
            limit: 10,
            total: 0,
            hasMore: false,
          },
          filters: {
            status: REVIEW_STATUS.APPROVED,
            minRating: null,
            maxRating: null,
            sortBy: "created_at",
            sortOrder: "desc",
            searchQuery: "",
            category: null,
            verifiedOnly: false,
          },
          error: null,
          validationErrors: {},
          lastFetched: null,
        });
      },

      // Utility methods
      setCurrentReview: (review) => {
        console.log('[ShopReviewStore] Setting current review:', review?.id);
        set({ currentReview: review });
      },

      setFilters: (newFilters) => {
        console.log('[ShopReviewStore] Setting filters:', newFilters);
        set((state) => ({
          filters: { ...state.filters, ...newFilters },
        }));
      },

      setPagination: (newPagination) => {
        console.log('[ShopReviewStore] Setting pagination:', newPagination);
        set((state) => ({
          pagination: { ...state.pagination, ...newPagination },
        }));
      },

      loadNextPage: async (shopId) => {
        console.log('[ShopReviewStore] Loading next page for shop:', shopId);
        const state = get();
        if (!state.pagination.hasMore || state.isLoading) {
          console.log('[ShopReviewStore] No more pages or already loading');
          return { success: false, error: "Cannot load next page" };
        }

        const nextPage = state.pagination.page + 1;
        return get().loadShopReviews(shopId, { page: nextPage, append: true });
      },

      clearError: () => {
        console.log('[ShopReviewStore] Clearing errors');
        set({ error: null, validationErrors: {} });
      },

      // Selectors
      getReviewById: (reviewId) => {
        const review = get().reviews.find((r) => r.id === reviewId);
        console.log('[ShopReviewStore] Getting review by ID:', reviewId, 'found:', !!review);
        return review || null;
      },

      getUserVote: (reviewId) => {
        const vote = get().helpfulnessVotes.get(reviewId);
        console.log('[ShopReviewStore] Getting user vote for review:', reviewId, 'vote:', vote);
        return vote || null;
      },

      hasUserReported: (reviewId) => {
        const reported = get().reportedReviews.has(reviewId);
        console.log('[ShopReviewStore] Checking if user reported review:', reviewId, 'reported:', reported);
        return reported;
      },

      getFormattedReviews: () => {
        const formatted = get().reviews.map(formatReviewForDisplay);
        console.log('[ShopReviewStore] Getting formatted reviews, count:', formatted.length);
        return formatted;
      },

      getReviewSummary: () => {
        const summary = generateReviewSummary(get().reviews);
        console.log('[ShopReviewStore] Generated review summary:', summary);
        return summary;
      },

      canUserEditReview: (reviewId, userId) => {
        const review = get().getReviewById(reviewId);
        const canEdit = canEditReview(review, userId);
        console.log('[ShopReviewStore] Can user edit review:', reviewId, 'user:', userId, 'canEdit:', canEdit);
        return canEdit;
      },

      canUserRespondToReview: (reviewId, userId) => {
        const review = get().getReviewById(reviewId);
        const canRespond = canRespondToReview(review, userId);
        console.log('[ShopReviewStore] Can user respond to review:', reviewId, 'user:', userId, 'canRespond:', canRespond);
        return canRespond;
      },

      getReviewStatusInfo: (reviewId) => {
        const review = get().getReviewById(reviewId);
        const statusInfo = review ? getReviewStatusBadge(review.review_status) : null;
        console.log('[ShopReviewStore] Getting status info for review:', reviewId, 'status:', statusInfo?.status);
        return statusInfo;
      },

      getAverageRating: () => {
        const avg = calculateAverageRating(get().reviews);
        console.log('[ShopReviewStore] Calculated average rating:', avg);
        return avg;
      },

      getRatingDistribution: () => {
        const distribution = getRatingDistribution(get().reviews);
        console.log('[ShopReviewStore] Calculated rating distribution:', distribution);
        return distribution;
      },
    })),
    {
      name: "shop-review-store",
      partialize: (state) => ({
        filters: state.filters,
        pagination: { ...state.pagination, page: 1 },
        helpfulnessVotes: Array.from(state.helpfulnessVotes.entries()),
        reportedReviews: Array.from(state.reportedReviews),
      }),
    }
  )
);

export default useShopReviewStore;
/**
 * Discount Store
 * Zustand store for discount and promotion management
 * Fully aligned with refactored discount service
 */

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { discountService } from "@/lib/services/shared/orders/discount-service.js";
import {
  DISCOUNT_TYPES,
  APPLIES_TO,
  USER_TYPES,
} from "@/lib/schemas/discounts-schema.js";
import {
  calculateDiscountAmount,
  formatDiscountDisplay,
} from "@/lib/utils/orders/discountUtils.js";

const useDiscountStore = create(
  devtools(
    (set, get) => ({
      // ============================================================================
      // STATE
      // ============================================================================

      // Loading states
      isLoadingDiscounts: false,
      isLoadingDiscount: false,
      isCreatingDiscount: false,
      isUpdatingDiscount: false,
      isDeletingDiscount: false,
      isValidatingCode: false,
      isApplyingDiscount: false,
      isLinkingListings: false,
      isFetchingAnalytics: false,
      isFetchingUsageHistory: false,
      isBulkUpdating: false,
      isUploadingPoster: false,
      isDeletingPoster: false,
      isUpdatingPosterMeta: false,
      isLoadingEventDiscounts: false,

      // BOGO states
      isCreatingBogoRule: false,
      isUpdatingBogoRule: false,

      // Error state
      error: null,

      // Discount data
      discounts: [],
      currentDiscount: null,
      listingDiscounts: [],
      appliedDiscounts: [],
      validationResult: null,
      previewResult: null,
      eventDiscounts: [], // event-sourced discounts with full event context

      // Analytics data
      analytics: null,
      usageHistory: null,
      customerUsage: null,

      // Pagination
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        total_pages: 0,
        has_more: false,
      },

      // Filters
      filters: {
        active_only: false,
        include_expired: false,
        discount_type: null,
        applies_to: null,
        search: null,
        sort_by: "created_at",
        sort_order: "desc",
      },

      // ============================================================================
      // UTILITY ACTIONS
      // ============================================================================

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      setFilters: (filters) => {
        set({
          filters: { ...get().filters, ...filters },
          pagination: { ...get().pagination, page: 1 }, // Reset to page 1 on filter change
        });
      },

      resetFilters: () => {
        set({
          filters: {
            active_only: false,
            include_expired: false,
            discount_type: null,
            applies_to: null,
            search: null,
            sort_by: "created_at",
            sort_order: "desc",
          },
          pagination: { ...get().pagination, page: 1 },
        });
      },

      setPage: (page) => {
        set({ pagination: { ...get().pagination, page } });
      },

      setCurrentDiscount: (discount) => set({ currentDiscount: discount }),

      clearCurrentDiscount: () => set({ currentDiscount: null }),

      clearValidationResult: () => set({ validationResult: null }),

      clearPreviewResult: () => set({ previewResult: null }),

      // ============================================================================
      // DISCOUNT PROFILE OPERATIONS
      // ============================================================================

      /**
       * Create a new discount profile
       */
      createDiscountProfile: async (discountData) => {
        set({ isCreatingDiscount: true, error: null });

        try {
          const result =
            await discountService.createDiscountProfile(discountData);

          if (result.success) {
            const { discounts } = get();
            set({
              discounts: [result.data, ...discounts],
              currentDiscount: result.data,
              isCreatingDiscount: false,
            });
          } else {
            set({
              error: result.error,
              isCreatingDiscount: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.createDiscountProfile - Error:",
            error,
          );
          set({
            error: "Failed to create discount profile",
            isCreatingDiscount: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Update discount profile
       */
      updateDiscountProfile: async (discountId, updateData) => {
        set({ isUpdatingDiscount: true, error: null });

        try {
          const result = await discountService.updateDiscountProfile(
            discountId,
            updateData,
          );

          if (result.success) {
            const { discounts, currentDiscount } = get();

            // Update in list
            const updatedDiscounts = discounts.map((discount) =>
              discount.id === discountId
                ? { ...discount, ...result.data }
                : discount,
            );

            // Update current if viewing details
            const updatedCurrent =
              currentDiscount?.id === discountId
                ? { ...currentDiscount, ...result.data }
                : currentDiscount;

            set({
              discounts: updatedDiscounts,
              currentDiscount: updatedCurrent,
              isUpdatingDiscount: false,
            });
          } else {
            set({
              error: result.error,
              isUpdatingDiscount: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.updateDiscountProfile - Error:",
            error,
          );
          set({
            error: "Failed to update discount profile",
            isUpdatingDiscount: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Get discount profile by ID
       */
      getDiscountProfile: async (discountId) => {
        set({ isLoadingDiscount: true, error: null });

        try {
          const result = await discountService.getDiscountProfile(discountId);

          if (result.success) {
            set({
              currentDiscount: result.data,
              isLoadingDiscount: false,
            });
          } else {
            set({
              error: result.error,
              isLoadingDiscount: false,
            });
          }

          return result;
        } catch (error) {
          console.error("❌ DiscountStore.getDiscountProfile - Error:", error);
          set({
            error: "Failed to fetch discount profile",
            isLoadingDiscount: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Get shop discounts with advanced filtering
       */
      getShopDiscounts: async (shopId, options = {}) => {
        set({ isLoadingDiscounts: true, error: null });

        const { filters, pagination } = get();
        const queryOptions = {
          ...filters,
          page: pagination.page,
          limit: pagination.limit,
          ...options,
        };

        try {
          const result = await discountService.getShopDiscounts(
            shopId,
            queryOptions,
          );

          if (result.success) {
            set({
              discounts: result.data.discounts,
              pagination: {
                ...pagination,
                ...result.data.pagination,
              },
              isLoadingDiscounts: false,
            });
          } else {
            set({
              error: result.error,
              isLoadingDiscounts: false,
            });
          }

          return result;
        } catch (error) {
          console.error("❌ DiscountStore.getShopDiscounts - Error:", error);
          set({
            error: "Failed to fetch shop discounts",
            isLoadingDiscounts: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Delete discount profile
       */
      deleteDiscountProfile: async (discountId) => {
        set({ isDeletingDiscount: true, error: null });

        try {
          const result =
            await discountService.deleteDiscountProfile(discountId);

          if (result.success) {
            const { discounts } = get();
            const updatedDiscounts = discounts.filter(
              (d) => d.id !== discountId,
            );

            set({
              discounts: updatedDiscounts,
              currentDiscount: null,
              isDeletingDiscount: false,
            });
          } else {
            set({
              error: result.error,
              isDeletingDiscount: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.deleteDiscountProfile - Error:",
            error,
          );
          set({
            error: "Failed to delete discount profile",
            isDeletingDiscount: false,
          });
          return { success: false, error: error.message };
        }
      },

      // ============================================================================
      // DISCOUNT VALIDATION & APPLICATION
      // ============================================================================

      /**
       * Validate discount code for an order
       */
      validateDiscountCode: async (discountCode, context = {}) => {
        set({ isValidatingCode: true, error: null, validationResult: null });

        try {
          const result = await discountService.validateDiscountCode(
            discountCode,
            context,
          );

          if (result.success) {
            set({
              validationResult: result.data,
              isValidatingCode: false,
            });
          } else {
            set({
              error: result.error,
              validationResult: null,
              isValidatingCode: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.validateDiscountCode - Error:",
            error,
          );
          set({
            error: "Failed to validate discount code",
            isValidatingCode: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Apply discount to order item
       */
      applyDiscountToOrderItem: async (
        orderItemId,
        discountProfileId,
        discountDetails,
      ) => {
        set({ isApplyingDiscount: true, error: null });

        try {
          const result = await discountService.applyDiscountToOrderItem(
            orderItemId,
            discountProfileId,
            discountDetails,
          );

          if (result.success) {
            const { appliedDiscounts } = get();
            set({
              appliedDiscounts: [...appliedDiscounts, result.data],
              isApplyingDiscount: false,
            });
          } else {
            set({
              error: result.error,
              isApplyingDiscount: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.applyDiscountToOrderItem - Error:",
            error,
          );
          set({
            error: "Failed to apply discount to order item",
            isApplyingDiscount: false,
          });
          return { success: false, error: error.message };
        }
      },

      // ============================================================================
      // BOGO DISCOUNT OPERATIONS
      // ============================================================================

      /**
       * Create a BOGO discount with its rules in one operation
       */
      createBogoDiscount: async (discountData, bogoRuleData) => {
        set({
          isCreatingDiscount: true,
          isCreatingBogoRule: true,
          error: null,
        });

        try {
          // Step 1: Create the discount profile
          const profileResult = await discountService.createDiscountProfile({
            ...discountData,
            discount_type: "bogo",
            discount_value: 0,
            applies_to: "item",
          });

          if (!profileResult.success) {
            set({
              error: profileResult.error,
              isCreatingDiscount: false,
              isCreatingBogoRule: false,
            });
            return profileResult;
          }

          // Step 2: Create the BOGO rule
          const bogoResult = await discountService.createBogoRule(
            profileResult.data.id,
            bogoRuleData,
          );

          if (!bogoResult.success) {
            // Rollback: delete the profile if BOGO rule creation fails
            await discountService.deleteDiscountProfile(profileResult.data.id);
            set({
              error: bogoResult.error,
              isCreatingDiscount: false,
              isCreatingBogoRule: false,
            });
            return { success: false, error: bogoResult.error };
          }

          // Combine data
          const combinedData = {
            ...profileResult.data,
            bogo_rule: bogoResult.data,
          };

          const { discounts } = get();
          set({
            discounts: [combinedData, ...discounts],
            currentDiscount: combinedData,
            isCreatingDiscount: false,
            isCreatingBogoRule: false,
          });

          return { success: true, data: combinedData };
        } catch (error) {
          console.error("❌ DiscountStore.createBogoDiscount - Error:", error);
          set({
            error: "Failed to create BOGO discount",
            isCreatingDiscount: false,
            isCreatingBogoRule: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Update a BOGO discount with its rules
       */
      updateBogoDiscount: async (discountId, discountData, bogoRuleData) => {
        set({
          isUpdatingDiscount: true,
          isUpdatingBogoRule: true,
          error: null,
        });

        try {
          const profileResult = await discountService.updateDiscountProfile(
            discountId,
            discountData,
          );

          if (!profileResult.success) {
            set({
              error: profileResult.error,
              isUpdatingDiscount: false,
              isUpdatingBogoRule: false,
            });
            return profileResult;
          }

          const bogoResult = await discountService.updateBogoRule(
            discountId,
            bogoRuleData,
          );

          if (!bogoResult.success) {
            set({
              error: bogoResult.error,
              isUpdatingDiscount: false,
              isUpdatingBogoRule: false,
            });
            return bogoResult;
          }

          const combinedData = {
            ...profileResult.data,
            bogo_rule: bogoResult.data,
          };

          const { discounts, currentDiscount } = get();
          const updatedDiscounts = discounts.map((d) =>
            d.id === discountId ? combinedData : d,
          );
          const updatedCurrent =
            currentDiscount?.id === discountId ? combinedData : currentDiscount;

          set({
            discounts: updatedDiscounts,
            currentDiscount: updatedCurrent,
            isUpdatingDiscount: false,
            isUpdatingBogoRule: false,
          });

          return { success: true, data: combinedData };
        } catch (error) {
          console.error("❌ DiscountStore.updateBogoDiscount - Error:", error);
          set({
            error: "Failed to update BOGO discount",
            isUpdatingDiscount: false,
            isUpdatingBogoRule: false,
          });
          return { success: false, error: error.message };
        }
      },

      // ============================================================================
      // LISTING DISCOUNT MANAGEMENT
      // ============================================================================

      /**
       * Link discount to listings
       */
      linkDiscountToListings: async (discountId, listingIds) => {
        set({ isLinkingListings: true, error: null });

        try {
          const result = await discountService.linkDiscountToListings(
            discountId,
            listingIds,
          );

          if (result.success) {
            set({ isLinkingListings: false });
          } else {
            set({
              error: result.error,
              isLinkingListings: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.linkDiscountToListings - Error:",
            error,
          );
          set({
            error: "Failed to link discount to listings",
            isLinkingListings: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Unlink discount from specific listings
       */
      unlinkDiscountFromListings: async (discountId, listingIds) => {
        set({ isLinkingListings: true, error: null });

        try {
          const result = await discountService.unlinkDiscountFromListings(
            discountId,
            listingIds,
          );

          if (result.success) {
            set({ isLinkingListings: false });
          } else {
            set({
              error: result.error,
              isLinkingListings: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.unlinkDiscountFromListings - Error:",
            error,
          );
          set({
            error: "Failed to unlink discount from listings",
            isLinkingListings: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Get discounts for a listing
       */
      getListingDiscounts: async (listingId, activeOnly = true) => {
        set({ isLoadingDiscounts: true, error: null });

        try {
          const result = await discountService.getListingDiscounts(
            listingId,
            activeOnly,
          );

          if (result.success) {
            set({
              listingDiscounts: result.data,
              isLoadingDiscounts: false,
            });
          } else {
            set({
              error: result.error,
              isLoadingDiscounts: false,
            });
          }

          return result;
        } catch (error) {
          console.error("❌ DiscountStore.getListingDiscounts - Error:", error);
          set({
            error: "Failed to fetch listing discounts",
            isLoadingDiscounts: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Get cart-eligible discounts (order-level + item-level linked to cart)
       */
      getCartEligibleDiscounts: async (shopId, listingIds = []) => {
        set({ isLoadingDiscounts: true, error: null });

        try {
          const result = await discountService.getCartEligibleDiscounts(
            shopId,
            listingIds,
          );

          if (result.success) {
            // Don't set state, just return the data for component use
            set({ isLoadingDiscounts: false });
          } else {
            set({ error: result.error, isLoadingDiscounts: false });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.getCartEligibleDiscounts - Error:",
            error,
          );
          set({
            error: "Failed to fetch cart-eligible discounts",
            isLoadingDiscounts: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Preview discount impact on cart
       */
      previewDiscountOnCart: async (discountCode, cartItems) => {
        set({ isValidatingCode: true, error: null, previewResult: null });

        try {
          const result = await discountService.previewDiscountOnCart(
            discountCode,
            cartItems,
          );

          if (result.success) {
            set({
              previewResult: result.data,
              isValidatingCode: false,
            });
          } else {
            set({
              error: result.error,
              previewResult: null,
              isValidatingCode: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.previewDiscountOnCart - Error:",
            error,
          );
          set({
            error: "Failed to preview discount on cart",
            isValidatingCode: false,
          });
          return { success: false, error: error.message };
        }
      },

      // ============================================================================
      // ANALYTICS & REPORTING (If implemented in service)
      // ============================================================================

      /**
       * Get discount analytics
       */
      getDiscountAnalytics: async (shopId, filters = {}) => {
        set({ isFetchingAnalytics: true, error: null });

        try {
          const result = await discountService.getDiscountAnalytics?.(
            shopId,
            filters,
          );

          if (result?.success) {
            set({
              analytics: result.data,
              isFetchingAnalytics: false,
            });
          } else {
            set({
              error: result?.error || "Analytics not available",
              isFetchingAnalytics: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.getDiscountAnalytics - Error:",
            error,
          );
          set({
            error: "Failed to fetch discount analytics",
            isFetchingAnalytics: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Get discount usage history
       */
      getDiscountUsageHistory: async (discountId, options = {}) => {
        set({ isFetchingUsageHistory: true, error: null });

        try {
          const result = await discountService.getDiscountUsageHistory?.(
            discountId,
            options,
          );

          if (result?.success) {
            set({
              usageHistory: result.data,
              isFetchingUsageHistory: false,
            });
          } else {
            set({
              error: result?.error || "Usage history not available",
              isFetchingUsageHistory: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.getDiscountUsageHistory - Error:",
            error,
          );
          set({
            error: "Failed to fetch usage history",
            isFetchingUsageHistory: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Get customer discount usage
       */
      getCustomerDiscountUsage: async (userId, shopId = null) => {
        set({ error: null });

        try {
          const result = await discountService.getCustomerDiscountUsage?.(
            userId,
            shopId,
          );

          if (result?.success) {
            set({ customerUsage: result.data });
          } else {
            set({ error: result?.error || "Customer usage not available" });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.getCustomerDiscountUsage - Error:",
            error,
          );
          set({ error: "Failed to fetch customer usage" });
          return { success: false, error: error.message };
        }
      },

      // ============================================================================
      // BULK OPERATIONS
      // ============================================================================

      /**
       * Bulk activate/deactivate discounts
       */
      bulkUpdateDiscountStatus: async (discountIds, isActive) => {
        set({ isBulkUpdating: true, error: null });

        try {
          const result = await discountService.bulkUpdateDiscountStatus?.(
            discountIds,
            isActive,
          );

          if (result?.success) {
            const { discounts } = get();

            // Update discounts in state
            const updatedDiscounts = discounts.map((discount) =>
              discountIds.includes(discount.id)
                ? { ...discount, is_active: isActive }
                : discount,
            );

            set({
              discounts: updatedDiscounts,
              isBulkUpdating: false,
            });
          } else {
            set({
              error: result?.error || "Bulk update failed",
              isBulkUpdating: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.bulkUpdateDiscountStatus - Error:",
            error,
          );
          set({
            error: "Failed to bulk update discount status",
            isBulkUpdating: false,
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Bulk delete discounts
       */
      bulkDeleteDiscounts: async (discountIds) => {
        set({ isBulkUpdating: true, error: null });

        try {
          const result =
            await discountService.bulkDeleteDiscounts?.(discountIds);

          if (result?.success) {
            const { discounts } = get();

            // Remove deleted discounts from state
            const updatedDiscounts = discounts.filter(
              (discount) => !discountIds.includes(discount.id),
            );

            set({
              discounts: updatedDiscounts,
              currentDiscount: null,
              isBulkUpdating: false,
            });
          } else {
            set({
              error: result?.error || "Bulk delete failed",
              isBulkUpdating: false,
            });
          }

          return result;
        } catch (error) {
          console.error("❌ DiscountStore.bulkDeleteDiscounts - Error:", error);
          set({
            error: "Failed to bulk delete discounts",
            isBulkUpdating: false,
          });
          return { success: false, error: error.message };
        }
      },

      // ============================================================================
      // LOCAL UTILITY FUNCTIONS & COMPUTED VALUES
      // ============================================================================

      /**
       * Calculate discount amount locally (using utils)
       */
      calculateDiscountAmount: (discount, context) => {
        return calculateDiscountAmount(discount, context);
      },

      /**
       * Format discount for display (using utils)
       * @param {Object} discount - Discount object
       * @param {number} itemPrice - Item price for calculation
       * @param {string} currency - Currency symbol
       */
      formatDiscountDisplay: (discount, itemPrice = 0, currency = "$") => {
        return formatDiscountDisplay(discount, itemPrice, currency);
      },

      /**
       * Get active discounts from current state
       */
      getActiveDiscounts: () => {
        const { discounts } = get();
        return discounts.filter((discount) => discount.is_active);
      },

      /**
       * Get discounts by type
       */
      getDiscountsByType: (type) => {
        const { discounts } = get();
        return discounts.filter((discount) => discount.discount_type === type);
      },

      /**
       * Get platform-level discounts (shop_id is null)
       */
      getPlatformDiscounts: () => {
        const { discounts } = get();
        return discounts.filter((discount) => discount.shop_id === null);
      },

      /**
       * Get expiring discounts (within specified days)
       */
      getExpiringDiscounts: (daysFromNow = 7) => {
        const { discounts } = get();
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + daysFromNow);

        return discounts.filter(
          (discount) =>
            discount.valid_until &&
            new Date(discount.valid_until) <= futureDate &&
            new Date(discount.valid_until) >= new Date() &&
            discount.is_active,
        );
      },

      /**
       * Get high usage discounts (>80% of max uses)
       */
      getHighUsageDiscounts: () => {
        const { discounts } = get();
        return discounts.filter(
          (discount) =>
            discount.max_uses_total &&
            discount.total_uses >= discount.max_uses_total * 0.8,
        );
      },

      /**
       * Get discounts by applies_to scope
       */
      getDiscountsByScope: (appliesTo) => {
        const { discounts } = get();
        return discounts.filter(
          (discount) => discount.applies_to === appliesTo,
        );
      },

      /**
       * Check if discount code exists in current state
       */
      doesCodeExist: (code) => {
        const { discounts } = get();
        return discounts.some(
          (discount) =>
            discount.discount_code?.toUpperCase() === code.toUpperCase(),
        );
      },

      /**
       * Get discount statistics
       */
      getDiscountStats: () => {
        const { discounts } = get();

        return {
          total: discounts.length,
          active: discounts.filter((d) => d.is_active).length,
          inactive: discounts.filter((d) => !d.is_active).length,
          expired: discounts.filter(
            (d) => d.valid_until && new Date(d.valid_until) < new Date(),
          ).length,
          byType: {
            percentage: discounts.filter(
              (d) => d.discount_type === DISCOUNT_TYPES.PERCENTAGE,
            ).length,
            fixed: discounts.filter(
              (d) => d.discount_type === DISCOUNT_TYPES.FIXED,
            ).length,
            bogo: discounts.filter(
              (d) => d.discount_type === DISCOUNT_TYPES.BOGO,
            ).length,
            free_shipping: discounts.filter(
              (d) => d.discount_type === DISCOUNT_TYPES.FREE_SHIPPING,
            ).length,
          },
        };
      },

      // ============================================================================
      // RESET & CLEANUP
      // ============================================================================

      /**
       * Reset all discount data
       */
      /**
       * Get event-sourced discounts for a shop with full event context
       */
      getEventDiscountsForShop: async (shopId) => {
        set({ isLoadingEventDiscounts: true, error: null });

        try {
          const result = await discountService.getEventDiscountsForShop(shopId);

          if (result.success) {
            set({
              eventDiscounts: result.data,
              isLoadingEventDiscounts: false,
            });
          } else {
            set({
              error: result.error,
              isLoadingEventDiscounts: false,
            });
          }

          return result;
        } catch (error) {
          console.error(
            "❌ DiscountStore.getEventDiscountsForShop - Error:",
            error,
          );
          set({
            error: "Failed to fetch event discounts",
            isLoadingEventDiscounts: false,
          });
          return { success: false, error: error.message };
        }
      },

      resetDiscounts: () => {
        set({
          discounts: [],
          eventDiscounts: [],
          currentDiscount: null,
          listingDiscounts: [],
          appliedDiscounts: [],
          validationResult: null,
          previewResult: null,
          analytics: null,
          usageHistory: null,
          customerUsage: null,
          error: null,
          pagination: {
            page: 1,
            limit: 20,
            total: 0,
            total_pages: 0,
            has_more: false,
          },
        });
      },

      /**
       * Clear applied discounts
       */
      clearAppliedDiscounts: () => {
        set({ appliedDiscounts: [] });
      },

      /**
       * Clear analytics data
       */
      clearAnalytics: () => {
        set({
          analytics: null,
          usageHistory: null,
          customerUsage: null,
        });
      },

      // ============================================================================
      // POSTER MANAGEMENT
      // ============================================================================

      /**
       * Upload discount poster
       */
      uploadDiscountPoster: async (discountId, file, posterName) => {
        set({ isUploadingPoster: true, error: null });

        try {
          const result = await discountService.uploadDiscountPoster(
            discountId,
            file,
            posterName,
          );

          if (result.success) {
            // Update currentDiscount if it's the same discount
            const { currentDiscount } = get();
            if (currentDiscount?.id === discountId) {
              const updatedPosters = [
                ...(currentDiscount.discount_poster || []),
                result.data,
              ];
              set({
                currentDiscount: {
                  ...currentDiscount,
                  discount_poster: updatedPosters,
                },
              });
            }

            // Update discount in discounts list
            const { discounts } = get();
            const updatedDiscounts = discounts.map((d) =>
              d.id === discountId
                ? {
                    ...d,
                    discount_poster: [
                      ...(d.discount_poster || []),
                      result.data,
                    ],
                  }
                : d,
            );
            set({ discounts: updatedDiscounts, isUploadingPoster: false });
          } else {
            set({ error: result.error, isUploadingPoster: false });
          }

          return result;
        } catch (error) {
          const errorMsg = error.message || "Failed to upload poster";
          set({ error: errorMsg, isUploadingPoster: false });
          return {
            success: false,
            data: null,
            error: errorMsg,
          };
        }
      },

      /**
       * Delete discount poster
       */
      deleteDiscountPoster: async (discountId, posterId) => {
        set({ isDeletingPoster: true, error: null });

        try {
          const result = await discountService.deleteDiscountPoster(
            discountId,
            posterId,
          );

          if (result.success) {
            // Update currentDiscount if it's the same discount
            const { currentDiscount } = get();
            if (currentDiscount?.id === discountId) {
              const updatedPosters = (
                currentDiscount.discount_poster || []
              ).filter((p) => p.id !== posterId);
              set({
                currentDiscount: {
                  ...currentDiscount,
                  discount_poster: updatedPosters,
                },
              });
            }

            // Update discount in discounts list
            const { discounts } = get();
            const updatedDiscounts = discounts.map((d) =>
              d.id === discountId
                ? {
                    ...d,
                    discount_poster: (d.discount_poster || []).filter(
                      (p) => p.id !== posterId,
                    ),
                  }
                : d,
            );
            set({ discounts: updatedDiscounts, isDeletingPoster: false });
          } else {
            set({ error: result.error, isDeletingPoster: false });
          }

          return result;
        } catch (error) {
          const errorMsg = error.message || "Failed to delete poster";
          set({ error: errorMsg, isDeletingPoster: false });
          return {
            success: false,
            data: null,
            error: errorMsg,
          };
        }
      },

      /**
       * Update poster metadata
       */
      updatePosterMetadata: async (discountId, posterId, newName) => {
        set({ isUpdatingPosterMeta: true, error: null });

        try {
          const result = await discountService.updatePosterMetadata(
            discountId,
            posterId,
            newName,
          );

          if (result.success) {
            // Update currentDiscount if it's the same discount
            const { currentDiscount } = get();
            if (currentDiscount?.id === discountId) {
              const updatedPosters = (
                currentDiscount.discount_poster || []
              ).map((p) => (p.id === posterId ? result.data : p));
              set({
                currentDiscount: {
                  ...currentDiscount,
                  discount_poster: updatedPosters,
                },
              });
            }

            // Update discount in discounts list
            const { discounts } = get();
            const updatedDiscounts = discounts.map((d) =>
              d.id === discountId
                ? {
                    ...d,
                    discount_poster: (d.discount_poster || []).map((p) =>
                      p.id === posterId ? result.data : p,
                    ),
                  }
                : d,
            );
            set({ discounts: updatedDiscounts, isUpdatingPosterMeta: false });
          } else {
            set({ error: result.error, isUpdatingPosterMeta: false });
          }

          return result;
        } catch (error) {
          const errorMsg = error.message || "Failed to update poster metadata";
          set({ error: errorMsg, isUpdatingPosterMeta: false });
          return {
            success: false,
            data: null,
            error: errorMsg,
          };
        }
      },
    }),
    {
      name: "discount-store",
      enabled: process.env.NODE_ENV === "development",
    },
  ),
);

// Export constants for easy access
export { DISCOUNT_TYPES, APPLIES_TO, USER_TYPES };

export default useDiscountStore;

/**
 * Shop Store with Persistent Caching
 * Zustand store for shop management with localStorage caching
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { shopService } from "@/lib/services/shared/shop-service";
import { supabase } from "@/lib/supabase";

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const FETCH_TIMEOUT = 10000; // 10 second timeout for fetch requests

// Request deduplication cache with reference counting
let activeShopFetch = null;
let fetchRefCount = 0;

const useShopStore = create(
  persist(
    (set, get) => ({
      // State
      isCreatingShop: false,
      isUpdatingShop: false,
      isDeletingShop: false,
      isLoadingShop: false,
      isLoadingShops: false,
      isLoadingStats: false,
      isLoadingShopSummary: false, // NEW: for view-based summary
      error: null,
      createdShop: null,
      currentShop: null,
      publicShops: [],
      shopStats: null,
      shopSummary: null, // NEW: cached summary from view
      shopsWithSummaries: [], // NEW: shops with their listing summaries

      // Cache metadata
      lastFetchTime: null,
      shopCacheTime: null,
      summaryCacheTime: null, // NEW: separate cache for summary data
      shopsWithSummariesCacheTime: null, // NEW: cache for shops with summaries

      // Form data for shop creation
      shopFormData: {
        shop_name: "",
        shop_description: "",
        logo_url: "",
        website_url: "",
        shop_phone_number: "",
        shop_email: "",
        shop_address_id: null,
        shop_categories: [],
        shop_hours: {},
        social_links: {
          instagram: "",
          facebook: "",
          twitter: "",
          linkedin: "",
        },
        shop_currency: "INR",
        shop_metadata: {},
        legal_name: "",
        owner_name: "",
        registration_number: "",
        tax_id: "",
        business_address: {
          address_line_1: "",
          address_line_2: "",
          city: "",
          state: "",
          postal_code: "",
          country: "IN",
        },
        warehouse_address: {
          address_line_1: "",
          address_line_2: "",
          city: "",
          state: "",
          postal_code: "",
          country: "IN",
        },
      },

      // Validation state
      validation: {
        isValid: true,
        errors: [],
      },

      // Helper to check if cache is valid
      isCacheValid: () => {
        const { shopCacheTime } = get();
        if (!shopCacheTime) return false;
        return Date.now() - shopCacheTime < CACHE_DURATION;
      },

      // NEW: Helper to check if summary cache is valid
      isSummaryCacheValid: () => {
        const { summaryCacheTime } = get();
        if (!summaryCacheTime) return false;
        return Date.now() - summaryCacheTime < CACHE_DURATION;
      },

      // NEW: Helper to check if shops with summaries cache is valid
      isShopsWithSummariesCacheValid: () => {
        const { shopsWithSummariesCacheTime } = get();
        if (!shopsWithSummariesCacheTime) return false;
        return Date.now() - shopsWithSummariesCacheTime < CACHE_DURATION;
      },

      // Actions
      setShopFormData: (data) => {
        set({ shopFormData: { ...get().shopFormData, ...data } });
      },

      updateShopField: (field, value) => {
        set((state) => ({
          shopFormData: {
            ...state.shopFormData,
            [field]: value,
          },
        }));
      },

      clearError: () => {
        set({ error: null });
      },

      clearShopData: () => {
        set({
          currentShop: null,
          createdShop: null,
          publicShops: [],
          shopStats: null,
          shopSummary: null,
          shopsWithSummaries: [],
          shopCacheTime: null,
          lastFetchTime: null,
          summaryCacheTime: null,
          shopsWithSummariesCacheTime: null,
        });
      },

      resetShopFormData: () => {
        set({
          shopFormData: {
            shop_name: "",
            shop_description: "",
            logo_url: "",
            website_url: "",
            shop_phone_number: "",
            shop_email: "",
            shop_address_id: null,
            shop_categories: [],
            shop_hours: {},
            social_links: {
              instagram: "",
              facebook: "",
              twitter: "",
              linkedin: "",
            },
            shop_currency: "INR",
            shop_metadata: {},
            legal_name: "",
            owner_name: "",
            registration_number: "",
            tax_id: "",
            business_address: {
              address_line_1: "",
              address_line_2: "",
              city: "",
              state: "",
              postal_code: "",
              country: "IN",
            },
            warehouse_address: {
              address_line_1: "",
              address_line_2: "",
              city: "",
              state: "",
              postal_code: "",
              country: "IN",
            },
          },
        });
      },

      // Create shop action with optimistic update support
      createShop: async (userId) => {
        const { shopFormData } = get();
        console.log("🏪 Store: createShop called with userId:", userId);

        set({ isCreatingShop: true, error: null });

        try {
          let actualUserId = userId;
          if (!actualUserId) {
            const {
              data: { user },
            } = await supabase.auth.getUser();
            if (!user) {
              throw new Error("User not authenticated");
            }
            actualUserId = user.id;
          }

          const result = await shopService.createShop(
            actualUserId,
            shopFormData
          );

          if (result.success) {
            console.log("✅ Store: Shop creation successful");
            set({
              createdShop: result.data,
              currentShop: result.data,
              shopCacheTime: Date.now(),
              isCreatingShop: false,
              error: null,
            });
            return result;
          } else {
            if (result.existing_shop) {
              set({
                createdShop: result.existing_shop,
                currentShop: result.existing_shop,
                shopCacheTime: Date.now(),
                isCreatingShop: false,
                error: null,
              });
              return {
                success: true,
                data: result.existing_shop,
                shop: result.existing_shop,
                message: "Using existing shop",
              };
            }
            set({ error: result.error, isCreatingShop: false });
            return result;
          }
        } catch (error) {
          console.error("❌ Store createShop error:", error);
          set({ error: error.message, isCreatingShop: false });
          return { success: false, error: error.message };
        }
      },

      updateShopCategories: (categories) => {
        set((state) => ({
          shopFormData: {
            ...state.shopFormData,
            shop_categories: categories,
          },
        }));
      },

      validateShopForm: () => {
        const { shopFormData } = get();
        const errors = [];

        if (
          !shopFormData.shop_name ||
          shopFormData.shop_name.trim().length < 2
        ) {
          errors.push("Shop name must be at least 2 characters");
        }

        if (shopFormData.shop_categories.length === 0) {
          errors.push("Please select at least one category");
        }

        if (
          shopFormData.shop_phone_number &&
          !/^\+[1-9]\d{6,14}$/.test(shopFormData.shop_phone_number.trim())
        ) {
          errors.push("Please enter a valid phone number");
        }

        if (
          shopFormData.shop_email &&
          !/\S+@\S+\.\S+/.test(shopFormData.shop_email)
        ) {
          errors.push("Please enter a valid email address");
        }

        if (
          shopFormData.website_url &&
          !/^https?:\/\/.+/.test(shopFormData.website_url)
        ) {
          errors.push("Website URL must start with http:// or https://");
        }

        set({
          validation: {
            isValid: errors.length === 0,
            errors,
          },
        });

        return errors.length === 0;
      },

      // Get current user's shop with caching and request deduplication
      getMyShop: async (userId = null, forceRefresh = false) => {
        // Check cache first if not forcing refresh
        if (!forceRefresh && get().isCacheValid() && get().currentShop) {
          console.log("🏪 Using cached shop data");
          return { success: true, data: get().currentShop, cached: true };
        }

        // If there's already an active fetch, increment ref count and return that promise
        if (activeShopFetch && !forceRefresh) {
          fetchRefCount++;
          console.log(
            `🏪 Reusing active shop fetch request (refs: ${fetchRefCount})`
          );
          try {
            const result = await activeShopFetch;
            fetchRefCount--;
            return result;
          } catch (error) {
            fetchRefCount--;
            throw error;
          }
        }

        console.log("🏪 Fetching fresh shop data");
        set({ isLoadingShop: true, error: null });

        // Initialize ref count for this fetch
        fetchRefCount = 1;

        // Create timeout promise for safety
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error("Shop fetch timed out after 10 seconds"));
          }, FETCH_TIMEOUT);
        });

        // Create the fetch promise
        const fetchPromise = (async () => {
          try {
            let user_id = userId;
            if (!user_id) {
              const {
                data: { user },
              } = await supabase.auth.getUser();
              if (!user) {
                set({
                  isLoadingShop: false,
                  currentShop: null,
                  error: "User not authenticated",
                });
                return { success: false, error: "User not authenticated" };
              }
              user_id = user.id;
            }

            // Race between actual fetch and timeout
            const result = await Promise.race([
              shopService.getMyShop(user_id),
              timeoutPromise,
            ]);

            if (result.success) {
              console.log("✅ Shop data fetched and cached");
              set({
                currentShop: result.data,
                shopCacheTime: Date.now(),
                isLoadingShop: false,
                error: null,
              });
              return result;
            } else {
              // Handle "no shop found" gracefully - it's not an error state
              const isNoShop =
                result.error?.includes("No shop found") ||
                result.error?.includes("not found");

              set({
                error: isNoShop ? null : result.error,
                isLoadingShop: false,
                currentShop: null,
                shopCacheTime: isNoShop ? Date.now() : null,
              });
              return result;
            }
          } catch (error) {
            console.error("❌ Store getMyShop error:", error);
            const errorMessage =
              error.message === "Shop fetch timed out after 10 seconds"
                ? "Request timed out. Please try again."
                : error.message;

            set({
              error: errorMessage,
              isLoadingShop: false,
              currentShop: null,
              shopCacheTime: null,
            });
            return { success: false, error: errorMessage };
          } finally {
            // Decrement ref count
            fetchRefCount--;
            console.log(
              `🏪 Shop fetch completed (remaining refs: ${fetchRefCount})`
            );

            // Only clear active fetch when all references are done
            if (fetchRefCount <= 0) {
              console.log("🏪 Clearing active shop fetch cache");
              activeShopFetch = null;
              fetchRefCount = 0;
            }
          }
        })();

        // Store the active fetch promise
        activeShopFetch = fetchPromise;
        return fetchPromise;
      },

      // Update shop with optimistic updates
      updateShop: async (shopId, updateData) => {
        set({ isUpdatingShop: true, error: null });

        // Store original shop data for rollback
        const originalShop = get().currentShop;

        // Optimistic update
        if (originalShop && originalShop.id === shopId) {
          set({
            currentShop: { ...originalShop, ...updateData },
          });
        }

        try {
          const result = await shopService.updateShop(shopId, updateData);

          if (result.success) {
            set({
              currentShop: result.data,
              shopCacheTime: Date.now(),
              summaryCacheTime: null, // Invalidate summary cache
              isUpdatingShop: false,
              error: null,
            });
            return result;
          } else {
            // Rollback on failure
            set({
              currentShop: originalShop,
              error: result.error,
              isUpdatingShop: false,
            });
            return result;
          }
        } catch (error) {
          console.error("❌ Store updateShop error:", error);
          // Rollback on error
          set({
            currentShop: originalShop,
            error: error.message,
            isUpdatingShop: false,
          });
          return { success: false, error: error.message };
        }
      },

      // Delete shop (soft delete)
      deleteShop: async (shopId) => {
        set({ isDeletingShop: true, error: null });

        try {
          const result = await shopService.deleteShop(shopId);

          if (result.success) {
            const { currentShop } = get();
            if (currentShop && currentShop.id === shopId) {
              set({
                currentShop: null,
                shopCacheTime: null,
                summaryCacheTime: null,
              });
            }
            set({ isDeletingShop: false, error: null });
            return result;
          } else {
            set({ error: result.error, isDeletingShop: false });
            return result;
          }
        } catch (error) {
          console.error("❌ Store deleteShop error:", error);
          set({ error: error.message, isDeletingShop: false });
          return { success: false, error: error.message };
        }
      },

      // Get public shops with filters
      getPublicShops: async (filters = {}) => {
        set({ isLoadingShops: true, error: null });

        try {
          const result = await shopService.getPublicShops(filters);

          if (result.success) {
            set({
              publicShops: result.data || [],
              lastFetchTime: Date.now(),
              isLoadingShops: false,
              error: null,
            });
            return result;
          } else {
            set({
              error: result.error,
              isLoadingShops: false,
              publicShops: [],
            });
            return result;
          }
        } catch (error) {
          console.error("❌ Store getPublicShops error:", error);
          set({
            error: error.message,
            isLoadingShops: false,
            publicShops: [],
          });
          return { success: false, error: error.message };
        }
      },

      // Get shop by ID
      getShopById: async (shopId) => {
        set({ isLoadingShop: true, error: null });

        try {
          const result = await shopService.getShopById(shopId);

          if (result.success) {
            set({ isLoadingShop: false, error: null });
            return result;
          } else {
            set({ error: result.error, isLoadingShop: false });
            return result;
          }
        } catch (error) {
          console.error("❌ Store getShopById error:", error);
          set({ error: error.message, isLoadingShop: false });
          return { success: false, error: error.message };
        }
      },

      // Get shop statistics (using the view now)
      getShopStats: async (shopId, forceRefresh = false) => {
        // Check cache first
        if (!forceRefresh && get().isSummaryCacheValid() && get().shopStats) {
          console.log("📊 Using cached shop stats");
          return { success: true, data: get().shopStats, cached: true };
        }

        set({ isLoadingStats: true, error: null });

        try {
          const result = await shopService.getShopStats(shopId);

          if (result.success) {
            set({
              shopStats: result.data,
              summaryCacheTime: Date.now(),
              isLoadingStats: false,
              error: null,
            });
            return result;
          } else {
            set({
              error: result.error,
              isLoadingStats: false,
              shopStats: null,
            });
            return result;
          }
        } catch (error) {
          console.error("❌ Store getShopStats error:", error);
          set({
            error: error.message,
            isLoadingStats: false,
            shopStats: null,
          });
          return { success: false, error: error.message };
        }
      },

      // NEW: Get shop with listings summary from view
      getShopWithListingsSummary: async (shopId, forceRefresh = false) => {
        // Check cache first
        if (
          !forceRefresh &&
          get().isSummaryCacheValid() &&
          get().shopSummary?.shop_id === shopId
        ) {
          console.log("📊 Using cached shop summary");
          return { success: true, data: get().shopSummary, cached: true };
        }

        set({ isLoadingShopSummary: true, error: null });

        try {
          const result = await shopService.getShopWithListingsSummary(shopId);

          if (result.success) {
            set({
              shopSummary: result.data,
              summaryCacheTime: Date.now(),
              isLoadingShopSummary: false,
              error: null,
            });
            return result;
          } else {
            set({
              error: result.error,
              isLoadingShopSummary: false,
              shopSummary: null,
            });
            return result;
          }
        } catch (error) {
          console.error("❌ Store getShopWithListingsSummary error:", error);
          set({
            error: error.message,
            isLoadingShopSummary: false,
            shopSummary: null,
          });
          return { success: false, error: error.message };
        }
      },

      // NEW: Get all shops with their summaries
      getShopsWithSummaries: async (filters = {}, forceRefresh = false) => {
        // Check cache first
        if (
          !forceRefresh &&
          get().isShopsWithSummariesCacheValid() &&
          get().shopsWithSummaries.length > 0
        ) {
          console.log("📊 Using cached shops with summaries");
          return {
            success: true,
            data: get().shopsWithSummaries,
            cached: true,
          };
        }

        set({ isLoadingShops: true, error: null });

        try {
          const result = await shopService.getShopsWithSummaries(filters);

          if (result.success) {
            set({
              shopsWithSummaries: result.data || [],
              shopsWithSummariesCacheTime: Date.now(),
              isLoadingShops: false,
              error: null,
            });
            return result;
          } else {
            set({
              error: result.error,
              isLoadingShops: false,
              shopsWithSummaries: [],
            });
            return result;
          }
        } catch (error) {
          console.error("❌ Store getShopsWithSummaries error:", error);
          set({
            error: error.message,
            isLoadingShops: false,
            shopsWithSummaries: [],
          });
          return { success: false, error: error.message };
        }
      },

      // Utility functions
      setCurrentShop: (shop) => {
        set({
          currentShop: shop,
          shopCacheTime: Date.now(),
        });
      },

      // Filter public shops by category
      filterShopsByCategory: (category) => {
        const { publicShops } = get();
        if (!category) return publicShops;
        return publicShops.filter(
          (shop) =>
            shop.shop_categories && shop.shop_categories.includes(category)
        );
      },

      // NEW: Filter shops with summaries by minimum listings
      filterShopsByMinListings: (minListings) => {
        const { shopsWithSummaries } = get();
        if (!minListings) return shopsWithSummaries;
        return shopsWithSummaries.filter(
          (shop) => shop.total_active_listings >= minListings
        );
      },

      // NEW: Get shops with featured listings
      getShopsWithFeaturedListings: () => {
        const { shopsWithSummaries } = get();
        return shopsWithSummaries.filter((shop) => shop.featured_count > 0);
      },

      // Search shops by name or description
      searchShops: (searchTerm) => {
        const { publicShops } = get();
        if (!searchTerm) return publicShops;

        const term = searchTerm.toLowerCase();
        return publicShops.filter(
          (shop) =>
            shop.shop_name?.toLowerCase().includes(term) ||
            shop.shop_description?.toLowerCase().includes(term)
        );
      },

      // Check if user has a shop
      hasShop: () => {
        const { currentShop } = get();
        return !!currentShop;
      },

      // Refresh shop data (force refresh)
      refreshShopData: async () => {
        const { currentShop } = get();
        if (currentShop) {
          await get().getMyShop(null, true); // Force refresh
          await get().getShopWithListingsSummary(currentShop.id, true); // Also refresh summary
        }
      },

      // Invalidate cache
      invalidateCache: () => {
        set({
          shopCacheTime: null,
          lastFetchTime: null,
          summaryCacheTime: null,
          shopsWithSummariesCacheTime: null,
        });
      },

      // NEW: Invalidate only summary cache (useful after listing changes)
      invalidateSummaryCache: () => {
        set({
          summaryCacheTime: null,
          shopsWithSummariesCacheTime: null,
        });
      },

      // NEW: Clear storage completely (useful on logout)
      clearStorage: () => {
        useShopStore.persist.clearStorage();
        get().clearShopData();
      },
    }),
    {
      name: "shop-storage", // localStorage key
      storage: createJSONStorage(() => localStorage),
      // Only persist these fields
      partialize: (state) => ({
        currentShop: state.currentShop,
        shopCacheTime: state.shopCacheTime,
        publicShops: state.publicShops,
        lastFetchTime: state.lastFetchTime,
        createdShop: state.createdShop,
        shopSummary: state.shopSummary,
        summaryCacheTime: state.summaryCacheTime,
        shopsWithSummaries: state.shopsWithSummaries,
        shopsWithSummariesCacheTime: state.shopsWithSummariesCacheTime,
      }),
    }
  )
);

export default useShopStore;

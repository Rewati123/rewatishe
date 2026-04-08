/**
 * Categories Zustand Store
 * Global state management for categories with real-time updates
 * Follows SHEconomy coding standards with ES2022+ compliance
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import CategoriesService, {
  categoryCache,
} from "@/lib/services/client/categories-service";

/**
 * Categories store with hierarchical data structure management
 */
export const useCategoriesStore = create()(
  persist(
    immer((set, get) => ({
      // State
      categories: [], // Flat list of all categories
      hierarchyTree: {}, // Nested hierarchy structure
      currentCategory: null,
      categoryPath: [], // Breadcrumb path
      popularCategories: [],
      searchResults: [],
      listingCategories: {}, // Categories by listing ID

      // UI State
      isLoading: false,
      isSearching: false,
      error: null,
      lastUpdated: null,

      // Filters and search
      filters: {
        search_term: "",
        status: "A",
        limit: 20,
        offset: 0,
      },

      // Real-time subscriptions
      subscriptions: {},

      // Actions

      /**
       * Set loading state
       * @param {boolean} loading - Loading state
       */
      setLoading: (loading) =>
        set((state) => {
          state.isLoading = loading;
        }),

      /**
       * Set error state
       * @param {string|null} error - Error message
       */
      setError: (error) =>
        set((state) => {
          state.error = error;
          state.isLoading = false;
        }),

      /**
       * Update filters
       * @param {Object} newFilters - Filter updates
       */
      updateFilters: (newFilters) =>
        set((state) => {
          state.filters = { ...state.filters, ...newFilters };
          // Reset offset when filters change (except when it's explicitly set)
          if (!newFilters.hasOwnProperty("offset")) {
            state.filters.offset = 0;
          }
        }),

      /**
       * Fetch categories with optional filters
       * @param {Object} filters - Query filters
       * @param {boolean} append - Whether to append to existing data
       */
      fetchCategories: async (filters = {}, append = false) => {
        const state = get();
        const queryFilters = { ...state.filters, ...filters };

        console.log(
          "CategoriesStore: fetchCategories called with filters:",
          queryFilters,
        );

        set((state) => {
          state.isLoading = true;
          state.error = null;
        });

        try {
          const result = await CategoriesService.getCategoriesWithRealtime(
            queryFilters,
            state.handleRealtimeUpdate,
          );

          console.log("CategoriesStore: Service returned:", result);

          if (result.success) {
            set((state) => {
              if (append) {
                state.categories.push(...result.data);
              } else {
                state.categories = result.data;
              }
              state.lastUpdated = new Date().toISOString();
              state.isLoading = false;

              // Update hierarchy tree
              state.hierarchyTree = buildHierarchyTree(state.categories);
            });

            console.log(
              "CategoriesStore: Categories loaded successfully:",
              result.data?.length || 0,
            );

            // Store subscription for cleanup
            if (result.subscription) {
              set((state) => {
                state.subscriptions["categories"] = result.subscription;
              });
            }
          } else {
            console.error("CategoriesStore: Service error:", result.error);
            set((state) => {
              state.error = result.error;
              state.isLoading = false;
            });
          }
        } catch (error) {
          console.error("CategoriesStore: Exception during fetch:", error);
          set((state) => {
            state.error = error.message;
            state.isLoading = false;
          });
        }
      },

      /**
       * Fetch categories without real-time (for server-side use)
       * @param {Object} filters - Query filters
       * @param {boolean} append - Whether to append to existing data
       */
      fetchCategoriesStatic: async (filters = {}, append = false) => {
        const state = get();
        const queryFilters = { ...state.filters, ...filters };

        set((state) => {
          state.isLoading = true;
          state.error = null;
        });

        try {
          const result = await CategoriesService.getCategories(queryFilters);

          if (result.success) {
            set((state) => {
              if (append) {
                state.categories.push(...result.data);
              } else {
                state.categories = result.data;
              }
              state.lastUpdated = new Date().toISOString();
              state.isLoading = false;

              // Update hierarchy tree
              state.hierarchyTree = buildHierarchyTree(state.categories);
            });
          } else {
            set((state) => {
              state.error = result.error;
              state.isLoading = false;
            });
          }
        } catch (error) {
          set((state) => {
            state.error = error.message;
            state.isLoading = false;
          });
        }
      },

      /**
       * Fetch category by ID
       * @param {string} categoryId - Category ID
       */
      fetchCategoryById: async (categoryId) => {
        set((state) => {
          state.isLoading = true;
          state.error = null;
        });

        try {
          const result = await CategoriesService.getCategoryById(categoryId);

          if (result.success) {
            set((state) => {
              state.currentCategory = result.data;
              state.isLoading = false;

              // Update in categories list if exists
              const index = state.categories.findIndex(
                (c) => c.category_id === categoryId,
              );
              if (index !== -1) {
                state.categories[index] = result.data;
              }
            });
          } else {
            set((state) => {
              state.error = result.error;
              state.isLoading = false;
            });
          }
        } catch (error) {
          set((state) => {
            state.error = error.message;
            state.isLoading = false;
          });
        }
      },

      /**
       * Fetch category hierarchy
       * @param {string|null} parentId - Parent category ID
       */
      fetchHierarchy: async (parentId = null) => {
        try {
          const result = await CategoriesService.getCategoryHierarchy(parentId);

          if (result.success) {
            set((state) => {
              // Update hierarchy tree section
              if (parentId) {
                state.hierarchyTree[parentId] = result.data;
              } else {
                state.hierarchyTree.root = result.data;
              }
            });
          }
        } catch (error) {
          console.error("Failed to fetch hierarchy:", error);
        }
      },

      /**
       * Fetch category breadcrumb path
       * @param {string} categoryId - Category ID
       */
      fetchCategoryPath: async (categoryId) => {
        try {
          const result = await CategoriesService.getCategoryPath(categoryId);

          if (result.success) {
            set((state) => {
              state.categoryPath = result.data;
            });
          }
        } catch (error) {
          console.error("Failed to fetch category path:", error);
        }
      },

      /**
       * Search categories
       * @param {string} searchTerm - Search term
       * @param {Object} options - Search options
       */
      searchCategories: async (searchTerm, options = {}) => {
        if (!searchTerm || searchTerm.trim().length < 2) {
          set((state) => {
            state.searchResults = [];
            state.isSearching = false;
          });
          return;
        }

        set((state) => {
          state.isSearching = true;
        });

        try {
          const result = await CategoriesService.searchCategories(
            searchTerm,
            options,
          );

          if (result.success) {
            set((state) => {
              state.searchResults = result.data;
              state.isSearching = false;
            });
          }
        } catch (error) {
          set((state) => {
            state.isSearching = false;
          });
          console.error("Search failed:", error);
        }
      },

      /**
       * Fetch popular categories
       * @param {number} limit - Number of categories to fetch
       */
      fetchPopularCategories: async (limit = 10) => {
        try {
          const result = await CategoriesService.getPopularCategories(limit);

          if (result.success) {
            set((state) => {
              state.popularCategories = result.data;
            });
          }
        } catch (error) {
          console.error("Failed to fetch popular categories:", error);
        }
      },

      /**
       * Fetch categories for a specific listing
       * @param {string} listingId - Listing ID
       */
      fetchListingCategories: async (listingId) => {
        try {
          const result =
            await CategoriesService.getListingCategories(listingId);

          if (result.success) {
            set((state) => {
              state.listingCategories[listingId] = result.data;
            });
          }
        } catch (error) {
          console.error("Failed to fetch listing categories:", error);
        }
      },

      /**
       * Fetch listings in a category
       * @param {string} categoryId - Category ID
       * @param {Object} options - Query options
       */
      fetchCategoryListings: async (categoryId, options = {}) => {
        try {
          const result = await CategoriesService.getCategoryListings(
            categoryId,
            options,
          );

          if (result.success) {
            set((state) => {
              // Store listings data in current category if it matches
              if (state.currentCategory?.category_id === categoryId) {
                state.currentCategory.listings = result.data;
                state.currentCategory.listingsCount = result.count;
              }
            });
            return result;
          }
        } catch (error) {
          console.error("Failed to fetch category listings:", error);
        }
      },

      /**
       * Create a new category (admin/vendor only)
       * @param {Object} categoryData - Category data
       * @param {string} userId - User ID
       */
      createCategory: async (categoryData, userId) => {
        set((state) => {
          state.isLoading = true;
          state.error = null;
        });

        try {
          const result = await CategoriesService.createCategory(
            categoryData,
            userId,
          );

          if (result.success) {
            set((state) => {
              state.categories.push(result.data);
              state.hierarchyTree = buildHierarchyTree(state.categories);
              state.isLoading = false;
            });
          } else {
            set((state) => {
              state.error = result.error;
              state.isLoading = false;
            });
          }

          return result;
        } catch (error) {
          set((state) => {
            state.error = error.message;
            state.isLoading = false;
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Update a category (admin only)
       * @param {string} categoryId - Category ID
       * @param {Object} updateData - Update data
       * @param {string} userId - User ID
       */
      updateCategory: async (categoryId, updateData, userId) => {
        set((state) => {
          state.isLoading = true;
          state.error = null;
        });

        try {
          const result = await CategoriesService.updateCategory(
            categoryId,
            updateData,
            userId,
          );

          if (result.success) {
            set((state) => {
              const index = state.categories.findIndex(
                (c) => c.category_id === categoryId,
              );
              if (index !== -1) {
                state.categories[index] = result.data;
              }
              if (state.currentCategory?.category_id === categoryId) {
                state.currentCategory = result.data;
              }
              state.hierarchyTree = buildHierarchyTree(state.categories);
              state.isLoading = false;
            });
          } else {
            set((state) => {
              state.error = result.error;
              state.isLoading = false;
            });
          }

          return result;
        } catch (error) {
          set((state) => {
            state.error = error.message;
            state.isLoading = false;
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Delete a category (admin only)
       * @param {string} categoryId - Category ID
       * @param {string} userId - User ID
       */
      deleteCategory: async (categoryId, userId) => {
        set((state) => {
          state.isLoading = true;
          state.error = null;
        });

        try {
          const result = await CategoriesService.deleteCategory(
            categoryId,
            userId,
          );

          if (result.success) {
            set((state) => {
              state.categories = state.categories.filter(
                (c) => c.category_id !== categoryId,
              );
              if (state.currentCategory?.category_id === categoryId) {
                state.currentCategory = null;
                state.categoryPath = [];
              }
              state.hierarchyTree = buildHierarchyTree(state.categories);
              state.isLoading = false;
            });
          } else {
            set((state) => {
              state.error = result.error;
              state.isLoading = false;
            });
          }

          return result;
        } catch (error) {
          set((state) => {
            state.error = error.message;
            state.isLoading = false;
          });
          return { success: false, error: error.message };
        }
      },

      /**
       * Move category to new parent/position
       * @param {string} categoryId - Category to move
       * @param {Object} moveData - Move parameters
       * @param {string} userId - User ID
       */
      moveCategory: async (categoryId, moveData, userId) => {
        try {
          const result = await CategoriesService.moveCategory(
            categoryId,
            moveData,
            userId,
          );

          if (result.success) {
            // Refresh categories to reflect the move
            await get().fetchCategories();
          }

          return result;
        } catch (error) {
          console.error("Failed to move category:", error);
          return { success: false, error: error.message };
        }
      },

      /**
       * Assign categories to listing
       * @param {string} listingId - Listing ID
       * @param {Array} categories - Category assignments
       * @param {string} userId - User ID
       */
      assignCategoriesToListing: async (listingId, categories, userId) => {
        try {
          const result = await CategoriesService.assignCategoriesToListing(
            listingId,
            categories,
            userId,
          );

          if (result.success) {
            // Refresh listing categories
            await get().fetchListingCategories(listingId);
          }

          return result;
        } catch (error) {
          console.error("Failed to assign categories:", error);
          return { success: false, error: error.message };
        }
      },

      /**
       * Load more categories (pagination)
       */
      loadMoreCategories: async () => {
        const state = get();
        const nextOffset = state.filters.offset + state.filters.limit;

        await state.fetchCategories({ offset: nextOffset }, true);
      },

      /**
       * Select category and update related data
       * @param {string} categoryId - Category ID to select
       */
      selectCategory: async (categoryId) => {
        const state = get();

        // Find category in current data
        const category = state.categories.find(
          (c) => c.category_id === categoryId,
        );

        if (category) {
          set((state) => {
            state.currentCategory = category;
          });

          // Fetch full details and path
          await Promise.all([
            state.fetchCategoryById(categoryId),
            state.fetchCategoryPath(categoryId),
            state.fetchHierarchy(categoryId),
          ]);
        }
      },

      /**
       * Clear current selection
       */
      clearSelection: () =>
        set((state) => {
          state.currentCategory = null;
          state.categoryPath = [];
        }),

      /**
       * Subscribe to category changes
       * @param {Object} filters - Subscription filters
       * @param {Function} onUpdate - Update callback
       */
      subscribeToCategories: (filters = {}, onUpdate = null) => {
        const subscription = CategoriesService.subscribeToCategories(
          filters,
          onUpdate || get().handleRealtimeUpdate,
        );

        set((state) => {
          state.subscriptions[`categories-${Date.now()}`] = subscription;
        });

        return subscription;
      },

      /**
       * Subscribe to listing category changes
       * @param {string} listingId - Listing ID
       * @param {Function} onUpdate - Update callback
       */
      subscribeToListingCategories: (listingId, onUpdate = null) => {
        const subscription = CategoriesService.subscribeToListingCategories(
          listingId,
          onUpdate || get().handleRealtimeUpdate,
        );

        set((state) => {
          state.subscriptions[`listing-${listingId}`] = subscription;
        });

        return subscription;
      },

      /**
       * Handle real-time updates
       * @param {Object} update - Real-time update data
       */
      handleRealtimeUpdate: (update) =>
        set((state) => {
          const { event, data } = update;

          switch (event) {
            case "INSERT":
              // Add new category if not exists
              if (
                !state.categories.find(
                  (c) => c.category_id === data.category_id,
                )
              ) {
                state.categories.push(data);
                state.hierarchyTree = buildHierarchyTree(state.categories);
              }
              break;

            case "UPDATE":
              // Update existing category
              const updateIndex = state.categories.findIndex(
                (c) => c.category_id === data.category_id,
              );
              if (updateIndex !== -1) {
                state.categories[updateIndex] = {
                  ...state.categories[updateIndex],
                  ...data,
                };
              }

              // Update current category if it's the one being updated
              if (state.currentCategory?.category_id === data.category_id) {
                state.currentCategory = { ...state.currentCategory, ...data };
              }

              state.hierarchyTree = buildHierarchyTree(state.categories);
              break;

            case "DELETE":
              // Remove deleted category
              state.categories = state.categories.filter(
                (c) => c.category_id !== data.category_id,
              );

              // Clear current category if it was deleted
              if (state.currentCategory?.category_id === data.category_id) {
                state.currentCategory = null;
                state.categoryPath = [];
              }

              state.hierarchyTree = buildHierarchyTree(state.categories);
              break;
          }

          state.lastUpdated = new Date().toISOString();
        }),

      /**
       * Optimistic update with rollback support
       * @param {string} categoryId - Category ID
       * @param {Object} updateData - Update data
       * @returns {Object} Rollback functions
       */
      optimisticUpdate: (categoryId, updateData) => {
        const rollbackFunctions = CategoriesService.optimisticUpdateCategory(
          categoryId,
          updateData,
          get().handleRealtimeUpdate,
        );

        return rollbackFunctions;
      },

      /**
       * Clear cache
       * @param {string} key - Cache key (optional)
       */
      clearCache: (key = null) => {
        categoryCache.clear(key);
      },

      /**
       * Clear search results
       */
      clearSearch: () =>
        set((state) => {
          state.searchResults = [];
          state.filters.search_term = "";
        }),

      /**
       * Reset store to initial state
       */
      reset: () =>
        set((state) => {
          // Cleanup subscriptions
          Object.values(state.subscriptions).forEach((subscription) => {
            CategoriesService.unsubscribeFromCategories(subscription);
          });

          // Reset state
          state.categories = [];
          state.hierarchyTree = {};
          state.currentCategory = null;
          state.categoryPath = [];
          state.popularCategories = [];
          state.searchResults = [];
          state.listingCategories = {};
          state.isLoading = false;
          state.isSearching = false;
          state.error = null;
          state.lastUpdated = null;
          state.subscriptions = {};
          state.filters = {
            search_term: "",
            status: "A",
            limit: 20,
            offset: 0,
          };

          // Clear cache
          categoryCache.clear();
        }),

      /**
       * Cleanup subscriptions
       */
      cleanup: () => {
        const state = get();
        Object.values(state.subscriptions).forEach((subscription) => {
          CategoriesService.unsubscribeFromCategories(subscription);
        });
        set((state) => {
          state.subscriptions = {};
        });
      },
    })),
    {
      name: "categories-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        // Only persist essential data, not UI state or subscriptions
        categories: state.categories,
        popularCategories: state.popularCategories,
        lastUpdated: state.lastUpdated,
      }),
      version: 1,
    },
  ),
);

/**
 * Helper function to build hierarchy tree from flat categories array
 * @param {Array} categories - Flat categories array
 * @returns {Object} Nested hierarchy object
 */
const buildHierarchyTree = (categories) => {
  const tree = {};
  const categoryMap = new Map();

  // Create a map for quick lookup
  categories.forEach((category) => {
    categoryMap.set(category.category_id, { ...category, children: [] });
  });

  // Build the tree structure
  categories.forEach((category) => {
    const categoryNode = categoryMap.get(category.category_id);

    if (category.parent_id && categoryMap.has(category.parent_id)) {
      // Add to parent's children
      const parent = categoryMap.get(category.parent_id);
      parent.children.push(categoryNode);
    } else {
      // Root level category
      tree[category.category_id] = categoryNode;
    }
  });

  return tree;
};

/**
 * Selectors for computed values
 */
export const useCategoriesSelectors = () => {
  const categories = useCategoriesStore((state) => state.categories);
  const hierarchyTree = useCategoriesStore((state) => state.hierarchyTree);
  const filters = useCategoriesStore((state) => state.filters);

  return {
    // Get root level categories
    rootCategories: categories.filter((c) => !c.parent_id),

    // Get categories by parent ID
    getCategoriesByParent: (parentId) =>
      categories.filter((c) => c.parent_id === parentId),

    // Get category by ID
    getCategoryById: (categoryId) =>
      categories.find((c) => c.category_id === categoryId),

    // Get filtered categories based on current filters
    getFilteredCategories: () => {
      let filtered = categories;

      if (filters.parent_id !== null) {
        filtered = filtered.filter((c) => c.parent_id === filters.parent_id);
      }

      if (filters.level !== null) {
        filtered = filtered.filter((c) => c.level === filters.level);
      }

      if (filters.search_term) {
        const term = filters.search_term.toLowerCase();
        filtered = filtered.filter(
          (c) =>
            c.category.toLowerCase().includes(term) ||
            (c.description && c.description.toLowerCase().includes(term)),
        );
      }

      return filtered;
    },

    // Check if store has data
    hasData: categories.length > 0,

    // Get hierarchy tree for navigation
    getHierarchyTree: () => hierarchyTree,
  };
};

/**
 * Custom hook for category management operations
 */
export const useCategoryManagement = () => {
  const store = useCategoriesStore();

  return {
    // State
    categories: store.categories,
    currentCategory: store.currentCategory,
    categoryPath: store.categoryPath,
    popularCategories: store.popularCategories,
    searchResults: store.searchResults,
    listingCategories: store.listingCategories,
    isLoading: store.isLoading,
    isSearching: store.isSearching,
    error: store.error,
    lastUpdated: store.lastUpdated,

    // Read Actions
    fetchCategories: store.fetchCategories,
    fetchCategoriesStatic: store.fetchCategoriesStatic,
    fetchCategoryById: store.fetchCategoryById,
    fetchHierarchy: store.fetchHierarchy,
    fetchCategoryPath: store.fetchCategoryPath,
    fetchPopularCategories: store.fetchPopularCategories,
    fetchListingCategories: store.fetchListingCategories,
    fetchCategoryListings: store.fetchCategoryListings,
    searchCategories: store.searchCategories,
    selectCategory: store.selectCategory,
    loadMoreCategories: store.loadMoreCategories,

    // Write Actions (Admin/Vendor)
    createCategory: store.createCategory,
    updateCategory: store.updateCategory,
    deleteCategory: store.deleteCategory,
    moveCategory: store.moveCategory,
    assignCategoriesToListing: store.assignCategoriesToListing,

    // Real-time Actions
    subscribeToCategories: store.subscribeToCategories,
    subscribeToListingCategories: store.subscribeToListingCategories,
    optimisticUpdate: store.optimisticUpdate,

    // Utility Actions
    clearSelection: store.clearSelection,
    clearSearch: store.clearSearch,
    clearCache: store.clearCache,
    reset: store.reset,
    cleanup: store.cleanup,

    // Selectors
    ...useCategoriesSelectors(),
  };
};

export default useCategoriesStore;

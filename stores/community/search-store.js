import { create } from "zustand"
import { searchService } from "@/services/search-service"

/**
 * Search Store - Manages search state using Zustand
 */
export const useSearchStore = create((set, get) => ({
  // State
  searchQuery: "",
  searchType: "all", // 'all', 'people', 'jobs'
  filters: {
    location: "",
    industry: "",
    company: "",
    jobType: "",
    experienceLevel: "",
    isRemote: null,
  },

  // Results
  results: {
    users: [],
    jobs: [],
    combined: [],
  },

  // Pagination
  pagination: {
    users: { limit: 20, offset: 0, hasMore: true },
    jobs: { limit: 20, offset: 0, hasMore: true },
  },

  // Loading states
  loading: {
    search: false,
    suggestions: false,
    history: false,
    loadMore: false,
  },

  // UI state
  showFilters: false,
  showSuggestions: false,
  recentSearches: [],
  searchSuggestions: [],
  popularSearches: [],
  searchHistory: [],

  // Error state
  error: null,

  // Actions

  /**
   * Set search query
   */
  setSearchQuery: (query) => {
    set({ searchQuery: query })
  },

  /**
   * Set search type
   */
  setSearchType: (type) => {
    set({
      searchType: type,
      results: { users: [], jobs: [], combined: [] },
      pagination: {
        users: { limit: 20, offset: 0, hasMore: true },
        jobs: { limit: 20, offset: 0, hasMore: true },
      },
    })
  },

  /**
   * Set filters
   */
  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    }))
  },

  /**
   * Clear filters
   */
  clearFilters: () => {
    set({
      filters: {
        location: "",
        industry: "",
        company: "",
        jobType: "",
        experienceLevel: "",
        isRemote: null,
      },
    })
  },

  /**
   * Toggle filters visibility
   */
  toggleFilters: () => {
    set((state) => ({ showFilters: !state.showFilters }))
  },

  /**
   * Toggle suggestions visibility
   */
  toggleSuggestions: (show) => {
    set({ showSuggestions: show })
  },

  /**
   * Perform search
   */
  search: async (resetPagination = true) => {
    const state = get()

    if (resetPagination) {
      set({
        results: { users: [], jobs: [], combined: [] },
        pagination: {
          users: { limit: 20, offset: 0, hasMore: true },
          jobs: { limit: 20, offset: 0, hasMore: true },
        },
      })
    }

    set((state) => ({
      loading: { ...state.loading, search: true },
      error: null,
      showSuggestions: false,
    }))

    try {
      let result
      const searchParams = {
        query: state.searchQuery,
        ...state.filters,
        limit: 20,
        offset: resetPagination ? 0 : state.pagination[state.searchType]?.offset || 0,
      }

      switch (state.searchType) {
        case "people":
          result = await searchService.searchUsers(searchParams)
          if (result.success) {
            set((state) => ({
              results: {
                ...state.results,
                users: resetPagination ? result.data : [...state.results.users, ...result.data],
              },
              pagination: {
                ...state.pagination,
                users: {
                  ...state.pagination.users,
                  offset: resetPagination ? result.data.length : state.pagination.users.offset + result.data.length,
                  hasMore: result.hasMore,
                },
              },
            }))
          }
          break

        case "jobs":
          result = await searchService.searchJobs(searchParams)
          if (result.success) {
            set((state) => ({
              results: {
                ...state.results,
                jobs: resetPagination ? result.data : [...state.results.jobs, ...result.data],
              },
              pagination: {
                ...state.pagination,
                jobs: {
                  ...state.pagination.jobs,
                  offset: resetPagination ? result.data.length : state.pagination.jobs.offset + result.data.length,
                  hasMore: result.hasMore,
                },
              },
            }))
          }
          break

        default: // 'all'
          result = await searchService.universalSearch(searchParams)
          if (result.success) {
            set((state) => ({
              results: {
                users: resetPagination ? result.data.users : [...state.results.users, ...result.data.users],
                jobs: resetPagination ? result.data.jobs : [...state.results.jobs, ...result.data.jobs],
                combined: resetPagination
                  ? [...result.data.users, ...result.data.jobs]
                  : [...state.results.combined, ...result.data.users, ...result.data.jobs],
              },
            }))
          }
          break
      }

      if (!result.success) {
        set((state) => ({
          error: result.error,
          loading: { ...state.loading, search: false },
        }))
        return
      }

      set((state) => ({
        loading: { ...state.loading, search: false },
      }))
    } catch (error) {
      console.error("Search error:", error)
      set((state) => ({
        error: error.message,
        loading: { ...state.loading, search: false },
      }))
    }
  },

  /**
   * Load more results
   */
  loadMore: async () => {
    const state = get()

    if (state.loading.search || state.loading.loadMore) return

    const currentPagination = state.pagination[state.searchType] || state.pagination.users
    if (!currentPagination.hasMore) return

    set((state) => ({
      loading: { ...state.loading, loadMore: true },
    }))

    await state.search(false)

    set((state) => ({
      loading: { ...state.loading, loadMore: false },
    }))
  },

  /**
   * Get search suggestions
   */
  getSuggestions: async (query = "") => {
    set((state) => ({
      loading: { ...state.loading, suggestions: true },
    }))

    try {
      const result = await searchService.getSearchSuggestions({
        query,
        category: get().searchType === "all" ? "all" : get().searchType,
        limit: 8,
      })

      if (result.success) {
        set({
          searchSuggestions: result.data,
        })
      }
    } catch (error) {
      console.error("Error getting suggestions:", error)
    } finally {
      set((state) => ({
        loading: { ...state.loading, suggestions: false },
      }))
    }
  },

  /**
   * Get search history
   */
  getSearchHistory: async () => {
    set((state) => ({
      loading: { ...state.loading, history: true },
    }))

    try {
      const result = await searchService.getUserSearchHistory(10)

      if (result.success) {
        set({
          searchHistory: result.data,
        })
      }
    } catch (error) {
      console.error("Error getting search history:", error)
    } finally {
      set((state) => ({
        loading: { ...state.loading, history: false },
      }))
    }
  },

  /**
   * Get popular searches
   */
  getPopularSearches: async () => {
    try {
      const result = await searchService.getPopularSearches({
        category: get().searchType === "all" ? "all" : get().searchType,
        limit: 5,
      })

      if (result.success) {
        set({
          popularSearches: result.data,
        })
      }
    } catch (error) {
      console.error("Error getting popular searches:", error)
    }
  },

  /**
   * Clear search results
   */
  clearResults: () => {
    set({
      results: { users: [], jobs: [], combined: [] },
      pagination: {
        users: { limit: 20, offset: 0, hasMore: true },
        jobs: { limit: 20, offset: 0, hasMore: true },
      },
      error: null,
    })
  },

  /**
   * Clear search query and results
   */
  clearSearch: () => {
    set({
      searchQuery: "",
      results: { users: [], jobs: [], combined: [] },
      pagination: {
        users: { limit: 20, offset: 0, hasMore: true },
        jobs: { limit: 20, offset: 0, hasMore: true },
      },
      error: null,
      showSuggestions: false,
    })
  },

  /**
   * Clear error
   */
  clearError: () => {
    set({ error: null })
  },

  /**
   * Select suggestion
   */
  selectSuggestion: (suggestion) => {
    set({
      searchQuery: suggestion,
      showSuggestions: false,
    })
    get().search()
  },

  /**
   * Select from history
   */
  selectFromHistory: (historyItem) => {
    set({
      searchQuery: historyItem.search_query,
      searchType: historyItem.search_type,
      filters: historyItem.filters || {},
      showSuggestions: false,
    })
    get().search()
  },

  /**
   * Initialize search data
   */
  initialize: async () => {
    await Promise.all([get().getSearchHistory(), get().getPopularSearches()])
  },
}))

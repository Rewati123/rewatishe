import { supabase } from "@/lib/supabase"

/**
 * Search Service - Handles all search-related operations
 */
class SearchService {
  /**
   * Search users with advanced filtering
   * @param {Object} params - Search parameters
   * @returns {Promise<Object>} Search results
   */
  async searchUsers({ query = "", location = "", industry = "", limit = 20, offset = 0 } = {}) {
    try {
      const { data: user } = await supabase.auth.getUser()
      const currentUserId = user?.user?.id || null

      const { data, error } = await supabase.rpc("search_users", {
        search_query: query.trim(),
        search_location: location.trim(),
        search_industry: industry.trim(),
        current_user_id: currentUserId,
        limit_count: limit,
        offset_count: offset,
      })

      if (error) throw error

      // Save search to history if user is authenticated and query is not empty
      if (currentUserId && query.trim()) {
        await this.saveSearchHistory({
          query: query.trim(),
          searchType: "people",
          resultCount: data?.length || 0,
          filters: { location, industry },
        })
      }

      return {
        success: true,
        data: data || [],
        hasMore: data?.length === limit,
      }
    } catch (error) {
      console.error("Error searching users:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Search jobs with advanced filtering
   * @param {Object} params - Search parameters
   * @returns {Promise<Object>} Search results
   */
  async searchJobs({
    query = "",
    location = "",
    company = "",
    jobType = "",
    experienceLevel = "",
    isRemote = null,
    limit = 20,
    offset = 0,
  } = {}) {
    try {
      const { data: user } = await supabase.auth.getUser()
      const currentUserId = user?.user?.id || null

      const { data, error } = await supabase.rpc("search_jobs_advanced", {
        search_query: query.trim(),
        search_location: location.trim(),
        search_company: company.trim(),
        job_type_filter: jobType,
        experience_filter: experienceLevel,
        is_remote_filter: isRemote,
        current_user_id: currentUserId,
        limit_count: limit,
        offset_count: offset,
      })

      if (error) throw error

      // Save search to history if user is authenticated and query is not empty
      if (currentUserId && query.trim()) {
        await this.saveSearchHistory({
          query: query.trim(),
          searchType: "jobs",
          resultCount: data?.length || 0,
          filters: { location, company, jobType, experienceLevel, isRemote },
        })
      }

      return {
        success: true,
        data: data || [],
        hasMore: data?.length === limit,
      }
    } catch (error) {
      console.error("Error searching jobs:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Universal search (both users and jobs)
   * @param {Object} params - Search parameters
   * @returns {Promise<Object>} Combined search results
   */
  async universalSearch({ query = "", location = "", limit = 10, offset = 0 } = {}) {
    try {
      const [usersResult, jobsResult] = await Promise.all([
        this.searchUsers({ query, location, limit: Math.ceil(limit / 2), offset }),
        this.searchJobs({ query, location, limit: Math.ceil(limit / 2), offset }),
      ])

      const { data: user } = await supabase.auth.getUser()
      const currentUserId = user?.user?.id || null

      // Save search to history if user is authenticated and query is not empty
      if (currentUserId && query.trim()) {
        await this.saveSearchHistory({
          query: query.trim(),
          searchType: "all",
          resultCount: (usersResult.data?.length || 0) + (jobsResult.data?.length || 0),
          filters: { location },
        })
      }

      return {
        success: true,
        data: {
          users: usersResult.data || [],
          jobs: jobsResult.data || [],
        },
        hasMore: usersResult.hasMore || jobsResult.hasMore,
      }
    } catch (error) {
      console.error("Error in universal search:", error)
      return {
        success: false,
        error: error.message,
        data: { users: [], jobs: [] },
      }
    }
  }

  /**
   * Get search suggestions
   * @param {Object} params - Suggestion parameters
   * @returns {Promise<Object>} Search suggestions
   */
  async getSearchSuggestions({ query = "", category = "all", limit = 10 } = {}) {
    try {
      const { data, error } = await supabase.rpc("get_search_suggestions", {
        search_query: query.trim(),
        suggestion_category: category,
        limit_count: limit,
      })

      if (error) throw error

      return {
        success: true,
        data: data || [],
      }
    } catch (error) {
      console.error("Error getting search suggestions:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Save search to history
   * @param {Object} params - Search history parameters
   * @returns {Promise<Object>} Save result
   */
  async saveSearchHistory({ query, searchType, resultCount = 0, filters = {} }) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user?.user) return { success: false, error: "User not authenticated" }

      const { data, error } = await supabase.rpc("save_search_history", {
        user_uuid: user.user.id,
        query: query.trim(),
        search_type_param: searchType,
        result_count_param: resultCount,
        filters_param: filters,
      })

      if (error) throw error

      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("Error saving search history:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Get user's search history
   * @param {number} limit - Number of history items to return
   * @returns {Promise<Object>} Search history
   */
  async getUserSearchHistory(limit = 10) {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user?.user) return { success: false, error: "User not authenticated" }

      const { data, error } = await supabase.rpc("get_user_search_history", {
        user_uuid: user.user.id,
        limit_count: limit,
      })

      if (error) throw error

      return {
        success: true,
        data: data || [],
      }
    } catch (error) {
      console.error("Error getting search history:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Get popular searches
   * @param {Object} params - Popular search parameters
   * @returns {Promise<Object>} Popular searches
   */
  async getPopularSearches({ category = "all", limit = 10 } = {}) {
    try {
      const { data, error } = await supabase.rpc("get_popular_searches", {
        search_category: category,
        limit_count: limit,
      })

      if (error) throw error

      return {
        success: true,
        data: data || [],
      }
    } catch (error) {
      console.error("Error getting popular searches:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }

  /**
   * Clear user's search history
   * @returns {Promise<Object>} Clear result
   */
  async clearSearchHistory() {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user?.user) return { success: false, error: "User not authenticated" }

      const { error } = await supabase.from("search_history").delete().eq("user_id", user.user.id)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error("Error clearing search history:", error)
      return {
        success: false,
        error: error.message,
      }
    }
  }

  /**
   * Get search analytics for user
   * @returns {Promise<Object>} Search analytics
   */
  async getSearchAnalytics() {
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user?.user) return { success: false, error: "User not authenticated" }

      const { data, error } = await supabase
        .from("search_history")
        .select("search_type, result_count, created_at")
        .eq("user_id", user.user.id)
        .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())

      if (error) throw error

      // Process analytics data
      const analytics = {
        totalSearches: data.length,
        searchesByType: {},
        avgResultsPerSearch: 0,
        searchesByDay: {},
      }

      let totalResults = 0

      data.forEach((search) => {
        // Count by type
        analytics.searchesByType[search.search_type] = (analytics.searchesByType[search.search_type] || 0) + 1

        // Sum results
        totalResults += search.result_count

        // Count by day
        const day = new Date(search.created_at).toDateString()
        analytics.searchesByDay[day] = (analytics.searchesByDay[day] || 0) + 1
      })

      analytics.avgResultsPerSearch = data.length > 0 ? Math.round(totalResults / data.length) : 0

      return {
        success: true,
        data: analytics,
      }
    } catch (error) {
      console.error("Error getting search analytics:", error)
      return {
        success: false,
        error: error.message,
        data: {},
      }
    }
  }

  /**
   * Get trending searches
   * @param {string} timeframe - Timeframe for trending (day, week, month)
   * @returns {Promise<Object>} Trending searches
   */
  async getTrendingSearches(timeframe = "week") {
    try {
      const timeframes = {
        day: 1,
        week: 7,
        month: 30,
      }

      const days = timeframes[timeframe] || 7
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

      const { data, error } = await supabase
        .from("search_history")
        .select("search_query, search_type")
        .gte("created_at", startDate.toISOString())
        .not("search_query", "eq", "")

      if (error) throw error

      // Process trending data
      const queryCount = {}
      data.forEach((search) => {
        const key = `${search.search_query}|${search.search_type}`
        queryCount[key] = (queryCount[key] || 0) + 1
      })

      const trending = Object.entries(queryCount)
        .map(([key, count]) => {
          const [query, type] = key.split("|")
          return { query, type, count }
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)

      return {
        success: true,
        data: trending,
      }
    } catch (error) {
      console.error("Error getting trending searches:", error)
      return {
        success: false,
        error: error.message,
        data: [],
      }
    }
  }
}

export const searchService = new SearchService()

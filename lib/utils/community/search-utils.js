/**
 * Search Utilities
 * Helper functions for search functionality
 */

/**
 * Debounce function to limit API calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Highlight search terms in text
 * @param {string} text - Text to highlight
 * @param {string} searchTerm - Term to highlight
 * @returns {string} HTML with highlighted terms
 */
export const highlightSearchTerm = (text, searchTerm) => {
  if (!searchTerm || !text) return text

  const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
  return text.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>')
}

/**
 * Clean search query
 * @param {string} query - Raw search query
 * @returns {string} Cleaned query
 */
export const cleanSearchQuery = (query) => {
  if (!query) return ""
  return query.trim().replace(/\s+/g, " ")
}

/**
 * Validate search query
 * @param {string} query - Search query to validate
 * @returns {{isValid: boolean, error?: string}} Validation result
 */
export const validateSearchQuery = (query) => {
  if (!query || !query.trim()) {
    return { isValid: false, error: "Search query cannot be empty" }
  }

  const cleanQuery = cleanSearchQuery(query)

  if (cleanQuery.length < 2) {
    return { isValid: false, error: "Search query must be at least 2 characters" }
  }

  if (cleanQuery.length > 100) {
    return { isValid: false, error: "Search query must be less than 100 characters" }
  }

  return { isValid: true }
}

/**
 * Extract search keywords from query
 * @param {string} query - Search query
 * @returns {Array} Array of keywords
 */
export const extractKeywords = (query) => {
  if (!query) return []

  return cleanSearchQuery(query)
    .toLowerCase()
    .split(" ")
    .filter((word) => word.length > 2)
    .filter((word) => !["the", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with", "by"].includes(word))
}

/**
 * Format search result count
 * @param {number} count - Result count
 * @param {string} type - Result type ('users', 'jobs', 'all')
 * @returns {string} Formatted count string
 */
export const formatResultCount = (count, type = "results") => {
  if (count === 0) return `No ${type} found`
  if (count === 1) return `1 ${type.slice(0, -1)} found`
  if (count < 1000) return `${count} ${type} found`
  if (count < 1000000) return `${(count / 1000).toFixed(1)}k ${type} found`
  return `${(count / 1000000).toFixed(1)}M ${type} found`
}

/**
 * Get search type display name
 * @param {string} type - Search type
 * @returns {string} Display name
 */
export const getSearchTypeDisplayName = (type) => {
  const displayNames = {
    all: "All",
    people: "People",
    jobs: "Jobs",
  }
  return displayNames[type] || "All"
}

/**
 * Get search placeholder text
 * @param {string} type - Search type
 * @returns {string} Placeholder text
 */
export const getSearchPlaceholder = (type) => {
  const placeholders = {
    all: "Search for people, jobs, companies...",
    people: "Search for people by name, title, company...",
    jobs: "Search for jobs by title, company, location...",
  }
  return placeholders[type] || placeholders.all
}

/**
 * Parse advanced search query
 * @param {string} query - Search query
 * @returns {Object} Parsed search parameters
 */
export const parseAdvancedSearch = (query) => {
  const params = {
    keywords: [],
    location: "",
    company: "",
    title: "",
    industry: "",
  }

  if (!query) return params

  let remainingQuery = query

  // Extract quoted phrases
  const quotedPhrases = []
  remainingQuery = remainingQuery.replace(/"([^"]+)"/g, (match, phrase) => {
    quotedPhrases.push(phrase)
    return ""
  })

  // Extract location: "location:bangalore"
  const locationMatch = remainingQuery.match(/location:([^\s]+)/i)
  if (locationMatch) {
    params.location = locationMatch[1]
    remainingQuery = remainingQuery.replace(locationMatch[0], "").trim()
  }

  // Extract company: "company:google"
  const companyMatch = remainingQuery.match(/company:([^\s]+)/i)
  if (companyMatch) {
    params.company = companyMatch[1]
    remainingQuery = remainingQuery.replace(companyMatch[0], "").trim()
  }

  // Extract title: "title:developer"
  const titleMatch = remainingQuery.match(/title:([^\s]+)/i)
  if (titleMatch) {
    params.title = titleMatch[1]
    remainingQuery = remainingQuery.replace(titleMatch[0], "").trim()
  }

  // Extract industry: "industry:technology"
  const industryMatch = remainingQuery.match(/industry:([^\s]+)/i)
  if (industryMatch) {
    params.industry = industryMatch[1]
    remainingQuery = remainingQuery.replace(industryMatch[0], "").trim()
  }

  // Remaining words are keywords
  const keywords = remainingQuery.split(" ").filter((word) => word.length > 0)
  params.keywords = [...quotedPhrases, ...keywords]

  return params
}

/**
 * Build search query from parameters
 * @param {Object} params - Search parameters
 * @returns {string} Search query string
 */
export const buildSearchQuery = (params) => {
  const parts = []

  if (params.keywords && params.keywords.length > 0) {
    const keywordParts = params.keywords.map((keyword) => (keyword.includes(" ") ? `"${keyword}"` : keyword))
    parts.push(keywordParts.join(" "))
  }

  if (params.location) {
    parts.push(`location:${params.location}`)
  }

  if (params.company) {
    parts.push(`company:${params.company}`)
  }

  if (params.title) {
    parts.push(`title:${params.title}`)
  }

  if (params.industry) {
    parts.push(`industry:${params.industry}`)
  }

  return parts.join(" ")
}

/**
 * Get search filters from query
 * @param {string} query - Search query
 * @returns {Object} Extracted filters
 */
export const getFiltersFromQuery = (query) => {
  const parsed = parseAdvancedSearch(query)

  return {
    location: parsed.location,
    company: parsed.company,
    industry: parsed.industry,
    keywords: parsed.keywords.join(" "),
  }
}

/**
 * Remove filters from query
 * @param {string} query - Search query
 * @returns {string} Query without filters
 */
export const removeFiltersFromQuery = (query) => {
  if (!query) return ""

  return query
    .replace(/location:[^\s]+/gi, "")
    .replace(/company:[^\s]+/gi, "")
    .replace(/title:[^\s]+/gi, "")
    .replace(/industry:[^\s]+/gi, "")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Get search suggestions based on query
 * @param {Array} history - Search history
 * @param {string} query - Current query
 * @returns {Array} Search suggestions
 */
export const getSearchSuggestions = (history, query) => {
  if (!query || query.length < 2) return []

  const suggestions = new Set()
  const queryLower = query.toLowerCase()

  history.forEach((item) => {
    if (item.search_query.toLowerCase().includes(queryLower)) {
      suggestions.add(item.search_query)
    }
  })

  return Array.from(suggestions).slice(0, 5)
}

/**
 * Calculate search relevance score
 * @param {Object} item - Search result item
 * @param {string} query - Search query
 * @returns {number} Relevance score (0-1)
 */
export const calculateRelevanceScore = (item, query) => {
  if (!query) return 0.5

  const queryLower = query.toLowerCase()
  let score = 0
  let maxScore = 0

  // Check different fields with different weights
  const fields = [
    { field: item.full_name || item.title, weight: 0.4 },
    { field: item.headline || item.company_name, weight: 0.3 },
    { field: item.industry || item.description, weight: 0.2 },
    { field: item.location, weight: 0.1 },
  ]

  fields.forEach(({ field, weight }) => {
    if (field) {
      maxScore += weight
      const fieldLower = field.toLowerCase()

      if (fieldLower === queryLower) {
        score += weight // Exact match
      } else if (fieldLower.includes(queryLower)) {
        score += weight * 0.7 // Partial match
      } else if (queryLower.split(" ").some((word) => fieldLower.includes(word))) {
        score += weight * 0.3 // Word match
      }
    }
  })

  return maxScore > 0 ? score / maxScore : 0
}

/**
 * Sort search results by relevance
 * @param {Array} results - Search results
 * @param {string} query - Search query
 * @returns {Array} Sorted results
 */
export const sortByRelevance = (results, query) => {
  if (!query) return results

  return results
    .map((item) => ({
      ...item,
      relevanceScore: calculateRelevanceScore(item, query),
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
}

/**
 * Group search results by type
 * @param {Array} results - Mixed search results
 * @returns {Object} Grouped results
 */
export const groupResultsByType = (results) => {
  const grouped = {
    users: [],
    jobs: [],
  }

  results.forEach((item) => {
    if (item.full_name) {
      grouped.users.push(item)
    } else if (item.title && item.company_name) {
      grouped.jobs.push(item)
    }
  })

  return grouped
}

/**
 * Format search time
 * @param {number} startTime - Search start time
 * @returns {string} Formatted search time
 */
export const formatSearchTime = (startTime) => {
  const duration = Date.now() - startTime
  if (duration < 1000) return `${duration}ms`
  return `${(duration / 1000).toFixed(2)}s`
}

/**
 * Get search analytics summary
 * @param {Array} history - Search history
 * @returns {Object} Analytics summary
 */
export const getSearchAnalytics = (history) => {
  const analytics = {
    totalSearches: history.length,
    uniqueQueries: new Set(history.map((h) => h.search_query)).size,
    searchesByType: {},
    avgResultsPerSearch: 0,
    topQueries: [],
  }

  let totalResults = 0
  const queryCount = {}

  history.forEach((search) => {
    // Count by type
    analytics.searchesByType[search.search_type] = (analytics.searchesByType[search.search_type] || 0) + 1

    // Sum results
    totalResults += search.result_count || 0

    // Count queries
    queryCount[search.search_query] = (queryCount[search.search_query] || 0) + 1
  })

  analytics.avgResultsPerSearch = history.length > 0 ? Math.round(totalResults / history.length) : 0

  // Get top queries
  analytics.topQueries = Object.entries(queryCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([query, count]) => ({ query, count }))

  return analytics
}

/**
 * Export search results to CSV
 * @param {Array} results - Search results
 * @param {string} type - Result type
 * @returns {string} CSV string
 */
export const exportSearchResults = (results, type) => {
  if (!results || results.length === 0) return ""

  let headers = []
  let rows = []

  if (type === "people") {
    headers = ["Name", "Headline", "Industry", "Location"]
    rows = results.map((user) => [user.full_name || "", user.headline || "", user.industry || "", user.location || ""])
  } else if (type === "jobs") {
    headers = ["Title", "Company", "Location", "Type", "Experience Level"]
    rows = results.map((job) => [
      job.title || "",
      job.company_name || "",
      job.location || "",
      job.job_type || "",
      job.experience_level || "",
    ])
  }

  const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n")

  return csvContent
}

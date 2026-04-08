/**
 * Unified AI Service - Central hub for all AI features across the application
 * Provides consistent AI suggestions and recommendations for:
 * - Commerce (products, search, recommendations)
 * - Chat (messaging, replies)
 * - Community (posts, comments - already integrated)
 * - Curate Shop (vendor assistance)
 * - Radio (content discovery)
 * - Global (search, navigation)
 */

const GREETING_PHRASES = /happy\s+birthday|congratulation|congrats|welcome|best\s+wishes|proud\s+to|excited\s+to|thrilled\s+to|glad\s+to/i
const ENGAGEMENT_PHRASES = /thanks|great|interesting|awesome|love|agree|absolutely|definitely|well\s+said|brilliant|perfect|excellent|fantastic|wonderful/i

class UnifiedAIService {
  /**
   * Generate search suggestions for any query
   */
  static async getSearchSuggestions(query, context = 'all') {
    if (!query || query.length < 2) return []

    try {
      const suggestions = await this.fetchAISuggestions(`/api/ai/search-suggestions`, {
        query,
        context, // 'products', 'services', 'shops', 'people', 'all'
      })
      
      return Array.isArray(suggestions) ? suggestions.slice(0, 5) : []
    } catch (error) {
      console.error('Error getting search suggestions:', error)
      return []
    }
  }

  /**
   * Get product recommendations based on user behavior
   */
  static async getProductRecommendations(userId, preferences = {}) {
    try {
      const recommendations = await this.fetchAISuggestions(`/api/ai/product-recommendations`, {
        userId,
        category: preferences.category,
        priceRange: preferences.priceRange,
        limit: preferences.limit || 8,
      })
      
      return Array.isArray(recommendations) ? recommendations : []
    } catch (error) {
      console.error('Error getting product recommendations:', error)
      return []
    }
  }

  /**
   * Generate smart reply suggestions for messages
   */
  static async getMessageReplySuggestions(messageContent, conversationContext = '') {
    if (!messageContent || messageContent.length < 5) return []

    try {
      const suggestions = await this.fetchAISuggestions(`/api/ai/reply-suggestions`, {
        message: messageContent,
        context: conversationContext,
      })
      
      return Array.isArray(suggestions) ? suggestions.slice(0, 3) : []
    } catch (error) {
      console.error('Error getting reply suggestions:', error)
      return []
    }
  }

  /**
   * Detect user intent from message
   */
  static async detectIntent(text) {
    if (!text || text.length < 3) return { intent: 'unknown', confidence: 0 }

    try {
      const result = await this.fetchAISuggestions(`/api/ai/intent-detection`, {
        text,
      })
      
      return result || { intent: 'unknown', confidence: 0 }
    } catch (error) {
      console.error('Error detecting intent:', error)
      return { intent: 'unknown', confidence: 0 }
    }
  }

  /**
   * Generate listing optimization suggestions for vendors
   */
  static async getListingOptimizations(listingData) {
    try {
      const suggestions = await this.fetchAISuggestions(`/api/ai/listing-optimizations`, {
        title: listingData.title,
        description: listingData.description,
        category: listingData.category,
        price: listingData.price,
      })
      
      return Array.isArray(suggestions) ? suggestions : []
    } catch (error) {
      console.error('Error getting listing optimizations:', error)
      return []
    }
  }

  /**
   * Get pricing suggestions based on market data
   */
  static async getPricingSuggestions(productCategory, similarListings = []) {
    try {
      const suggestions = await this.fetchAISuggestions(`/api/ai/pricing-suggestions`, {
        category: productCategory,
        competitorPrices: similarListings.map(l => l.price),
      })
      
      return suggestions || {}
    } catch (error) {
      console.error('Error getting pricing suggestions:', error)
      return {}
    }
  }

  /**
   * Get personalized content recommendations (radio, shows, playlists)
   */
  static async getContentRecommendations(userId, contentType = 'all') {
    try {
      const recommendations = await this.fetchAISuggestions(`/api/ai/content-recommendations`, {
        userId,
        contentType, // 'shows', 'playlists', 'artists', 'all'
      })
      
      return Array.isArray(recommendations) ? recommendations : []
    } catch (error) {
      console.error('Error getting content recommendations:', error)
      return []
    }
  }

  /**
   * Categorize and tag content automatically
   */
  static async getAutoTags(content, contentType = 'listing') {
    if (!content || content.length < 5) return []

    try {
      const tags = await this.fetchAISuggestions(`/api/ai/auto-tags`, {
        content,
        type: contentType, // 'listing', 'post', 'product', etc.
      })
      
      return Array.isArray(tags) ? tags.slice(0, 5) : []
    } catch (error) {
      console.error('Error getting auto tags:', error)
      return []
    }
  }

  /**
   * Check if text contains greeting phrases
   */
  static hasGreetingPhrase(text) {
    return GREETING_PHRASES.test(text)
  }

  /**
   * Check if text contains engagement phrases
   */
  static hasEngagementPhrase(text) {
    return ENGAGEMENT_PHRASES.test(text)
  }

  /**
   * Generic fetch wrapper for AI suggestions
   */
  static async fetchAISuggestions(endpoint, data) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        console.warn(`AI Service returned status ${response.status}`)
        return []
      }

      return await response.json()
    } catch (error) {
      console.error(`Error fetching from ${endpoint}:`, error)
      return []
    }
  }
}

export default UnifiedAIService

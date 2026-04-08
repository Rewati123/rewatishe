/**
 * AI Ranking Service - Intelligent product recommendation system
 */

import { supabase } from '@/lib/supabase'

export class AIRankingService {
  /**
   * Get AI-ranked products based on user location and preferences
   */
  static async getRankedProducts(options = {}) {
    const {
      userLocation = null,
      userId = null,
      category = null,
      categoryId = null,
      limit = 20,
      searchQuery = null
    } = options

    try {
      // Get user location if not provided
      const location = userLocation || await this.getUserLocation()
      
      // Get user preferences from profile and order history
      const userPreferences = userId ? await this.getUserPreferences(userId) : {}

      // Call AI ranking API
      const { robustFetch } = await import('@/lib/utils/network-utils')
      const response = await robustFetch('/api/ai/rank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userLocation: location,
          userPreferences: { ...userPreferences, userId },
          category,
          categoryId,
          searchQuery,
          limit
        })
      }, { maxAttempts: 2, timeout: 8000, baseDelay: 500, maxDelay: 3000 })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error)
      }

      return {
        success: true,
        data: this.processProductData(result.data),
        isAIRanked: result.ranking_applied
      }

    } catch (error) {
      console.error('AI Ranking Service Error:', error)
      
      // Fallback to regular product fetch
      return await this.getFallbackProducts(options)
    }
  }

  /**
   * Get user location from browser or IP
   */
  static async getUserLocation() {
    // Return default location to avoid geolocation timeout errors
    return {
      country: 'IN',
      state: '',
      city: ''
    }
  }

  /**
   * Get user preferences from profile and order history
   */
  static async getUserPreferences(userId) {
    try {
      // Get user profile preferences with proper error handling
      let profileResult;
      try {
        profileResult = await supabase
          .from('profiles')
          .select('notification_preferences')
          .eq('id', userId)
          .single()
      } catch (profileError) {
        console.warn('Profile fetch error:', profileError)
        profileResult = { data: null, error: profileError }
      }
      
      // Get recent order history with proper error handling
      let ordersResult;
      try {
        ordersResult = await supabase
          .from('orders')
          .select('id, order_number, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(20)
      } catch (ordersError) {
        console.warn('Orders fetch error:', ordersError)
        ordersResult = { data: [] }
      }

      const profile = profileResult.data
      const orders = ordersResult.data || []

      // Extract preferences
      const categoryPreferences = this.extractCategoryPreferences(orders)
      const priceRange = this.extractPricePreferences(orders)
      
      return {
        location: profile?.addresses || {},
        categoryPreferences,
        priceRange,
        recentOrders: orders.slice(0, 10),
        preferences: profile?.preferences || {}
      }

    } catch (error) {
      console.error('Error getting user preferences:', error)
      return {}
    }
  }

  /**
   * Extract category preferences from order history
   */
  static extractCategoryPreferences(orders) {
    const categoryCount = {}
    
    orders.forEach(order => {
      if (order.category) {
        categoryCount[order.category] = (categoryCount[order.category] || 0) + 1
      }
    })

    // Sort by frequency
    return Object.entries(categoryCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([category, count]) => ({ category, count }))
  }

  /**
   * Extract price preferences from order history
   */
  static extractPricePreferences(orders) {
    if (!orders.length) return { min: 0, max: 10000 }

    const prices = orders.map(o => o.price || 0).filter(p => p > 0)
    if (!prices.length) return { min: 0, max: 10000 }

    const avg = prices.reduce((a, b) => a + b, 0) / prices.length
    const min = Math.min(...prices)
    const max = Math.max(...prices)

    return {
      min: Math.max(0, avg * 0.5),
      max: Math.min(50000, avg * 2),
      average: avg
    }
  }

  /**
   * Process product data for consistent format
   */
  static processProductData(products) {
    return products?.map(product => {
      const primaryImage = product.listing_images?.find(img => img.is_primary) || 
                          product.listing_images?.[0]

      return {
        ...product,
        image_url: primaryImage?.image_url || '/placeholder.jpg',
        shop_name: product.shops?.shop_name,
        rating: 0, // Would need ratings table
        review_count: 0,
        distance: null // Would be calculated by AI
      }
    }) || []
  }

  /**
   * Fallback to regular product fetching if AI ranking fails
   */
  static async getFallbackProducts(options) {
    try {
      let query = supabase
        .from('listings')
        .select(`
          id, shop_id, title, description, listing_type, price, quantity,
          is_featured, category, tags, created_at,
          shops (
            id, shop_name, shop_description
          ),
          listing_images (
            image_url, alt_text, is_primary
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')

      if (options.categoryId) {
        query = query.eq('category', options.categoryId)
      } else if (options.category) {
        query = query.eq('category', options.category)
      }

      if (options.searchQuery) {
        const searchTerm = `%${options.searchQuery}%`
        query = query.or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`)
      }

      const { data: products, error } = await query
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(options.limit || 20)

      if (error) throw error

      return {
        success: true,
        data: this.processProductData(products),
        isAIRanked: false
      }

    } catch (error) {
      console.error('Fallback products error:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Get location-based products (simple distance calculation)
   */
  static async getLocationBasedProducts(userLocation, limit = 20) {
    try {
      const { data: products, error } = await supabase
        .from('listings')
        .select(`
          id, title, price, category,
          shops (
            shop_name,
            addresses (
              country, state, city, postal_code
            )
          )
        `)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .limit(100)

      if (error) throw error

      // Simple location-based scoring
      const scoredProducts = products.map(product => {
        let locationScore = 0
        const shopLocation = product.shops?.addresses

        if (shopLocation) {
          if (shopLocation.city === userLocation.city) locationScore += 50
          else if (shopLocation.state === userLocation.state) locationScore += 30
          else if (shopLocation.country === userLocation.country) locationScore += 10
        }

        return {
          ...product,
          locationScore
        }
      })

      // Sort by location score
      const sortedProducts = scoredProducts
        .sort((a, b) => b.locationScore - a.locationScore)
        .slice(0, limit)

      return {
        success: true,
        data: sortedProducts
      }

    } catch (error) {
      console.error('Location-based products error:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }
}

export default AIRankingService

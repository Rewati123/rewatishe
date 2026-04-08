/**
 * AI Shop Ranking Service - Intelligent shop recommendation system
 * Tracks and ranks shops based on AI algorithms
 */

import { supabase } from '@/lib/supabase'
import { AIRankingService } from './ai-ranking-service'
import { cachedSupabaseQuery } from '@/lib/utils/request-cache'

export class AIShopRankingService extends AIRankingService {
  /**
   * Get AI-ranked featured shops
   */
  static async getFeaturedShops(options = {}) {
    const {
      userLocation = null,
      userId = null,
      limit = 6,
      includeStats = true,
      includeSampleProducts = true
    } = options

    try {
      // Get user preferences for shop recommendations
      const userPreferences = userId ? await this.getUserPreferences(userId) : {}
      const location = userLocation || await this.getUserLocation()

      // Get shops with AI ranking
      const rankedShops = await this.getAIRankedShops({
        userLocation: location,
        userPreferences,
        limit: limit * 2, // Get more to filter
        includeStats,
        includeSampleProducts
      })

      // Apply AI scoring and filtering
      const scoredShops = await this.applyAIShopScoring(rankedShops, {
        userLocation: location,
        userPreferences,
        userId
      })

      // Sort by AI score and return top shops
      const featuredShops = scoredShops
        .sort((a, b) => b.aiScore - a.aiScore)
        .slice(0, limit)

      return {
        success: true,
        data: featuredShops,
        aiRanked: true,
        metadata: {
          totalShopsAnalyzed: rankedShops.length,
          userLocation: location,
          scoringFactors: [
            'shop_rating',
            'total_reviews', 
            'verified_status',
            'active_listings',
            'location_proximity',
            'category_match',
            'user_interaction_history'
          ]
        }
      }

    } catch (error) {
      console.error('AI Shop Ranking Error:')
      console.error('Error message:', error.message)
      console.error('Error name:', error.name)
      console.error('Error stack:', error.stack)
      if (error.details) console.error('Error details:', error.details)
      if (error.hint) console.error('Error hint:', error.hint)
      if (error.code) console.error('Error code:', error.code)
      console.error('Full error object:', JSON.stringify(error, null, 2))

      // Fallback to regular featured shops
      return await this.getFallbackFeaturedShops(options)
    }
  }

  /**
   * Get shops with basic data for AI processing
   */
  static async getAIRankedShops(options = {}) {
    const { limit = 50, includeStats, includeSampleProducts } = options

    try {
      // Build the query with necessary shop data (with caching)
      const cacheKey = `ranked_shops:limit_${limit}:${includeStats}:${includeSampleProducts}`
      
      const shopsData = await cachedSupabaseQuery(
        supabase
          .from('shops')
          .select(`
            id,
            user_id,
            shop_name,
            shop_description,
            logo_url,
            website_url,
            shop_categories,
            shop_currency,
            is_active,
            verified,
            average_rating,
            total_reviews,
            created_at,
            updated_at
          `)
          .eq('is_active', true)
          .order('average_rating', { ascending: false })
          .order('total_reviews', { ascending: false })
          .limit(limit),
        cacheKey,
        120000 // 2 minutes cache
      )

      const shops = shopsData || []

      console.log('Fetched shops from database:', shops?.length || 0)

      if (!shops || shops.length === 0) {
        console.log('No shops found in database')
        return []
      }

      // Enhance shops with additional data
      const enhancedShops = await Promise.all(
        shops.map(async (shop) => {
          const enhancedShop = { ...shop }

          // Add shop owner information
          enhancedShop.profiles = await this.getShopOwnerInfo(shop.user_id)

          // Add shop stats if requested
          if (includeStats) {
            enhancedShop.stats = await this.getShopStats(shop.id)
          }

          // Add sample products if requested
          if (includeSampleProducts) {
            enhancedShop.sampleProducts = await this.getShopSampleProducts(shop.id)
          }

          return enhancedShop
        })
      )

      return enhancedShops

    } catch (error) {
      console.error('Error fetching shops for AI ranking:')
      console.error('Error message:', error.message)
      console.error('Error name:', error.name)
      console.error('Error stack:', error.stack)
      if (error.details) console.error('Error details:', error.details)
      if (error.hint) console.error('Error hint:', error.hint)
      if (error.code) console.error('Error code:', error.code)
      console.error('Full error object:', JSON.stringify(error, null, 2))
      return []
    }
  }

  /**
   * Apply AI scoring algorithm to shops
   */
  static async applyAIShopScoring(shops, context = {}) {
    const { userLocation, userPreferences, userId } = context

    return shops.map(shop => {
      let aiScore = 0
      const scoringDetails = {}

      // Base score from shop metrics (40% weight)
      const ratingScore = (shop.average_rating || 0) * 10 // 0-50 points
      const reviewScore = Math.min(shop.total_reviews || 0, 100) / 2 // 0-50 points
      const verifiedBonus = shop.verified ? 20 : 0
      
      const baseScore = (ratingScore + reviewScore + verifiedBonus) * 0.4
      aiScore += baseScore
      scoringDetails.baseScore = baseScore

      // Location proximity score (20% weight) - temporarily disabled since addresses aren't joined
      // Re-enable when addresses relationship is fixed
      const locationScore = 25 // Default moderate score when location data unavailable
      const weightedLocationScore = locationScore * 0.2
      aiScore += weightedLocationScore
      scoringDetails.locationScore = weightedLocationScore

      // Category preference match (20% weight)
      if (userPreferences.categoryPreferences && shop.shop_categories) {
        const categoryScore = this.calculateCategoryMatchScore(
          userPreferences.categoryPreferences,
          shop.shop_categories
        )
        const weightedCategoryScore = categoryScore * 0.2
        aiScore += weightedCategoryScore
        scoringDetails.categoryScore = weightedCategoryScore
      }

      // Shop activity and freshness (10% weight)
      const activityScore = this.calculateActivityScore(shop)
      const weightedActivityScore = activityScore * 0.1
      aiScore += weightedActivityScore
      scoringDetails.activityScore = weightedActivityScore

      // User interaction history (10% weight)
      // This would be based on user's past interactions with this shop
      const interactionScore = 50 // Placeholder - would be calculated from user history
      const weightedInteractionScore = interactionScore * 0.1
      aiScore += weightedInteractionScore
      scoringDetails.interactionScore = weightedInteractionScore

      return {
        ...shop,
        aiScore: Math.round(aiScore),
        scoringDetails
      }
    })
  }

  /**
   * Calculate location-based scoring
   */
  static calculateLocationScore(userLocation, shopLocation) {
    if (!userLocation || !shopLocation) return 0

    let score = 0
    
    // Same city: high score
    if (userLocation.city && shopLocation.city && 
        userLocation.city.toLowerCase() === shopLocation.city.toLowerCase()) {
      score = 100
    }
    // Same state: medium score
    else if (userLocation.state && shopLocation.state && 
             userLocation.state.toLowerCase() === shopLocation.state.toLowerCase()) {
      score = 60
    }
    // Same country: low score
    else if (userLocation.country && shopLocation.country && 
             userLocation.country.toLowerCase() === shopLocation.country.toLowerCase()) {
      score = 30
    }

    return score
  }

  /**
   * Calculate category preference match score
   */
  static calculateCategoryMatchScore(userCategoryPreferences, shopCategories) {
    if (!userCategoryPreferences.length || !shopCategories.length) return 0

    let matchScore = 0
    const userCategories = userCategoryPreferences.map(p => p.category.toLowerCase())
    
    shopCategories.forEach(shopCategory => {
      if (userCategories.includes(shopCategory.toLowerCase())) {
        matchScore += 30 // Bonus for each matching category
      }
    })

    return Math.min(matchScore, 100) // Cap at 100
  }

  /**
   * Calculate shop activity score based on recent activity
   */
  static calculateActivityScore(shop) {
    let score = 50 // Base score

    // Recent updates boost score
    if (shop.updated_at) {
      const daysSinceUpdate = (Date.now() - new Date(shop.updated_at)) / (1000 * 60 * 60 * 24)
      if (daysSinceUpdate < 7) score += 20
      else if (daysSinceUpdate < 30) score += 10
    }

    // Active listings boost score
    if (shop.stats?.activeListings > 10) score += 20
    else if (shop.stats?.activeListings > 5) score += 10

    return Math.min(score, 100)
  }


  /**
   * Get shop owner information
   */
  static async getShopOwnerInfo(userId) {
    try {
      if (!userId) return null

      const { data: profile, error } = await supabase
        .from('profiles')
        .select(`
          id,
          full_name,
          username,
          avatar_url,
          bio,
          is_verified,
          account_status
        `)
        .eq('id', userId)
        .single()

      if (error) {
        return null
      }

      return profile

    } catch (error) {
      return null
    }
  }

  /**
   * Get shop statistics
   */
  static async getShopStats(shopId) {
    try {
      const [listingsResult, ordersResult] = await Promise.all([
        // Active listings count
        supabase
          .from('listings')
          .select('id', { count: 'exact' })
          .eq('shop_id', shopId)
          .eq('is_active', true)
          .eq('listing_status', 'active'),
        
        // Recent orders count  
        supabase
          .from('order_items')
          .select('id', { count: 'exact' })
          .eq('vendor_id', shopId)
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      ])

      return {
        activeListings: listingsResult.count || 0,
        recentOrders: ordersResult.count || 0,
        totalOrders: ordersResult.count || 0 // Simplified for now
      }

    } catch (error) {
      return {
        activeListings: 0,
        recentOrders: 0,
        totalOrders: 0
      }
    }
  }

  /**
   * Get sample products from shop
   */
  static async getShopSampleProducts(shopId, limit = 3) {
    try {
      const { data: products, error } = await supabase
        .from('listings')
        .select(`
          id, title, price, slug, listing_type,
          listing_images(image_url, is_primary)
        `)
        .eq('shop_id', shopId)
        .eq('is_active', true)
        .eq('listing_status', 'active')
        .not('price', 'is', null)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit)

      return products || []

    } catch (error) {
      return []
    }
  }

  /**
   * Fallback method when AI ranking fails
   */
  static async getFallbackFeaturedShops(options = {}) {
    const { limit = 6, includeStats = true, includeSampleProducts = true } = options

    try {
      const { data: shops, error } = await supabase
        .from('shops')
        .select(`
          id, user_id, shop_name, shop_description, logo_url, website_url,
          shop_categories, shop_currency, is_active, verified,
          average_rating, total_reviews, created_at
        `)
        .eq('is_active', true)
        .order('verified', { ascending: false })
        .order('average_rating', { ascending: false })
        .order('total_reviews', { ascending: false })
        .limit(limit)

      if (error) throw error

      // Enhance with stats and sample products
      const enhancedShops = await Promise.all(
        (shops || []).map(async (shop) => {
          const enhancedShop = { ...shop }

          // Add shop owner information
          enhancedShop.profiles = await this.getShopOwnerInfo(shop.user_id)

          if (includeStats) {
            enhancedShop.stats = await this.getShopStats(shop.id)
          }

          if (includeSampleProducts) {
            enhancedShop.sampleProducts = await this.getShopSampleProducts(shop.id)
          }

          return enhancedShop
        })
      )

      return {
        success: true,
        data: enhancedShops,
        aiRanked: false,
        fallback: true
      }

    } catch (error) {
      console.error('Fallback featured shops error:')
      console.error('Error message:', error.message)
      console.error('Error name:', error.name)
      console.error('Error stack:', error.stack)
      if (error.details) console.error('Error details:', error.details)
      if (error.hint) console.error('Error hint:', error.hint)
      if (error.code) console.error('Error code:', error.code)
      console.error('Full error object:', JSON.stringify(error, null, 2))
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Track shop interaction for AI learning
   */
  static async trackShopInteraction(shopId, userId, interactionType) {
    try {
      // This would store interaction data for AI learning
      // For now, just log it
      console.log('Shop interaction tracked:', {
        shopId,
        userId,
        interactionType,
        timestamp: new Date().toISOString()
      })

      // In a production system, you'd store this in an interactions table
      // for the AI to learn from user behavior

    } catch (error) {
      console.error('Error tracking shop interaction:', error)
    }
  }
}

export default AIShopRankingService

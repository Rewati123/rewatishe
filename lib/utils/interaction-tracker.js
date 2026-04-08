/**
 * Interaction Tracker - Track user interactions for AI ranking
 */

import { supabase } from '@/lib/supabase'

export class InteractionTracker {
  static sessionId = null

  /**
   * Initialize session tracking
   */
  static initSession() {
    if (typeof window === 'undefined') return

    if (!this.sessionId) {
      this.sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
  }

  /**
   * Track product view
   */
  static async trackView(listingId, userId = null, context = {}) {
    return this.trackInteraction('view', listingId, userId, context)
  }

  /**
   * Track product click
   */
  static async trackClick(listingId, userId = null, context = {}) {
    return this.trackInteraction('click', listingId, userId, context)
  }

  /**
   * Track add to cart
   */
  static async trackAddToCart(listingId, userId = null, context = {}) {
    return this.trackInteraction('add_to_cart', listingId, userId, context)
  }

  /**
   * Track purchase
   */
  static async trackPurchase(listingId, userId = null, context = {}) {
    return this.trackInteraction('purchase', listingId, userId, context)
  }

  /**
   * Track wishlist addition
   */
  static async trackWishlist(listingId, userId = null, context = {}) {
    return this.trackInteraction('wishlist', listingId, userId, context)
  }

  /**
   * Track product share
   */
  static async trackShare(listingId, userId = null, context = {}) {
    return this.trackInteraction('share', listingId, userId, context)
  }

  /**
   * Generic interaction tracking
   */
  static async trackInteraction(type, listingId, userId = null, context = {}) {
    // Skip tracking if AI tables don't exist yet
    if (!process.env.NEXT_PUBLIC_ENABLE_AI_TRACKING) {
      return false
    }
    
    try {
      this.initSession()

      const interactionData = {
        listing_id: listingId,
        user_id: userId,
        interaction_type: type,
        session_id: this.sessionId,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        referrer: typeof document !== 'undefined' ? document.referrer : null,
        user_location: await this.getUserLocation(),
        interaction_data: {
          timestamp: new Date().toISOString(),
          page_url: typeof window !== 'undefined' ? window.location.href : null,
          ...context
        }
      }

      // Track in database (silently fail if tables don't exist)
      try {
        const { error } = await supabase
          .from('user_interactions')
          .insert(interactionData)

        if (error) {
          // Silently fail - tables may not exist yet
          return false
        }
      } catch (err) {
        // Silently fail - tables may not exist yet
        return false
      }

      // Update product analytics (silently fail if tables don't exist)
      try {
        await this.updateProductAnalytics(listingId, type)
      } catch (err) {
        // Silently fail - tables may not exist yet
      }

      return true
    } catch (error) {
      console.error('Interaction tracking failed:', error)
      return false
    }
  }

  /**
   * Get user location (cached for session)
   */
  static async getUserLocation() {
    if (this.cachedLocation) {
      return this.cachedLocation
    }

    // Skip geolocation to avoid timeout errors
    return {}
  }

  /**
   * Update product analytics
   */
  static async updateProductAnalytics(listingId, interactionType) {
    try {
      const updates = {}

      switch (interactionType) {
        case 'view':
          updates.total_views = 'total_views + 1'
          updates.last_viewed_at = new Date().toISOString()
          break
        case 'click':
          updates.total_clicks = 'total_clicks + 1'
          break
        case 'add_to_cart':
          updates.cart_additions = 'cart_additions + 1'
          break
        case 'purchase':
          updates.purchases = 'purchases + 1'
          updates.last_purchased_at = new Date().toISOString()
          break
      }

      if (Object.keys(updates).length === 0) return

      // Use RPC function to update analytics
      await supabase.rpc('update_product_analytics', {
        p_listing_id: listingId,
        p_updates: updates
      })

    } catch (error) {
      console.error('Analytics update error:', error)
    }
  }

  /**
   * Batch track multiple interactions
   */
  static async trackBatch(interactions) {
    try {
      this.initSession()

      const interactionData = interactions.map(interaction => ({
        listing_id: interaction.listingId,
        user_id: interaction.userId,
        interaction_type: interaction.type,
        session_id: this.sessionId,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        referrer: typeof document !== 'undefined' ? document.referrer : null,
        user_location: this.cachedLocation || {},
        interaction_data: {
          timestamp: new Date().toISOString(),
          page_url: typeof window !== 'undefined' ? window.location.href : null,
          ...interaction.context
        }
      }))

      const { error } = await supabase
        .from('user_interactions')
        .insert(interactionData)

      if (error) {
        console.error('Batch interaction tracking error:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Batch interaction tracking failed:', error)
      return false
    }
  }

  /**
   * Get user interaction history
   */
  static async getUserInteractions(userId, limit = 50) {
    try {
      const { data, error } = await supabase
        .from('user_interactions')
        .select(`
          id, listing_id, interaction_type, created_at,
          listings (
            id, title, category, price
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error

      return {
        success: true,
        data: data || []
      }
    } catch (error) {
      console.error('Error fetching user interactions:', error)
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Get product interaction stats
   */
  static async getProductStats(listingId) {
    try {
      const { data, error } = await supabase
        .from('product_analytics')
        .select('*')
        .eq('listing_id', listingId)
        .single()

      if (error && error.code !== 'PGRST116') throw error

      return {
        success: true,
        data: data || {
          total_views: 0,
          total_clicks: 0,
          cart_additions: 0,
          purchases: 0,
          average_rating: 0,
          total_ratings: 0
        }
      }
    } catch (error) {
      console.error('Error fetching product stats:', error)
      return {
        success: false,
        error: error.message,
        data: null
      }
    }
  }
}

export default InteractionTracker
/**
 * Data Preloading and Prefetching Service
 * Implements intelligent data prefetching for faster user experience
 */

import { OptimizedDataService } from './optimized-data-service'
import performanceCache from '../utils/performance-cache'

class DataPreloadingService {
  constructor() {
    this.preloadQueue = new Set()
    this.isPreloading = false
    this.preloadPriority = {
      HIGH: 1,
      MEDIUM: 2,
      LOW: 3
    }
    
    // Initialize preloading on app start
    this.initializePreloading()
  }

  /**
   * Initialize critical data preloading
   */
  async initializePreloading() {
    if (typeof window === 'undefined') return

    // Wait for initial page load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.preloadCriticalData()
      })
    } else {
      this.preloadCriticalData()
    }
  }

  /**
   * Preload critical data that's likely to be needed
   */
  async preloadCriticalData() {
    console.log('🚀 Starting critical data preloading...')
    
    const preloadTasks = [
      // High priority - immediately visible data
      { 
        id: 'categories-main',
        fn: () => optimizedDataService.getCategories(0),
        priority: this.preloadPriority.HIGH
      },
      { 
        id: 'featured-products',
        fn: () => optimizedDataService.getListings({ limit: 20, featured: true }),
        priority: this.preloadPriority.HIGH
      },
      { 
        id: 'best-sellers',
        fn: () => optimizedDataService.getListings({ 
          limit: 20, 
          sortBy: 'average_rating', 
          sortOrder: 'desc' 
        }),
        priority: this.preloadPriority.HIGH
      },
      
      // Medium priority - likely to be accessed soon
      { 
        id: 'recent-products',
        fn: () => optimizedDataService.getListings({ limit: 20, page: 0 }),
        priority: this.preloadPriority.MEDIUM
      },
      { 
        id: 'services',
        fn: () => optimizedDataService.getListings({ limit: 20, type: 'service' }),
        priority: this.preloadPriority.MEDIUM
      },
      
      // Low priority - background preloading
      { 
        id: 'categories-subcategories',
        fn: () => optimizedDataService.getCategories(1),
        priority: this.preloadPriority.LOW
      }
    ]

    // Execute high priority first
    await this.executePreloadTasks(
      preloadTasks.filter(task => task.priority === this.preloadPriority.HIGH)
    )
    
    // Then medium priority with delay
    setTimeout(() => {
      this.executePreloadTasks(
        preloadTasks.filter(task => task.priority === this.preloadPriority.MEDIUM)
      )
    }, 1000)
    
    // Finally low priority with more delay
    setTimeout(() => {
      this.executePreloadTasks(
        preloadTasks.filter(task => task.priority === this.preloadPriority.LOW)
      )
    }, 3000)
  }

  /**
   * Execute preload tasks with error handling
   */
  async executePreloadTasks(tasks) {
    const results = await Promise.allSettled(
      tasks.map(async (task) => {
        try {
          console.log(`🔄 Preloading: ${task.id}`)
          const result = await task.fn()
          console.log(`✅ Preloaded: ${task.id}`)
          return { taskId: task.id, result, success: true }
        } catch (error) {
          console.warn(`⚠️ Preload failed: ${task.id}`, error)
          return { taskId: task.id, error, success: false }
        }
      })
    )

    const successful = results.filter(r => r.status === 'fulfilled' && r.value.success)
    const failed = results.filter(r => r.status === 'rejected' || !r.value.success)
    
    console.log(`📊 Preload batch complete: ${successful.length} successful, ${failed.length} failed`)
  }

  /**
   * Prefetch data based on user interaction
   */
  async prefetchOnHover(element, prefetchFn) {
    if (this.preloadQueue.has(element)) return

    this.preloadQueue.add(element)
    
    const handleMouseEnter = async () => {
      try {
        await prefetchFn()
      } catch (error) {
        console.warn('Prefetch failed:', error)
      }
    }

    element.addEventListener('mouseenter', handleMouseEnter, { once: true })
    
    // Cleanup after 30 seconds
    setTimeout(() => {
      element.removeEventListener('mouseenter', handleMouseEnter)
      this.preloadQueue.delete(element)
    }, 30000)
  }

  /**
   * Prefetch product details on product card hover
   */
  prefetchProductDetails(productId, productElement) {
    this.prefetchOnHover(productElement, async () => {
      console.log(`🔄 Prefetching product details: ${productId}`)
      await optimizedDataService.getListing(productId)
    })
  }

  /**
   * Prefetch shop data on shop link hover
   */
  prefetchShopData(shopId, shopElement) {
    this.prefetchOnHover(shopElement, async () => {
      console.log(`🔄 Prefetching shop data: ${shopId}`)
      await optimizedDataService.getShop(shopId)
    })
  }

  /**
   * Prefetch user profile on profile link hover
   */
  prefetchUserProfile(userId, profileElement) {
    this.prefetchOnHover(profileElement, async () => {
      console.log(`🔄 Prefetching user profile: ${userId}`)
      await optimizedDataService.getUserProfile(userId)
    })
  }

  /**
   * Prefetch next page of infinite scroll
   */
  async prefetchNextPage(currentPage, filters, activeVariant) {
    const nextPage = currentPage + 1
    const cacheKey = performanceCache.generateKey(CacheConfig.LISTINGS.prefix, {
      page: nextPage,
      type: activeVariant,
      ...filters
    })
    
    // Only prefetch if not already cached or loading
    if (performanceCache.get(cacheKey) === null) {
      console.log(`🔄 Prefetching next page: ${nextPage}`)
      try {
        await optimizedDataService.getListings({
          page: nextPage,
          type: activeVariant === 'services' ? 'service' : 'product',
          ...filters
        })
      } catch (error) {
        console.warn('Next page prefetch failed:', error)
      }
    }
  }

  /**
   * Prefetch related products
   */
  async prefetchRelatedProducts(categoryId, excludeId) {
    try {
      console.log(`🔄 Prefetching related products for category: ${categoryId}`)
      await optimizedDataService.getListings({
        category: categoryId,
        limit: 12
      })
    } catch (error) {
      console.warn('Related products prefetch failed:', error)
    }
  }

  /**
   * Prefetch category products when hovering over category
   */
  prefetchCategoryProducts(categoryId, categoryElement) {
    this.prefetchOnHover(categoryElement, async () => {
      console.log(`🔄 Prefetching category products: ${categoryId}`)
      await optimizedDataService.getListings({
        category: categoryId,
        limit: 20
      })
    })
  }

  /**
   * Intelligent prefetching based on user behavior
   */
  setupIntelligentPrefetching() {
    if (typeof window === 'undefined') return

    // Prefetch on scroll near bottom (for infinite scroll)
    let scrollTimeout
    window.addEventListener('scroll', () => {
      clearTimeout(scrollTimeout)
      scrollTimeout = setTimeout(() => {
        const scrollPosition = window.scrollY + window.innerHeight
        const documentHeight = document.documentElement.scrollHeight
        const remainingScroll = documentHeight - scrollPosition
        
        // If user is 80% down the page, prefetch next content
        if (remainingScroll < documentHeight * 0.2) {
          this.triggerInfiniteScrollPrefetch()
        }
      }, 100)
    })

    // Prefetch on mouse movement (indicates user is active)
    let mouseMoveTimeout
    document.addEventListener('mousemove', () => {
      clearTimeout(mouseMoveTimeout)
      mouseMoveTimeout = setTimeout(() => {
        this.prefetchLikelyNextActions()
      }, 2000)
    })
  }

  /**
   * Prefetch content for infinite scroll
   */
  triggerInfiniteScrollPrefetch() {
    // This would be called by infinite scroll components
    const event = new CustomEvent('prefetch-next-page')
    window.dispatchEvent(event)
  }

  /**
   * Prefetch likely next user actions
   */
  async prefetchLikelyNextActions() {
    const currentPath = window.location.pathname
    
    if (currentPath === '/') {
      // On home page, prefetch commerce page
      await this.prefetchCommercePage()
    } else if (currentPath === '/commerce') {
      // On commerce page, prefetch popular products
      await this.prefetchPopularProducts()
    }
  }

  /**
   * Prefetch commerce page data
   */
  async prefetchCommercePage() {
    try {
      await Promise.all([
        optimizedDataService.getListings({ limit: 20 }),
        optimizedDataService.getCategories(0)
      ])
    } catch (error) {
      console.warn('Commerce page prefetch failed:', error)
    }
  }

  /**
   * Prefetch popular products
   */
  async prefetchPopularProducts() {
    try {
      await optimizedDataService.getListings({
        limit: 20,
        sortBy: 'total_reviews',
        sortOrder: 'desc'
      })
    } catch (error) {
      console.warn('Popular products prefetch failed:', error)
    }
  }

  /**
   * Get preloading statistics
   */
  getStats() {
    return {
      queueSize: this.preloadQueue.size,
      isPreloading: this.isPreloading,
      cacheStats: performanceCache.getStats()
    }
  }

  /**
   * Clear preloading queue
   */
  clearQueue() {
    this.preloadQueue.clear()
  }
}

// Create singleton instance
const dataPreloadingService = new DataPreloadingService()

// Export utility functions
export const prefetchProductDetails = (productId, element) => 
  dataPreloadingService.prefetchProductDetails(productId, element)

export const prefetchShopData = (shopId, element) => 
  dataPreloadingService.prefetchShopData(shopId, element)

export const prefetchUserProfile = (userId, element) => 
  dataPreloadingService.prefetchUserProfile(userId, element)

export const prefetchNextPage = (currentPage, filters, activeVariant) => 
  dataPreloadingService.prefetchNextPage(currentPage, filters, activeVariant)

export const prefetchCategoryProducts = (categoryId, element) => 
  dataPreloadingService.prefetchCategoryProducts(categoryId, element)

export default dataPreloadingService
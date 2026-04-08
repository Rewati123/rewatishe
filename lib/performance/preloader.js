/**
 * Intelligent Preloader for Instant Navigation
 * Preloads critical resources and predicts user navigation
 */

import { batchAPIClient } from './batch-api-client';
import { cacheManager } from './cache-manager';

class IntelligentPreloader {
  constructor() {
    this.preloadQueue = new Set();
    this.isPreloading = false;
    this.navigationHistory = [];
    this.preloadStrategies = new Map();
    this.criticalResources = new Set();
  }

  /**
   * Initialize preloader with critical resources
   */
  init() {
    if (typeof window === 'undefined') return;

    // Preload critical resources immediately
    this.preloadCritical();

    // Set up intelligent preloading based on user behavior
    this.setupBehaviorTracking();

    // Preload on network idle
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => this.preloadSecondary());
    } else {
      setTimeout(() => this.preloadSecondary(), 1000);
    }
  }

  /**
   * Preload critical resources for instant loading
   */
  async preloadCritical() {
    const critical = [
      // Essential data
      { name: 'categories', fn: () => batchAPIClient.getCategories() },
      { name: 'slides', fn: () => batchAPIClient.getSlides() },
      { name: 'featured_shops', fn: () => batchAPIClient.getFeaturedShops(12) },

      // Critical images
      { name: 'critical_images', fn: () => this.preloadCriticalImages() },
    ];

    const results = await Promise.allSettled(critical.map(task => {
      return task.fn().catch(error => {
        console.warn(`[Preloader] Failed to load ${task.name}:`, error?.message);
        return null; // Return null on failure instead of throwing
      });
    }));

    // Log preload results
    const failed = results.filter(r => r.status === 'rejected').length;
    if (failed > 0) {
      console.warn(`[Preloader] ${failed}/${critical.length} critical resources failed to load`);
    } else {
      console.log('[Preloader] All critical resources preloaded successfully');
    }
  }

  /**
   * Preload secondary resources
   */
  async preloadSecondary() {
    if (this.isPreloading) return;
    this.isPreloading = true;

    try {
      const secondary = [
        { name: 'featured_listings', fn: () => batchAPIClient.getListings({ is_featured: true, limit: 20 }) },
        { name: 'popular_categories', fn: () => this.preloadPopularCategories() },
        { name: 'common_searches', fn: () => this.preloadCommonSearches() },
      ];

      const results = await Promise.allSettled(secondary.map(task => {
        return task.fn().catch(error => {
          console.warn(`[Preloader] Failed to load ${task.name}:`, error?.message);
          return null;
        });
      }));

      const failed = results.filter(r => r.status === 'rejected').length;
      if (failed > 0) {
        console.warn(`[Preloader] ${failed}/${secondary.length} secondary resources failed to load`);
      }
    } catch (error) {
      console.warn('[Preloader] Secondary preload error:', error?.message);
    } finally {
      this.isPreloading = false;
    }
  }

  /**
   * Preload critical images
   */
  async preloadCriticalImages() {
    const imageUrls = [
      '/banner1.jfif',
      '/banner2.jfif', 
      '/banner3.jfif',
      '/placeholder.svg'
    ];

    const preloadPromises = imageUrls.map(url => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = resolve;
        img.onerror = resolve;
        img.src = url;
      });
    });

    await Promise.allSettled(preloadPromises);
  }

  /**
   * Preload popular categories
   */
  async preloadPopularCategories() {
    const popularCategories = [
      { category_id: '1', category: 'Fashion' },
      { category_id: '2', category: 'Electronics' },
      { category_id: '3', category: 'Home & Garden' },
      { category_id: '4', category: 'Beauty' },
      { category_id: '5', category: 'Books' }
    ];

    await batchAPIClient.getCategoryListings(popularCategories, 8);
  }

  /**
   * Preload common search results
   */
  async preloadCommonSearches() {
    const commonSearches = [
      'dress', 'phone', 'laptop', 'shoes', 'makeup',
      'jewelry', 'bags', 'watch', 'furniture', 'books'
    ];

    const promises = commonSearches.slice(0, 3).map(term =>
      batchAPIClient.search(term, { limit: 10 })
    );

    await Promise.allSettled(promises);
  }

  /**
   * Setup behavior tracking for predictive preloading
   */
  setupBehaviorTracking() {
    if (typeof window === 'undefined') return;

    // Track mouse movement for link prediction
    let hoverTimeout;
    document.addEventListener('mouseover', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;

      clearTimeout(hoverTimeout);
      hoverTimeout = setTimeout(() => {
        this.predictivePreload(link.href);
      }, 100);
    });

    // Track page visibility for preloading
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.refreshCriticalData();
      }
    });

    // Track scroll for content preloading
    let scrollTimeout;
    window.addEventListener('scroll', () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        this.preloadViewportContent();
      }, 200);
    }, { passive: true });
  }

  /**
   * Predictive preloading based on navigation patterns
   */
  async predictivePreload(href) {
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    try {
      const url = new URL(href, window.location.origin);
      const path = url.pathname;

      // Preload based on route patterns
      if (path.startsWith('/category/')) {
        const categorySlug = path.split('/')[2];
        // Preload category data
        this.preloadCategoryPage(categorySlug);
      } else if (path.startsWith('/product/')) {
        const productId = path.split('/')[2];
        // Preload product data
        this.preloadProductPage(productId);
      } else if (path.startsWith('/shop/')) {
        const shopSlug = path.split('/')[2];
        // Preload shop data
        this.preloadShopPage(shopSlug);
      }
    } catch (error) {
      // Ignore invalid URLs
    }
  }

  /**
   * Preload category page data
   */
  async preloadCategoryPage(categorySlug) {
    // This would be implemented based on your routing structure
    console.log('Preloading category:', categorySlug);
  }

  /**
   * Preload product page data
   */
  async preloadProductPage(productId) {
    // This would be implemented based on your routing structure
    console.log('Preloading product:', productId);
  }

  /**
   * Preload shop page data
   */
  async preloadShopPage(shopSlug) {
    // This would be implemented based on your routing structure
    console.log('Preloading shop:', shopSlug);
  }

  /**
   * Preload content visible in viewport
   */
  async preloadViewportContent() {
    // Check for images and components that need preloading
    const images = document.querySelectorAll('img[data-src]');
    images.forEach(img => {
      if (this.isInViewport(img)) {
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
      }
    });
  }

  /**
   * Check if element is in viewport
   */
  isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }

  /**
   * Refresh critical data periodically
   */
  async refreshCriticalData() {
    try {
      // Invalidate old cache and reload critical data
      const criticalKeys = ['categories:all', 'slides:home', 'shops:featured'];
      criticalKeys.forEach(key => cacheManager.delete(key));

      await this.preloadCritical();
    } catch (error) {
      console.warn('[Preloader] Failed to refresh critical data:', error?.message);
      // Don't throw - app should continue working even if refresh fails
    }
  }

  /**
   * Add resource to preload queue
   */
  addToQueue(resource) {
    this.preloadQueue.add(resource);
  }

  /**
   * Clear preload queue
   */
  clearQueue() {
    this.preloadQueue.clear();
  }

  /**
   * Get preloader stats
   */
  getStats() {
    return {
      queueSize: this.preloadQueue.size,
      isPreloading: this.isPreloading,
      cacheStats: cacheManager.getStats(),
      navigationHistory: this.navigationHistory.length
    };
  }
}

// Create global preloader instance
export const intelligentPreloader = new IntelligentPreloader();

// Global error handler for unhandled promise rejections
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    // Log unhandled promise rejections related to fetch
    if (event.reason?.message?.includes('Failed to fetch') ||
        event.reason?.message?.includes('fetch')) {
      console.warn('[Global Error Handler] Unhandled fetch error:', event.reason);
      // Prevent the error from crashing the app
      event.preventDefault();
    }
  });
}

// Auto-initialize on client
if (typeof window !== 'undefined') {
  // Initialize after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        try {
          intelligentPreloader.init();
        } catch (error) {
          console.warn('[Preloader] Initialization error:', error?.message);
          // Don't throw - app should still work
        }
      }, 100);
    });
  } else {
    setTimeout(() => {
      try {
        intelligentPreloader.init();
      } catch (error) {
        console.warn('[Preloader] Initialization error:', error?.message);
        // Don't throw - app should still work
      }
    }, 100);
  }
}

export default intelligentPreloader;

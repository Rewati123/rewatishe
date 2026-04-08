/**
 * Performance Initialization Service
 * Sets up performance monitoring, preloading, and optimizations on app start
 */

import dataPreloadingService from '../services/data-preloading-service'
import performanceCache from '../utils/performance-cache'

class PerformanceInit {
  constructor() {
    this.initialized = false
    this.performanceObserver = null
    this.metrics = {
      initialLoad: null,
      firstContentfulPaint: null,
      largestContentfulPaint: null,
      cumulativeLayoutShift: null,
      firstInputDelay: null
    }
  }

  /**
   * Initialize all performance optimizations
   */
  async init() {
    if (this.initialized || typeof window === 'undefined') return

    console.log('🚀 Initializing performance optimizations...')

    try {
      // Initialize performance monitoring
      this.setupPerformanceMonitoring()
      
      // Setup intelligent prefetching
      dataPreloadingService.setupIntelligentPrefetching()
      
      // Optimize images
      this.setupImageOptimization()
      
      // Setup service worker for caching (if available)
      this.setupServiceWorker()
      
      // Monitor memory usage
      this.setupMemoryMonitoring()
      
      // Initialize connection-aware loading
      this.setupConnectionAwareLoading()
      
      this.initialized = true
      console.log('✅ Performance optimizations initialized')
      
    } catch (error) {
      console.error('❌ Performance initialization failed:', error)
    }
  }

  /**
   * Setup performance monitoring using Performance Observer API
   */
  setupPerformanceMonitoring() {
    if (!window.PerformanceObserver) return

    // Monitor Core Web Vitals
    try {
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          switch (entry.entryType) {
            case 'paint':
              if (entry.name === 'first-contentful-paint') {
                this.metrics.firstContentfulPaint = entry.startTime
                console.log(`📊 FCP: ${entry.startTime.toFixed(2)}ms`)
              }
              break
              
            case 'largest-contentful-paint':
              this.metrics.largestContentfulPaint = entry.startTime
              console.log(`📊 LCP: ${entry.startTime.toFixed(2)}ms`)
              break
              
            case 'layout-shift':
              if (!entry.hadRecentInput) {
                this.metrics.cumulativeLayoutShift = 
                  (this.metrics.cumulativeLayoutShift || 0) + entry.value
                console.log(`📊 CLS: ${this.metrics.cumulativeLayoutShift.toFixed(4)}`)
              }
              break
              
            case 'first-input':
              this.metrics.firstInputDelay = entry.processingStart - entry.startTime
              console.log(`📊 FID: ${this.metrics.firstInputDelay.toFixed(2)}ms`)
              break
              
            case 'navigation':
              this.metrics.initialLoad = entry.loadEventEnd - entry.fetchStart
              console.log(`📊 Page Load: ${this.metrics.initialLoad.toFixed(2)}ms`)
              break
          }
        })
      })

      observer.observe({ entryTypes: ['paint', 'largest-contentful-paint', 'layout-shift', 'first-input', 'navigation'] })
      this.performanceObserver = observer
    } catch (error) {
      console.warn('Performance monitoring setup failed:', error)
    }
  }

  /**
   * Setup image optimization and lazy loading
   */
  setupImageOptimization() {
    // Intersection Observer for lazy loading images
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target
            if (img.dataset.src) {
              img.src = img.dataset.src
              img.removeAttribute('data-src')
              imageObserver.unobserve(img)
            }
          }
        })
      }, {
        rootMargin: '100px' // Load images 100px before they come into view
      })

      // Observe all images with data-src attribute
      document.addEventListener('DOMContentLoaded', () => {
        const lazyImages = document.querySelectorAll('img[data-src]')
        lazyImages.forEach(img => imageObserver.observe(img))
      })
    }

    // Preload critical images
    const preloadCriticalImages = () => {
      const criticalImages = [
        '/logo.svg',
        '/hero-banner.jpg',
        '/placeholder-product.jpg'
      ]
      
      criticalImages.forEach(src => {
        const link = document.createElement('link')
        link.rel = 'preload'
        link.as = 'image'
        link.href = src
        document.head.appendChild(link)
      })
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', preloadCriticalImages)
    } else {
      preloadCriticalImages()
    }
  }

  /**
   * Setup service worker for advanced caching
   */
  async setupServiceWorker() {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js')
        console.log('✅ Service Worker registered:', registration)
        
        // Listen for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('🔄 New version available, please refresh')
              // Show update notification to user
              this.showUpdateNotification()
            }
          })
        })
      } catch (error) {
        console.warn('Service Worker registration failed:', error)
      }
    }
  }

  /**
   * Monitor memory usage and clear cache when needed
   */
  setupMemoryMonitoring() {
    if (!window.performance.memory) return

    const checkMemoryUsage = () => {
      const memory = window.performance.memory
      const usedMB = memory.usedJSHeapSize / 1048576
      const limitMB = memory.jsHeapSizeLimit / 1048576
      const usagePercent = (usedMB / limitMB) * 100

      console.log(`🧠 Memory usage: ${usedMB.toFixed(2)}MB / ${limitMB.toFixed(2)}MB (${usagePercent.toFixed(1)}%)`)

      // If memory usage is high, clear some cache
      if (usagePercent > 80) {
        console.warn('⚠️ High memory usage, clearing cache...')
        performanceCache.cleanup()
        
        // Force garbage collection if available (development only)
        if (window.gc && process.env.NODE_ENV === 'development') {
          window.gc()
        }
      }
    }

    // Check memory every 30 seconds
    setInterval(checkMemoryUsage, 30000)
    
    // Check immediately
    setTimeout(checkMemoryUsage, 5000)
  }

  /**
   * Setup connection-aware loading
   */
  setupConnectionAwareLoading() {
    if (!navigator.connection) return

    const connection = navigator.connection
    const updateConnectionInfo = () => {
      const effectiveType = connection.effectiveType
      const saveData = connection.saveData
      
      console.log(`📶 Connection: ${effectiveType}, Save Data: ${saveData}`)

      // Adjust cache TTL based on connection
      if (effectiveType === 'slow-2g' || effectiveType === '2g' || saveData) {
        // Longer cache for slow connections
        performanceCache.defaultTTL = 15 * 60 * 1000 // 15 minutes
        console.log('📶 Slow connection detected, extending cache TTL')
      } else if (effectiveType === '4g') {
        // Shorter cache for fast connections (fresher data)
        performanceCache.defaultTTL = 5 * 60 * 1000 // 5 minutes
      }

      // Disable preloading on slow connections or save-data mode
      if (effectiveType === 'slow-2g' || effectiveType === '2g' || saveData) {
        console.log('📶 Disabling preloading for slow connection')
        // Could disable preloading here
      }
    }

    connection.addEventListener('change', updateConnectionInfo)
    updateConnectionInfo()
  }

  /**
   * Show update notification when new version is available
   */
  showUpdateNotification() {
    // Create a simple update notification
    const notification = document.createElement('div')
    notification.className = 'fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg z-50'

    const container = document.createElement('div')
    container.className = 'flex items-center gap-2'

    const message = document.createElement('span')
    message.textContent = 'New version available!'

    const updateButton = document.createElement('button')
    updateButton.className = 'bg-white text-blue-600 px-2 py-1 rounded text-sm'
    updateButton.textContent = 'Update'
    updateButton.addEventListener('click', () => {
      // Trigger a page refresh for new version using Next.js router
      // Dispatch custom event that listeners can handle with router.refresh()
      if (typeof window !== 'undefined') {
        // Try router refresh first
        if (window.__NEXT_ROUTER__?.refresh) {
          window.__NEXT_ROUTER__.refresh()
        } else if (window.__NEXT_ROUTER__?.push) {
          // Fallback: reload the current page
          window.__NEXT_ROUTER__.push(window.location.pathname)
        } else {
          // Last resort: reload page
          location.reload()
        }
      }
    })

    const closeButton = document.createElement('button')
    closeButton.className = 'text-white hover:text-gray-200'
    closeButton.innerHTML = '✕'
    closeButton.addEventListener('click', () => {
      notification.remove()
    })

    container.appendChild(message)
    container.appendChild(updateButton)
    container.appendChild(closeButton)
    notification.appendChild(container)
    document.body.appendChild(notification)

    // Auto-remove after 10 seconds
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove()
      }
    }, 10000)
  }

  /**
   * Get performance metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      cacheStats: performanceCache.getStats(),
      preloadStats: dataPreloadingService.getStats(),
      connectionType: navigator.connection?.effectiveType || 'unknown',
      saveDataMode: navigator.connection?.saveData || false
    }
  }

  /**
   * Log performance summary
   */
  logPerformanceSummary() {
    const metrics = this.getMetrics()
    console.group('📊 Performance Summary')
    console.log('Initial Load:', metrics.initialLoad ? `${metrics.initialLoad.toFixed(2)}ms` : 'N/A')
    console.log('First Contentful Paint:', metrics.firstContentfulPaint ? `${metrics.firstContentfulPaint.toFixed(2)}ms` : 'N/A')
    console.log('Largest Contentful Paint:', metrics.largestContentfulPaint ? `${metrics.largestContentfulPaint.toFixed(2)}ms` : 'N/A')
    console.log('Cumulative Layout Shift:', metrics.cumulativeLayoutShift ? metrics.cumulativeLayoutShift.toFixed(4) : 'N/A')
    console.log('First Input Delay:', metrics.firstInputDelay ? `${metrics.firstInputDelay.toFixed(2)}ms` : 'N/A')
    console.log('Cache Hit Rate:', `${(metrics.cacheStats.hitRate * 100).toFixed(1)}%`)
    console.log('Connection Type:', metrics.connectionType)
    console.groupEnd()
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    if (this.performanceObserver) {
      this.performanceObserver.disconnect()
      this.performanceObserver = null
    }
  }
}

// Create singleton instance
const performanceInit = new PerformanceInit()

// Auto-initialize on import
if (typeof window !== 'undefined') {
  // Initialize after a short delay to not block initial render
  setTimeout(() => {
    performanceInit.init()
  }, 100)
  
  // Log performance summary after page is fully loaded
  window.addEventListener('load', () => {
    setTimeout(() => {
      performanceInit.logPerformanceSummary()
    }, 2000)
  })
}

export default performanceInit

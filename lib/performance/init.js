/**
 * Performance Optimization Initializer
 * Initializes all performance optimizations for instant loading
 */

import { intelligentPreloader } from './preloader';
import { performanceMonitor } from './performance-monitor';
import { imageOptimizer } from './image-optimizer';
import { batchAPIClient } from './batch-api-client';
import { databaseOptimizer } from './database-optimizer';

class PerformanceManager {
  constructor() {
    this.initialized = false;
    this.components = {
      preloader: intelligentPreloader,
      monitor: performanceMonitor,
      imageOptimizer: imageOptimizer,
      apiClient: batchAPIClient,
      dbOptimizer: databaseOptimizer
    };
  }

  /**
   * Initialize all performance optimizations
   */
  async init() {
    if (this.initialized || typeof window === 'undefined') return;

    console.log('🚀 Initializing performance optimizations...');

    try {
      // Start performance monitoring
      this.components.monitor.init();

      // Initialize image optimization
      this.components.imageOptimizer.init();

      // Start intelligent preloading
      this.components.preloader.init();

      // Register service worker for caching
      await this.registerServiceWorker();

      // Preload essential data
      await this.components.apiClient.preloadEssentialData();

      // Set up performance observers
      this.setupPerformanceObservers();

      // Mark as initialized
      this.initialized = true;

      console.log('✅ Performance optimizations initialized');

    } catch (error) {
      console.error('❌ Failed to initialize performance optimizations:', error);
    }
  }

  /**
   * Register service worker for caching
   */
  async registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      console.log('Service Worker not supported');
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registered:', registration);

      // Listen for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            console.log('New service worker available');
            // Optionally notify user about update
          }
        });
      });

    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  }

  /**
   * Setup performance observers
   */
  setupPerformanceObservers() {
    // Monitor Core Web Vitals
    this.observeWebVitals();

    // Monitor resource loading
    this.observeResourceLoading();

    // Monitor navigation timing
    this.observeNavigationTiming();
  }

  /**
   * Observe Core Web Vitals
   */
  observeWebVitals() {
    if (!('PerformanceObserver' in window)) return;

    // LCP Observer
    try {
      new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.startTime > 2500) {
            console.warn('Poor LCP detected:', entry.startTime);
            this.optimizeLCP();
          }
        });
      }).observe({ entryTypes: ['largest-contentful-paint'] });
    } catch (e) {}

    // FID Observer
    try {
      new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          const fid = entry.processingStart - entry.startTime;
          if (fid > 100) {
            console.warn('Poor FID detected:', fid);
            this.optimizeFID();
          }
        });
      }).observe({ entryTypes: ['first-input'] });
    } catch (e) {}

    // CLS Observer
    try {
      let clsValue = 0;
      new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
            if (clsValue > 0.1) {
              console.warn('Poor CLS detected:', clsValue);
              this.optimizeCLS();
            }
          }
        });
      }).observe({ entryTypes: ['layout-shift'] });
    } catch (e) {}
  }

  /**
   * Observe resource loading
   */
  observeResourceLoading() {
    if (!('PerformanceObserver' in window)) return;

    try {
      new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          // Monitor slow resources
          if (entry.duration > 1000) {
            console.warn('Slow resource detected:', entry.name, entry.duration);
          }

          // Monitor failed resources
          if (entry.transferSize === 0 && entry.decodedBodySize === 0) {
            console.warn('Failed resource detected:', entry.name);
          }
        });
      }).observe({ entryTypes: ['resource'] });
    } catch (e) {}
  }

  /**
   * Observe navigation timing
   */
  observeNavigationTiming() {
    window.addEventListener('load', () => {
      setTimeout(() => {
        const navigation = performance.getEntriesByType('navigation')[0];
        if (navigation) {
          const metrics = {
            domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
            loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
            firstByte: navigation.responseStart - navigation.requestStart,
            total: navigation.loadEventEnd - navigation.navigationStart
          };

          console.log('Navigation metrics:', metrics);

          // Alert on slow loading
          if (metrics.total > 3000) {
            console.warn('Slow page load detected:', metrics.total);
            this.optimizePageLoad();
          }
        }
      }, 0);
    });
  }

  /**
   * Optimize LCP
   */
  optimizeLCP() {
    // Preload LCP image
    const lcpElements = document.querySelectorAll('img, video, [style*="background-image"]');
    lcpElements.forEach(el => {
      if (this.isInViewport(el)) {
        this.components.imageOptimizer.preloadSingleImage(el.src || el.currentSrc);
      }
    });
  }

  /**
   * Optimize FID
   */
  optimizeFID() {
    // Defer non-critical JavaScript
    this.deferNonCriticalJS();
  }

  /**
   * Optimize CLS
   */
  optimizeCLS() {
    // Add size attributes to images without them
    const images = document.querySelectorAll('img:not([width]):not([height])');
    images.forEach(img => {
      if (img.naturalWidth && img.naturalHeight) {
        img.width = img.naturalWidth;
        img.height = img.naturalHeight;
      }
    });
  }

  /**
   * Optimize page load
   */
  optimizePageLoad() {
    // Clear cache and reload critical data
    this.components.dbOptimizer.clearCache();
    this.components.apiClient.preloadEssentialData();
  }

  /**
   * Defer non-critical JavaScript
   */
  deferNonCriticalJS() {
    const scripts = document.querySelectorAll('script[src]:not([defer]):not([async])');
    scripts.forEach(script => {
      if (!script.src.includes('critical')) {
        script.defer = true;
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
   * Get performance summary
   */
  getPerformanceSummary() {
    return {
      initialized: this.initialized,
      components: {
        monitor: this.components.monitor.getSummary(),
        preloader: this.components.preloader.getStats(),
        imageOptimizer: this.components.imageOptimizer.getStats(),
        dbOptimizer: this.components.dbOptimizer.getStats()
      }
    };
  }

  /**
   * Cleanup all optimizations
   */
  cleanup() {
    Object.values(this.components).forEach(component => {
      if (component.cleanup) {
        component.cleanup();
      }
    });
    this.initialized = false;
  }
}

// Create global performance manager
export const performanceManager = new PerformanceManager();

// Auto-initialize when DOM is ready
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => performanceManager.init(), 50);
    });
  } else {
    setTimeout(() => performanceManager.init(), 50);
  }
}

// Export for manual initialization
export default performanceManager;

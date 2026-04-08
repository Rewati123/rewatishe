/**
 * Performance Monitor for Optimization Tracking
 * Tracks loading times and performance metrics
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.observers = new Map();
    this.isEnabled = typeof window !== 'undefined' && 'performance' in window;
  }

  /**
   * Initialize performance monitoring
   */
  init() {
    if (!this.isEnabled) return;

    // Track page load metrics
    this.trackPageLoad();

    // Track largest contentful paint
    this.trackLCP();

    // Track first input delay
    this.trackFID();

    // Track cumulative layout shift
    this.trackCLS();

    // Track custom metrics
    this.trackCustomMetrics();
  }

  /**
   * Track page load performance
   */
  trackPageLoad() {
    if (typeof window === 'undefined') return;

    window.addEventListener('load', () => {
      setTimeout(() => {
        const navigation = performance.getEntriesByType('navigation')[0];
        if (navigation) {
          this.recordMetric('page_load', {
            domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
            loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
            domInteractive: navigation.domInteractive - navigation.navigationStart,
            firstByte: navigation.responseStart - navigation.requestStart,
            total: navigation.loadEventEnd - navigation.navigationStart
          });
        }
      }, 0);
    });
  }

  /**
   * Track Largest Contentful Paint
   */
  trackLCP() {
    if (!('PerformanceObserver' in window)) return;

    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        
        this.recordMetric('lcp', {
          value: lastEntry.startTime,
          element: lastEntry.element?.tagName || 'unknown'
        });
      });

      observer.observe({ entryTypes: ['largest-contentful-paint'] });
      this.observers.set('lcp', observer);
    } catch (error) {
      console.warn('LCP tracking failed:', error);
    }
  }

  /**
   * Track First Input Delay
   */
  trackFID() {
    if (!('PerformanceObserver' in window)) return;

    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          this.recordMetric('fid', {
            value: entry.processingStart - entry.startTime,
            inputType: entry.name
          });
        });
      });

      observer.observe({ entryTypes: ['first-input'] });
      this.observers.set('fid', observer);
    } catch (error) {
      console.warn('FID tracking failed:', error);
    }
  }

  /**
   * Track Cumulative Layout Shift
   */
  trackCLS() {
    if (!('PerformanceObserver' in window)) return;

    try {
      let clsValue = 0;
      
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        });
        
        this.recordMetric('cls', { value: clsValue });
      });

      observer.observe({ entryTypes: ['layout-shift'] });
      this.observers.set('cls', observer);
    } catch (error) {
      console.warn('CLS tracking failed:', error);
    }
  }

  /**
   * Track custom performance metrics
   */
  trackCustomMetrics() {
    // Track API response times
    this.trackAPIPerformance();

    // Track component render times
    this.trackComponentPerformance();

    // Track cache hit rates
    this.trackCachePerformance();
  }

  /**
   * Track API response times
   */
  trackAPIPerformance() {
    if (typeof window === 'undefined') return;

    // Intercept fetch calls
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const start = performance.now();
      const url = args[0];
      
      try {
        const response = await originalFetch(...args);
        const duration = performance.now() - start;
        
        this.recordMetric('api_call', {
          url: typeof url === 'string' ? url : url.url,
          duration,
          status: response.status,
          success: response.ok
        });
        
        return response;
      } catch (error) {
        const duration = performance.now() - start;
        
        this.recordMetric('api_call', {
          url: typeof url === 'string' ? url : url.url,
          duration,
          error: error.message,
          success: false
        });
        
        throw error;
      }
    };
  }

  /**
   * Track component render performance
   */
  trackComponentPerformance() {
    // This would be integrated with React DevTools or custom hooks
    this.recordMetric('component_ready', {
      timestamp: performance.now()
    });
  }

  /**
   * Track cache performance
   */
  trackCachePerformance() {
    // Track cache hit/miss rates
    this.cacheHits = 0;
    this.cacheMisses = 0;
  }

  /**
   * Record a performance metric
   */
  recordMetric(name, data) {
    const timestamp = Date.now();
    
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    this.metrics.get(name).push({
      ...data,
      timestamp
    });

    // Keep only last 100 entries per metric
    const entries = this.metrics.get(name);
    if (entries.length > 100) {
      entries.splice(0, entries.length - 100);
    }

    // Log important metrics
    if (name === 'lcp' && data.value > 2500) {
      console.warn('Poor LCP detected:', data.value);
    }
    
    if (name === 'fid' && data.value > 100) {
      console.warn('Poor FID detected:', data.value);
    }
    
    if (name === 'cls' && data.value > 0.1) {
      console.warn('Poor CLS detected:', data.value);
    }
  }

  /**
   * Start timing a custom operation
   */
  startTiming(name) {
    if (!this.isEnabled) return null;
    
    const mark = `${name}_start`;
    performance.mark(mark);
    return mark;
  }

  /**
   * End timing a custom operation
   */
  endTiming(name, startMark) {
    if (!this.isEnabled || !startMark) return;
    
    const endMark = `${name}_end`;
    performance.mark(endMark);
    
    try {
      performance.measure(name, startMark, endMark);
      const measure = performance.getEntriesByName(name, 'measure')[0];
      
      this.recordMetric('custom_timing', {
        name,
        duration: measure.duration
      });
      
      // Clean up marks
      performance.clearMarks(startMark);
      performance.clearMarks(endMark);
      performance.clearMeasures(name);
    } catch (error) {
      console.warn('Failed to measure timing:', error);
    }
  }

  /**
   * Get performance summary
   */
  getSummary() {
    const summary = {};
    
    this.metrics.forEach((entries, name) => {
      if (entries.length === 0) return;
      
      const values = entries.map(e => e.value || e.duration).filter(v => typeof v === 'number');
      
      if (values.length > 0) {
        summary[name] = {
          count: entries.length,
          average: values.reduce((a, b) => a + b, 0) / values.length,
          min: Math.min(...values),
          max: Math.max(...values),
          latest: entries[entries.length - 1]
        };
      }
    });
    
    return summary;
  }

  /**
   * Export metrics for analysis
   */
  exportMetrics() {
    return {
      timestamp: Date.now(),
      url: typeof window !== 'undefined' ? window.location.href : 'unknown',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      metrics: Object.fromEntries(this.metrics),
      summary: this.getSummary()
    };
  }

  /**
   * Reset all metrics
   */
  reset() {
    this.metrics.clear();
  }

  /**
   * Cleanup observers
   */
  cleanup() {
    this.observers.forEach(observer => {
      try {
        observer.disconnect();
      } catch (error) {
        console.warn('Failed to disconnect observer:', error);
      }
    });
    this.observers.clear();
  }
}

// Create global performance monitor
export const performanceMonitor = new PerformanceMonitor();

// Auto-initialize
if (typeof window !== 'undefined') {
  // Initialize after page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      performanceMonitor.init();
    });
  } else {
    performanceMonitor.init();
  }
}

export default performanceMonitor;

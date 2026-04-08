/**
 * Performance Monitoring Service
 * Tracks application performance metrics and console usage
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = {
      consoleUsage: {
        log: 0,
        error: 0,
        warn: 0,
        info: 0
      },
      apiRequests: {
        total: 0,
        deduplicated: 0,
        cached: 0
      },
      memoryLeaks: {
        unclearedTimers: 0,
        memoryUsage: 0
      },
      componentErrors: 0,
      renderTime: []
    }
    
    this.startTime = Date.now()
    this.isProduction = process.env.NODE_ENV === 'production'
    
    if (!this.isProduction) {
      this.interceptConsole()
      this.monitorMemory()
    }
  }

  /**
   * Intercept console methods to track usage in development
   */
  interceptConsole() {
    const originalConsole = { ...console }
    
    const methods = ['log', 'error', 'warn', 'info']
    methods.forEach(method => {
      console[method] = (...args) => {
        this.metrics.consoleUsage[method]++
        
        // Show performance warning for excessive console usage
        if (this.metrics.consoleUsage[method] > 50) {
          originalConsole.warn(`⚠️ Performance Warning: ${method} called ${this.metrics.consoleUsage[method]} times`)
        }
        
        // Call original method
        originalConsole[method](...args)
      }
    })
  }

  /**
   * Monitor memory usage periodically
   */
  monitorMemory() {
    if (typeof window !== 'undefined' && window.performance && window.performance.memory) {
      setInterval(() => {
        const memory = window.performance.memory
        this.metrics.memoryLeaks.memoryUsage = memory.usedJSHeapSize
        
        // Warn if memory usage is growing rapidly
        if (memory.usedJSHeapSize > 50 * 1024 * 1024) { // 50MB
          console.warn('⚠️ High memory usage detected:', {
            used: `${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
            total: `${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)}MB`,
            limit: `${(memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2)}MB`
          })
        }
      }, 30000) // Check every 30 seconds
    }
  }

  /**
   * Track API request metrics
   */
  trackApiRequest(type = 'total') {
    this.metrics.apiRequests[type]++
  }

  /**
   * Track component errors
   */
  trackComponentError() {
    this.metrics.componentErrors++
  }

  /**
   * Track render performance
   */
  trackRenderTime(componentName, duration) {
    this.metrics.renderTime.push({
      component: componentName,
      duration,
      timestamp: Date.now()
    })
    
    // Keep only last 100 measurements
    if (this.metrics.renderTime.length > 100) {
      this.metrics.renderTime = this.metrics.renderTime.slice(-100)
    }

    // Warn about slow renders
    if (duration > 16) { // 16ms threshold for 60fps
      console.warn(`⚠️ Slow render detected: ${componentName} took ${duration}ms`)
    }
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary() {
    const uptime = Date.now() - this.startTime
    const avgRenderTime = this.metrics.renderTime.length > 0 
      ? this.metrics.renderTime.reduce((sum, r) => sum + r.duration, 0) / this.metrics.renderTime.length 
      : 0

    return {
      uptime: `${(uptime / 1000 / 60).toFixed(2)} minutes`,
      consoleUsage: this.metrics.consoleUsage,
      apiRequests: this.metrics.apiRequests,
      componentErrors: this.metrics.componentErrors,
      averageRenderTime: `${avgRenderTime.toFixed(2)}ms`,
      memoryUsage: typeof window !== 'undefined' && window.performance && window.performance.memory
        ? `${(window.performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`
        : 'N/A'
    }
  }

  /**
   * Log performance report
   */
  logPerformanceReport() {
    if (!this.isProduction) {
      console.group('📊 Performance Report')
      console.table(this.getPerformanceSummary())
      console.groupEnd()
    }
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      consoleUsage: { log: 0, error: 0, warn: 0, info: 0 },
      apiRequests: { total: 0, deduplicated: 0, cached: 0 },
      memoryLeaks: { unclearedTimers: 0, memoryUsage: 0 },
      componentErrors: 0,
      renderTime: []
    }
    this.startTime = Date.now()
  }
}

// Create singleton instance
const performanceMonitor = new PerformanceMonitor()

// Report performance every 5 minutes in development
if (process.env.NODE_ENV === 'development') {
  setInterval(() => {
    performanceMonitor.logPerformanceReport()
  }, 300000) // 5 minutes
}

export default performanceMonitor

/**
 * React Hook for tracking component render performance
 */
export const usePerformanceTracker = (componentName) => {
  if (process.env.NODE_ENV === 'development') {
    const startTime = performance.now()
    
    return () => {
      const endTime = performance.now()
      const duration = endTime - startTime
      performanceMonitor.trackRenderTime(componentName, duration)
    }
  }
  
  return () => {} // No-op in production
}
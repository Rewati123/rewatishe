/**
 * Optimized Section Wrapper for Instant Loading
 * Provides intelligent loading, caching, and error boundaries
 */

import React, { Component, useState, useEffect, useRef, Suspense } from 'react';
// Safe imports with fallbacks
let batchAPIClient, performanceMonitor;

try {
  batchAPIClient = require('@/lib/performance/batch-api-client').batchAPIClient;
  performanceMonitor = require('@/lib/performance/performance-monitor').performanceMonitor;
} catch (error) {
  // Fallback implementations
  batchAPIClient = {
    getListings: () => Promise.resolve({ data: [], error: null })
  };
  performanceMonitor = {
    startTiming: () => null,
    endTiming: () => {},
    recordMetric: () => {}
  };
}

// Intersection Observer Hook for Lazy Loading
function useIntersectionObserver(options = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || typeof window === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
        if (entry.isIntersecting && !hasIntersected) {
          setHasIntersected(true);
        }
      },
      {
        threshold: options.threshold || 0.1,
        rootMargin: options.rootMargin || '200px 0px',
        ...options
      }
    );

    observer.observe(element);

    return () => {
      observer.unobserve(element);
    };
  }, [hasIntersected, options.threshold, options.rootMargin]);

  return { elementRef, isIntersecting, hasIntersected };
}

// Loading Skeleton Component
function SectionSkeleton({ height = 'h-64', className = '' }) {
  return (
    <div className={`animate-pulse bg-gray-100 rounded-lg ${height} w-full ${className}`}>
      <div className="p-6">
        <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="h-40 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Error Boundary Component
class SectionErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Section error:', error, errorInfo);
    performanceMonitor.recordMetric('section_error', {
      section: this.props.sectionName,
      error: error.message
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center text-gray-500">
          <p>Unable to load {this.props.sectionName}</p>
          <button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-2 text-blue-600 hover:text-blue-800"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Main Optimized Section Wrapper
export default function OptimizedSectionWrapper({
  children,
  sectionName,
  dataLoader,
  fallback,
  priority = 'low',
  className = '',
  eager = false
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const { elementRef, hasIntersected } = useIntersectionObserver({
    threshold: 0.1,
    rootMargin: priority === 'high' ? '500px 0px' : '200px 0px'
  });

  const shouldLoad = eager || hasIntersected;

  // Load data when section comes into view
  useEffect(() => {
    if (!shouldLoad || !dataLoader || data || loading) return;

    const loadData = async () => {
      const startTime = performanceMonitor.startTiming(`section_${sectionName}`);
      setLoading(true);
      setError(null);

      try {
        const result = await dataLoader();
        setData(result);
        
        performanceMonitor.endTiming(`section_${sectionName}`, startTime);
        performanceMonitor.recordMetric('section_loaded', {
          section: sectionName,
          success: true,
          dataSize: JSON.stringify(result).length
        });
      } catch (err) {
        setError(err);
        performanceMonitor.recordMetric('section_error', {
          section: sectionName,
          error: err.message
        });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [shouldLoad, dataLoader, data, loading, sectionName]);

  // Preload high priority sections
  useEffect(() => {
    if (priority === 'high' && dataLoader && !data && !loading) {
      const preloadTimeout = setTimeout(() => {
        if (!data && !loading) {
          // Trigger preload
          setLoading(true);
          dataLoader().then(setData).catch(setError).finally(() => setLoading(false));
        }
      }, 100);

      return () => clearTimeout(preloadTimeout);
    }
  }, [priority, dataLoader, data, loading]);

  return (
    <div ref={elementRef} className={className}>
      <SectionErrorBoundary sectionName={sectionName}>
        {shouldLoad ? (
          <Suspense fallback={fallback || <SectionSkeleton />}>
            {loading ? (
              fallback || <SectionSkeleton />
            ) : error ? (
              <div className="p-6 text-center text-red-500">
                <p>Failed to load {sectionName}</p>
                <button 
                  onClick={() => {
                    setError(null);
                    setData(null);
                  }}
                  className="mt-2 text-blue-600 hover:text-blue-800"
                >
                  Retry
                </button>
              </div>
            ) : (
              typeof children === 'function' ? children({ data }) : children
            )}
          </Suspense>
        ) : (
          fallback || <SectionSkeleton />
        )}
      </SectionErrorBoundary>
    </div>
  );
}

// Hook for section data loading
export function useSectionData(loader, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!loader) return;

    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await loader();
        setData(result);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, dependencies);

  return { data, loading, error, refetch: () => setData(null) };
}

// Specific section loaders
export const sectionLoaders = {
  bestSellers: () => batchAPIClient.getListings({ 
    is_featured: true, 
    limit: 20,
    sort_by: 'created_at',
    sort_order: 'desc'
  }),
  
  featured: () => batchAPIClient.getListings({ 
    is_featured: true, 
    limit: 16 
  }),
  
  deals: () => batchAPIClient.getListings({ 
    limit: 20,
    // Add deals filter when available
  }),
  
  trending: () => batchAPIClient.getListings({ 
    limit: 20,
    sort_by: 'created_at',
    sort_order: 'desc'
  }),
  
  services: () => batchAPIClient.getListings({ 
    listing_type: 'service', 
    limit: 16 
  }),
  
  shops: () => batchAPIClient.getFeaturedShops(12),
  
  categories: async () => {
    const categoriesResult = await batchAPIClient.getCategories();
    const categories = categoriesResult.data?.slice(0, 8) || [];
    
    if (categories.length > 0) {
      return batchAPIClient.getCategoryListings(categories, 6);
    }
    return [];
  }
};

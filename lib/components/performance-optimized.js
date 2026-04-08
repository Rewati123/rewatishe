/**
 * High-Performance React Hooks and Components
 * Implements React.memo, useMemo, useCallback optimizations
 */

import React, { memo, useMemo, useCallback, useState, useEffect, useRef } from 'react'
import optimizedDataService from '@/lib/services/optimized-data-service'

/**
 * Virtualized list component for large datasets
 */
export const VirtualizedList = memo(({ 
  items, 
  itemHeight, 
  containerHeight, 
  renderItem,
  onLoadMore,
  hasMore = false,
  className = ''
}) => {
  const [scrollTop, setScrollTop] = useState(0)
  const containerRef = useRef()

  const visibleRange = useMemo(() => {
    const startIndex = Math.floor(scrollTop / itemHeight)
    const endIndex = Math.min(
      startIndex + Math.ceil(containerHeight / itemHeight) + 2,
      items.length
    )
    return { startIndex: Math.max(0, startIndex - 1), endIndex }
  }, [scrollTop, itemHeight, containerHeight, items.length])

  const visibleItems = useMemo(() => {
    return items.slice(visibleRange.startIndex, visibleRange.endIndex).map((item, index) => ({
      ...item,
      virtualIndex: visibleRange.startIndex + index
    }))
  }, [items, visibleRange])

  const handleScroll = useCallback((e) => {
    const newScrollTop = e.target.scrollTop
    setScrollTop(newScrollTop)
    
    // Trigger load more when near bottom
    if (hasMore && onLoadMore) {
      const { scrollTop, scrollHeight, clientHeight } = e.target
      if (scrollHeight - scrollTop <= clientHeight * 1.5) {
        onLoadMore()
      }
    }
  }, [hasMore, onLoadMore])

  const totalHeight = items.length * itemHeight
  const offsetY = visibleRange.startIndex * itemHeight

  return (
    <div 
      ref={containerRef}
      className={`overflow-auto ${className}`}
      style={{ height: containerHeight }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visibleItems.map((item, index) => (
            <div key={item.id || index} style={{ height: itemHeight }}>
              {renderItem(item, item.virtualIndex)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
})

/**
 * Optimized product card with lazy image loading
 */
export const OptimizedProductCard = memo(({ 
  product, 
  onProductClick, 
  onAddToCart,
  className = '' 
}) => {
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  
  const handleClick = useCallback(() => {
    onProductClick?.(product)
  }, [onProductClick, product])
  
  const handleAddToCart = useCallback((e) => {
    e.stopPropagation()
    onAddToCart?.(product)
  }, [onAddToCart, product])

  const formattedPrice = useMemo(() => {
    const currency = product.shops?.shop_currency || 'INR'
    const symbol = currency === 'INR' ? '₹' : '$'
    return `${symbol}${product.price?.toLocaleString()}`
  }, [product.price, product.shops?.shop_currency])

  const primaryImage = useMemo(() => {
    return product.primary_image_url || 
           product.listing_images?.find(img => img.is_primary)?.image_url ||
           product.listing_images?.[0]?.image_url ||
           '/placeholder-product.jpg'
  }, [product.listing_images, product.primary_image_url])

  return (
    <div 
      className={`bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer ${className}`}
      onClick={handleClick}
    >
      <div className="aspect-w-1 aspect-h-1 relative overflow-hidden rounded-t-lg">
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 bg-gray-200 animate-pulse" />
        )}
        <img
          src={primaryImage}
          alt={product.title}
          className={`w-full h-48 object-cover transition-opacity ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
        />
        {product.shops?.verified && (
          <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 text-xs rounded">
            Verified
          </div>
        )}
      </div>
      
      <div className="p-4">
        <h3 className="text-sm font-semibold text-gray-900 line-clamp-2 mb-2">
          {product.title}
        </h3>
        
        <div className="flex items-center justify-between mb-2">
          <span className="text-lg font-bold text-primary">
            {formattedPrice}
          </span>
          {product.average_rating > 0 && (
            <div className="flex items-center text-sm text-gray-600">
              <span>⭐</span>
              <span className="ml-1">{product.average_rating.toFixed(1)}</span>
              <span className="ml-1">({product.total_reviews || 0})</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500">
            by {product.shops?.shop_name}
          </span>
          <button
            onClick={handleAddToCart}
            className="bg-primary text-white px-3 py-1 text-xs rounded hover:bg-primary-dark transition-colors"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  )
})

/**
 * Optimized infinite scroll hook
 */
export const useOptimizedInfiniteScroll = ({ 
  fetchMore, 
  hasMore, 
  threshold = 0.8,
  enabled = true 
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const observerRef = useRef()
  const loadingRef = useRef()

  useEffect(() => {
    if (!enabled || !hasMore) return

    const observer = new IntersectionObserver(
      async (entries) => {
        const target = entries[0]
        if (target.isIntersecting && !isLoading) {
          setIsLoading(true)
          try {
            await fetchMore()
          } catch (error) {
            console.error('Failed to load more:', error)
          } finally {
            setIsLoading(false)
          }
        }
      },
      { threshold }
    )

    observerRef.current = observer

    if (loadingRef.current) {
      observer.observe(loadingRef.current)
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
      }
    }
  }, [fetchMore, hasMore, threshold, enabled, isLoading])

  return { loadingRef, isLoading }
}

/**
 * Optimized data fetching hook with caching
 */
export const useOptimizedData = (key, fetchFn, dependencies = []) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const abortControllerRef = useRef()

  const memoizedFetchFn = useCallback(fetchFn, dependencies)

  useEffect(() => {
    let mounted = true

    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)

        // Cancel previous request
        if (abortControllerRef.current) {
          abortControllerRef.current.abort()
        }
        
        abortControllerRef.current = new AbortController()
        
        const result = await memoizedFetchFn()
        
        if (mounted) {
          setData(result)
        }
      } catch (err) {
        if (mounted && err.name !== 'AbortError') {
          setError(err)
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      mounted = false
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [memoizedFetchFn])

  return { data, loading, error, refetch: memoizedFetchFn }
}

/**
 * Optimized search hook with debouncing
 */
export const useOptimizedSearch = (searchTerm, searchFn, delay = 300) => {
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const timeoutRef = useRef()
  const abortControllerRef = useRef()

  useEffect(() => {
    if (!searchTerm.trim()) {
      setResults([])
      return
    }

    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    timeoutRef.current = setTimeout(async () => {
      setLoading(true)
      setError(null)
      
      try {
        abortControllerRef.current = new AbortController()
        const searchResults = await searchFn(searchTerm)
        setResults(searchResults)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err)
          setResults([])
        }
      } finally {
        setLoading(false)
      }
    }, delay)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [searchTerm, searchFn, delay])

  return { results, loading, error }
}

/**
 * Skeleton loading component
 */
export const SkeletonLoader = memo(({ 
  className = '', 
  count = 1, 
  height = 'h-4',
  variant = 'rectangle' 
}) => {
  const items = Array(count).fill(0)
  
  return (
    <div className={className}>
      {items.map((_, index) => (
        <div
          key={index}
          className={`bg-gray-200 animate-pulse ${height} ${
            variant === 'circle' ? 'rounded-full w-10 h-10' : 'rounded'
          } mb-2`}
        />
      ))}
    </div>
  )
})

/**
 * Optimized image component with lazy loading and placeholder
 */
export const OptimizedImage = memo(({ 
  src, 
  alt, 
  className = '', 
  placeholder = '/placeholder.jpg',
  ...props 
}) => {
  const [imageSrc, setImageSrc] = useState(placeholder)
  const [isLoading, setIsLoading] = useState(true)
  const imgRef = useRef()

  useEffect(() => {
    if (!src) return

    const img = new Image()
    img.onload = () => {
      setImageSrc(src)
      setIsLoading(false)
    }
    img.onerror = () => {
      setIsLoading(false)
    }
    img.src = src
  }, [src])

  return (
    <div className="relative">
      <img
        ref={imgRef}
        src={imageSrc}
        alt={alt}
        className={`transition-opacity duration-300 ${
          isLoading ? 'opacity-50' : 'opacity-100'
        } ${className}`}
        loading="lazy"
        {...props}
      />
      {isLoading && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse rounded" />
      )}
    </div>
  )
})

// Set display names for better debugging
VirtualizedList.displayName = 'VirtualizedList'
OptimizedProductCard.displayName = 'OptimizedProductCard'
SkeletonLoader.displayName = 'SkeletonLoader'
OptimizedImage.displayName = 'OptimizedImage'
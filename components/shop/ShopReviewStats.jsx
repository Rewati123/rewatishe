"use client";

import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import ShopReviewService from '@/lib/services/shared/reviews/shop/shop-review';
import ShopReviewFallback from '@/lib/services/shared/reviews/shop/shop-review-fallback';

/**
 * ShopReviewStats Component
 * Fetches and displays shop review statistics
 * Can be used in shop cards, shop pages, etc.
 */
export default function ShopReviewStats({ 
  shopId, 
  className = "",
  showCount = true,
  showRating = true,
  size = "sm" // "xs", "sm", "md", "lg"
}) {
  const [stats, setStats] = useState({
    total_reviews: 0,
    average_rating: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Only run on client-side to prevent SSR issues
    if (typeof window === 'undefined') {
      setLoading(false);
      return;
    }

    const fetchStats = async () => {
      if (!shopId) {
        setLoading(false);
        return;
      }

      try {
        console.log('[ShopReviewStats] Attempting to fetch stats for shop:', shopId);

        let result;

        try {
          // Try fallback service first (more reliable, uses API route)
          result = await ShopReviewFallback.getShopReviewStats(shopId);
          console.log('[ShopReviewStats] Fallback service result:', result);
        } catch (fallbackError) {
          console.warn('[ShopReviewStats] Fallback failed, trying main service:', fallbackError.message);

          // Try main service with shorter timeout
          try {
            const timeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Request timeout after 5 seconds')), 5000)
            );

            const statsPromise = ShopReviewService.getShopReviewStats(shopId);
            result = await Promise.race([statsPromise, timeoutPromise]);

            console.log('[ShopReviewStats] Main service result:', result);
          } catch (mainServiceError) {
            console.error('[ShopReviewStats] Main service also failed:', mainServiceError);
            throw mainServiceError;
          }
        }

        if (result && result.success) {
          console.log('[ShopReviewStats] Successfully fetched stats:', result.data);
          setStats(result.data);
        } else {
          console.error('[ShopReviewStats] Service returned error:', result?.error);
          // Set default stats on service error
          setStats({
            total_reviews: 0,
            average_rating: 0
          });
        }
      } catch (error) {
        console.error('[ShopReviewStats] All services failed:', error);

        // Set default stats on error to prevent UI breaking
        setStats({
          total_reviews: 0,
          average_rating: 0
        });
      } finally {
        setLoading(false);
      }
    };

    // Add a small delay to ensure Supabase client is initialized and DOM is ready
    const timer = setTimeout(fetchStats, 200);
    return () => clearTimeout(timer);
  }, [shopId]);

  if (loading) {
    return (
      <div className={`flex items-center gap-1 animate-pulse ${className}`}>
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <div key={i} className={`bg-gray-200 rounded ${getSizeClasses(size).star}`} />
          ))}
        </div>
        {showRating && <div className={`bg-gray-200 rounded w-8 ${getSizeClasses(size).text}`} />}
        {showCount && <div className={`bg-gray-200 rounded w-12 ${getSizeClasses(size).text}`} />}
      </div>
    );
  }

  if (!stats || stats.total_reviews === 0) {
    return (
      <div className={`flex items-center gap-1 text-gray-400 ${className}`}>
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className={`text-gray-300 ${getSizeClasses(size).star}`} />
          ))}
        </div>
        {showRating && <span className={getSizeClasses(size).text}>0.0</span>}
        {showCount && <span className={getSizeClasses(size).text}>(0)</span>}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="flex">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            className={`${
              i < Math.floor(stats?.average_rating || 0)
                ? 'text-yellow-400 fill-current'
                : 'text-gray-300'
            } ${getSizeClasses(size).star}`} 
          />
        ))}
      </div>
      {showRating && (
        <span className={`font-medium text-gray-900 ${getSizeClasses(size).text}`}>
          {stats?.average_rating || '0.0'}
        </span>
      )}
      {showCount && (
        <span className={`text-gray-500 ${getSizeClasses(size).text}`}>
          ({stats?.total_reviews || 0})
        </span>
      )}
    </div>
  );
}

/**
 * Get size-specific CSS classes
 */
function getSizeClasses(size) {
  const sizes = {
    xs: {
      star: 'w-3 h-3',
      text: 'text-xs'
    },
    sm: {
      star: 'w-4 h-4',
      text: 'text-sm'
    },
    md: {
      star: 'w-5 h-5',
      text: 'text-base'
    },
    lg: {
      star: 'w-6 h-6',
      text: 'text-lg'
    }
  };

  return sizes[size] || sizes.sm;
}

/**
 * Hook for getting shop review stats
 * Useful when you need the data but not the UI component
 */
export function useShopReviewStats(shopId) {
  const [stats, setStats] = useState({
    total_reviews: 0,
    average_rating: 0,
    rating_distribution: {},
    rating_percentages: {}
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Only run on client-side to prevent SSR issues
    if (typeof window === 'undefined') {
      setLoading(false);
      return;
    }

    const fetchStats = async () => {
      if (!shopId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        console.log('[useShopReviewStats] Fetching stats for shop:', shopId);

        let result;

        try {
          // Try fallback service first (more reliable, uses API route)
          result = await ShopReviewFallback.getShopReviewStats(shopId);
          console.log('[useShopReviewStats] Fallback service result:', result);
        } catch (fallbackError) {
          console.warn('[useShopReviewStats] Fallback failed, trying main service:', fallbackError.message);

          // Try main service with shorter timeout
          try {
            const timeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Request timeout after 5 seconds')), 5000)
            );

            const statsPromise = ShopReviewService.getShopReviewStats(shopId);
            result = await Promise.race([statsPromise, timeoutPromise]);

            console.log('[useShopReviewStats] Main service result:', result);
          } catch (mainServiceError) {
            console.error('[useShopReviewStats] Main service also failed:', mainServiceError);
            throw mainServiceError;
          }
        }

        if (result && result.success) {
          console.log('[useShopReviewStats] Successfully fetched stats:', result.data);
          setStats(result.data);
        } else {
          console.error('[useShopReviewStats] Service returned error:', result?.error);
          setError(result?.error);
          // Set default stats on service error
          setStats({
            total_reviews: 0,
            average_rating: 0,
            rating_distribution: {},
            rating_percentages: {}
          });
        }
      } catch (err) {
        console.error('[useShopReviewStats] All services failed:', err);
        setError(err.message);
        // Set default stats on catch error
        setStats({
          total_reviews: 0,
          average_rating: 0,
          rating_distribution: {},
          rating_percentages: {}
        });
      } finally {
        setLoading(false);
      }
    };

    // Add small delay to ensure proper initialization and DOM is ready
    const timer = setTimeout(fetchStats, 200);
    return () => clearTimeout(timer);
  }, [shopId]);

  return { stats, loading, error };
}

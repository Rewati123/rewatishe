"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Clock, Eye, Heart, Music, PlayCircle, LayoutGrid, Star } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

const ITEMS_PER_PAGE = 6; // Load 6 at a time for featured content

// Skeleton Card Component
const SkeletonCard = () => (
  <Card className="overflow-hidden border-2 border-yellow-200 animate-pulse h-full flex flex-col">
    <div className="relative aspect-video bg-gray-200" />
    <CardContent className="p-4 flex-1 flex flex-col">
      <div className="h-5 bg-gray-200 rounded mb-3" />
      <div className="h-4 bg-gray-200 rounded mb-2" />
      <div className="h-4 bg-gray-200 rounded mb-2" />
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
      <div className="flex justify-between mt-auto">
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="h-4 bg-gray-200 rounded w-1/4" />
      </div>
    </CardContent>
  </Card>
);

export default function FeaturedContent({ classes, mediaType }) {
  const [displayedClasses, setDisplayedClasses] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const observerTarget = useRef(null);
  const observer = useRef(null);

  // Use useMemo to ensure classes array is stable and limit to max 20
  const memoizedClasses = useMemo(() => {
    const featured = classes?.filter(cls => cls.featured) || [];
    return featured.slice(0, 20); // Limit to max 20 featured items
  }, [classes]);

  useEffect(() => {
    // Reset state when classes change
    setDisplayedClasses([]);
    setCurrentPage(1);
    setHasMore(memoizedClasses.length > ITEMS_PER_PAGE);
    setInitialLoading(true);

    // Simulate initial load with timeout
    setTimeout(() => {
      const initialItems = memoizedClasses.slice(0, ITEMS_PER_PAGE);
      setDisplayedClasses(initialItems);
      setInitialLoading(false);
      setHasMore(initialItems.length < memoizedClasses.length);
    }, 300);
  }, [memoizedClasses]);

  useEffect(() => {
    // Clean up previous observer
    if (observer.current) {
      observer.current.disconnect();
    }

    // Create new intersection observer
    observer.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { 
        threshold: 0.1,
        rootMargin: "50px"
      }
    );

    if (observerTarget.current && hasMore) {
      observer.current.observe(observerTarget.current);
    }

    return () => {
      if (observer.current) {
        observer.current.disconnect();
      }
    };
  }, [hasMore, loadingMore, displayedClasses]);

  const loadMore = () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);
    
    setTimeout(() => {
      const startIndex = currentPage * ITEMS_PER_PAGE;
      const endIndex = (currentPage + 1) * ITEMS_PER_PAGE;
      const newItems = memoizedClasses.slice(startIndex, endIndex);
      
      if (newItems.length === 0) {
        setHasMore(false);
      } else {
        setDisplayedClasses(prev => [...prev, ...newItems]);
        setCurrentPage(prev => prev + 1);
        setHasMore(endIndex < memoizedClasses.length);
      }
      
      setLoadingMore(false);
    }, 500);
  };

  const formatDuration = (duration) => {
    if (!duration) return "N/A";
    return duration;
  };

  const formatViews = (count) => {
    if (!count || count === 0) return "No views";
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M views`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K views`;
    return `${count} views`;
  };

  // Show nothing if no featured content
  if (!memoizedClasses || memoizedClasses.length === 0) {
    return null;
  }

  return (
    <section>
      <div className="flex items-center gap-2 mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Featured Content</h2>
      </div>

      {/* Initial Loading Skeleton */}
      {initialLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={`featured-skeleton-${i}`} />
          ))}
        </div>
      ) : (
        <>
          {/* Featured Content Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedClasses.map((cls, index) => (
              <Link
                key={`featured-${mediaType}-${cls.id}-${index}`}
                href={`/classes/${cls.seo_slug || cls.id}`}
                className="group block h-full"
              >
                <Card className="overflow-hidden hover:shadow-xl transition-all duration-200 border-2 border-yellow-200 hover:border-yellow-400 h-full flex flex-col">
                  {/* Thumbnail */}
                  <div className="relative aspect-video bg-gray-200 overflow-hidden">
                    {cls.image_url ? (
                      <img
                        src={cls.image_url}
                        alt={cls.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-yellow-100 to-pink-100">
                        <LayoutGrid className="w-12 h-12 text-yellow-600" />
                      </div>
                    )}
                    
                    {/* Featured Badge */}
                    <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded flex items-center gap-1 font-semibold">
                      <Star className="w-3 h-3 fill-white" />
                      Featured
                    </div>
                    
                    {/* Duration Badge */}
                    {cls.duration && (
                      <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(cls.duration)}
                      </div>
                    )}
                    
                    {/* Media Type Badge */}
                    <div className="absolute top-2 right-2 bg-pink-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                      {cls.media_type === "video" ? (
                        <>
                          <PlayCircle className="w-3 h-3" />
                          Video
                        </>
                      ) : (
                        <>
                          <Music className="w-3 h-3" />
                          Audio
                        </>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <CardContent className="p-4 flex-1 flex flex-col">
                    {/* Title */}
                    <h3 className="font-bold text-gray-900 line-clamp-2 mb-2 group-hover:text-pink-600 transition-colors text-lg flex-grow">
                      {cls.title}
                    </h3>

                    {/* Description */}
                    {cls.description && (
                      <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                        {cls.description}
                      </p>
                    )}

                    {/* Category */}
                    {cls.category && (
                      <p className="text-sm text-pink-600 font-medium mb-2">
                        {cls.category}
                      </p>
                    )}

                    {/* Stats */}
                    <div className="flex items-center justify-between text-xs text-gray-500 mt-auto pt-2 border-t border-gray-100">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {formatViews(cls.view_count)}
                      </span>
                      {cls.like_count > 0 && (
                        <span className="flex items-center gap-1">
                          <Heart className="w-3 h-3 fill-pink-500 text-pink-500" />
                          {cls.like_count}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Loading More Skeleton */}
          {loadingMore && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
              {[...Array(3)].map((_, i) => (
                <SkeletonCard key={`featured-loading-${i}`} />
              ))}
            </div>
          )}

          {/* Intersection Observer Target */}
          {hasMore && !loadingMore && (
            <div 
              ref={observerTarget} 
              className="h-10 mt-8"
              aria-hidden="true"
            />
          )}

          {/* End of Results Message
          {!hasMore && displayedClasses.length > 0 && (
            <div className="text-center py-6 text-gray-500">
              <p className="text-sm">Showing all {displayedClasses.length} featured items</p>
            </div>
          )}
           */}
        </>
      )}
    </section>
  );
}
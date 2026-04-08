"use client";

import { useState, useEffect, useRef, useMemo } from "react"; // Added useMemo
import { Clock, Eye, Heart, Music, PlayCircle, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

const ITEMS_PER_PAGE = 12;

// Skeleton Card Component
const SkeletonCard = () => (
  <Card className="overflow-hidden">
    <div className="relative aspect-video bg-gray-200 animate-pulse" />
    <CardContent className="p-4">
      <div className="h-4 bg-gray-200 rounded animate-pulse mb-2" />
      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4 mb-2" />
      <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2 mb-2" />
      <div className="flex justify-between">
        <div className="h-3 bg-gray-200 rounded animate-pulse w-1/4" />
        <div className="h-3 bg-gray-200 rounded animate-pulse w-1/4" />
      </div>
    </CardContent>
  </Card>
);

export default function AllContent({ 
  classes, 
  title = "All Content",
  mediaType = "audio" 
}) {
  const [displayedClasses, setDisplayedClasses] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const observerTarget = useRef(null);
  const observer = useRef(null);

  // Use useMemo to ensure classes array is stable
  const memoizedClasses = useMemo(() => classes, [classes]);

  useEffect(() => {
    // Reset when classes change
    setDisplayedClasses([]);
    setCurrentPage(1);
    setHasMore(true);
    setLoadingMore(false);
    
    // Load initial batch
    loadInitial();
  }, [memoizedClasses]);

  const loadInitial = () => {
    if (!memoizedClasses || memoizedClasses.length === 0) return;
    
    const initialItems = memoizedClasses.slice(0, ITEMS_PER_PAGE);
    setDisplayedClasses(initialItems);
    setHasMore(initialItems.length < memoizedClasses.length);
  };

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
        rootMargin: "100px" // Load more 100px before reaching the bottom
      }
    );

    if (observerTarget.current) {
      observer.current.observe(observerTarget.current);
    }

    return () => {
      if (observer.current) {
        observer.current.disconnect();
      }
    };
  }, [hasMore, loadingMore]);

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

  const formatTimeAgo = (date) => {
    if (!date) return "Recently";
    const now = new Date();
    const published = new Date(date);
    const diffMs = now - published;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  if (!memoizedClasses || memoizedClasses.length === 0) {
    return (
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">{title}</h2>
        <div className="text-center py-16 bg-gray-50 rounded-lg">
          <LayoutGrid className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            No content found
          </h3>
          <p className="text-gray-600">
            Check back later for new content
          </p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        <p className="text-sm text-gray-500">
          {displayedClasses.length} of {memoizedClasses.length} items
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {displayedClasses.map((cls, index) => (
          <Link
            key={`${mediaType}-${cls.id}-${index}`} // Added mediaType and index for uniqueness
            href={`/classes/${cls.seo_slug || cls.id}`}
            className="group block h-full"
          >
            <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200 h-full flex flex-col">
              {/* Thumbnail */}
              <div className="relative aspect-video bg-gray-200 overflow-hidden flex-shrink-0">
                {cls.image_url ? (
                  <img
                    src={cls.image_url}
                    alt={cls.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100">
                    <LayoutGrid className="w-12 h-12 text-pink-600" />
                  </div>
                )}
                
                {/* Duration Badge */}
                <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDuration(cls.duration)}
                </div>
                
                {/* Media Type Badge */}
                <div className="absolute top-2 left-2 bg-pink-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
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

              {/* Content - Ensure equal height */}
              <CardContent className="p-4 flex-1 flex flex-col">
                {/* Title */}
                <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-pink-600 transition-colors flex-grow">
                  {cls.title}
                </h3>

                {/* Category */}
                {cls.category && (
                  <p className="text-sm text-gray-600 mb-2 line-clamp-1">{cls.category}</p>
                )}

                {/* Stats */}
                <div className="flex items-center justify-between text-xs text-gray-500 mt-auto pt-2 border-t border-gray-100">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {formatViews(cls.view_count)}
                  </span>
                  <span>{formatTimeAgo(cls.published_at)}</span>
                </div>

                {/* Likes */}
                {cls.like_count > 0 && (
                  <div className="mt-2 text-xs text-gray-500 flex items-center gap-1">
                    <Heart className="w-3 h-3 fill-pink-500 text-pink-500" />
                    {cls.like_count} likes
                  </div>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Loading More Skeleton */}
      {loadingMore && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
          {[...Array(4)].map((_, i) => (
            <SkeletonCard key={`skeleton-${i}`} />
          ))}
        </div>
      )}

      {/* Intersection Observer Target - Only show if there's more to load */}
      {hasMore && !loadingMore && (
        <div 
          ref={observerTarget} 
          className="h-10 mt-8"
          aria-hidden="true"
        />
      )}

      {/* End of Results Message */}
      {!hasMore && displayedClasses.length > 0 && (
        <div className="text-center py-8 text-gray-500">
          <p className="text-sm">You've reached the end of the list</p>
          <p className="text-xs mt-1">Showing all {displayedClasses.length} items</p>
        </div>
      )}
    </section>
  );
}
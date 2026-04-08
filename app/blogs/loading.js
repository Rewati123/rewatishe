import {
  BlogListSkeleton,
  BlogFeaturedSkeleton,
} from "./components/BlogSkeletons";

/**
 * Loading state for the /blogs route.
 * Shows skeleton UI while blog data is being fetched.
 */
export default function BlogsLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50/50 via-white to-purple-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        {/* Header Skeleton */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="h-12 w-64 bg-gray-200 rounded-lg mx-auto mb-3 animate-pulse" />
          <div className="h-5 w-96 bg-gray-100 rounded mx-auto mb-4 animate-pulse" />
          <div className="w-24 h-1 bg-gray-200 mx-auto rounded-full" />
        </div>

        {/* Search Skeleton */}
        <div className="flex justify-center mb-8">
          <div className="h-10 w-80 bg-gray-100 rounded-full animate-pulse" />
        </div>

        {/* Featured Skeleton */}
        <div className="mb-12 lg:mb-16">
          <BlogFeaturedSkeleton />
        </div>

        {/* Grid Skeleton */}
        <BlogListSkeleton count={6} />
      </div>
    </div>
  );
}

"use client"

import useFeedStore from "@/stores/community/feed-store"

import SidebarNavigation from "@/components/Community/layout/sidebar-navigation"
import EnhancedPostComposerMain from "@/components/Community/feed/post-composer/post-composer-main"
import PostFeed from "@/components/Community/feed/post-feed"
import SuggestionsSidebar from "@/components/Community/layout/suggestions-sidebar"
import ErrorMessage from "@/components/ui/error-message"

/**
 * Simple Community Page - No Authentication Redirects
 * This version doesn't perform authentication checks that could cause rate limiting
 */
export default function SimpleCommunityPage() {
  const { feedError, clearFeedError } = useFeedStore()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main Layout */}
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 lg:pt-16 pb-20 lg:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar - Desktop Only */}
          <div className="hidden lg:block lg:col-span-2">
            <div className="sticky top-20">
              <SidebarNavigation />
            </div>
          </div>

          {/* Main Feed - Enhanced Width */}
          <div className="lg:col-span-8">
            <div className="space-y-6">
              {/* Post Composer */}
              <EnhancedPostComposerMain />

              {/* Feed Error */}
              {feedError && <ErrorMessage message={feedError} onDismiss={clearFeedError} />}

              {/* Post Feed */}
              {/* <PostFeed /> */}
            </div>
          </div>

          {/* Right Sidebar - Desktop Only */}
          <div className="hidden lg:block lg:col-span-2">
            <div className="sticky top-20">
              <SuggestionsSidebar />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

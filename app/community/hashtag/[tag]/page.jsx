"use client"

import { useParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Hash, ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import feedService from '@/lib/services/community/feed-service'
import SHEconomyPostCard from "@/components/Community/feed/sheconomy-post-card"
import SHEconomySidebar from "@/components/Community/layout/sheconomy-sidebar"
import SHEconomySuggestionsSidebar from "@/components/Community/layout/sheconomy-suggestions-sidebar"
import AuthWrapper from "@/components/auth/AuthWrapper"

export default function HashtagPage() {
  const { tag } = useParams()
  const router = useRouter()
  const [posts, setPosts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(0)

  const decodedTag = decodeURIComponent(tag || '')

  useEffect(() => {
    if (decodedTag) {
      loadHashtagPosts(true)
    }
  }, [decodedTag])

  const loadHashtagPosts = async (refresh = false) => {
    if (!decodedTag) return

    setIsLoading(true)
    if (refresh) {
      setPosts([])
      setPage(0)
      setHasMore(true)
    }

    try {
      const currentPage = refresh ? 0 : page
      const result = await feedService.getFeedPosts({
        limit: 20,
        offset: currentPage * 20,
        hashtag: decodedTag
      })

      if (result.success) {
        const newPosts = refresh ? result.data : [...posts, ...result.data]
        setPosts(newPosts)
        setHasMore(result.data.length === 20)
        setPage(currentPage + 1)
      } else {
        setError(result.error || 'Failed to load posts')
      }
    } catch (err) {
      setError(err.message || 'Failed to load posts')
    } finally {
      setIsLoading(false)
    }
  }

  const loadMore = () => {
    if (!isLoading && hasMore) {
      loadHashtagPosts(false)
    }
  }

  return (
    <AuthWrapper requireAuth={true}>
      <div className="min-h-screen bg-gray-50">
        <div className="w-full px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 lg:pt-16 pb-20 lg:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Sidebar */}
            <div className="hidden lg:block lg:col-span-3">
              <div className="sticky top-20">
                <SHEconomySidebar />
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-6">
              <div className="space-y-4">
                
                {/* Header */}
                <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">
                  <div className="flex items-center gap-3 mb-4">
                    <button
                      onClick={() => router.back()}
                      className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div className="flex items-center gap-2">
                      <Hash className="w-6 h-6 text-blue-600" />
                      <h1 className="text-2xl font-bold text-gray-900">
                        {decodedTag}
                      </h1>
                    </div>
                  </div>
                  
                  <p className="text-gray-600">
                    Posts tagged with #{decodedTag}
                  </p>
                  
                  {posts.length > 0 && (
                    <p className="text-sm text-gray-500 mt-2">
                      {posts.length} post{posts.length !== 1 ? 's' : ''} found
                    </p>
                  )}
                </div>

                {/* Error State */}
                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-red-600">{error}</p>
                    <button
                      onClick={() => loadHashtagPosts(true)}
                      className="mt-2 text-red-600 hover:text-red-700 underline"
                    >
                      Try again
                    </button>
                  </div>
                )}

                {/* Posts */}
                <div className="space-y-4">
                  {posts.map((post) => (
                    <SHEconomyPostCard key={post.id} post={post} />
                  ))}
                </div>

                {/* Loading State */}
                {isLoading && posts.length === 0 && (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, index) => (
                      <div
                        key={index}
                        className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 animate-pulse"
                      >
                        <div className="flex items-start space-x-3 mb-4">
                          <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                          <div className="flex-1">
                            <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                            <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-full"></div>
                          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Empty State */}
                {!isLoading && posts.length === 0 && !error && (
                  <div className="text-center py-12">
                    <Hash className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No posts found
                    </h3>
                    <p className="text-gray-600">
                      No posts have been tagged with #{decodedTag} yet.
                    </p>
                  </div>
                )}

                {/* Load More */}
                {posts.length > 0 && hasMore && (
                  <div className="flex justify-center py-8">
                    {isLoading ? (
                      <div className="flex items-center space-x-3 text-gray-500">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-400"></div>
                        <span className="text-sm">Loading more posts...</span>
                      </div>
                    ) : (
                      <button
                        onClick={loadMore}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Load More
                      </button>
                    )}
                  </div>
                )}

                {/* End of Results */}
                {posts.length > 0 && !hasMore && !isLoading && (
                  <div className="text-center py-8">
                    <div className="text-gray-400 text-sm">
                      <div className="flex items-center justify-center space-x-2">
                        <div className="h-px bg-gray-200 flex-1"></div>
                        <span>You've reached the end</span>
                        <div className="h-px bg-gray-200 flex-1"></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="hidden lg:block lg:col-span-3">
              <div className="sticky top-20 space-y-6">
                <SHEconomySuggestionsSidebar />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AuthWrapper>
  )
}
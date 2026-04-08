"use client"

import PostCard from "./post-card"
import SortOptions from "@/components/Community/SortOptions"
import SuggestionCarousels from "./suggestion-carousels"

/**
 * Enhanced PostFeed Component - Real-time without loading states
 * Displays posts with real-time updates
 */
export default function PostFeed({ posts = [] }) {
  // Use real-time posts data passed as props
  const postsArray = Array.isArray(posts) ? posts : Object.values(posts || {})

  // Show empty state if no posts (without loading)
  if (postsArray.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C20.832 18.477 19.246 18 17.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Welcome to your feed!</h3>
            <p className="text-gray-600">Start creating posts or following people to see content here.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Sort/Filter Options */}
      <div className="hidden lg:block">
        <SortOptions />
      </div>

      {/* Suggestions Carousels */}
      <SuggestionCarousels />

      {/* Real-time Posts */}
      {postsArray.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      {/* End of feed message */}
      {postsArray.length > 0 && (
        <div className="text-center py-8">
          <div className="inline-flex items-center space-x-2 text-gray-500">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
            <span className="text-sm">All posts loaded</span>
          </div>
        </div>
      )}
    </div>
  )
}

"use client"

import { useRef, useCallback } from "react"
import { useSearchStore } from "@/stores/search-store"
import { UserResultCard } from "./user-result-card"
import { JobResultCard } from "./job-result-card"
import { NoResultsMessage } from "./no-results-message"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { formatResultCount } from "@/utils/search-utils"

/**
 * SearchResults Component - Displays search results with infinite scroll
 */
export function SearchResults() {
  const { searchQuery, searchType, results, loading, pagination, loadMore } = useSearchStore()

  const observerRef = useRef()
  const loadingRef = useRef()

  // Infinite scroll observer
  const lastElementRef = useCallback(
    (node) => {
      if (loading.search || loading.loadMore) return
      if (observerRef.current) observerRef.current.disconnect()

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          const currentPagination = pagination[searchType] || pagination.users
          if (currentPagination.hasMore) {
            loadMore()
          }
        }
      })

      if (node) observerRef.current.observe(node)
    },
    [loading.search, loading.loadMore, pagination, searchType, loadMore],
  )

  // Get current results based on search type
  const getCurrentResults = () => {
    switch (searchType) {
      case "people":
        return results.users || []
      case "jobs":
        return results.jobs || []
      default:
        return [...(results.users || []), ...(results.jobs || [])]
    }
  }

  const currentResults = getCurrentResults()
  const hasResults = currentResults.length > 0

  // Show loading spinner for initial search
  if (loading.search && !hasResults) {
    return (
      <div className="flex justify-center items-center py-12">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  // Show no results message
  if (!loading.search && !hasResults && searchQuery.trim()) {
    return <NoResultsMessage query={searchQuery} searchType={searchType} />
  }

  // Show empty state when no search query
  if (!searchQuery.trim()) {
    return (
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Start your search</h3>
          <p className="text-gray-600">Search for people, jobs, companies, and more to discover new opportunities.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {formatResultCount(currentResults.length, searchType === "all" ? "results" : searchType)}
          </h2>
          {searchQuery && (
            <p className="text-sm text-gray-600 mt-1">
              Results for "<span className="font-medium">{searchQuery}</span>"
            </p>
          )}
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {searchType === "all" ? (
          // Mixed results for "all" tab
          <>
            {/* People Results */}
            {results.users && results.users.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-md font-medium text-gray-900 border-b border-gray-200 pb-2">
                  People ({results.users.length})
                </h3>
                {results.users.slice(0, 3).map((user, index) => {
                  const isLast = index === results.users.length - 1
                  return (
                    <div
                      key={user.id}
                      ref={isLast ? lastElementRef : null}
                      className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
                    >
                      <UserResultCard user={user} />
                    </div>
                  )
                })}
                {results.users.length > 3 && (
                  <div className="text-center">
                    <button
                      onClick={() => useSearchStore.getState().setSearchType("people")}
                      className="text-blue-600 hover:text-blue-700 font-medium"
                    >
                      View all {results.users.length} people results
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Jobs Results */}
            {results.jobs && results.jobs.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-md font-medium text-gray-900 border-b border-gray-200 pb-2">
                  Jobs ({results.jobs.length})
                </h3>
                {results.jobs.slice(0, 3).map((job, index) => {
                  const isLast = index === results.jobs.length - 1
                  return (
                    <div
                      key={job.id}
                      ref={isLast ? lastElementRef : null}
                      className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
                    >
                      <JobResultCard job={job} />
                    </div>
                  )
                })}
                {results.jobs.length > 3 && (
                  <div className="text-center">
                    <button
                      onClick={() => useSearchStore.getState().setSearchType("jobs")}
                      className="text-blue-600 hover:text-blue-700 font-medium"
                    >
                      View all {results.jobs.length} job results
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          // Single type results
          currentResults.map((item, index) => {
            const isLast = index === currentResults.length - 1
            const isUser = item.full_name !== undefined

            return (
              <div
                key={item.id}
                ref={isLast ? lastElementRef : null}
                className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
              >
                {isUser ? <UserResultCard user={item} /> : <JobResultCard job={item} />}
              </div>
            )
          })
        )}
      </div>

      {/* Load More Indicator */}
      {loading.loadMore && (
        <div ref={loadingRef} className="flex justify-center py-6">
          <LoadingSpinner size="md" />
        </div>
      )}

      {/* End of Results */}
      {!loading.search && !loading.loadMore && hasResults && (
        <div className="text-center py-6 text-gray-500">
          <p>You've reached the end of the results</p>
        </div>
      )}
    </div>
  )
}

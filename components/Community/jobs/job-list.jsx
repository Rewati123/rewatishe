"use client"

import { useRef, useCallback } from "react"
import { useJobStore } from "@/stores/job-store"
import { JobCard } from "./job-card"
import { ApplicationCard } from "./application-card"
import { SavedJobCard } from "./saved-job-card"
import { PostedJobCard } from "./posted-job-card"
import { EmptyStateMessage } from "./empty-state-message"
import { LoadingSpinner } from "@/components/ui/loading-spinner"

/**
 * JobList Component - Displays list of jobs based on selected tab
 */
export function JobList() {
  const { jobs, userApplications, savedJobs, postedJobs, selectedTab, loading, pagination, loadMoreJobs } =
    useJobStore()

  const observerRef = useRef()
  const loadingRef = useRef()

  // Infinite scroll observer
  const lastJobElementRef = useCallback(
    (node) => {
      if (loading.jobs) return
      if (observerRef.current) observerRef.current.disconnect()

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && pagination.hasMore) {
          loadMoreJobs()
        }
      })

      if (node) observerRef.current.observe(node)
    },
    [loading.jobs, pagination.hasMore, loadMoreJobs],
  )

  // Get current data based on selected tab
  const getCurrentData = () => {
    switch (selectedTab) {
      case "applications":
        return userApplications
      case "saved":
        return savedJobs
      case "posted":
        return postedJobs
      default:
        return jobs
    }
  }

  // Get current component based on selected tab
  const getCurrentComponent = () => {
    switch (selectedTab) {
      case "applications":
        return ApplicationCard
      case "saved":
        return SavedJobCard
      case "posted":
        return PostedJobCard
      default:
        return JobCard
    }
  }

  const currentData = getCurrentData()
  const CurrentComponent = getCurrentComponent()

  // Show empty state if no data
  if (!loading.jobs && currentData.length === 0) {
    return <EmptyStateMessage tab={selectedTab} />
  }

  return (
    <div className="space-y-4">
      {/* Job Cards */}
      {currentData.map((item, index) => {
        const isLast = index === currentData.length - 1

        return (
          <div
            key={item.id}
            ref={isLast ? lastJobElementRef : null}
            className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
          >
            <CurrentComponent {...(selectedTab === "all" ? { job: item } : { [selectedTab.slice(0, -1)]: item })} />
          </div>
        )
      })}

      {/* Loading Indicator */}
      {loading.jobs && (
        <div ref={loadingRef} className="flex justify-center py-8">
          <LoadingSpinner size="md" />
        </div>
      )}

      {/* Load More Button (fallback for infinite scroll) */}
      {!loading.jobs && pagination.hasMore && currentData.length > 0 && (
        <div className="flex justify-center py-6">
          <button
            onClick={loadMoreJobs}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            Load More Jobs
          </button>
        </div>
      )}

      {/* End of Results */}
      {!loading.jobs && !pagination.hasMore && currentData.length > 0 && (
        <div className="text-center py-6 text-gray-500">
          <p>You've reached the end of the results</p>
        </div>
      )}
    </div>
  )
}

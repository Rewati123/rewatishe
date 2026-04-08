"use client"

import { useJobStore } from "@/stores/job-store"

/**
 * JobTabs Component - Navigation tabs for different job views
 */
export function JobTabs({ selectedTab, onTabChange }) {
  const { jobs, userApplications, savedJobs, postedJobs } = useJobStore()

  const tabs = [
    {
      id: "all",
      label: "All Jobs",
      count: jobs.length,
      description: "Browse all available jobs",
    },
    {
      id: "applications",
      label: "My Applications",
      count: userApplications.length,
      description: "Jobs you have applied to",
    },
    {
      id: "saved",
      label: "Saved Jobs",
      count: savedJobs.length,
      description: "Jobs you have saved",
    },
    {
      id: "posted",
      label: "Posted Jobs",
      count: postedJobs.length,
      description: "Jobs you have posted",
    },
  ]

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Mobile Tabs */}
      <div className="lg:hidden">
        <select
          value={selectedTab}
          onChange={(e) => onTabChange(e.target.value)}
          className="w-full p-3 border-0 bg-transparent text-sm font-medium focus:ring-0"
        >
          {tabs.map((tab) => (
            <option key={tab.id} value={tab.id}>
              {tab.label} ({tab.count})
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Tabs */}
      <div className="hidden lg:block">
        <nav className="flex space-x-1 p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`
                flex-1 px-4 py-3 text-sm font-medium rounded-md transition-colors duration-200
                ${
                  selectedTab === tab.id
                    ? "bg-blue-100 text-blue-700 shadow-sm"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }
              `}
              title={tab.description}
            >
              <div className="flex items-center justify-center space-x-2">
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`
                    px-2 py-1 text-xs rounded-full
                    ${selectedTab === tab.id ? "bg-blue-200 text-blue-800" : "bg-gray-200 text-gray-600"}
                  `}
                  >
                    {tab.count}
                  </span>
                )}
              </div>
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}

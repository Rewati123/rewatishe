"use client"

import { cn } from "@/lib/utils"
import { Users, Briefcase, Search } from "lucide-react"

/**
 * SearchTabs Component - Navigation tabs for search types
 */
export function SearchTabs({ selectedTab, onTabChange, results = {} }) {
  const tabs = [
    {
      id: "all",
      label: "All",
      icon: Search,
      count: (results.users?.length || 0) + (results.jobs?.length || 0),
    },
    {
      id: "people",
      label: "People",
      icon: Users,
      count: results.users?.length || 0,
    },
    {
      id: "jobs",
      label: "Jobs",
      icon: Briefcase,
      count: results.jobs?.length || 0,
    },
  ]

  return (
    <div className="border-b border-gray-200">
      <nav className="-mb-px flex space-x-8" aria-label="Search tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isSelected = selectedTab === tab.id

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "group inline-flex items-center py-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200",
                isSelected
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300",
              )}
            >
              <Icon
                className={cn("mr-2 w-4 h-4", isSelected ? "text-blue-500" : "text-gray-400 group-hover:text-gray-500")}
              />
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={cn(
                    "ml-2 py-0.5 px-2 rounded-full text-xs font-medium",
                    isSelected ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-600",
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </nav>
    </div>
  )
}

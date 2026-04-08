"use client"

import { use } from "react"
import AllActivity from "@/components/Community/profile/AllActivity"
import LinkedInSidebar from "@/components/Community/layout/sheconomy-sidebar"
import SuggestionsSidebar from "@/components/Community/layout/suggestions-sidebar"

export default function AllActivityPage({ params }) {
  const resolved = use(params)
  const { id } = resolved

  return (
    <div className="max-w-7xl mx-auto p-4 grid grid-cols-12 gap-4">
      {/* Left Sidebar */}
      <div className="hidden lg:block col-span-3 mt-12">
        <LinkedInSidebar />
      </div>

      {/* Main Content */}
      <div className="col-span-12 lg:col-span-6">
        <h1 className="text-xl font-bold mb-4">All Activity</h1>
        <AllActivity userId={id} />
      </div>

      {/* Right Sidebar */}
      <div className="hidden lg:block col-span-3 mt-12">
        <SuggestionsSidebar />
      </div>
    </div>
  )
}

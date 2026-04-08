"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

export default function AllActivity({ userId }) {
  const [activeTab, setActiveTab] = useState("Posts") // default
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)

  const tabs = ["Posts", "Comments", "Images", "Reactions"]

  // fetch data from supabase
  const fetchActivity = async (reset = false) => {
    if (!userId || loading || !hasMore) return

    setLoading(true)

    try {
      const { data: result, error } = await supabase
        .from("posts") // 👈 activeTab ke hisaab se table ya filter change kar sakte ho
        .select(
          `
          *,
          profiles:user_id (
            full_name,
            avatar_url,
            headline
          )
        `
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .range(page * 5, page * 5 + 4) // lazy loading (5 posts at a time)

      if (error) throw error

      if (reset) {
        setData(result || [])
      } else {
        setData((prev) => [...prev, ...(result || [])])
      }

      if (!result || result.length < 5) setHasMore(false)
    } catch (err) {
      console.error("Fetch error:", err)
    } finally {
      setLoading(false)
    }
  }

  // reset on tab change
  useEffect(() => {
    setPage(0)
    setHasMore(true)
    setData([])
    fetchActivity(true)
  }, [activeTab, userId])

  // lazy loading scroll
  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + window.scrollY >=
        document.body.offsetHeight - 200
      ) {
        if (!loading && hasMore) {
          setPage((prev) => prev + 1)
        }
      }
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [loading, hasMore])

  // load more when page changes
  useEffect(() => {
    if (page > 0) fetchActivity()
  }, [page])

  return (
    <div className="bg-white rounded-xl shadow p-4 mt-6">
      {/* Tabs */}
      <div className="flex gap-4 border-b pb-2 mb-4">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-full text-sm font-medium ${
              activeTab === tab
                ? "bg-green-100 text-green-700"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Activity Feed */}
      <div className="flex flex-col gap-4">
        {data.length === 0 && !loading && (
          <p className="text-gray-500 text-center py-6">
            No {activeTab.toLowerCase()} yet.
          </p>
        )}

        {data.map((item) => (
          <div
            key={item.id}
            className="border rounded-lg p-4 hover:shadow transition"
          >
            {/* Header */}
            <div className="flex gap-3 items-center mb-2">
              <img
                src={item.profiles?.avatar_url || "/default-avatar.png"}
                alt={item.profiles?.full_name}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div>
                <p className="font-semibold text-sm text-gray-900">
                  {item.profiles?.full_name}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(item.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Content */}
            <p className="text-sm text-gray-800 mb-2">{item.content}</p>
            {item.image_urls && (
              <img
                src={item.image_urls}
                alt="Post"
                className="rounded-lg w-full max-h-60 object-cover"
              />
            )}

            {/* Footer actions */}
            <div className="flex justify-between text-gray-500 text-sm mt-2">
              <span>👍 {item.likes_count || 0}</span>
              <span>💬 {item.comments_count || 0}</span>
              <span>🔁 {item.shares_count || 0}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Loader */}
      {loading && <p className="text-center py-4">Loading...</p>}
    </div>
  )
}

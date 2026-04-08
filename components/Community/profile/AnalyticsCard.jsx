"use client"

import { useEffect, useMemo, useState } from "react"
import { Users, BarChart2, Search } from "lucide-react"
import { supabase } from "@/lib/supabase"
import useAuthStore from "@/stores/authStore"

export default function AnalyticsCard({ userId, days = 7 }) {
  const { user } = useAuthStore()
  const targetUserId = useMemo(() => userId || user?.id || null, [userId, user?.id])
  const [loading, setLoading] = useState(false)
  const [metrics, setMetrics] = useState({ profileViews: 0, postImpressions: 0, searchAppearances: 0 })

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!targetUserId) return
      setLoading(true)
      const sinceIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

      let profileViews = 0
      // Try different schemas used across the repo to stay compatible
      const countWith = async (col, dateCol) => {
        try {
          let q = supabase
            .from("profile_views")
            .select("id", { count: "exact", head: true })
            .eq(col, targetUserId)
          if (dateCol) q = q.gte(dateCol, sinceIso)
          const { count, error } = await q
          if (!error && typeof count === "number") return count
        } catch (_) {}
        return null
      }
      const idCols = ["profile_user_id", "viewed_id", "profile_id"]
      const dateCols = ["created_at", "viewed_at", null]
      outer: for (const col of idCols) {
        for (const dcol of dateCols) {
          const c = await countWith(col, dcol)
          if (c !== null) { profileViews = c; break outer }
        }
      }

      // Post impressions: count post_views for posts authored by user
      let postImpressions = 0
      try {
        const { data: posts, error: postsErr } = await supabase
          .from("posts")
          .select("id")
          .eq("user_id", targetUserId)
          .gte("created_at", sinceIso)
        if (!postsErr && (posts?.length || 0) > 0) {
          const postIds = posts.map(p => p.id)
          const { count, error } = await supabase
            .from("post_views")
            .select("id", { count: "exact", head: true })
            .in("post_id", postIds)
            .gte("viewed_at", sinceIso)
          if (!error && typeof count === "number") postImpressions = count
        }
      } catch (_) {}

      // Search appearances: requires dedicated logging not present yet; default to 0
      const searchAppearances = 0

      setMetrics({ profileViews, postImpressions, searchAppearances })
      setLoading(false)
    }

    fetchAnalytics()
  }, [targetUserId, days])

  const cards = [
    {
      id: 1,
      icon: <Users className="w-5 h-5 text-blue-600" />,
      value: metrics.profileViews,
      label: "Profile views",
      desc: `Last ${days} days`,
    },
    {
      id: 2,
      icon: <BarChart2 className="w-5 h-5 text-green-600" />,
      value: metrics.postImpressions,
      label: "Post impressions",
      desc: `Last ${days} days`,
    },
    {
      id: 3,
      icon: <Search className="w-5 h-5 text-purple-600" />,
      value: metrics.searchAppearances,
      label: "Search appearances",
      desc: "Instrument to enable",
    },
  ]

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold mb-4">Analytics</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((item) => (
          <div key={item.id} className="flex flex-col border rounded-lg p-3 hover:shadow transition">
            <div className="flex items-center space-x-2">
              {item.icon}
              <p className="text-xl font-bold">{loading ? "—" : item.value}</p>
            </div>
            <p className="text-sm font-medium">{item.label}</p>
            <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

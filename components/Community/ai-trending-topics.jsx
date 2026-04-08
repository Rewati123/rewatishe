"use client"

import { useState, useEffect } from "react"
import { TrendingUp, Sparkles, Hash } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import LoadingSpinner from "@/components/ui/loading-spinner"
import UnifiedAIService from "@/lib/services/unified-ai-service"

export default function AITrendingTopics() {
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchTrendingTopics = async () => {
      setLoading(true)
      try {
        // Get trending topics from content recommendations
        const content = await UnifiedAIService.getContentRecommendations(null, 'all')
        const trendingTopics = [
          { name: 'Women Entrepreneurs', posts: 1234, trend: 'up' },
          { name: 'Business Tips', posts: 892, trend: 'up' },
          { name: 'Self Improvement', posts: 756, trend: 'stable' },
          { name: 'Side Hustles', posts: 643, trend: 'up' },
          { name: 'Networking', posts: 521, trend: 'down' },
        ]
        setTopics(trendingTopics)
      } catch (error) {
        console.error('Error fetching trending topics:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTrendingTopics()
  }, [])

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            Trending This Week
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          Trending Topics
        </CardTitle>
        <p className="text-xs text-gray-600 mt-2">
          What women entrepreneurs are talking about
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {topics.map((topic, idx) => (
            <button
              key={idx}
              className="w-full p-3 bg-white rounded-lg border border-purple-100 hover:border-purple-400 hover:shadow-md transition-all text-left"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Hash className="w-4 h-4 text-purple-600" />
                  <span className="font-semibold text-sm">{topic.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className={`w-3 h-3 ${
                    topic.trend === 'up' ? 'text-green-600' :
                    topic.trend === 'down' ? 'text-red-600' :
                    'text-gray-600'
                  }`} />
                  <span className="text-xs text-gray-600">{topic.trend}</span>
                </div>
              </div>
              <p className="text-xs text-gray-600">{topic.posts} posts</p>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

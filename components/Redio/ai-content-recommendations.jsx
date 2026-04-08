"use client"

import { useState, useEffect } from "react"
import { Sparkles, Music, TrendingUp } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import LoadingSpinner from "@/components/ui/loading-spinner"
import UnifiedAIService from "@/lib/services/unified-ai-service"
import useAuthStore from "@/stores/authStore"

export default function AIContentRecommendations({
  contentType = 'all',
  title = "Recommended For You",
  limit = 8
}) {
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState(contentType)
  const { profile } = useAuthStore()

  useEffect(() => {
    const fetchRecommendations = async () => {
      setLoading(true)
      try {
        const items = await UnifiedAIService.getContentRecommendations(
          profile?.id,
          activeTab
        )
        setRecommendations(Array.isArray(items) ? items.slice(0, limit) : [])
      } catch (error) {
        console.error("Error fetching content recommendations:", error)
        setRecommendations([])
      } finally {
        setLoading(false)
      }
    }

    if (profile?.id) {
      fetchRecommendations()
    }
  }, [profile?.id, activeTab, limit])

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-pink-50 to-red-50 border-pink-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Music className="w-5 h-5 text-pink-600" />
            {title}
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
    <Card className="bg-gradient-to-r from-pink-50 to-red-50 border-pink-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-pink-600" />
          {title}
        </CardTitle>
        <p className="text-xs text-gray-600 mt-2">
          Curated based on your listening history
        </p>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="shows">Shows</TabsTrigger>
            <TabsTrigger value="playlists">Playlists</TabsTrigger>
            <TabsTrigger value="artists">Artists</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-4">
            {recommendations.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {recommendations.map((item) => (
                  <div 
                    key={item.id} 
                    className="group cursor-pointer rounded-lg overflow-hidden bg-white hover:shadow-lg transition-shadow"
                  >
                    {item.image && (
                      <div className="aspect-square overflow-hidden bg-gray-200 relative">
                        <img 
                          src={item.image} 
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                          <Music className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    )}
                    <div className="p-3">
                      <p className="font-semibold text-sm line-clamp-2">{item.title}</p>
                      <p className="text-xs text-gray-600 mt-1 line-clamp-1">{item.artist || item.subtitle}</p>
                      {item.listeners && (
                        <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          {item.listeners} listeners
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-600 text-sm">
                No recommendations available yet. Start listening to get personalized suggestions!
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}

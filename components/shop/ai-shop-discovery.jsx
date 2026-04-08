"use client"

import { useState, useEffect } from "react"
import { Sparkles, Store, TrendingUp, Award } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import LoadingSpinner from "@/components/ui/loading-spinner"
import UnifiedAIService from "@/lib/services/unified-ai-service"
import useAuthStore from "@/stores/authStore"

export default function AIShopDiscovery() {
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(false)
  const { profile } = useAuthStore()

  useEffect(() => {
    const fetchRecommendations = async () => {
      setLoading(true)
      try {
        const shops = await UnifiedAIService.getProductRecommendations(
          profile?.id,
          { limit: 6, category: null }
        )
        setRecommendations(shops)
      } catch (error) {
        console.error('Error fetching shop recommendations:', error)
      } finally {
        setLoading(false)
      }
    }

    if (profile?.id) {
      fetchRecommendations()
    }
  }, [profile?.id])

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-600" />
            Discover Shops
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
    <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-600" />
          Women-Owned Shops You'll Love
        </CardTitle>
        <p className="text-xs text-gray-600 mt-2">
          Curated shops based on your interests
        </p>
      </CardHeader>
      <CardContent>
        {recommendations.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {recommendations.map((shop) => (
              <a
                key={shop.id}
                href={`/shops/${shop.id}`}
                className="group p-3 bg-white rounded-lg border border-amber-100 hover:border-amber-400 hover:shadow-md transition-all"
              >
                <div className="aspect-square mb-2 bg-gray-100 rounded overflow-hidden">
                  {shop.image && (
                    <img
                      src={shop.image}
                      alt={shop.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  )}
                </div>
                <p className="text-xs font-semibold line-clamp-2">{shop.title}</p>
                <p className="text-xs text-gray-600 mt-1 flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  {shop.rating || 4.5} ★
                </p>
              </a>
            ))}
          </div>
        ) : (
          <p className="text-center py-8 text-gray-600 text-sm">
            No recommendations available yet
          </p>
        )}
      </CardContent>
    </Card>
  )
}

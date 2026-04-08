'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Star, TrendingUp, Zap } from 'lucide-react'
import { AIRankingService } from '@/lib/services/ai-ranking-service'
import { useAuth } from '@/hooks/useAuth'
import SmartProductCard from './SmartProductCard'

export default function AIProductShowcase({ 
  category = null,
  categoryId = null,
  searchQuery = null,
  limit = 12,
  showLocationBadge = true 
}) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [isAIRanked, setIsAIRanked] = useState(false)
  const [userLocation, setUserLocation] = useState(null)
  const { user } = useAuth()

  useEffect(() => {
    loadAIRankedProducts()
  }, [category, searchQuery, user])

  const loadAIRankedProducts = async () => {
    setLoading(true)
    try {
      const result = await AIRankingService.getRankedProducts({
        userId: user?.id,
        category,
        categoryId,
        searchQuery,
        limit
      })

      if (result.success) {
        setProducts(result.data)
        setIsAIRanked(result.isAIRanked)
      }
    } catch (error) {
      console.error('Error loading AI ranked products:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price)
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <div className="aspect-square bg-gray-200 rounded-t-lg" />
            <CardContent className="p-4">
              <div className="h-4 bg-gray-200 rounded mb-2" />
              <div className="h-3 bg-gray-200 rounded mb-2" />
              <div className="h-4 bg-gray-200 rounded w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">


      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product, index) => (
          <SmartProductCard
            key={product.id}
            product={product}
            index={index}
            showLocationBadge={showLocationBadge}
            showAIBadge={isAIRanked}
          />
        ))}
      </div>

      {/* No Products Message */}
      {!loading && products.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No products found matching your criteria</p>
          </div>
          <Button 
            variant="outline" 
            onClick={loadAIRankedProducts}
          >
            Refresh Recommendations
          </Button>
        </div>
      )}
    </div>
  )
}
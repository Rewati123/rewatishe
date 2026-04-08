"use client"

import { useState, useEffect } from "react"
import { Lightbulb, CheckCircle2, TrendingUp, AlertCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import LoadingSpinner from "@/components/ui/loading-spinner"
import UnifiedAIService from "@/lib/services/unified-ai-service"

export default function AIListingAssistant({ 
  listing = {},
  onOptimizationApply = () => {},
  show = true
}) {
  const [optimizations, setOptimizations] = useState([])
  const [tags, setTags] = useState([])
  const [pricingInsights, setPricingInsights] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!show || !listing.title) return

    const fetchAssistance = async () => {
      setLoading(true)
      try {
        // Get optimization suggestions
        const suggestions = await UnifiedAIService.getListingOptimizations({
          title: listing.title,
          description: listing.description,
          category: listing.category,
          price: listing.price
        })
        setOptimizations(Array.isArray(suggestions) ? suggestions : [])

        // Get auto-generated tags
        const autoTags = await UnifiedAIService.getAutoTags(
          `${listing.title} ${listing.description}`,
          'listing'
        )
        setTags(autoTags)

        // Get pricing suggestions
        if (listing.category) {
          const pricing = await UnifiedAIService.getPricingSuggestions(
            listing.category,
            listing.competitorItems || []
          )
          setPricingInsights(pricing)
        }
      } catch (error) {
        console.error("Error getting listing assistance:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchAssistance()
  }, [listing, show])

  if (!show) return null

  return (
    <div className="space-y-4">
      {/* Optimizations */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-blue-600" />
            Listing Optimizations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading ? (
            <div className="flex justify-center py-4">
              <LoadingSpinner />
            </div>
          ) : optimizations.length > 0 ? (
            optimizations.map((opt, idx) => (
              <Alert key={idx} className="border-blue-200 bg-white">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-sm">{opt}</AlertDescription>
              </Alert>
            ))
          ) : (
            <p className="text-sm text-gray-600">Your listing looks great!</p>
          )}
        </CardContent>
      </Card>

      {/* Auto Tags */}
      {tags.length > 0 && (
        <Card className="border-purple-200 bg-purple-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              Suggested Tags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag, idx) => (
                <Badge key={idx} variant="secondary" className="bg-white border border-purple-200">
                  {tag}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pricing Insights */}
      {pricingInsights && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-600" />
              Pricing Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {pricingInsights.recommendedPrice && (
              <div className="flex justify-between">
                <span className="text-gray-600">Recommended Price:</span>
                <span className="font-semibold text-green-700">₹{pricingInsights.recommendedPrice}</span>
              </div>
            )}
            {pricingInsights.priceRange && (
              <div className="flex justify-between">
                <span className="text-gray-600">Market Range:</span>
                <span className="font-semibold text-gray-700">
                  ₹{pricingInsights.priceRange.min} - ₹{pricingInsights.priceRange.max}
                </span>
              </div>
            )}
            {pricingInsights.competitivenessScore && (
              <div className="flex justify-between">
                <span className="text-gray-600">Competitiveness:</span>
                <span className="font-semibold text-blue-700">{pricingInsights.competitivenessScore}%</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

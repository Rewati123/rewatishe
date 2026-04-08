"use client"

import { useState, useEffect } from 'react'
import { Package, Image, DollarSign, Search, TrendingUp, Tag, Star, AlertTriangle } from 'lucide-react'
import RecommendationCard from './RecommendationCard'
import preAIRecommendationService from '@/lib/services/pre-ai-recommendation-service'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

const ListingRecommendations = ({ 
  listingData = {},
  shopProfile = {},
  variant = "card", // card, inline, sidebar
  onApplyRecommendation = null,
  className = ""
}) => {
  const [recommendations, setRecommendations] = useState([])
  const [optimizationScore, setOptimizationScore] = useState(0)

  useEffect(() => {
    const result = preAIRecommendationService.getListingRecommendations(listingData, shopProfile)
    setRecommendations(result.recommendations || [])
    
    // Calculate optimization score
    const score = calculateListingOptimizationScore(listingData)
    setOptimizationScore(score)
  }, [listingData, shopProfile])

  const handleApplyRecommendation = (recommendation) => {
    if (onApplyRecommendation) {
      onApplyRecommendation(recommendation)
    }

    // Handle specific actions
    switch (recommendation.type) {
      case 'improve_title':
        // Focus on title field
        document.querySelector('[data-field="title"]')?.focus()
        break
      case 'expand_description':
        // Focus on description field
        document.querySelector('[data-field="description"]')?.focus()
        break
      case 'add_images':
        // Trigger image upload
        document.querySelector('[data-image-upload]')?.click()
        break
      case 'add_tags':
        // Focus on tags field and suggest tags
        document.querySelector('[data-field="tags"]')?.focus()
        break
      default:
        break
    }
  }

  if (recommendations.length === 0) return null

  // Inline variant for listing form
  if (variant === "inline") {
    const criticalRecs = recommendations.filter(r => r.priority === 'critical' || r.priority === 'high')
    
    if (criticalRecs.length === 0) return null

    return (
      <div className={`bg-yellow-50 border border-yellow-200 rounded-lg p-3 ${className}`}>
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-yellow-800 mb-2">
              Improve Your Listing
            </h4>
            <div className="space-y-2">
              {criticalRecs.slice(0, 2).map((rec, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-yellow-700">{rec.title}</span>
                  <button
                    onClick={() => handleApplyRecommendation(rec)}
                    className="text-xs bg-yellow-600 text-white px-2 py-1 rounded hover:bg-yellow-700 transition-colors"
                  >
                    Fix
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Sidebar variant for listing creation
  if (variant === "sidebar") {
    return (
      <div className={`bg-white rounded-lg p-4 border border-gray-200 ${className}`}>
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-medium text-gray-900">Listing Optimization</h4>
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-semibold">{optimizationScore}%</span>
          </div>
        </div>
        
        <Progress value={optimizationScore} className="mb-3" />
        
        <div className="space-y-2">
          {recommendations.slice(0, 3).map((rec, index) => (
            <div key={index} className="p-2 bg-gray-50 rounded border border-gray-200">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">{rec.title}</div>
                  <div className="text-xs text-gray-600 mt-1">{rec.description}</div>
                </div>
                <button
                  onClick={() => handleApplyRecommendation(rec)}
                  className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 transition-colors flex-shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>
          ))}
        </div>
        
        {recommendations.length > 3 && (
          <button className="w-full mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium">
            View All ({recommendations.length})
          </button>
        )}
      </div>
    )
  }

  // Full card view
  return (
    <RecommendationCard
      recommendations={recommendations}
      title={`Listing Optimization (${optimizationScore}% optimized)`}
      onApply={handleApplyRecommendation}
      className={className}
    />
  )
}

// Listing optimization checklist
export const ListingOptimizationChecklist = ({ listingData = {}, onItemClick = null }) => {
  const [checklist, setChecklist] = useState([])
  const [optimizationScore, setOptimizationScore] = useState(0)

  useEffect(() => {
    const checklistItems = [
      {
        id: 'title',
        title: 'Descriptive title (10+ characters)',
        completed: !!(listingData.title && listingData.title.length >= 10),
        priority: 'critical',
        category: 'basic'
      },
      {
        id: 'description',
        title: 'Detailed description (100+ characters)',
        completed: !!(listingData.description && listingData.description.length >= 100),
        priority: 'high',
        category: 'basic'
      },
      {
        id: 'images',
        title: 'At least 3 product images',
        completed: !!(listingData.images && listingData.images.length >= 3),
        priority: 'high',
        category: 'media'
      },
      {
        id: 'price',
        title: 'Competitive pricing set',
        completed: !!(listingData.price && listingData.price > 0),
        priority: 'high',
        category: 'pricing'
      },
      {
        id: 'tags',
        title: 'Relevant tags (3+ tags)',
        completed: !!(listingData.tags && listingData.tags.length >= 3),
        priority: 'medium',
        category: 'seo'
      },
      {
        id: 'category',
        title: 'Category selected',
        completed: !!listingData.category,
        priority: 'medium',
        category: 'basic'
      },
      {
        id: 'meta_description',
        title: 'SEO meta description',
        completed: !!listingData.meta_description,
        priority: 'low',
        category: 'seo'
      },
      {
        id: 'variations',
        title: 'Product variations (if applicable)',
        completed: !!(listingData.variations && listingData.variations.length > 0),
        priority: 'low',
        category: 'advanced'
      }
    ]

    setChecklist(checklistItems)
    setOptimizationScore(calculateListingOptimizationScore(listingData))
  }, [listingData])

  const completedItems = checklist.filter(item => item.completed).length
  const totalItems = checklist.length

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'basic': return <Package className="h-4 w-4 text-blue-600" />
      case 'media': return <Image className="h-4 w-4 text-green-600" />
      case 'pricing': return <DollarSign className="h-4 w-4 text-orange-600" />
      case 'seo': return <Search className="h-4 w-4 text-purple-600" />
      case 'advanced': return <TrendingUp className="h-4 w-4 text-red-600" />
      default: return <Package className="h-4 w-4 text-gray-600" />
    }
  }

  const groupedChecklist = checklist.reduce((groups, item) => {
    const category = item.category
    if (!groups[category]) groups[category] = []
    groups[category].push(item)
    return groups
  }, {})

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Optimization Checklist</h3>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">
            {completedItems}/{totalItems} completed
          </span>
          <Badge variant={optimizationScore >= 80 ? "default" : "secondary"}>
            {optimizationScore}%
          </Badge>
        </div>
      </div>
      
      <Progress value={(completedItems / totalItems) * 100} className="mb-4" />
      
      <div className="space-y-4">
        {Object.entries(groupedChecklist).map(([category, items]) => (
          <div key={category}>
            <h4 className="font-medium text-sm text-gray-900 mb-2 capitalize flex items-center gap-2">
              {getCategoryIcon(category)}
              {category.replace('_', ' ')}
            </h4>
            <div className="space-y-2 ml-6">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${
                    item.completed 
                      ? 'bg-green-50 border border-green-200' 
                      : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'
                  }`}
                  onClick={() => onItemClick?.(item)}
                >
                  <div className={`flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center ${
                    item.completed 
                      ? 'bg-green-500 border-green-500' 
                      : 'border-gray-300'
                  }`}>
                    {item.completed && <span className="text-white text-xs">✓</span>}
                  </div>
                  
                  <div className="flex-1">
                    <div className={`text-sm ${
                      item.completed ? 'text-green-800 line-through' : 'text-gray-900'
                    }`}>
                      {item.title}
                    </div>
                    <div className="text-xs text-gray-500">
                      {item.priority === 'critical' && '🚨 Critical'}
                      {item.priority === 'high' && '🔥 High priority'}
                      {item.priority === 'medium' && '⚡ Medium priority'}
                      {item.priority === 'low' && '✨ Nice to have'}
                    </div>
                  </div>
                  
                  {!item.completed && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onItemClick?.(item)
                      }}
                      className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700 transition-colors"
                    >
                      Fix
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Amazon-style listing insights
export const ListingInsights = ({ listingData = {}, salesData = {} }) => {
  const insights = [
    {
      icon: <Search className="h-4 w-4 text-blue-600" />,
      label: "SEO Score",
      value: calculateSEOScore(listingData),
      description: "Based on title, description, and tags"
    },
    {
      icon: <Image className="h-4 w-4 text-green-600" />,
      label: "Image Quality",
      value: calculateImageScore(listingData),
      description: "Number and quality of product images"
    },
    {
      icon: <DollarSign className="h-4 w-4 text-orange-600" />,
      label: "Price Competitiveness",
      value: calculatePriceScore(listingData),
      description: "Compared to similar products"
    },
    {
      icon: <TrendingUp className="h-4 w-4 text-purple-600" />,
      label: "Conversion Potential",
      value: calculateConversionScore(listingData),
      description: "Based on listing completeness"
    }
  ]

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <h4 className="font-medium text-gray-900 mb-4">📊 Listing Insights</h4>
      <div className="grid grid-cols-2 gap-4">
        {insights.map((insight, index) => (
          <div key={index} className="text-center">
            <div className="flex items-center justify-center mb-2">
              {insight.icon}
            </div>
            <div className="text-lg font-bold text-gray-900">{insight.value}%</div>
            <div className="text-xs font-medium text-gray-700">{insight.label}</div>
            <div className="text-xs text-gray-500 mt-1">{insight.description}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Helper functions
function calculateListingOptimizationScore(listing) {
  let score = 0
  
  // Basic information (40 points)
  if (listing.title && listing.title.length >= 10) score += 15
  if (listing.description && listing.description.length >= 100) score += 15
  if (listing.category) score += 10
  
  // Media (25 points)
  if (listing.images && listing.images.length >= 1) score += 10
  if (listing.images && listing.images.length >= 3) score += 15
  
  // Pricing (15 points)
  if (listing.price && listing.price > 0) score += 15
  
  // SEO and discoverability (20 points)
  if (listing.tags && listing.tags.length >= 3) score += 10
  if (listing.meta_description) score += 5
  if (listing.meta_title) score += 5
  
  return Math.min(score, 100)
}

function calculateSEOScore(listing) {
  let score = 0
  if (listing.title && listing.title.length >= 10) score += 30
  if (listing.description && listing.description.length >= 100) score += 30
  if (listing.tags && listing.tags.length >= 3) score += 25
  if (listing.meta_description) score += 15
  return Math.min(score, 100)
}

function calculateImageScore(listing) {
  const imageCount = listing.images?.length || 0
  if (imageCount === 0) return 0
  if (imageCount >= 5) return 100
  return Math.min((imageCount / 5) * 100, 100)
}

function calculatePriceScore(listing) {
  // Simplified price competitiveness score
  if (!listing.price) return 0
  // This would normally compare against market data
  return 75 // Placeholder
}

function calculateConversionScore(listing) {
  let score = 0
  if (listing.title) score += 20
  if (listing.description) score += 20
  if (listing.images?.length > 0) score += 30
  if (listing.price) score += 20
  if (listing.tags?.length > 0) score += 10
  return Math.min(score, 100)
}

export default ListingRecommendations

"use client"

import { useState, useEffect } from 'react'
import { Lightbulb, TrendingUp, Users, Hash, Image, Clock } from 'lucide-react'
import RecommendationCard from './RecommendationCard'
import preAIRecommendationService from '@/lib/services/pre-ai-recommendation-service'
import useAuthStore from '@/stores/authStore'

const PostComposerRecommendations = ({ 
  content = "", 
  postType = "update", 
  onApplyRecommendation = null,
  variant = "inline" // inline, sidebar, popup
}) => {
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(false)
  const { profile } = useAuthStore()

  useEffect(() => {
    const fetchRecommendations = async () => {
      if (!profile) return

      setLoading(true)
      try {
        const context = {
          userProfile: profile,
          time: new Date(),
          industry: profile.industry,
          postType,
          content
        }

        const result = preAIRecommendationService.getPostCreationRecommendations(context)
        setRecommendations(result.recommendations || [])
      } catch (error) {
        console.error('Error fetching post recommendations:', error)
      } finally {
        setLoading(false)
      }
    }

    // Debounce recommendations fetch
    const timeoutId = setTimeout(fetchRecommendations, 300)
    return () => clearTimeout(timeoutId)
  }, [profile, postType, content])

  const handleApplyRecommendation = (recommendation) => {
    if (onApplyRecommendation) {
      onApplyRecommendation(recommendation)
    }

    // Handle specific recommendation types
    switch (recommendation.type) {
      case 'add_media':
        // Trigger media upload
        document.querySelector('[data-media-upload]')?.click()
        break
      case 'use_hashtags':
        // Insert trending hashtags
        if (recommendation.suggestions) {
          const hashtags = recommendation.suggestions.slice(0, 3).map(tag => `#${tag}`).join(' ')
          if (onApplyRecommendation) {
            onApplyRecommendation({
              type: 'insert_text',
              text: ` ${hashtags}`,
              position: 'end'
            })
          }
        }
        break
      case 'ask_question':
        // Insert question starter
        if (onApplyRecommendation) {
          onApplyRecommendation({
            type: 'insert_text',
            text: recommendation.example || "What's your experience with this?",
            position: 'end'
          })
        }
        break
      default:
        break
    }
  }

  if (loading || recommendations.length === 0) {
    return null
  }

  // Quick suggestion pills for inline variant
  if (variant === "pills") {
    return (
      <div className="flex flex-wrap gap-2 mt-2">
        {recommendations.slice(0, 4).map((rec, index) => (
          <button
            key={index}
            onClick={() => handleApplyRecommendation(rec)}
            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-full text-sm transition-colors"
          >
            <Lightbulb className="h-3 w-3" />
            {rec.title}
          </button>
        ))}
      </div>
    )
  }

  return (
    <RecommendationCard
      recommendations={recommendations}
      title="💡 Post Suggestions"
      variant={variant}
      onApply={handleApplyRecommendation}
      className="mt-3"
    />
  )
}

// Smart insights component for post composer
export const PostComposerInsights = ({ content, mediaFiles = [], visibility = "public" }) => {
  const [insights, setInsights] = useState(null)
  const { profile } = useAuthStore()

  useEffect(() => {
    if (!content && mediaFiles.length === 0) {
      setInsights(null)
      return
    }

    const context = {
      userProfile: profile,
      content,
      hasMedia: mediaFiles.length > 0,
      mediaTypes: mediaFiles.map(f => f.type),
      visibility,
      time: new Date()
    }

    const recommendations = preAIRecommendationService.getPostCreationRecommendations(context)
    
    // Generate insights based on content
    const contentInsights = {
      estimatedReach: calculateEstimatedReach(content, mediaFiles, visibility, profile),
      bestTime: getOptimalPostingTime(),
      engagementTips: recommendations.recommendations
        .filter(r => r.category === 'engagement')
        .slice(0, 2)
    }

    setInsights(contentInsights)
  }, [content, mediaFiles, visibility, profile])

  if (!insights) return null

  return (
    <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
      <div className="flex items-center gap-2 mb-2">
        <TrendingUp className="h-4 w-4 text-blue-600" />
        <span className="text-sm font-medium text-gray-900">Post Insights</span>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Users className="h-3 w-3 text-gray-500" />
          <span className="text-gray-600">Est. reach: </span>
          <span className="font-medium text-gray-900">{insights.estimatedReach}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <Clock className="h-3 w-3 text-gray-500" />
          <span className="text-gray-600">Best time: </span>
          <span className="font-medium text-gray-900">{insights.bestTime}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <Image className="h-3 w-3 text-gray-500" />
          <span className="text-gray-600">Media boost: </span>
          <span className="font-medium text-green-600">
            {mediaFiles.length > 0 ? '+2.3x' : 'Add media'}
          </span>
        </div>
      </div>

      {insights.engagementTips.length > 0 && (
        <div className="mt-2 pt-2 border-t border-blue-200">
          <p className="text-xs text-gray-600 mb-1">Quick tips:</p>
          <div className="flex flex-wrap gap-1">
            {insights.engagementTips.map((tip, index) => (
              <span key={index} className="inline-flex items-center gap-1 px-2 py-1 bg-white rounded text-xs text-gray-700">
                💡 {tip.title}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Helper functions
function calculateEstimatedReach(content, mediaFiles, visibility, profile) {
  let baseReach = profile?.follower_count || 100
  
  // Apply multipliers
  if (mediaFiles.length > 0) baseReach *= 2.3
  if (content?.includes('#')) baseReach *= 1.7
  if (content?.includes('?')) baseReach *= 1.4
  if (visibility === 'public') baseReach *= 1.5
  
  if (baseReach < 1000) return `${Math.round(baseReach)}`
  if (baseReach < 10000) return `${(baseReach / 1000).toFixed(1)}K`
  return `${Math.round(baseReach / 1000)}K`
}

function getOptimalPostingTime() {
  const hour = new Date().getHours()
  const optimalHours = [8, 12, 17] // 8AM, 12PM, 5PM
  
  const nextOptimal = optimalHours.find(h => h > hour) || optimalHours[0]
  return `${nextOptimal}:00`
}

export default PostComposerRecommendations

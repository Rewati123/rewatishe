"use client"

import { useState, useEffect } from 'react'
import { User, Upload, Edit, MapPin, Globe, Star, CheckCircle } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import RecommendationCard from './RecommendationCard'
import preAIRecommendationService from '@/lib/services/pre-ai-recommendation-service'
import useAuthStore from '@/stores/authStore'

const ProfileRecommendations = ({ 
  variant = "card", // card, banner, widget
  onApplyRecommendation = null,
  className = ""
}) => {
  const [recommendations, setRecommendations] = useState([])
  const [completionScore, setCompletionScore] = useState(0)
  const { profile } = useAuthStore()

  useEffect(() => {
    if (!profile) return

    const result = preAIRecommendationService.getProfileRecommendations(profile)
    setRecommendations(result.recommendations || [])
    setCompletionScore(result.completionScore || 0)
  }, [profile])

  const handleApplyRecommendation = (recommendation) => {
    if (onApplyRecommendation) {
      onApplyRecommendation(recommendation)
    }

    // Handle specific recommendation actions
    switch (recommendation.action) {
      case 'upload_avatar':
        document.querySelector('[data-avatar-upload]')?.click()
        break
      case 'edit_headline':
        // Open headline edit modal/field
        document.querySelector('[data-edit-headline]')?.click()
        break
      case 'edit_bio':
        // Open bio edit modal/field
        document.querySelector('[data-edit-bio]')?.click()
        break
      case 'edit_location':
        // Open location edit modal/field
        document.querySelector('[data-edit-location]')?.click()
        break
      default:
        break
    }
  }

  if (!profile || recommendations.length === 0) return null

  // Profile completion banner
  if (variant === "banner") {
    const highPriorityRecs = recommendations.filter(r => r.priority === 'high').slice(0, 3)
    
    if (completionScore >= 90 || highPriorityRecs.length === 0) return null

    return (
      <div className={`bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200 ${className}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <User className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-gray-900">Complete Your Profile</h3>
              <span className="text-sm text-gray-600">({completionScore}% complete)</span>
            </div>
            
            <Progress value={completionScore} className="mb-3 h-2" />
            
            <div className="space-y-2">
              {highPriorityRecs.map((rec, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    <span className="text-sm text-gray-800">{rec.title}</span>
                  </div>
                  <button
                    onClick={() => handleApplyRecommendation(rec)}
                    className="text-xs bg-blue-600 text-white px-3 py-1 rounded-full hover:bg-blue-700 transition-colors"
                  >
                    Fix Now
                  </button>
                </div>
              ))}
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{completionScore}%</div>
            <div className="text-xs text-gray-600">Complete</div>
          </div>
        </div>
      </div>
    )
  }

  // Compact widget for dashboard
  if (variant === "widget") {
    return (
      <div className={`bg-white rounded-lg p-4 border border-gray-200 ${className}`}>
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-medium text-gray-900">Profile Strength</h4>
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-semibold">{completionScore}%</span>
          </div>
        </div>
        
        <Progress value={completionScore} className="mb-3" />
        
        <div className="space-y-2">
          {recommendations.slice(0, 2).map((rec, index) => (
            <div key={index} className="flex items-center justify-between text-sm">
              <span className="text-gray-700">{rec.title}</span>
              <button
                onClick={() => handleApplyRecommendation(rec)}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Add
              </button>
            </div>
          ))}
        </div>
        
        {recommendations.length > 2 && (
          <button className="w-full mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium">
            View All Suggestions ({recommendations.length})
          </button>
        )}
      </div>
    )
  }

  // Full card view
  return (
    <RecommendationCard
      recommendations={recommendations}
      title={`Profile Optimization (${completionScore}% complete)`}
      onApply={handleApplyRecommendation}
      className={className}
    />
  )
}

// Profile completion checklist component
export const ProfileCompletionChecklist = ({ onItemClick = null }) => {
  const [checklist, setChecklist] = useState([])
  const [completionScore, setCompletionScore] = useState(0)
  const { profile } = useAuthStore()

  useEffect(() => {
    if (!profile) return

    const result = preAIRecommendationService.getProfileRecommendations(profile)
    setCompletionScore(result.completionScore || 0)
    
    // Convert recommendations to checklist format
    const checklistItems = [
      {
        id: 'avatar',
        title: 'Add profile photo',
        completed: !!profile.avatar_url,
        priority: 'high',
        action: 'upload_avatar'
      },
      {
        id: 'headline',
        title: 'Write compelling headline',
        completed: !!(profile.headline && profile.headline.length >= 10),
        priority: 'high',
        action: 'edit_headline'
      },
      {
        id: 'bio',
        title: 'Add detailed bio',
        completed: !!(profile.bio && profile.bio.length >= 50),
        priority: 'medium',
        action: 'edit_bio'
      },
      {
        id: 'location',
        title: 'Add location',
        completed: !!profile.location,
        priority: 'medium',
        action: 'edit_location'
      },
      {
        id: 'website',
        title: 'Add website/portfolio',
        completed: !!profile.website_url,
        priority: 'low',
        action: 'edit_website'
      },
      {
        id: 'cover',
        title: 'Add cover image',
        completed: !!profile.cover_url,
        priority: 'low',
        action: 'upload_cover'
      }
    ]

    setChecklist(checklistItems)
  }, [profile])

  const completedItems = checklist.filter(item => item.completed).length
  const totalItems = checklist.length

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Profile Checklist</h3>
        <span className="text-sm text-gray-600">
          {completedItems}/{totalItems} completed
        </span>
      </div>
      
      <Progress value={(completedItems / totalItems) * 100} className="mb-4" />
      
      <div className="space-y-3">
        {checklist.map((item) => (
          <div
            key={item.id}
            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
              item.completed 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-gray-50 hover:bg-gray-100 border border-gray-200'
            }`}
            onClick={() => onItemClick?.(item)}
          >
            <div className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
              item.completed 
                ? 'bg-green-500 border-green-500' 
                : 'border-gray-300'
            }`}>
              {item.completed && <CheckCircle className="w-3 h-3 text-white" />}
            </div>
            
            <div className="flex-1">
              <div className={`text-sm font-medium ${
                item.completed ? 'text-green-800 line-through' : 'text-gray-900'
              }`}>
                {item.title}
              </div>
              <div className="text-xs text-gray-500">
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
                Add
              </button>
            )}
          </div>
        ))}
      </div>
      
      {completedItems === totalItems && (
        <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center gap-2 text-green-800">
            <CheckCircle className="h-5 w-5" />
            <span className="font-medium">Profile Complete!</span>
          </div>
          <p className="text-sm text-green-700 mt-1">
            Your profile is now optimized for maximum visibility and engagement.
          </p>
        </div>
      )}
    </div>
  )
}

// Profile optimization tips
export const ProfileOptimizationTips = () => {
  const tips = [
    {
      icon: <Upload className="h-4 w-4 text-blue-600" />,
      title: "Use a professional photo",
      description: "Profiles with photos get 14x more views"
    },
    {
      icon: <Edit className="h-4 w-4 text-green-600" />,
      title: "Write a compelling headline",
      description: "Include keywords related to your expertise"
    },
    {
      icon: <MapPin className="h-4 w-4 text-orange-600" />,
      title: "Add your location",
      description: "Helps with local networking opportunities"
    },
    {
      icon: <Globe className="h-4 w-4 text-purple-600" />,
      title: "Include relevant links",
      description: "Website, portfolio, or social media profiles"
    }
  ]

  return (
    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
      <h4 className="font-medium text-gray-900 mb-3">💡 Optimization Tips</h4>
      <div className="space-y-3">
        {tips.map((tip, index) => (
          <div key={index} className="flex items-start gap-3">
            {tip.icon}
            <div>
              <div className="text-sm font-medium text-gray-900">{tip.title}</div>
              <div className="text-xs text-gray-600">{tip.description}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ProfileRecommendations

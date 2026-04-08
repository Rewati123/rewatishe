"use client"

import { useState } from 'react'
import { 
  Heart, 
  MessageCircle, 
  Repeat2, 
  Send, 
  PartyPopper,
  Trophy,
  Star,
  Sparkles,
  Gift,
  Calendar,
  Clock,
  Users,
  ThumbsUp,
  Award
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import CelebrateButton from "@/components/ui/celebrate-button"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"

const CELEBRATION_TYPES = {
  'birthday': { icon: Gift, color: 'bg-pink-500', label: 'Birthday' },
  'promotion': { icon: Trophy, color: 'bg-yellow-500', label: 'Promotion' },
  'job_change': { icon: Star, color: 'bg-blue-500', label: 'New Job' },
  'work_anniversary': { icon: Award, color: 'bg-purple-500', label: 'Work Anniversary' },
  'achievement': { icon: Trophy, color: 'bg-green-500', label: 'Achievement' },
  'milestone': { icon: Sparkles, color: 'bg-indigo-500', label: 'Milestone' },
  'graduation': { icon: Award, color: 'bg-red-500', label: 'Graduation' },
  'default': { icon: PartyPopper, color: 'bg-orange-500', label: 'Celebration' }
}

export default function CelebrationPostCard({ 
  post, 
  author, 
  isExpanded, 
  shouldTruncate, 
  displayContent,
  onExpandToggle, 
  onProfileClick,
  onArticleClick, 
  getVisibilityIcon,
  children 
}) {
  const [showReactions, setShowReactions] = useState(false)
  
  // Extract celebration data
  const celebrationType = post?.celebration_type || 'default'
  const celebrationData = CELEBRATION_TYPES[celebrationType] || CELEBRATION_TYPES.default
  const { icon: CelebrationIcon, color, label } = celebrationData
  
  // Get celebration details
  const celebrationTitle = post?.celebration_title || post?.title
  const celebrationDate = post?.celebration_date || post?.event_date
  const achievementDetails = post?.achievement_details || post?.details
  
  const getTimeAgo = () => {
    if (!post?.created_at) return ''
    try {
      return formatTimeAgo(post.created_at)
    } catch {
      return ''
    }
  }

  return (
    <Card className="w-full bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 mb-4">
      <CardContent className="p-0">
        {/* Celebration Header Banner */}
        <div className={`${color} bg-gradient-to-r p-4 text-white relative overflow-hidden`}>
          <div className="absolute inset-0 bg-black bg-opacity-10"></div>
          <div className="relative z-10 flex items-center gap-3">
            <div className="bg-white bg-opacity-20 p-2 rounded-full">
              <CelebrationIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{label}</h3>
              {celebrationTitle && (
                <p className="text-sm opacity-90 mt-1">{celebrationTitle}</p>
              )}
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute -top-2 -right-2 opacity-20">
            <Sparkles className="w-12 h-12" />
          </div>
          <div className="absolute -bottom-1 -left-1 opacity-20">
            <PartyPopper className="w-8 h-8" />
          </div>
        </div>

        {/* Author Section */}
        <div className="p-4 pb-2">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <Avatar 
                className="w-12 h-12 cursor-pointer ring-2 ring-offset-2 ring-gray-100" 
                onClick={onProfileClick}
              >
                <AvatarImage src={author?.avatar} alt={author?.name} />
                <AvatarFallback className="bg-gradient-to-br from-pink-500 to-purple-600 text-white font-medium">
                  {author?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 
                    className="font-semibold text-gray-900 hover:text-blue-600 cursor-pointer text-sm"
                    onClick={onProfileClick}
                  >
                    {author?.name || 'Anonymous User'}
                  </h4>
                  {children?.followUI}
                </div>
                {author?.headline && (
                  <p className="text-xs text-gray-600 mt-0.5">{author.headline}</p>
                )}
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-gray-500">{getTimeAgo()}</span>
                  <span className="text-gray-300">•</span>
                  <div className="flex items-center gap-1 text-gray-500">
                    {getVisibilityIcon()}
                  </div>
                </div>
              </div>
            </div>
            {children?.header}
          </div>
        </div>

        {/* Main Content */}
        <div className="px-4 pb-3">
          {/* Celebration Details */}
          {achievementDetails && (
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 mb-4 border-l-4 border-l-orange-400">
              <div className="flex items-start gap-3">
                <div className="bg-orange-100 p-2 rounded-full">
                  <Trophy className="w-4 h-4 text-orange-600" />
                </div>
                <div>
                  <h5 className="font-medium text-gray-900 mb-1">Achievement Details</h5>
                  <p className="text-sm text-gray-700">{achievementDetails}</p>
                </div>
              </div>
            </div>
          )}

          {/* Date Information */}
          {celebrationDate && (
            <div className="flex items-center gap-2 mb-3 text-sm text-gray-600 bg-blue-50 px-3 py-2 rounded-lg">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Celebration Date: {new Date(celebrationDate).toLocaleDateString()}</span>
            </div>
          )}

          {/* Post Content */}
          {displayContent && (
            <div className="prose prose-sm max-w-none">
              <div 
                className="cursor-pointer hover:bg-yellow-50 p-2 -m-2 rounded transition-colors"
                onClick={onArticleClick}
              >
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {shouldTruncate && !isExpanded 
                    ? `${displayContent.slice(0, 300)}...` 
                    : displayContent
                  }
                </p>
              </div>
              {shouldTruncate && (
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={onExpandToggle}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium inline-flex items-center gap-1"
                  >
                    {isExpanded ? 'Show less' : 'Show more'}
                  </button>
                  <span className="text-gray-400">•</span>
                  <button
                    onClick={onArticleClick}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    View celebration details
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Media Content */}
          {post?.media && post.media.length > 0 && (
            <div className="mt-4">
              {post.media.map((media, index) => (
                <div key={index} className="rounded-lg overflow-hidden border border-gray-200">
                  {media.type === 'image' ? (
                    <img 
                      src={media.url} 
                      alt="Celebration media" 
                      className="w-full h-auto object-cover"
                    />
                  ) : media.type === 'video' ? (
                    <video 
                      src={media.url} 
                      controls 
                      className="w-full h-auto"
                      preload="metadata"
                    />
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Celebration Stats */}
        <div className="px-4 py-3 bg-gradient-to-r from-yellow-50 to-orange-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-yellow-600">
                <PartyPopper className="w-4 h-4" />
                <span>{post?.celebration_count || 0} celebrations</span>
              </div>
              <div className="flex items-center gap-2 text-blue-600">
                <ThumbsUp className="w-4 h-4" />
                <span>{post?.reactions_count || 0} reactions</span>
              </div>
            </div>
            <div className="text-gray-500">
              {post?.comments_count || 0} comments • {post?.shares_count || 0} shares
            </div>
          </div>
        </div>

        {/* Actions */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}
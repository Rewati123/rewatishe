"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { 
  ThumbsUp, 
  MessageCircle, 
  Repeat2, 
  Send, 
  Heart,
  Lightbulb,
  Award,
  TrendingUp,
  Laugh
} from 'lucide-react'
import { useRealtimeMutations } from '@/hooks/useRealtimeData'
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';

const reactionTypes = [
  { type: 'like', icon: ThumbsUp, color: 'text-blue-600', bg: 'bg-blue-600', emoji: '👍', label: formatButtonText('Like') },
  { type: 'love', icon: Heart, color: 'text-red-600', bg: 'bg-red-600', emoji: '❤️', label: 'Love' },
  { type: 'insightful', icon: Lightbulb, color: 'text-yellow-600', bg: 'bg-yellow-600', emoji: '💡', label: 'Insightful' },
  { type: 'celebrate', icon: Award, color: 'text-green-600', bg: 'bg-green-600', emoji: '🎉', label: 'Celebrate' },
  { type: 'support', icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-600', emoji: '💪', label: 'Support' },
  { type: 'funny', icon: Laugh, color: 'text-orange-600', bg: 'bg-orange-600', emoji: '😄', label: 'Funny' }
]

/**
 * PostActionsBar Component
 * Reusable actions bar for all post types (like, comment, share, etc.)
 */
export default function PostActionsBar({ post, onToggleComments }) {
  const [showReactions, setShowReactions] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [userReaction, setUserReaction] = useState(post?.userReaction || null)
  const [reactionCounts, setReactionCounts] = useState(post?.reactionCounts || {})
  const [totalReactions, setTotalReactions] = useState(post?.stats?.reactions || 0)
  
  const { togglePostReaction } = useRealtimeMutations()
  const stats = post?.stats || { reactions: 0, comments: 0, shares: 0, views: 0 }

  const handleReaction = async (reactionType) => {
    // Optimistic update
    const previousReaction = userReaction
    const previousCounts = { ...reactionCounts }
    const previousTotal = totalReactions

    // Update UI immediately
    if (userReaction === reactionType) {
      // Remove reaction
      setUserReaction(null)
      setReactionCounts(prev => ({
        ...prev,
        [reactionType]: Math.max(0, (prev[reactionType] || 0) - 1)
      }))
      setTotalReactions(prev => Math.max(0, prev - 1))
    } else {
      // Add/change reaction
      const newCounts = { ...previousCounts }
      
      // Remove previous reaction count
      if (previousReaction) {
        newCounts[previousReaction] = Math.max(0, (newCounts[previousReaction] || 0) - 1)
      }
      
      // Add new reaction count
      newCounts[reactionType] = (newCounts[reactionType] || 0) + 1
      
      setUserReaction(reactionType)
      setReactionCounts(newCounts)
      setTotalReactions(prev => previousReaction ? prev : prev + 1)
    }

    setShowReactions(false)

    // API call
    try {
      await togglePostReaction(post.id, reactionType)
    } catch (error) {
      // Revert optimistic update on error
      setUserReaction(previousReaction)
      setReactionCounts(previousCounts)
      setTotalReactions(previousTotal)
      console.error('Failed to toggle reaction:', error)
    }
  }

  const handleShare = () => {
    // TODO: Implement share functionality
    console.log('Share post:', post.id)
  }

  const handleToggleComments = () => {
    const newShowComments = !showComments
    setShowComments(newShowComments)
    if (onToggleComments) {
      onToggleComments(newShowComments)
    }
  }

  // Calculate top reactions for display
  const topReactions = Object.entries(reactionCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3)
    .map(([type]) => reactionTypes.find(r => r.type === type))
    .filter(Boolean)

  return (
    <>
      {/* Reaction Stats */}
      {totalReactions > 0 && (
        <div className="px-4 pb-3">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center space-x-2">
              {/* Top reaction emojis */}
              <div className="flex items-center">
                {topReactions.map((reaction, index) => (
                  <span key={reaction.type} className="text-sm -ml-1 first:ml-0">
                    {reaction.emoji}
                  </span>
                ))}
              </div>
              
              {/* Reaction count */}
              <span className="hover:underline cursor-pointer">
                {totalReactions} reaction{totalReactions !== 1 ? 's' : ''}
              </span>
            </div>
            
            {/* Comments and shares */}
            <div className="flex items-center space-x-4">
              {stats.comments > 0 && (
                <span
                  className="hover:underline cursor-pointer"
                  onClick={() => {
                    setShowComments(true)
                    if (onToggleComments) {
                      onToggleComments(true)
                    }
                  }}
                >
                  {stats.comments} comment{stats.comments !== 1 ? 's' : ''}
                </span>
              )}
              {stats.shares > 0 && (
                <span className="hover:underline cursor-pointer">
                  {stats.shares} share{stats.shares !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <Separator />

      {/* Action Buttons */}
      <div className="p-2">
        <div className="flex items-center justify-between">
          {/* Like Button with Reactions */}
          <div className="relative flex-1">
            <Button
              variant="ghost"
              size="sm"
              className={`w-full flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-1 py-2 sm:py-3 hover:bg-gray-50 rounded-lg transition-all duration-200 ${
                userReaction ? reactionTypes.find(r => r.type === userReaction)?.color || 'text-blue-600' : 'text-gray-600'
              }`}
              onMouseEnter={() => setShowReactions(true)}
              onMouseLeave={() => setShowReactions(false)}
              onClick={() => handleReaction('like')}
            >
              {userReaction ? (
                <>
                  <span className="text-lg sm:text-sm">
                    {reactionTypes.find(r => r.type === userReaction)?.emoji}
                  </span>
                  <span className="text-xs sm:text-xs font-medium">
                    {reactionTypes.find(r => r.type === userReaction)?.label}
                  </span>
                </>
              ) : (
                <>
                  <ThumbsUp className="w-5 h-5 sm:w-4 sm:h-4" />
                  <span className="text-xs font-medium">Like</span>
                </>
              )}
            </Button>

            {/* Reactions Popup */}
            {showReactions && (
              <div
                className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-white border border-gray-200 rounded-full shadow-lg p-2 flex space-x-1 z-20"
                onMouseEnter={() => setShowReactions(true)}
                onMouseLeave={() => setShowReactions(false)}
              >
                {reactionTypes.map((reaction) => (
                  <button
                    key={reaction.type}
                    onClick={() => handleReaction(reaction.type)}
                    className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:scale-125 transition-transform duration-200 text-lg hover:bg-gray-50"
                    title={reaction.label}
                  >
                    {reaction.emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="flex-1 flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-1 py-2 sm:py-3 hover:bg-gray-50 rounded-lg transition-all duration-200 text-gray-600"
            onClick={handleToggleComments}
          >
            <MessageCircle className="w-5 h-5 sm:w-4 sm:h-4" />
            <span className="text-xs font-medium">Comment</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="flex-1 flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-1 py-2 sm:py-3 hover:bg-gray-50 rounded-lg transition-all duration-200 text-gray-600"
            onClick={handleShare}
          >
            <Repeat2 className="w-5 h-5 sm:w-4 sm:h-4" />
            <span className="text-xs font-medium">Repost</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="flex-1 flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-1 py-2 sm:py-3 hover:bg-gray-50 rounded-lg transition-all duration-200 text-gray-600"
          >
            <Send className="w-5 h-5 sm:w-4 sm:h-4" />
            <span className="text-xs font-medium">Send</span>
          </Button>
        </div>
      </div>

      {/* Pass showComments state to parent or handle comments here */}
      {/* This could be enhanced to include the comments section */}
    </>
  )
}

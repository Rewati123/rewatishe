"use client"

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { 
  Heart, 
  HandMetal as Clap, 
  Lightbulb, 
  Star, 
  Target, 
  Trophy,
  ThumbsUp,
  PartyPopper
} from 'lucide-react'

const celebrationReactions = [
  {
    id: 'celebrate',
    icon: PartyPopper,
    label: 'Celebrate',
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
    hoverColor: 'hover:bg-yellow-100'
  },
  {
    id: 'clap',
    icon: Clap,
    label: 'Clap',
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    hoverColor: 'hover:bg-green-100'
  },
  {
    id: 'love',
    icon: Heart,
    label: 'Love',
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    hoverColor: 'hover:bg-red-100'
  },
  {
    id: 'support',
    icon: ThumbsUp,
    label: 'Support',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    hoverColor: 'hover:bg-blue-100'
  },
  {
    id: 'insightful',
    icon: Lightbulb,
    label: 'Insightful',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    hoverColor: 'hover:bg-orange-100'
  },
  {
    id: 'achievement',
    icon: Trophy,
    label: 'Achievement',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    hoverColor: 'hover:bg-purple-100'
  }
]

export default function CelebrateButton({ 
  postId, 
  userReaction = null, 
  reactionCount = 0, 
  onReact,
  isCelebrationPost = false 
}) {
  const [showReactions, setShowReactions] = useState(false)
  const [selectedReaction, setSelectedReaction] = useState(userReaction)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowReactions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleReactionClick = async (reaction) => {
    const newReaction = selectedReaction?.id === reaction.id ? null : reaction
    setSelectedReaction(newReaction)
    setShowReactions(false)
    
    // Call API to save reaction
    try {
      const response = await fetch('/api/posts/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          reactionType: newReaction?.id || null
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        if (onReact) {
          onReact(postId, newReaction, data.counts)
        }
      }
    } catch (error) {
      console.error('Error saving reaction:', error)
    }
  }

  const handleButtonClick = async () => {
    const newReaction = selectedReaction ? null : (isCelebrationPost ? celebrationReactions[0] : celebrationReactions[3])
    setSelectedReaction(newReaction)
    
    // Call API to save reaction
    try {
      const response = await fetch('/api/posts/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId,
          reactionType: newReaction?.id || null
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        if (onReact) {
          onReact(postId, newReaction, data.counts)
        }
      }
    } catch (error) {
      console.error('Error saving reaction:', error)
    }
  }

  const handleButtonHover = () => {
    if (!selectedReaction) {
      setShowReactions(true)
    }
  }

  const currentReaction = selectedReaction || (isCelebrationPost ? celebrationReactions[0] : celebrationReactions[3])
  const Icon = currentReaction.icon

  return (
    <div className="relative" ref={containerRef}>
      <Button
        variant="ghost"
        size="sm"
        className={`flex items-center gap-2 transition-all duration-200 ${
          selectedReaction 
            ? `${selectedReaction.color} ${selectedReaction.bgColor} ${selectedReaction.hoverColor}` 
            : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
        }`}
        onClick={handleButtonClick}
        onMouseEnter={handleButtonHover}
        onMouseLeave={() => !selectedReaction && setTimeout(() => setShowReactions(false), 300)}
      >
        <Icon className={`w-4 h-4 ${selectedReaction ? 'fill-current' : ''}`} />
        <span className="font-medium">
          {selectedReaction ? selectedReaction.label : (isCelebrationPost ? 'Celebrate' : 'Like')}
        </span>
        {reactionCount > 0 && (
          <span className="text-xs text-gray-500">({reactionCount})</span>
        )}
      </Button>

      {/* Reaction Picker */}
      {showReactions && (
        <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg p-2 flex gap-1 z-50 animate-in slide-in-from-bottom-2 duration-200">
          {celebrationReactions.map((reaction) => {
            const ReactionIcon = reaction.icon
            return (
              <button
                key={reaction.id}
                onClick={() => handleReactionClick(reaction)}
                className={`p-2 rounded-lg transition-all duration-200 hover:scale-110 ${reaction.bgColor} ${reaction.hoverColor} group`}
                title={reaction.label}
              >
                <ReactionIcon className={`w-5 h-5 ${reaction.color} group-hover:scale-110 transition-transform`} />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
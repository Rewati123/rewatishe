"use client"

import { useState, useRef, useEffect } from "react"
import useFeedStore from "@/stores/community/feed-store"
import { REACTION_TYPES, getReactionInfo } from "@/lib/utils/community/feed-utils"

/**
 * LikeButton Component
 * LinkedIn-style reaction button with emoji picker
 */
export default function LikeButton({ post }) {
  const { togglePostReaction } = useFeedStore()
  const [showReactionPicker, setShowReactionPicker] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const timeoutRef = useRef(null)
  const pickerRef = useRef(null)

  const userReaction = post.userReaction
  const reactionInfo = userReaction ? getReactionInfo(userReaction) : null

  const handleQuickLike = () => {
    togglePostReaction(post.id, "like")
  }

  const handleReactionSelect = (reactionType) => {
    togglePostReaction(post.id, reactionType)
    setShowReactionPicker(false)
  }

  const handleMouseEnter = () => {
    setIsHovering(true)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = setTimeout(() => {
      setShowReactionPicker(true)
    }, 500) // Show after 500ms hover
  }

  const handleMouseLeave = () => {
    setIsHovering(false)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    // Hide after a short delay to allow moving to picker
    timeoutRef.current = setTimeout(() => {
      if (!isHovering) {
        setShowReactionPicker(false)
      }
    }, 200)
  }

  const handlePickerMouseEnter = () => {
    setIsHovering(true)
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
  }

  const handlePickerMouseLeave = () => {
    setIsHovering(false)
    timeoutRef.current = setTimeout(() => {
      setShowReactionPicker(false)
    }, 200)
  }

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return (
    <div className="relative">
      {/* Main Like Button */}
      <button
        onClick={handleQuickLike}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
          userReaction
            ? `${reactionInfo?.bgColor} ${reactionInfo?.color}`
            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        }`}
      >
        {userReaction ? (
          <>
            <span className="text-lg">{reactionInfo?.emoji}</span>
            <span>{reactionInfo?.label}</span>
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"
              />
            </svg>
            <span>Like</span>
          </>
        )}
      </button>

      {/* Reaction Picker */}
      {showReactionPicker && (
        <div
          ref={pickerRef}
          onMouseEnter={handlePickerMouseEnter}
          onMouseLeave={handlePickerMouseLeave}
          className="absolute bottom-full left-0 mb-2 bg-white rounded-full shadow-lg border border-gray-200 p-2 flex items-center space-x-1 z-10 animate-in slide-in-from-bottom-2 duration-200"
        >
          {Object.entries(REACTION_TYPES).map(([type, info]) => (
            <button
              key={type}
              onClick={() => handleReactionSelect(type)}
              className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-xl transition-all duration-200 hover:scale-125"
              title={info.label}
            >
              {info.emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

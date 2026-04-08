"use client"

import { 
  ThumbsUp, 
  Heart, 
  Clap, 
  PartyPopper, 
  Trophy, 
  Lightbulb 
} from 'lucide-react'

const reactionIcons = {
  celebrate: PartyPopper,
  clap: Clap,
  love: Heart,
  support: ThumbsUp,
  insightful: Lightbulb,
  achievement: Trophy
}

const reactionColors = {
  celebrate: 'bg-yellow-500',
  clap: 'bg-green-500',
  love: 'bg-red-500',
  support: 'bg-blue-500',
  insightful: 'bg-orange-500',
  achievement: 'bg-purple-500'
}

export default function ReactionSummary({ reactions = {}, totalCount = 0, onClick }) {
  const reactionEntries = Object.entries(reactions)
    .filter(([_, count]) => count > 0)
    .sort(([_, a], [__, b]) => b - a)
    .slice(0, 3) // Show top 3 reactions

  if (totalCount === 0) return null

  return (
    <div 
      className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 rounded-lg px-2 py-1 transition-colors"
      onClick={onClick}
    >
      {/* Reaction Icons */}
      <div className="flex -space-x-1">
        {reactionEntries.map(([reactionType, count]) => {
          const Icon = reactionIcons[reactionType]
          const colorClass = reactionColors[reactionType]
          
          if (!Icon) return null
          
          return (
            <div
              key={reactionType}
              className={`w-5 h-5 ${colorClass} rounded-full flex items-center justify-center border border-white shadow-sm`}
            >
              <Icon className="w-3 h-3 text-white" />
            </div>
          )
        })}
      </div>

      {/* Total Count */}
      <span className="text-sm text-gray-600 hover:text-blue-600 hover:underline">
        {totalCount === 1 ? '1 reaction' : `${totalCount} reactions`}
      </span>
    </div>
  )
}
"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  MoreHorizontal,
  PartyPopper,
  CheckCircle,
  ThumbsUp,
  Clap,
  Heart as HeartFilled
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const getTypeColors = (celebrationType) => {
  switch(celebrationType) {
    case 'education': return { 
      bg: 'bg-gradient-to-r from-blue-50 to-indigo-50', 
      border: 'border-blue-200', 
      text: 'text-blue-700', 
      accent: 'bg-blue-500',
      ribbon: 'bg-blue-600'
    }
    case 'professional': return { 
      bg: 'bg-gradient-to-r from-purple-50 to-pink-50', 
      border: 'border-purple-200', 
      text: 'text-purple-700', 
      accent: 'bg-purple-500',
      ribbon: 'bg-purple-600'
    }
    case 'career': return { 
      bg: 'bg-gradient-to-r from-green-50 to-emerald-50', 
      border: 'border-green-200', 
      text: 'text-green-700', 
      accent: 'bg-green-500',
      ribbon: 'bg-green-600'
    }
    case 'achievement': return { 
      bg: 'bg-gradient-to-r from-orange-50 to-yellow-50', 
      border: 'border-orange-200', 
      text: 'text-orange-700', 
      accent: 'bg-orange-500',
      ribbon: 'bg-orange-600'
    }
    case 'personal': return { 
      bg: 'bg-gradient-to-r from-yellow-50 to-amber-50', 
      border: 'border-yellow-200', 
      text: 'text-yellow-700', 
      accent: 'bg-yellow-500',
      ribbon: 'bg-yellow-600'
    }
    case 'team': return { 
      bg: 'bg-gradient-to-r from-indigo-50 to-blue-50', 
      border: 'border-indigo-200', 
      text: 'text-indigo-700', 
      accent: 'bg-indigo-500',
      ribbon: 'bg-indigo-600'
    }
    default: return { 
      bg: 'bg-gradient-to-r from-gray-50 to-slate-50', 
      border: 'border-gray-200', 
      text: 'text-gray-700', 
      accent: 'bg-gray-500',
      ribbon: 'bg-gray-600'
    }
  }
}

export default function CelebrationPostCard({ post, onUpdate }) {
  const [isLiked, setIsLiked] = useState(false)
  const [showReactions, setShowReactions] = useState(false)

  if (!post.celebration_data) return null

  const { occasion, type, icon } = post.celebration_data
  const colors = getTypeColors(type)

  const reactions = [
    { icon: ThumbsUp, label: 'Like', color: 'text-blue-600' },
    { icon: HeartFilled, label: 'Love', color: 'text-red-600' },
    { icon: Clap, label: 'Celebrate', color: 'text-yellow-600' },
    { icon: PartyPopper, label: 'Congrats', color: 'text-purple-600' }
  ]

  return (
    <Card className="w-full overflow-hidden relative">
      {/* Celebration Ribbon */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${colors.ribbon}`}></div>
      
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="w-14 h-14">
                <AvatarImage src={post.profiles?.avatar_url} />
                <AvatarFallback>
                  {post.profiles?.full_name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              {/* Celebration badge on avatar */}
              <div className={`absolute -bottom-1 -right-1 w-6 h-6 ${colors.accent} rounded-full flex items-center justify-center border-2 border-white`}>
                <span className="text-xs text-white">{icon}</span>
              </div>
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-gray-900">{post.profiles?.full_name}</p>
                {post.profiles?.is_verified && (
                  <CheckCircle className="w-4 h-4 text-blue-500" />
                )}
              </div>
              <p className="text-sm text-gray-500">@{post.profiles?.username}</p>
              <p className="text-xs text-gray-400">
                {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>
          
          <Button variant="ghost" size="sm">
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </div>

        {/* Celebration Header */}
        <div className={`mt-4 p-4 ${colors.bg} border ${colors.border} rounded-lg relative overflow-hidden`}>
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 opacity-10">
            <PartyPopper className="w-16 h-16" />
          </div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <div className={`p-2 ${colors.accent} rounded-full`}>
                <span className="text-2xl">{icon}</span>
              </div>
              <div>
                <h3 className={`font-bold text-lg ${colors.text}`}>
                  {post.profiles?.full_name} is celebrating!
                </h3>
                <p className={`text-sm ${colors.text} opacity-80`}>
                  {occasion}
                </p>
              </div>
            </div>
            
            <div className={`inline-flex items-center gap-1 px-3 py-1 ${colors.accent} text-white rounded-full text-xs font-medium`}>
              <PartyPopper className="w-3 h-3" />
              <span className="capitalize">{type} Milestone</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Post Content */}
        {post.content && (
          <div className="mb-4">
            <p className="text-gray-900 whitespace-pre-wrap leading-relaxed">
              {post.content}
            </p>
          </div>
        )}

        {/* Media */}
        {post.image_urls && post.image_urls.length > 0 && (
          <div className="mb-4 rounded-lg overflow-hidden">
            <img
              src={post.image_urls[0]}
              alt="Celebration"
              className="w-full h-64 object-cover"
            />
          </div>
        )}

        {/* Engagement Stats */}
        <div className="flex items-center justify-between py-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-1">
              {reactions.slice(0, 3).map((reaction, index) => {
                const Icon = reaction.icon
                return (
                  <div
                    key={index}
                    className={`w-6 h-6 ${colors.accent} rounded-full flex items-center justify-center border border-white`}
                  >
                    <Icon className="w-3 h-3 text-white" />
                  </div>
                )
              })}
            </div>
            <span className="text-sm text-gray-600">
              {post.stats?.reactions || 0} reactions
            </span>
          </div>
          
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span>{post.stats?.comments || 0} comments</span>
            <span>{post.stats?.shares || 0} shares</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsLiked(!isLiked)}
              className={`flex items-center gap-2 hover:${colors.bg} ${colors.text} transition-colors`}
            >
              <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
              <span className="font-medium">Celebrate</span>
            </Button>
            
            <Button variant="ghost" size="sm" className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4" />
              <span>Comment</span>
            </Button>
            
            <Button variant="ghost" size="sm" className="flex items-center gap-2">
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </Button>
          </div>
        </div>

        {/* Congratulations prompt */}
        <div className={`mt-4 p-3 ${colors.bg} rounded-lg border ${colors.border}`}>
          <p className={`text-sm ${colors.text} font-medium mb-2`}>
            🎉 Say congratulations to {post.profiles?.full_name}!
          </p>
          <div className="flex gap-2">
            {reactions.map((reaction, index) => {
              const Icon = reaction.icon
              return (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className={`flex items-center gap-1 hover:${colors.bg} border-current ${reaction.color}`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-xs">{reaction.label}</span>
                </Button>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
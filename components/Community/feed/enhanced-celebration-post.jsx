"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { MessageCircle, Share2, MoreHorizontal, CheckCircle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import CelebrateButton from '@/components/ui/celebrate-button'
import ReactionSummary from '@/components/ui/reaction-summary'
import ReactionDetailsModal from '@/components/ui/reaction-details-modal'
import CelebrationAnimation from '@/components/ui/celebration-animation'
import RichTextDisplay from '@/components/ui/rich-text-display'

const celebrationTemplates = {
  education: {
    icon: '🎓',
    colors: {
      bg: 'bg-gradient-to-br from-blue-50 to-indigo-100',
      border: 'border-blue-200',
      text: 'text-blue-700',
      accent: 'bg-blue-500',
      ribbon: 'bg-blue-600'
    },
    pattern: 'data:image/svg+xml,<svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><g fill="%23dbeafe" fill-opacity="0.4"><circle cx="3" cy="3" r="3"/></g></svg>'
  },
  professional: {
    icon: '🎉',
    colors: {
      bg: 'bg-gradient-to-br from-purple-50 to-pink-100',
      border: 'border-purple-200',
      text: 'text-purple-700',
      accent: 'bg-purple-500',
      ribbon: 'bg-purple-600'
    },
    pattern: 'data:image/svg+xml,<svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><g fill="%23f3e8ff" fill-opacity="0.4"><polygon points="10,1 4,7 1,15 8,14 14,20 20,4"/></g></svg>'
  },
  career: {
    icon: '💼',
    colors: {
      bg: 'bg-gradient-to-br from-green-50 to-emerald-100',
      border: 'border-green-200',
      text: 'text-green-700',
      accent: 'bg-green-500',
      ribbon: 'bg-green-600'
    },
    pattern: 'data:image/svg+xml,<svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><g fill="%23dcfce7" fill-opacity="0.4"><rect x="0" y="0" width="4" height="4"/></g></svg>'
  },
  achievement: {
    icon: '🚀',
    colors: {
      bg: 'bg-gradient-to-br from-orange-50 to-yellow-100',
      border: 'border-orange-200',
      text: 'text-orange-700',
      accent: 'bg-orange-500',
      ribbon: 'bg-orange-600'
    },
    pattern: 'data:image/svg+xml,<svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><g fill="%23fed7aa" fill-opacity="0.4"><circle cx="10" cy="10" r="8"/></g></svg>'
  }
}

export default function EnhancedCelebrationPost({ 
  post, 
  onReact,
  onComment,
  onShare 
}) {
  const [showReactionDetails, setShowReactionDetails] = useState(false)
  const [animationReaction, setAnimationReaction] = useState(null)
  const [animationKey, setAnimationKey] = useState(null)

  const celebrationType = post.celebration_data?.type || 'achievement'
  const template = celebrationTemplates[celebrationType] || celebrationTemplates.achievement
  const { colors, icon, pattern } = template

  const handleReaction = (postId, reaction) => {
    if (reaction) {
      // Trigger celebration animation
      setAnimationReaction(reaction)
      setAnimationKey(Date.now())
    }
    
    if (onReact) {
      onReact(postId, reaction)
    }
  }

  const reactionCounts = post.reactions || {}
  const totalReactions = Object.values(reactionCounts).reduce((sum, count) => sum + count, 0)
  const userReaction = post.user_reaction || null

  return (
    <>
      <Card className="w-full max-w-2xl mx-auto overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
        <CardHeader className="p-0">
          {/* Celebration Header with Pattern */}
          <div 
            className={`relative ${colors.bg} ${colors.border} border-b-2 p-6 overflow-hidden`}
            style={{ backgroundImage: `url("${pattern}")` }}
          >
            {/* Decorative corner ribbon */}
            <div className={`absolute top-0 right-0 w-0 h-0 border-l-[50px] border-l-transparent border-t-[50px] ${colors.ribbon.replace('bg-', 'border-t-')}`}></div>
            
            {/* Celebration badge */}
            <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1 shadow-md">
              <span className="text-sm font-medium text-gray-700">🎊 Celebrating</span>
            </div>

            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-4">
                <div className="relative">
                  <Avatar className="w-16 h-16 border-4 border-white shadow-lg">
                    <AvatarImage src={post.profiles?.avatar_url} />
                    <AvatarFallback className="text-lg">
                      {post.profiles?.full_name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  {/* Celebration emoji badge */}
                  <div className={`absolute -bottom-2 -right-2 w-8 h-8 ${colors.accent} rounded-full flex items-center justify-center border-2 border-white shadow-md`}>
                    <span className="text-lg">{icon}</span>
                  </div>
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-xl font-bold text-white drop-shadow-md">
                      {post.profiles?.full_name}
                    </h3>
                    {post.profiles?.is_verified && (
                      <CheckCircle className="w-5 h-5 text-white drop-shadow-md" />
                    )}
                  </div>
                  <p className="text-white/90 text-sm drop-shadow-sm">
                    {post.celebration_data?.title || 'is celebrating a milestone!'}
                  </p>
                  <p className="text-white/70 text-xs mt-1">
                    {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                  </p>
                </div>

                <Button variant="ghost" size="sm" className="text-white hover:bg-white/20">
                  <MoreHorizontal className="w-5 h-5" />
                </Button>
              </div>

              {/* Celebration announcement */}
              <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 border border-white/30">
                <div className="flex items-center gap-3">
                  <div className={`p-3 ${colors.accent} rounded-full shadow-lg`}>
                    <span className="text-2xl">{icon}</span>
                  </div>
                  <div>
                    <h4 className="text-white font-semibold text-lg drop-shadow-sm">
                      {post.celebration_data?.announcement || 'Celebrating a new milestone!'}
                    </h4>
                    <p className="text-white/80 text-sm">
                      {post.celebration_data?.description || 'This is a special moment worth celebrating'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* User info bar */}
          <div className="px-6 py-3 bg-white">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarImage src={post.profiles?.avatar_url} />
                <AvatarFallback>
                  {post.profiles?.full_name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-gray-900">{post.profiles?.full_name}</p>
                  {post.profiles?.is_verified && (
                    <CheckCircle className="w-4 h-4 text-blue-500" />
                  )}
                </div>
                <p className="text-sm text-gray-500">@{post.profiles?.username}</p>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {/* Post Content */}
          {post.content && (
            <div className="mb-6">
              <RichTextDisplay 
                content={post.content} 
                className="text-gray-900 leading-relaxed text-base"
              />
            </div>
          )}

          {/* Media Content */}
          {post.image_urls && post.image_urls.length > 0 && (
            <div className="mb-6 rounded-xl overflow-hidden">
              <img
                src={post.image_urls[0]}
                alt="Celebration"
                className="w-full h-80 object-cover"
              />
            </div>
          )}

          {/* Engagement Stats */}
          {totalReactions > 0 && (
            <div className="flex items-center justify-between py-4 border-t border-gray-100">
              <ReactionSummary
                reactions={reactionCounts}
                totalCount={totalReactions}
                onClick={() => setShowReactionDetails(true)}
              />
              
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>{post.stats?.comments || 0} comments</span>
                <span>{post.stats?.shares || 0} shares</span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
            <div className="flex items-center gap-2">
              <CelebrateButton
                postId={post.id}
                userReaction={userReaction}
                reactionCount={totalReactions}
                onReact={handleReaction}
                isCelebrationPost={true}
              />
              
              <Button variant="ghost" size="sm" className="flex items-center gap-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50">
                <MessageCircle className="w-4 h-4" />
                <span>Comment</span>
              </Button>
              
              <Button variant="ghost" size="sm" className="flex items-center gap-2 text-gray-600 hover:text-green-600 hover:bg-green-50">
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </Button>
            </div>
          </div>

          {/* Congratulations prompt */}
          <div className={`mt-6 p-4 ${colors.bg} rounded-xl border ${colors.border}`}>
            <p className={`text-sm ${colors.text} font-medium mb-3`}>
              🎉 Say congratulations to {post.profiles?.full_name?.split(' ')[0]}!
            </p>
            <p className="text-xs text-gray-600 mb-3">
              Celebrate their achievement and show your support
            </p>
            <div className="flex gap-2">
              <Button size="sm" className={`${colors.accent} hover:opacity-90 text-white`}>
                🎊 Celebrate
              </Button>
              <Button variant="outline" size="sm" className={`border-current ${colors.text}`}>
                👏 Clap
              </Button>
              <Button variant="outline" size="sm" className={`border-current ${colors.text}`}>
                ❤️ Love
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reaction Details Modal */}
      <ReactionDetailsModal
        isOpen={showReactionDetails}
        onClose={() => setShowReactionDetails(false)}
        reactions={post.reaction_details || []}
        reactionCounts={reactionCounts}
      />

      {/* Celebration Animation */}
      <CelebrationAnimation
        reaction={animationReaction}
        triggerKey={animationKey}
        onComplete={() => {
          setAnimationReaction(null)
          setAnimationKey(null)
        }}
      />
    </>
  )
}
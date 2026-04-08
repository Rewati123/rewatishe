"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  MoreHorizontal,
  MapPin,
  Calendar,
  Clock,
  PartyPopper,
  Package,
  Briefcase,
  BarChart3,
  Users,
  CheckCircle,
  XCircle,
  Phone,
  Mail
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { enhancedPostService } from '@/lib/services/community/enhanced-post-service'
import EnhancedCelebrationPost from './enhanced-celebration-post'
import CelebrateButton from '@/components/ui/celebrate-button'
import CelebrationAnimation from '@/components/ui/celebration-animation'

export default function EnhancedPostCard({ post, onUpdate }) {
  // Use enhanced celebration card for celebration posts
  if (post.post_type === 'celebration' && post.celebration_data) {
    return <EnhancedCelebrationPost post={post} onUpdate={onUpdate} />
  }
  const [isLiked, setIsLiked] = useState(false)
  const [showInquiryForm, setShowInquiryForm] = useState(false)
  const [showBookingForm, setShowBookingForm] = useState(false)
  const [animationReaction, setAnimationReaction] = useState(null)
  const [animationKey, setAnimationKey] = useState(null)
  const [inquiryMessage, setInquiryMessage] = useState('')
  const [bookingData, setBookingData] = useState({
    preferred_date: '',
    preferred_time: '',
    message: ''
  })

  const getPostTypeIcon = () => {
    switch (post.post_type) {
      case 'poll': return <BarChart3 className="w-4 h-4" />
      case 'event': return <Calendar className="w-4 h-4" />
      case 'celebration': return <PartyPopper className="w-4 h-4" />
      case 'product': return <Package className="w-4 h-4" />
      case 'service': return <Briefcase className="w-4 h-4" />
      default: return null
    }
  }

  const getPostTypeBadge = () => {
    const colors = {
      poll: 'bg-blue-100 text-blue-700',
      event: 'bg-green-100 text-green-700',
      celebration: 'bg-purple-100 text-purple-700',
      product: 'bg-orange-100 text-orange-700',
      service: 'bg-teal-100 text-teal-700'
    }

    if (post.post_type === 'text') return null

    return (
      <Badge className={`${colors[post.post_type]} border-0`}>
        {getPostTypeIcon()}
        <span className="ml-1 capitalize">{post.post_type}</span>
      </Badge>
    )
  }

  const handlePollVote = async (optionId) => {
    const result = await enhancedPostService.votePoll(post.id, optionId)
    if (result.success) {
      toast.success('Vote recorded!')
      onUpdate?.()
    } else {
      toast.error('Failed to vote')
    }
  }

  const handleEventResponse = async (status) => {
    const result = await enhancedPostService.updateEventStatus(post.id, status)
    if (result.success) {
      toast.success(`Status updated!`)
      onUpdate?.()
    } else {
      toast.error('Failed to update status')
    }
  }

  const handleProductInquiry = async () => {
    if (!inquiryMessage.trim()) {
      toast.error('Please enter a message')
      return
    }

    const result = await enhancedPostService.createProductInquiry(post.id, {
      message: inquiryMessage,
      contact_info: {}
    })

    if (result.success) {
      toast.success('Inquiry sent!')
      setInquiryMessage('')
      setShowInquiryForm(false)
      onUpdate?.()
    } else {
      toast.error('Failed to send inquiry')
    }
  }

  const handleServiceBooking = async () => {
    if (!bookingData.message.trim()) {
      toast.error('Please enter a message')
      return
    }

    const result = await enhancedPostService.createServiceBooking(post.id, bookingData)

    if (result.success) {
      toast.success('Booking request sent!')
      setBookingData({ preferred_date: '', preferred_time: '', message: '' })
      setShowBookingForm(false)
      onUpdate?.()
    } else {
      toast.error('Failed to send booking request')
    }
  }

  const renderPollContent = () => {
    if (!post.poll_results) return null

    const totalVotes = post.poll_results.reduce((sum, result) => sum + result.vote_count, 0)

    return (
      <div className="space-y-3 mt-4">
        {post.poll_results.map((result) => (
          <div key={result.option_id} className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">{result.option_text}</span>
              <span className="text-xs text-gray-500">{result.percentage}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  post.user_vote === result.option_id ? 'bg-[#D21361]' : 'bg-gray-400'
                }`}
                style={{ width: `${result.percentage}%` }}
              />
            </div>
            {post.user_vote === null && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePollVote(result.option_id)}
                className="w-full"
              >
                Vote
              </Button>
            )}
          </div>
        ))}
        <p className="text-xs text-gray-500 mt-2">{totalVotes} votes</p>
      </div>
    )
  }

  const renderEventContent = () => {
    if (!post.event_title && !post.event_description) return null

    const attendance = post.event_attendance || []

    return (
      <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
        <h3 className="font-semibold text-green-700 dark:text-green-300 mb-2">{post.event_title}</h3>
        <div className="space-y-2 text-sm">
          {post.event_start_time && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{new Date(post.event_start_time).toLocaleDateString()}</span>
              <Clock className="w-4 h-4 ml-2" />
              <span>{new Date(post.event_start_time).toLocaleTimeString()}</span>
            </div>
          )}
          {post.event_location && (
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>{post.event_location}</span>
            </div>
          )}
          {post.event_description && <p className="mt-2">{post.event_description}</p>}
        </div>
        
        <div className="flex gap-2 mt-4">
          <Button
            variant={post.user_attendance === 'registered' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleEventResponse('registered')}
            className="flex-1"
          >
            <CheckCircle className="w-4 h-4 mr-1" />
            Register ({attendance.find(a => a.status === 'registered')?.count || 0})
          </Button>
          <Button
            variant={post.user_attendance === 'attended' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleEventResponse('attended')}
            className="flex-1"
          >
            <Users className="w-4 h-4 mr-1" />
            Attended ({attendance.find(a => a.status === 'attended')?.count || 0})
          </Button>
        </div>
      </div>
    )
  }

  const renderCelebrationContent = () => {
    if (!post.celebration_data) return null

    const { occasion, type, icon } = post.celebration_data
    
    // Get colors based on celebration type
    const getTypeColors = (celebrationType) => {
      switch(celebrationType) {
        case 'education': return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', accent: 'bg-blue-100' }
        case 'professional': return { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', accent: 'bg-purple-100' }
        case 'career': return { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', accent: 'bg-green-100' }
        case 'achievement': return { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', accent: 'bg-orange-100' }
        case 'personal': return { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', accent: 'bg-yellow-100' }
        case 'team': return { bg: 'bg-indigo-50', border: 'border-indigo-200', text: 'text-indigo-700', accent: 'bg-indigo-100' }
        default: return { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700', accent: 'bg-gray-100' }
      }
    }

    const colors = getTypeColors(type)

    return (
      <div className={`mt-4 p-4 ${colors.bg} border ${colors.border} rounded-lg`}>
        <div className="flex items-center gap-3 mb-3">
          <div className={`p-2 ${colors.accent} rounded-full`}>
            <span className="text-2xl">{icon}</span>
          </div>
          <div>
            <h4 className={`font-semibold ${colors.text}`}>Celebrating {occasion}</h4>
            <p className={`text-sm ${colors.text} opacity-80 capitalize`}>{type}</p>
          </div>
        </div>
        <div className={`text-xs ${colors.text} opacity-60 uppercase tracking-wide font-medium`}>
          🎉 Milestone Achievement
        </div>
      </div>
    )
  }

  const renderProductContent = () => {
    if (!post.product_data) return null

    const { name, price, currency, description, category } = post.product_data

    return (
      <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-orange-700 dark:text-orange-300">{name}</h3>
          <div className="text-right">
            <p className="font-bold text-lg">{currency} {price}</p>
            {category && <Badge variant="outline" className="text-xs">{category}</Badge>}
          </div>
        </div>
        {description && <p className="text-sm mb-3">{description}</p>}
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowInquiryForm(true)}
            className="flex-1"
          >
            <Mail className="w-4 h-4 mr-1" />
            Inquire ({post.inquiry_count || 0})
          </Button>
        </div>

        {showInquiryForm && (
          <div className="mt-3 space-y-2">
            <textarea
              placeholder="Your inquiry message..."
              value={inquiryMessage}
              onChange={(e) => setInquiryMessage(e.target.value)}
              className="w-full p-2 border rounded-md text-sm"
              rows={3}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleProductInquiry}>Send</Button>
              <Button variant="outline" size="sm" onClick={() => setShowInquiryForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderServiceContent = () => {
    if (!post.service_data) return null

    const { title, price, currency, description, category, duration } = post.service_data

    return (
      <div className="mt-4 p-4 bg-teal-50 dark:bg-teal-900/20 rounded-lg">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-teal-700 dark:text-teal-300">{title}</h3>
          <div className="text-right">
            <p className="font-bold text-lg">{currency} {price}</p>
            <div className="flex gap-1">
              {category && <Badge variant="outline" className="text-xs">{category}</Badge>}
              {duration && <Badge variant="outline" className="text-xs">{duration}</Badge>}
            </div>
          </div>
        </div>
        {description && <p className="text-sm mb-3">{description}</p>}
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowBookingForm(true)}
            className="flex-1"
          >
            <Calendar className="w-4 h-4 mr-1" />
            Book Service ({post.booking_count || 0})
          </Button>
        </div>

        {showBookingForm && (
          <div className="mt-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={bookingData.preferred_date}
                onChange={(e) => setBookingData(prev => ({ ...prev, preferred_date: e.target.value }))}
                className="p-2 border rounded-md text-sm"
              />
              <input
                type="time"
                value={bookingData.preferred_time}
                onChange={(e) => setBookingData(prev => ({ ...prev, preferred_time: e.target.value }))}
                className="p-2 border rounded-md text-sm"
              />
            </div>
            <textarea
              placeholder="Your booking message..."
              value={bookingData.message}
              onChange={(e) => setBookingData(prev => ({ ...prev, message: e.target.value }))}
              className="w-full p-2 border rounded-md text-sm"
              rows={3}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleServiceBooking}>Send Request</Button>
              <Button variant="outline" size="sm" onClick={() => setShowBookingForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={post.profiles?.avatar_url} />
              <AvatarFallback>
                {post.profiles?.full_name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold">{post.profiles?.full_name}</p>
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
          <div className="flex items-center gap-2">
            {getPostTypeBadge()}
            <Button variant="ghost" size="sm">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Post Content */}
        {post.content && (
          <p className="text-sm mb-3 whitespace-pre-wrap">{post.content}</p>
        )}

        {/* Location */}
        {post.location && (
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
            <MapPin className="w-4 h-4" />
            <span>{post.location}</span>
          </div>
        )}

        {/* Media */}
        {post.media_urls && post.media_urls.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            {post.media_urls.map((media, index) => (
              <div key={index} className="relative">
                {media.type === 'image' ? (
                  <img
                    src={media.url}
                    alt="Post media"
                    className="w-full h-48 object-cover rounded-lg"
                  />
                ) : (
                  <video
                    src={media.url}
                    className="w-full h-48 object-cover rounded-lg"
                    controls
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Type-specific content */}
        {post.post_type === 'poll' && renderPollContent()}
        {post.post_type === 'event' && renderEventContent()}
        {post.post_type === 'celebration' && renderCelebrationContent()}
        {post.post_type === 'product' && renderProductContent()}
        {post.post_type === 'service' && renderServiceContent()}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t mt-4">
          <div className="flex items-center gap-4">
            <CelebrateButton
              postId={post.id}
              userReaction={post.user_reaction}
              reactionCount={post.reaction_count || 0}
              onReact={(postId, reaction) => {
                if (reaction) {
                  setAnimationReaction(reaction)
                  setAnimationKey(Date.now())
                }
                // Handle reaction update here
                console.log('Reaction:', reaction)
              }}
              isCelebrationPost={false}
            />
            <Button variant="ghost" size="sm">
              <MessageCircle className="w-4 h-4 mr-1" />
              Comment
            </Button>
            <Button variant="ghost" size="sm">
              <Share2 className="w-4 h-4 mr-1" />
              Share
            </Button>
          </div>
        </div>

        {/* Celebration Animation */}
        <CelebrationAnimation
          reaction={animationReaction}
          triggerKey={animationKey}
          onComplete={() => {
            setAnimationReaction(null)
            setAnimationKey(null)
          }}
        />
      </CardContent>
    </Card>
  )
}
"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, Calendar, MapPin, Users, ExternalLink } from "lucide-react"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import SafeContentRenderer from "../SafeContentRenderer"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

/**
 * EventPostCard Component
 * Specialized post card layout for event posts with prominent event information
 */
export default function EventPostCard({
  post,
  author,
  isExpanded,
  shouldTruncate,
  displayContent,
  onExpandToggle,
  onProfileClick,
  getVisibilityIcon,
  children // For action buttons, comments, etc.
}) {
  const router = useRouter()
  const { toast } = useToast()
  const formatEventDate = (dateString) => {
    if (!dateString) return null
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatEventTime = (startTime, endTime) => {
    if (!startTime) return null
    
    const start = new Date(startTime)
    const startFormatted = start.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    })
    
    if (endTime) {
      const end = new Date(endTime)
      const endFormatted = end.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      })
      return `${startFormatted} - ${endFormatted}`
    }
    
    return startFormatted
  }

  const isEventUpcoming = () => {
    if (!post.event_start_time) return false
    return new Date(post.event_start_time) > new Date()
  }

  const isEventLive = () => {
    if (!post.event_start_time) return false
    const now = new Date()
    const startTime = new Date(post.event_start_time)
    const endTime = post.event_end_time ? new Date(post.event_end_time) : new Date(startTime.getTime() + 3600000) // Default 1 hour duration

    return now >= startTime && now <= endTime
  }

  // Handle event action based on event status
  const handleEventAction = (event) => {
    if (isEventLive()) {
      // Join live event
      if (event.event_location && event.event_location.startsWith('http')) {
        window.open(event.event_location, '_blank', 'noopener,noreferrer')
      } else {
        toast({
          title: "Event is live!",
          description: "Contact the organizer for the event link",
        })
      }
    } else if (isEventUpcoming()) {
      // Handle RSVP
      handleRSVP(event)
    } else {
      // Show event details
      handleShowEventDetails(event)
    }
  }

  // Handle RSVP action
  const handleRSVP = async (event) => {
    try {
      // For now, just show a success message
      // In a real implementation, you'd save RSVP to database
      toast({
        title: "RSVP Successful!",
        description: `You have RSVP'd to ${event.event_title}`,
      })
    } catch (error) {
      toast({
        title: "RSVP Failed",
        description: "Please try again later",
        variant: "destructive"
      })
    }
  }

  // Show event details
  const handleShowEventDetails = (event) => {
    // Navigate to event details page or open modal
    router.push(`/community/events/${event.id}`)
  }

  // Handle view attendees
  const handleViewAttendees = (event) => {
    // Navigate to attendees page or open modal
    router.push(`/community/events/${event.id}/attendees`)
  }

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4">
      <CardContent className="p-0">
        {/* Header */}
        <div className="p-4 pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <div 
                className="cursor-pointer"
                onClick={onProfileClick}
              >
                <Avatar className="w-12 h-12 ring-2 ring-gray-100">
                  <AvatarImage src={author.avatar || "/placeholder.svg"} alt={author.name} />
                  <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
                    {(author.name || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h3
                    className="font-semibold text-gray-900 hover:text-blue-600 cursor-pointer hover:underline text-sm"
                    onClick={onProfileClick}
                  >
                    {author.name || "Anonymous User"}
                  </h3>

                  {author.isVerified && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5">
                      ✓
                    </Badge>
                  )}

                  {typeof children?.isCurrentUserPost === 'boolean' && !children.isCurrentUserPost && typeof children?.followUI !== 'undefined' && (
                    <div className="ml-1">{children.followUI}</div>
                  )}

                  {/* Event Post Badge */}
                  <Badge className={`text-xs px-2 py-0.5 ${
                    isEventLive()
                      ? 'bg-red-100 text-red-800'
                      : isEventUpcoming()
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-gray-100 text-gray-800'
                  }`}>
                    <Calendar className="w-3 h-3 mr-1" />
                    {isEventLive() ? 'Live Event' : isEventUpcoming() ? 'Upcoming Event' : 'Event'}
                  </Badge>
                </div>

                <p 
                  className="text-xs text-gray-600 mt-0.5 line-clamp-1 cursor-pointer"
                  onClick={onProfileClick}
                >
                  {author.headline || "Professional"}
                </p>

                <div className="flex items-center space-x-2 mt-1">
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>{formatTimeAgo(post.created_at)}</span>
                  </div>
                  <span className="text-gray-300">•</span>
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    {getVisibilityIcon()}
                  </div>
                </div>
              </div>
            </div>

            {/* Post actions menu placeholder */}
            <div className="flex items-center space-x-2">
              {children?.header}
            </div>
          </div>
        </div>

        {/* Content */}
        {displayContent && (
          <div className="px-4 pb-3">
            <div className={`${shouldTruncate && !isExpanded ? "line-clamp-3" : ""}`}>
              <SafeContentRenderer
                content={displayContent}
                className="text-gray-900 whitespace-pre-wrap leading-relaxed text-sm"
              />
            </div>
            {shouldTruncate && (
              <button
                onClick={onExpandToggle}
                className="text-blue-600 hover:text-blue-700 font-medium text-sm mt-1 hover:underline"
              >
                {isExpanded ? "See less" : "See more"}
              </button>
            )}
          </div>
        )}

        {/* Event Information Card */}
        <div className="mx-4 mb-4">
          <Card className={`border-2 overflow-hidden ${
            isEventLive() 
              ? 'border-red-200 bg-gradient-to-r from-red-50 to-pink-50' 
              : isEventUpcoming() 
                ? 'border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50'
                : 'border-gray-200 bg-gray-50'
          }`}>
            <CardContent className="p-4">
              {/* Event Title */}
              {post.event_title && (
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {post.event_title}
                </h3>
              )}

              {/* Event Description */}
              {post.event_description && (
                <p className="text-gray-700 mb-4 leading-relaxed">
                  {post.event_description}
                </p>
              )}

              {/* Event Details Grid */}
              <div className="space-y-3">
                {/* Date and Time */}
                {post.event_start_time && (
                  <div className="flex items-start space-x-3">
                    <Calendar className="w-5 h-5 text-gray-500 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">
                        {formatEventDate(post.event_start_time)}
                      </p>
                      {formatEventTime(post.event_start_time, post.event_end_time) && (
                        <p className="text-sm text-gray-600">
                          {formatEventTime(post.event_start_time, post.event_end_time)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Location */}
                {post.event_location && (
                  <div className="flex items-center space-x-3">
                    <MapPin className="w-5 h-5 text-gray-500" />
                    <span className="text-gray-700">{post.event_location}</span>
                  </div>
                )}

                {/* RSVP Status */}
                {post.event_rsvp_enabled && (
                  <div className="flex items-center space-x-3">
                    <Users className="w-5 h-5 text-gray-500" />
                    <span className="text-gray-700">RSVP Required</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 mt-4 pt-4 border-t border-gray-200">
                <Button
                  size="sm"
                  className={`flex-1 ${
                    isEventLive()
                      ? 'bg-red-600 hover:bg-red-700'
                      : isEventUpcoming()
                        ? 'bg-purple-600 hover:bg-purple-700'
                        : 'bg-gray-600 hover:bg-gray-700'
                  } text-white`}
                  onClick={() => handleEventAction(post)}
                >
                  {isEventLive() ? (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Join Live Event
                    </>
                  ) : isEventUpcoming() ? (
                    <>
                      <Calendar className="w-4 h-4 mr-2" />
                      RSVP
                    </>
                  ) : (
                    <>
                      <Calendar className="w-4 h-4 mr-2" />
                      Event Details
                    </>
                  )}
                </Button>

                {post.event_rsvp_enabled && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewAttendees(post)}
                  >
                    <Users className="w-4 h-4 mr-2" />
                    View Attendees
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Media (if any) */}
        {(post.image_urls || post.video_urls || post.link_preview_data) && (
          <div className="px-4 pb-3">
            {/* Image Gallery */}
            {post.image_urls && post.image_urls.length > 0 && (
              <div className="rounded-lg overflow-hidden border mb-3">
                {post.image_urls.length === 1 ? (
                  <img
                    src={post.image_urls[0]}
                    alt="Event content"
                    className="w-full h-auto max-h-96 object-cover"
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-1">
                    {post.image_urls.slice(0, 4).map((url, index) => (
                      <div key={index} className="relative">
                        <img
                          src={url}
                          alt={`Event content ${index + 1}`}
                          className="w-full h-48 object-cover"
                        />
                        {index === 3 && post.image_urls.length > 4 && (
                          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                            <span className="text-white font-semibold">
                              +{post.image_urls.length - 4} more
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Video Content */}
            {post.video_urls && post.video_urls.length > 0 && (
              <div className="rounded-lg overflow-hidden border mb-3">
                <video
                  src={post.video_urls[0]}
                  controls
                  className="w-full h-auto max-h-96"
                  poster={post.image_urls?.[0]}
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            )}
          </div>
        )}

        {/* Actions, Comments, etc. */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}

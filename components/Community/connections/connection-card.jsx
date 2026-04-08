"use client"

import { useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { X, Users, Loader2, BadgeCheck } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import useAuthStore from "@/stores/authStore"
import { getInitials } from "@/lib/services/community/follow-service"

export default function ConnectionCard({
  user,
  onConnect,
  onFollow,
  onRemove,
  showCloseButton = false,
  loading = false,
  onClick,
  mutualName = null
}) {
  const [isConnecting, setIsConnecting] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const { profile } = useAuthStore()

  if (!loading && profile?.id === user?.id) return null

  const handleConnect = async (e) => {
    e.stopPropagation()
    if (!onConnect) return
    setIsConnecting(true)
    try {
      await onConnect(user)
    } finally {
      setIsConnecting(false)
    }
  }

  const handleFollow = async (e) => {
    e.stopPropagation()
    if (!onFollow) return
    setIsFollowing(true)
    try {
      await onFollow(user)
    } finally {
      setIsFollowing(false)
    }
  }

  // Get user name - handle both 'name' and 'full_name' formats
  const userName = user?.name || user?.full_name || 'Unknown User'
  
  // Get initials (2 characters from name)
  const initials = user?.initials || getInitials(userName)
  
  // Get avatar URL
  const avatarUrl = user?.avatar || user?.avatar_url

  // Get location string
  const locationParts = [user?.city, user?.state, user?.country].filter(Boolean)
  const locationStr = locationParts.length > 0 ? locationParts.join(', ') : null

  if (loading) {
    return (
      <div className="w-full">
        <Card className="relative overflow-hidden h-[214px] m-0">
          <CardContent className="p-3 text-center h-full flex flex-col">
            <div className="relative mb-3 flex-grow">
              <Skeleton className="h-[72px] w-full rounded-t-lg -mx-3 -mt-3" />
              <Skeleton className="h-[72px] w-[72px] rounded-full mx-auto -mt-9 relative" />
            </div>
            <Skeleton className="h-4 w-3/4 mx-auto mb-2" />
            <Skeleton className="h-3 w-5/6 mx-auto mb-2" />
            <Skeleton className="h-3 w-1/2 mx-auto mb-3" />
            <Skeleton className="h-8 w-full rounded-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="w-full">
      <Card 
        className="relative overflow-hidden min-h-[220px] m-0 hover:shadow-md transition-shadow cursor-pointer group"
        onClick={onClick}
      >
        {showCloseButton && onRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 h-6 w-6 rounded-full bg-white/80 hover:bg-white z-10 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation()
              onRemove(user)
            }}
          >
            <X className="h-3 w-3" />
          </Button>
        )}

        <CardContent className="p-3 text-center h-full flex flex-col">
          {/* Header with gradient background */}
          <div className="relative mb-3 flex-grow">
            <div className="h-[72px] bg-gradient-to-r from-pink-500 to-pink-600 rounded-t-lg -mx-3 -mt-3" />
            <Avatar className="h-[72px] w-[72px] border-[3px] border-white mx-auto -mt-9 relative bg-pink-100">
              {avatarUrl ? (
                <AvatarImage src={avatarUrl} alt={userName} />
              ) : null}
              <AvatarFallback className="text-xl font-semibold bg-gradient-to-br from-pink-400 to-pink-600 text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
          </div>

          {/* Name with verification badge */}
          <div className="flex items-center justify-center gap-1 mb-1">
            <h3 className="font-semibold text-sm line-clamp-1 leading-tight break-words">
              {userName}
            </h3>
            {user?.is_verified && (
              <BadgeCheck className="h-4 w-4 text-pink-600 flex-shrink-0" />
            )}
          </div>

          {/* Headline */}
          <p className="text-gray-600 text-xs mb-1 line-clamp-2 leading-snug break-words">
            {user?.headline || ''}
          </p>
          
          {/* Location */}
          {locationStr && (
            <p className="text-gray-500 text-xs mb-2 line-clamp-1 break-words">
              {locationStr}
            </p>
          )}

          {/* Mutual connections */}
          {user?.mutualConnections?.count > 0 && (
            <div className="flex items-center justify-center gap-1 text-[11px] text-gray-500 mb-3">
              <Users className="h-3 w-3" />
              <span className="line-clamp-1">
                {user.mutualConnections.count} mutual connection{user.mutualConnections.count !== 1 ? 's' : ''}
              </span>
            </div>
          )}

          {mutualName && (
            <div className="flex items-center justify-center gap-1 text-[11px] text-gray-500 mb-3">
              <Users className="h-3 w-3" />
              <span className="line-clamp-1">Mutual: {mutualName}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-auto space-y-2">
            {user?.actionType === "connect" && onConnect && (
              <Button
                onClick={handleConnect}
                disabled={isConnecting}
                className="w-full h-8 rounded-full bg-pink-600 hover:bg-pink-700 text-xs font-medium"
              >
                {isConnecting && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                {isConnecting ? "Connecting..." : "Connect"}
              </Button>
            )}

            {user?.actionType === "pending" && (
              <Button
                disabled
                className="w-full h-8 rounded-full bg-gray-200 text-gray-600 text-xs font-medium cursor-default"
                onClick={(e) => e.stopPropagation()}
              >
                Pending
              </Button>
            )}

            {/* Show follow button if no action type (for following/followers tabs) */}
            {!user?.actionType && onFollow && (
              <Button
                onClick={handleFollow}
                disabled={isFollowing}
                variant="outline"
                className="w-full h-8 rounded-full border-pink-600 text-pink-600 hover:bg-pink-50 text-xs font-medium"
              >
                {isFollowing && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                {isFollowing ? "Following..." : "Follow"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

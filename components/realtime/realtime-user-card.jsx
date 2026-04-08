"use client"

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Badge as BadgeIcon, MapPin, Users, UserCheck, Clock, CheckCircle } from 'lucide-react'
import { useRealtimeStores } from '@/stores/realtime-store-provider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { UserProfileActions } from './realtime-action-buttons'
import { SupabaseStorageService } from '@/lib/services/supabase-storage-service'

/**
 * Realtime User Card Component
 * User card with real-time follow system integration
 */
export default function RealtimeUserCard({ 
  user,
  showActions = true,
  showStats = true,
  showBio = true,
  variant = "default", // default, compact, detailed
  className = ""
}) {
  // Safe realtime stores usage with error boundary
  let follow = { getStatus: () => ({ status: 'not_following' }) }
  try {
    const stores = useRealtimeStores()
    follow = stores?.follow || follow
  } catch (error) {
    console.warn('Failed to load realtime stores in RealtimeUserCard, using fallback:', error)
  }

  // Get real-time follow status
  const followStatus = follow.getStatus(user.id)

  // Format user stats
  const formatCount = (count) => {
    if (!count) return '0'
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`
    return count.toString()
  }

  // Get status badge
  const getStatusBadge = () => {
    switch (followStatus.status) {
      case 'following':
        return (
          <Badge variant="secondary" className="text-xs">
            <UserCheck className="w-3 h-3 mr-1" />
            {followStatus.isMutual ? 'Mutual' : 'Following'}
          </Badge>
        )
      case 'pending_sent':
        return (
          <Badge variant="outline" className="text-xs">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        )
      case 'pending_received':
        return (
          <Badge variant="default" className="text-xs">
            <CheckCircle className="w-3 h-3 mr-1" />
            Accept?
          </Badge>
        )
      default:
        return null
    }
  }

  if (variant === "compact") {
    return (
      <Card className={`group hover:shadow-md transition-all duration-200 ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <Link href={`/community/profile/${user.username || user.id}`}>
              <Avatar className="w-12 h-12 group-hover:scale-105 transition-transform">
                <AvatarImage
                  src={user.avatar_path ? SupabaseStorageService.getAvatarUrl(user.avatar_path) : user.avatar_url}
                  alt={user.full_name}
                />
                <AvatarFallback>
                  {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Link>

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Link href={`/community/profile/${user.username || user.id}`}>
                  <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                    {user.full_name || user.username}
                  </h3>
                </Link>
                {user.is_verified && (
                  <BadgeIcon className="w-4 h-4 text-blue-500 flex-shrink-0" />
                )}
              </div>

              {user.occupation && (
                <p className="text-xs text-muted-foreground truncate">
                  {user.occupation}
                </p>
              )}

              {showStats && (
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-muted-foreground">
                    {formatCount(user.follower_count)} followers
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatCount(user.following_count)} following
                  </span>
                </div>
              )}
            </div>

            {/* Status & Actions */}
            <div className="flex flex-col items-end gap-2">
              {getStatusBadge()}
              {showActions && (
                <UserProfileActions 
                  user={user}
                  className="scale-90"
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (variant === "detailed") {
    return (
      <Card className={`group hover:shadow-lg transition-all duration-200 ${className}`}>
        <CardContent className="p-6">
          {/* Header */}
          <div className="flex items-start gap-4 mb-4">
            <Link href={`/community/profile/${user.username || user.id}`}>
              <Avatar className="w-16 h-16 group-hover:scale-105 transition-transform">
                <AvatarImage
                  src={user.avatar_path ? SupabaseStorageService.getAvatarUrl(user.avatar_path) : user.avatar_url}
                  alt={user.full_name}
                />
                <AvatarFallback className="text-lg">
                  {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </Link>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Link href={`/community/profile/${user.username || user.id}`}>
                  <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                    {user.full_name || user.username}
                  </h3>
                </Link>
                {user.is_verified && (
                  <BadgeIcon className="w-5 h-5 text-blue-500" />
                )}
                {getStatusBadge()}
              </div>

              {user.username && user.full_name && (
                <p className="text-sm text-muted-foreground mb-2">
                  @{user.username}
                </p>
              )}

              {user.occupation && (
                <p className="text-sm font-medium text-foreground mb-1">
                  {user.occupation}
                </p>
              )}

              {user.business_name && (
                <p className="text-sm text-muted-foreground">
                  at {user.business_name}
                </p>
              )}

              {(user.city || user.state || user.country || user.location) && (
                <div className="flex items-center gap-1 mt-2">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground break-words">
                    {user.city || user.state || user.country ? 
                      [user.city, user.state, user.country].filter(Boolean).join(', ') : 
                      user.location
                    }
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Bio */}
          {showBio && user.bio && (
            <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
              {user.bio}
            </p>
          )}

          {/* Stats */}
          {showStats && (
            <div className="flex items-center gap-6 mb-4">
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  {formatCount(user.follower_count)} followers
                </span>
              </div>
              <div className="text-sm text-muted-foreground">
                {formatCount(user.following_count)} following
              </div>
              {user.post_count && (
                <div className="text-sm text-muted-foreground">
                  {formatCount(user.post_count)} posts
                </div>
              )}
            </div>
          )}

          {/* Skills/Interests */}
          {user.skills && user.skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-4">
              {user.skills.slice(0, 3).map((skill, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {skill}
                </Badge>
              ))}
              {user.skills.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{user.skills.length - 3} more
                </Badge>
              )}
            </div>
          )}

          {/* Actions */}
          {showActions && (
            <UserProfileActions 
              user={user}
              className="w-full justify-center"
            />
          )}
        </CardContent>
      </Card>
    )
  }

  // Default variant
  return (
    <Card className={`group hover:shadow-lg transition-all duration-200 ${className}`}>
      <CardContent className="p-5">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <Link href={`/profile/${user.username || user.id}`}>
            <Avatar className="w-14 h-14 group-hover:scale-105 transition-transform">
              <AvatarImage
                  src={user.avatar_path ? SupabaseStorageService.getAvatarUrl(user.avatar_path) : user.avatar_url}
                  alt={user.full_name}
                />
              <AvatarFallback>
                {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Link>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Link href={`/profile/${user.username || user.id}`}>
                <h3 className="font-semibold group-hover:text-primary transition-colors">
                  {user.full_name || user.username}
                </h3>
              </Link>
              {user.is_verified && (
                <BadgeIcon className="w-4 h-4 text-blue-500" />
              )}
            </div>

            {user.occupation && (
              <p className="text-sm text-muted-foreground truncate">
                {user.occupation}
              </p>
            )}
          </div>

          {getStatusBadge()}
        </div>

        {/* Bio */}
        {showBio && user.bio && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
            {user.bio}
          </p>
        )}

        {/* Stats */}
        {showStats && (
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
            <span>{formatCount(user.follower_count)} followers</span>
            <span>{formatCount(user.following_count)} following</span>
            {(user.city || user.state || user.country || user.location) && (
              <div className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span className="truncate max-w-20">
                  {user.city || user.state || user.country ? 
                    [user.city, user.state, user.country].filter(Boolean).join(', ') : 
                    user.location
                  }
                </span>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <UserProfileActions 
            user={user}
            className="w-full justify-center"
          />
        )}
      </CardContent>
    </Card>
  )
}

/**
 * User Grid for displaying multiple users
 */
export function UserGrid({ 
  users = [], 
  columns = 3, 
  variant = "default",
  className = "" 
}) {
  const gridCols = {
    2: 'grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    5: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5'
  }[columns] || 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'

  return (
    <div className={`grid ${gridCols} gap-4 ${className}`}>
      {users.map((user) => (
        <RealtimeUserCard
          key={user.id}
          user={user}
          variant={variant}
        />
      ))}
    </div>
  )
}

/**
 * Follow Suggestions Component
 */
export function FollowSuggestions({ limit = 5, className = "" }) {
  // Safe realtime stores usage with error boundary
  let follow = { suggestions: [] }
  try {
    const stores = useRealtimeStores()
    follow = stores?.follow || follow
  } catch (error) {
    console.warn('Failed to load realtime stores in FollowSuggestions, using fallback:', error)
  }

  // Get first few suggestions
  const suggestions = follow.suggestions.slice(0, limit)

  if (suggestions.length === 0) {
    return (
      <div className={className}>
        <h3 className="font-semibold mb-4">People you may know</h3>
        <p className="text-sm text-muted-foreground">No suggestions available at the moment.</p>
      </div>
    )
  }

  return (
    <div className={className}>
      <h3 className="font-semibold mb-4">People you may know</h3>
      <div className="space-y-3">
        {suggestions.map((user) => (
          <RealtimeUserCard
            key={user.id}
            user={user}
            variant="compact"
            showBio={false}
            showStats={false}
          />
        ))}
      </div>
    </div>
  )
}

"use client"

import React, { useState, useEffect } from 'react'
import { UserGrid } from './realtime-user-card'
import { UserService } from '@/lib/services/user-service'
import useAuthStore from '@/stores/authStore'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Users, UserCheck, TrendingUp, MapPin } from 'lucide-react'

/**
 * Real User Showcase Component
 * Displays real users from Supabase with realtime follow functionality
 */
export default function RealtimeUserShowcase({ 
  type = "suggestions", // suggestions, verified, business, trending, location
  location = null,
  limit = 12,
  title = null,
  showHeader = true,
  variant = "default",
  className = ""
}) {
  const { user } = useAuthStore()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Get title based on type
  const getTitle = () => {
    if (title) return title
    
    switch (type) {
      case 'suggestions':
        return 'People You May Know'
      case 'verified':
        return 'Verified Users'
      case 'business':
        return 'Business Profiles'
      case 'trending':
        return 'Trending Users'
      case 'location':
        return location ? `Users in ${location}` : 'Local Users'
      default:
        return 'Users'
    }
  }

  // Get icon based on type
  const getIcon = () => {
    switch (type) {
      case 'suggestions':
        return <Users className="w-5 h-5" />
      case 'verified':
        return <UserCheck className="w-5 h-5" />
      case 'business':
        return <Users className="w-5 h-5" />
      case 'trending':
        return <TrendingUp className="w-5 h-5" />
      case 'location':
        return <MapPin className="w-5 h-5" />
      default:
        return <Users className="w-5 h-5" />
    }
  }

  // Fetch users based on type
  const fetchUsers = async () => {
    if (!user?.id && type === 'suggestions') {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      let result

      switch (type) {
        case 'suggestions':
          result = await UserService.getUserSuggestions(user.id, limit)
          break
        case 'verified':
          result = await UserService.getVerifiedUsers(limit)
          break
        case 'business':
          result = await UserService.getBusinessUsers(limit)
          break
        case 'trending':
          result = await UserService.getTrendingUsers(limit)
          break
        case 'location':
          if (location) {
            result = await UserService.getUsersByLocation(location, limit)
          } else {
            result = await UserService.getTrendingUsers(limit)
          }
          break
        default:
          result = await UserService.getUserSuggestions(user?.id || 'anonymous', limit)
          break
      }

      if (result.success) {
        setUsers(result.data)
      } else {
        setError(result.error)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [type, location, limit, user?.id])

  if (loading) {
    return (
      <div className={className}>
        {showHeader && (
          <div className="flex items-center gap-2 mb-6">
            {getIcon()}
            <h2 className="text-2xl font-bold">{getTitle()}</h2>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: Math.min(limit, 6) }, (_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-12 h-12 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={className}>
        {showHeader && (
          <div className="flex items-center gap-2 mb-6">
            {getIcon()}
            <h2 className="text-2xl font-bold">{getTitle()}</h2>
          </div>
        )}
        <Alert>
          <AlertDescription>
            Failed to load users: {error}
            <Button 
              variant="outline" 
              size="sm" 
              className="ml-2"
              onClick={fetchUsers}
            >
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className={className}>
        {showHeader && (
          <div className="flex items-center gap-2 mb-6">
            {getIcon()}
            <h2 className="text-2xl font-bold">{getTitle()}</h2>
          </div>
        )}
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">
              {type === 'suggestions' && !user?.id 
                ? 'Please sign in to see user suggestions.' 
                : 'No users found.'}
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={className}>
      {showHeader && (
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            {getIcon()}
            <h2 className="text-2xl font-bold">{getTitle()}</h2>
            <Badge variant="secondary" className="ml-2">
              {users.length} users
            </Badge>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={fetchUsers}
          >
            Refresh
          </Button>
        </div>
      )}
      
      <UserGrid
        users={users}
        columns={3}
        variant={variant}
      />
    </div>
  )
}

/**
 * User Suggestions Component
 */
export function UserSuggestions({ limit = 6, className = "" }) {
  return (
    <RealtimeUserShowcase
      type="suggestions"
      limit={limit}
      variant="compact"
      className={className}
    />
  )
}

/**
 * Verified Users Component
 */
export function VerifiedUsers({ limit = 6, className = "" }) {
  return (
    <RealtimeUserShowcase
      type="verified"
      limit={limit}
      className={className}
    />
  )
}

/**
 * Business Users Component
 */
export function BusinessUsers({ limit = 6, className = "" }) {
  return (
    <RealtimeUserShowcase
      type="business"
      limit={limit}
      className={className}
    />
  )
}

/**
 * Trending Users Component
 */
export function TrendingUsers({ limit = 6, className = "" }) {
  return (
    <RealtimeUserShowcase
      type="trending"
      limit={limit}
      className={className}
    />
  )
}

/**
 * Local Users Component
 */
export function LocalUsers({ location, limit = 6, className = "" }) {
  return (
    <RealtimeUserShowcase
      type="location"
      location={location}
      limit={limit}
      className={className}
    />
  )
}

"use client"

import { useState, useEffect } from "react"
import { 
  TrendingUp, 
  Users, 
  Briefcase, 
  Calendar,
  BookOpen,
  Plus,
  X,
  ChevronRight,
  Eye,
  ThumbsUp,
  MessageCircle,
  Share2
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import UserService from "@/lib/services/user-service"

import useAuthStore from "@/stores/authStore"
import { useRealtimeStores } from "@/stores/realtime-store-provider"
import { useRouter } from "next/navigation"
import { connectionService } from "@/lib/services/community/connection-service"
import { toast } from "sonner"

const trendingNews = []

// Helper function to slugify full_name for URLs
const slugifyFullName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

export default function SHEconomySuggestionsSidebar() {
  const { user } = useAuthStore()
  
  // Safe realtime stores usage with error boundary
  let follow = { getStatus: () => 'not_following' }
  try {
    const stores = useRealtimeStores()
    follow = stores?.follow || follow
  } catch (error) {
    console.warn('Failed to load realtime stores, using fallback:', error)
  }

  const router = useRouter()
  const [suggestedConnections, setSuggestedConnections] = useState([])
  const [loading, setLoading] = useState(true)
  const [followedConnections, setFollowedConnections] = useState(new Set())
  const [connectionStatuses, setConnectionStatuses] = useState(new Map())
  const [upcomingEvents, setUpcomingEvents] = useState([])
  const [dismissedNews, setDismissedNews] = useState(new Set())

  // Function to check connection status for multiple users
  const checkConnectionStatuses = async (userIds) => {
    if (!user?.id || userIds.length === 0) return

    try {
      const statuses = new Map()
      
      // Check each user's connection status
      for (const userId of userIds) {
        try {
          console.log('🔍 Checking connection status for user:', userId)
          const result = await connectionService.checkConnectionStatus(userId)
          console.log('📊 Connection status result:', { userId, result })
          
          if (result?.success) {
            statuses.set(userId, result.data?.status || 'none')
          } else {
            console.warn('⚠️ Connection status check failed:', result?.error)
            statuses.set(userId, 'none')
          }
        } catch (userError) {
          console.error('❌ Error checking status for user:', userId, userError)
          statuses.set(userId, 'none')
        }
      }
      
      setConnectionStatuses(statuses)
      console.log('✅ All connection statuses updated:', statuses)
    } catch (error) {
      console.error("💥 Error in checkConnectionStatuses:", error)
    }
  }

  // MODIFIED: Updated handleViewProfile to use full_name
  const handleViewProfile = (connection) => {
    if (!connection || !connection.name) return
    
    const slug = slugifyFullName(connection.name)
    if (slug) {
      router.push(`/profile/${slug}`)
    }
  }

  useEffect(() => {
    const fetchUserSuggestions = async () => {
      if (!user?.id) return setLoading(false)

      try {
        setLoading(true)
        const result = await UserService.getUserSuggestions(user.id, 5)
        if (result.success) {
          const processedSuggestions = await Promise.all(result.data.map(async userData => {
            // Get real mutual connections count
            const mutualResult = await connectionService.getMutualConnectionsCount(userData.id)
            const mutualCount = mutualResult?.success ? (mutualResult.data?.count || 0) : 0
            
            return {
              id: userData.id,
              name: userData.full_name || userData.username,
              title: userData.occupation || 'User',
              avatar_url: userData.avatar_url,
              mutualConnections: mutualCount,
              isFollowing: false,
              username: userData.username,
              business_name: userData.business_name,
              location: userData.location,
              is_verified: userData.is_verified
            }
          }))
          setSuggestedConnections(processedSuggestions)
          
          // Check connection statuses for all suggestions
          const userIds = processedSuggestions.map(s => s.id)
          await checkConnectionStatuses(userIds)
        }
      } catch (error) {
        console.error("Error fetching suggestions:", error.message || error)
      } finally {
        setLoading(false)
      }
    }

    fetchUserSuggestions()
  }, [user?.id])

  // Fetch upcoming events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await fetch('/api/community/events?limit=3')
        const result = await response.json()

        if (result.success) {
          setUpcomingEvents(result.data)
        }
      } catch (error) {
        console.error('Error fetching events:', error)
      }
    }

    fetchEvents()

    // Listen for new events created
    const handleEventCreated = (event) => {
      fetchEvents() // Refresh events list
    }

    window.addEventListener('event-created', handleEventCreated)

    return () => {
      window.removeEventListener('event-created', handleEventCreated)
    }
  }, [])

  const handleConnect = async (connectionId) => {
    try {
      const result = await connectionService.sendConnectionRequest(connectionId)
      if (result?.success) {
        setFollowedConnections(prev => new Set([...prev, connectionId]))
        setConnectionStatuses(prev => new Map(prev).set(connectionId, 'pending'))
        toast.success('Connection request sent successfully!')
      } else {
        console.error("Connect error:", result?.error)
        
        // Handle specific error cases
        if (result?.error?.includes('already sent')) {
          toast.warning('Connection request already sent')
          setConnectionStatuses(prev => new Map(prev).set(connectionId, 'pending'))
        } else if (result?.error?.includes('accepted')) {
          toast.info('You are already connected')
          setConnectionStatuses(prev => new Map(prev).set(connectionId, 'accepted'))
        } else {
          toast.error(result?.error || 'Failed to send connection request')
        }
      }
    } catch (error) {
      console.error("Connect error:", error)
      toast.error('An error occurred while sending the connection request')
    }
  }

  const handleDismissNews = (index) => {
    setDismissedNews(prev => new Set([...prev, index]))
  }

  const visibleNews = trendingNews.filter((_, i) => !dismissedNews.has(i))

  return (
    <div className="space-y-4">
      {/* Trending News */}
      <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-gray-900 flex items-center space-x-2">
            <TrendingUp className="w-4 h-4" />
            <span>SHEconomy News</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          {visibleNews.slice(0, 3).map((news, index) => (
            <div key={index} className="group">
              <div className="flex items-start justify-between">
                <div className="flex-1 cursor-pointer">
                  <h4 className="text-sm font-medium text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {news.title}
                  </h4>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                    {news.description}
                  </p>
                  <div className="flex items-center space-x-2 mt-2 text-xs text-gray-500">
                    <span>{news.timeAgo}</span>
                    <span>•</span>
                    <span>{news.reactions.toLocaleString()} reactions</span>
                    <span>•</span>
                    <span>{news.readTime}</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDismissNews(index)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 h-auto"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
              {index < visibleNews.slice(0, 3).length - 1 && (
                <Separator className="mt-3" />
              )}
            </div>
          ))}

          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-between text-gray-600 hover:text-gray-900 mt-3"
          >
            <span className="text-sm">Show more</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>

      {/* People to Follow */}
      <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-gray-900 flex items-center space-x-2">
            <Users className="w-4 h-4" />
            <span>People you may know</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex items-start space-x-3 animate-pulse">
                  <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : suggestedConnections.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-sm text-gray-500">No suggestions available at the moment.</p>
            </div>
          ) : (
            <>
              {suggestedConnections.map((connection) => (
                <div key={connection.id} className="flex items-start space-x-3">
                  {/* MODIFIED: Avatar is now clickable */}
                  <Avatar 
                    className="w-12 h-12 cursor-pointer"
                    onClick={() => handleViewProfile(connection)}
                  >
                    <AvatarImage src={connection.avatar_url} alt={connection.name} />
                    <AvatarFallback className="bg-gray-200 text-gray-700 text-sm">
                      {connection.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1">
                    {/* MODIFIED: Name is now clickable */}
                    <div className="flex items-center gap-1 cursor-pointer">
                      <h4 
                        className="text-sm font-medium text-gray-900 hover:text-blue-600 hover:underline"
                        onClick={() => handleViewProfile(connection)}
                      >
                        {connection.name}
                      </h4>
                      {connection.is_verified && (
                        <div className="w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-xs">✓</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                      {connection.title}{connection.business_name && ` at ${connection.business_name}`}
                    </p>
                    {connection.location && (
                      <p className="text-xs text-gray-500 mt-1">{connection.location}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      {connection.mutualConnections} mutual connections
                    </p>
                    <div className="flex items-center space-x-2 mt-2">
                      {(() => {
                        const connectionStatus = connectionStatuses.get(connection.id) || 'none'
                        const hasLocalRequest = followedConnections.has(connection.id)
                        
                        if (connectionStatus === 'accepted' || connectionStatus === 'active') {
                          return (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              className="h-7 text-xs px-3 bg-gray-100 text-gray-600"
                            >
                              Connected
                            </Button>
                          )
                        } else if (connectionStatus === 'pending' || hasLocalRequest) {
                          return (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              className="h-7 text-xs px-3 bg-yellow-50 text-yellow-700 border-yellow-200"
                            >
                              Request Sent
                            </Button>
                          )
                        } else {
                          return (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleConnect(connection.id)}
                              className="h-7 text-xs px-3"
                            >
                              Connect
                            </Button>
                          )
                        }
                      })()}
                    </div>
                  </div>
                </div>
              ))}

              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-between text-gray-600 hover:text-gray-900"
                onClick={() => router.push('/community/network')}
              >
                <span className="text-sm">Show more</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Events */}
      <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-gray-900 flex items-center space-x-2">
            <Calendar className="w-4 h-4" />
            <span>Events</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          {upcomingEvents.map((event) => (
            <div key={event.id} className="border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow cursor-pointer">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-gray-900 line-clamp-2">
                    {event.title}
                  </h4>
                  <div className="flex items-center space-x-2 mt-2 text-xs text-gray-600">
                    <span>{event.date}</span>
                    <span>•</span>
                    <span>{event.time}</span>
                    <span>•</span>
                    <Badge variant="outline" className="text-xs">
                      {event.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {event.attendees.toLocaleString()} attending
                  </p>
                </div>
              </div>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between text-gray-600 hover:text-gray-900"
            onClick={() => router.push('/community/events')}
          >
            <span className="text-sm">Discover more events</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </CardContent>
      </Card>

      {/* Learning */}
      <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-gray-900 flex items-center space-x-2">
            <BookOpen className="w-4 h-4" />
            <span>Learning</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
            <h4 className="text-sm font-medium text-gray-900">
              Advance your career with learning
            </h4>
            <p className="text-xs text-gray-600 mt-1">
              Explore courses and certifications to build new skills
            </p>
            <Button 
              size="sm" 
              className="mt-3 h-7 text-xs bg-blue-600 hover:bg-blue-700"
            >
              Comming Soon
            </Button>
          </div>
        </CardContent>
      </Card>

    </div>
  )
}
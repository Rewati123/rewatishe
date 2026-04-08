"use client"

import { useState, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import useAuthStore from "@/stores/authStore"
import { UserService } from "@/lib/services/user-service"
import { connectionService } from "@/lib/services/community/connection-service"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"

/**
 * FeedSidebar Component
 * Sidebar with suggestions, trending topics, and user info
 */
export default function FeedSidebar() {
  const { user } = useAuthStore()
  const [suggestions, setSuggestions] = useState([])
  const [trending, setTrending] = useState([])
  const [connecting, setConnecting] = useState({})
  const [analytics, setAnalytics] = useState({
    profileViews: 0,
    postImpressions: 0,
    loading: true
  })

  // Fetch real analytics data
  const fetchAnalytics = async () => {
    if (!user?.id) return

    try {
      setAnalytics(prev => ({ ...prev, loading: true }))

      // Fetch profile views
      const { count: profileViewsCount } = await supabase
        .from('profile_views')
        .select('*', { count: 'exact', head: true })
        .eq('profile_user_id', user.id)

      // Fetch post impressions (total views on user's posts)
      const { count: postImpressionsCount } = await supabase
        .from('post_views')
        .select('*', { count: 'exact', head: true })
        .in('post_id', 
          supabase.from('posts').select('id').eq('user_id', user.id)
        )

      setAnalytics({
        profileViews: profileViewsCount || 0,
        postImpressions: postImpressionsCount || 0,
        loading: false
      })
    } catch (error) {
      setAnalytics(prev => ({ ...prev, loading: false }))
    }
  }

  // Fetch real data from Supabase
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!user?.id) return

      try {
        const result = await UserService.getUserSuggestions(user.id, 3)

        if (result.success) {
          const processedSuggestions = await Promise.all(result.data.map(async userData => {
            // Get real mutual connections count
            const mutualResult = await connectionService.getMutualConnectionsCount(userData.id)
            const mutualCount = mutualResult?.success ? (mutualResult.data?.count || 0) : 0
            
            return {
              id: userData.id,
              name: userData.full_name || userData.username,
              headline: userData.occupation || 'User',
              avatar: userData.avatar_url,
              mutualConnections: mutualCount,
              pending: false,
            }
          }))

          setSuggestions(processedSuggestions)
        } else {
          // Set empty suggestions on API failure
          setSuggestions([])
        }
      } catch (error) {
        console.error('Error fetching user suggestions:', {
          userId: user.id,
          action: 'fetching user suggestions',
          error: error.message
        });
        // Set empty suggestions on exception
        setSuggestions([])
      }
    }

    if (user?.id) {
      fetchSuggestions()
      fetchAnalytics()
    }

    // For trending, we'll keep it empty for now as it would require real hashtag/topic tracking
    setTrending([])
  }, [user?.id])

  const handleConnect = async (personId) => {
    
    if (!personId) {
      toast.error('Invalid user ID')
      return
    }
    
    try {
      setConnecting(prev => ({ ...prev, [personId]: true }))
      
      const res = await connectionService.sendConnectionRequest(personId)
      
      if (res && res.success) {
        setSuggestions(prev => prev.map(p => p.id === personId ? { ...p, pending: true } : p))
        toast.success('Connection request sent successfully!')
      } else {
        toast.error(res?.error || 'Failed to send connection request')
      }
      return res
    } catch (e) {
      toast.error('An error occurred while sending the connection request')
    } finally {
      setConnecting(prev => ({ ...prev, [personId]: false }))
    }
  }

  return (
    <div className="space-y-6">
      {/* User Profile Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="h-16 bg-gradient-to-r from-blue-600 to-blue-700"></div>
        <div className="px-4 pb-4 -mt-8">
          <Avatar className="w-16 h-16 border-4 border-white">
            <AvatarImage src={user?.avatar_url || "/placeholder.svg"} alt={user?.full_name} />
            <AvatarFallback>{user?.full_name?.charAt(0) || "U"}</AvatarFallback>
          </Avatar>

          <div className="mt-2">
            <h3 className="font-semibold text-gray-900">{user?.full_name}</h3>
            {user?.headline && <p className="text-sm text-gray-600 line-clamp-2">{user.headline}</p>}
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Profile views</span>
              <span className="font-medium text-blue-600">
                {analytics.loading ? '...' : analytics.profileViews.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-gray-600">Post impressions</span>
              <span className="font-medium text-blue-600">
                {analytics.loading ? '...' : analytics.postImpressions.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* People You May Know */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-4">People you may know</h3>

        <div className="space-y-3">
          {suggestions.map((person) => (
            <div key={person.id} className="flex items-start space-x-3">
              <Avatar className="w-10 h-10">
                <AvatarImage src={person.avatar || "/placeholder.svg"} alt={person.name} />
                <AvatarFallback>{person.name.charAt(0)}</AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-900 truncate">{person.name}</p>
                <p className="text-xs text-gray-600 line-clamp-2">{person.headline}</p>
                <p className="text-xs text-gray-500 mt-1">{person.mutualConnections} mutual connections</p>

                {person.pending ? (
                  <Button size="sm" variant="outline" className="mt-2 h-7 text-xs bg-gray-100 text-gray-600" disabled>
                    Request Sent
                  </Button>
                ) : (
                  <Button 
                  size="sm" 
                  variant="outline" 
                  className="mt-2 h-7 text-xs" 
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    alert(`Connecting to ${person.name} (ID: ${person.id})`)
                    handleConnect(person.id)
                  }} 
                  disabled={!!connecting[person.id]}
                >
                  {connecting[person.id] ? 'Connecting…' : 'Connect'}
                </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        <Button variant="ghost" className="w-full mt-4 text-sm">
          Show more
        </Button>
      </div>

      {/* Trending Topics */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Trending topics</h3>

        <div className="space-y-3">
          {trending.map((topic) => (
            <div key={topic.id} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm text-gray-900">#{topic.tag}</p>
                <p className="text-xs text-gray-500">{topic.posts.toLocaleString()} posts</p>
              </div>

              <Button size="sm" variant="ghost" className="h-7 text-xs">
                Follow
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* SHEconomy Learning Ad */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-lg mx-auto mb-3 flex items-center justify-center">
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C20.832 18.477 19.246 18 17.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>

          <h4 className="font-medium text-gray-900 mb-2">Advance your career</h4>
          <p className="text-sm text-gray-600 mb-3">Learn in-demand skills with SHEconomy Learning</p>

          <Button size="sm" className="w-full">
            Try for free
          </Button>
        </div>
      </div>
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import useProfileStore from "@/stores/profilesStore"
import useAuthStore from "@/stores/authStore"
import { useRouter } from "next/navigation"
import { connectionService } from "@/lib/services/community/connection-service"
import { Loader2 } from "lucide-react"
import { SupabaseStorageService } from "@/lib/services/supabase-storage-service"
import { profileService } from "@/lib/services/shared/profile-service"
import { toast } from "sonner"
import { aiTrendingService } from "@/lib/services/ai-trending-service"
import Link from "next/link"

// Helper function to slugify full_name for URLs
const slugifyFullName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

export default function SuggestionsSidebar() {
  const { profile } = useAuthStore()
  const [suggestions, setSuggestions] = useState([])
  const [trending, setTrending] = useState([])
  const [loadingStates, setLoadingStates] = useState({})
  const router = useRouter()

  // Load suggestions from database only
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!profile?.id) return
      try {
        const result = await profileService.getUserSuggestions(profile.id, 5)
        if (result.success) {
          // Check connection status for each suggestion
          const suggestionsWithStatus = await Promise.all(
            (result.data || []).map(async (person) => {
              try {
                const statusResult = await connectionService.checkConnectionStatus(person.id)
                let actionType = "connect"
                
                if (statusResult.success && statusResult.data) {
                  if (statusResult.data.status === 'accepted') {
                    actionType = "connected"
                  } else if (statusResult.data.status === 'pending') {
                    actionType = "pending"
                  }
                }
                
                return { 
                  ...person, 
                  actionType,
                  mutualConnections: 0 
                }
              } catch (error) {
                console.error('Error checking connection status for', person.id, error)
                return { ...person, actionType: "connect", mutualConnections: 0 }
              }
            })
          )
          setSuggestions(suggestionsWithStatus)
        } else {
          setSuggestions([])
        }
      } catch (error) {
        console.error('Failed to fetch suggestions:', error)
        setSuggestions([])
      }
    }
    fetchSuggestions()
  }, [profile?.id])

  // Load AI-generated trending topics
  useEffect(() => {
    const fetchTrendingTopics = async () => {
      try {
        const result = await aiTrendingService.getTrendingTopics(6)
        if (result.success) {
          // Load followed topics from localStorage
          const followedTopics = JSON.parse(localStorage.getItem('followedTopics') || '[]')
          const trendingWithFollowState = result.data.map(topic => ({
            ...topic,
            isFollowing: followedTopics.includes(topic.id)
          }))
          
          setTrending(trendingWithFollowState)
        }
      } catch (error) {
        console.error('Failed to fetch trending topics:', error)
        setTrending([])
      }
    }
    
    fetchTrendingTopics()
  }, [])

  const handleShowMore = () => {
    router.push("/community/network")
  }

  // MODIFIED: Updated handleViewProfile to use full_name for redirect
  const handleViewProfile = (person) => {
    if (!person || !person.full_name) return
    
    const slug = slugifyFullName(person.full_name)
    if (slug) {
      router.push(`/profile/${slug}`)
    }
  }

  const handleConnect = async (person) => {
    console.log('🔗 Suggestions Sidebar - Connect button clicked for person:', person.id, person.full_name)
    
    try {
      setLoadingStates(prev => ({ ...prev, [person.id]: true }))
      console.log('💫 Suggestions Sidebar - Sending connection request...')
      
      const result = await connectionService.sendConnectionRequest(person.id)
      console.log('📊 Suggestions Sidebar - Connection result:', result)
      
      if (result.success) {
        console.log('✅ Suggestions Sidebar - Connection successful, updating UI...')
        setSuggestions(prev =>
          prev.map(p =>
            p.id === person.id ? { ...p, actionType: "pending" } : p
          )
        )
        toast.success('Connection request sent successfully!')
      } else {
        console.error("❌ Suggestions Sidebar - Connection error:", result.error)
        toast.error(result.error || 'Failed to send connection request')
      }
    } catch (error) {
      console.error("💥 Suggestions Sidebar - Connection exception:", error)
      toast.error('An error occurred while sending the connection request')
    } finally {
      setLoadingStates(prev => ({ ...prev, [person.id]: false }))
      console.log('🏁 Suggestions Sidebar - Connection attempt finished')
    }
  }

  const handleFollowTopic = async (topic) => {
    console.log('Following topic:', topic.tag)
    
    // Update localStorage
    const followedTopics = JSON.parse(localStorage.getItem('followedTopics') || '[]')
    if (!followedTopics.includes(topic.id)) {
      followedTopics.push(topic.id)
      localStorage.setItem('followedTopics', JSON.stringify(followedTopics))
    }
    
    // Update the topic to show as followed
    setTrending(prev => 
      prev.map(t => 
        t.id === topic.id 
          ? { ...t, isFollowing: true }
          : t
      )
    )
    
    toast.success(`Now following #${topic.tag}`)
  }

  return (
    <div className="space-y-6">
      {/* People You May Know */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-900 mb-4">People you may know</h3>

          <div className="space-y-3">
            {suggestions.map((person) => (
              <div key={person.id} className="flex items-start space-x-3">
                <Avatar 
                  className="w-10 h-10 cursor-pointer"
                  onClick={() => handleViewProfile(person)}
                >
                  <AvatarImage
                    src={person.avatar_path ? SupabaseStorageService.getAvatarUrl(person.avatar_path) : person.avatar_url || SupabaseStorageService.getAvatarUrl(null)}
                    alt={person.full_name}
                  />
                  <AvatarFallback>{person.full_name?.charAt(0)}</AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <p 
                    className="font-medium text-sm text-gray-900 truncate cursor-pointer hover:underline"
                    onClick={() => handleViewProfile(person)}
                  >
                    {person.full_name}
                  </p>
                  <p className="text-xs text-gray-600 line-clamp-2">{person.headline}</p>
                  <p className="text-xs text-gray-500 mt-1">{person.mutualConnections ?? 0} mutual connections</p>

                  {person.actionType === "connect" ? (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="mt-2 h-7 text-xs"
                      onClick={() => handleConnect(person)}
                      disabled={loadingStates[person.id]}
                    >
                      {loadingStates[person.id] ? (
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      ) : null}
                      {loadingStates[person.id] ? "Connecting..." : "Connect"}
                    </Button>
                  ) : person.actionType === "pending" ? (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="mt-2 h-7 text-xs bg-gray-100 text-gray-600 cursor-default"
                      disabled
                    >
                      Pending
                    </Button>
                  ) : person.actionType === "connected" ? (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="mt-2 h-7 text-xs bg-green-50 text-green-700 cursor-default"
                      disabled
                    >
                      Connected
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <Button className="w-full mt-4 text-sm bg-pink-600 text-white" onClick={handleShowMore}>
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
                <Link 
                  href={`/hashtag/${topic.tag}`}
                  className="font-medium text-sm text-gray-900 hover:text-blue-600 hover:underline"
                >
                  #{topic.tag}
                </Link>
                <p className="text-xs text-gray-500">{topic.posts.toLocaleString()} posts</p>
              </div>

              <Button 
                size="sm" 
                variant="ghost" 
                className={`h-7 text-xs ${topic.isFollowing ? 'bg-blue-100 text-blue-600' : ''}`}
                onClick={() => handleFollowTopic(topic)}
                disabled={topic.isFollowing}
              >
                {topic.isFollowing ? 'Following' : 'Follow'}
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* LinkedIn Learning Ad */}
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
          <p className="text-sm text-gray-600 mb-3">Learn in-demand skills with LinkedIn Learning</p>

          <Button size="sm" className="w-full bg-pink-600 text-white">
            Try for free
          </Button>
        </div>
      </div>
    </div>
  )
}
// components/Community/connections/manage-network-sidebar.jsx
"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, UserPlus, Calendar, Building2, Hash, ChevronRight, X, Search, Users2, PlusCircle } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"

// Simple VisuallyHidden component
const VisuallyHidden = ({ children }) => {
  return (
    <span
      style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: 0,
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0,
      }}
    >
      {children}
    </span>
  )
}

export default function ManageNetworkSidebar({ networkStats }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [hashtagCount, setHashtagCount] = useState(networkStats?.hashtags || 0)
  const [pagesCount, setPagesCount] = useState(networkStats?.pages || 0)
  const [followersCount, setFollowersCount] = useState(networkStats?.followers || 0)
  const [followingCount, setFollowingCount] = useState(networkStats?.following || 0)
  const [loading, setLoading] = useState(false)
  const [userHashtags, setUserHashtags] = useState([])
  const [userPages, setUserPages] = useState([])
  const [userGroups, setUserGroups] = useState([])
  const [userCreatedGroups, setUserCreatedGroups] = useState([])
  const [showAllHashtags, setShowAllHashtags] = useState(false)
  const [showAllPages, setShowAllPages] = useState(false)
  const [showAllGroups, setShowAllGroups] = useState(false)
  const [showAllCreatedGroups, setShowAllCreatedGroups] = useState(false)
  
  // Modal states
  const [showFollowModal, setShowFollowModal] = useState(false)
  const [modalType, setModalType] = useState('followers')
  const [followData, setFollowData] = useState([])
  const [modalLoading, setModalLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [error, setError] = useState(null)

  // Check URL parameters for modal opening
  useEffect(() => {
    const tab = searchParams.get('tab')
    
    if (tab === 'followers' || tab === 'following') {
      console.log('Opening modal from URL:', tab)
      setModalType(tab)
      setShowFollowModal(true)
      fetchFollowDetails(tab)
    }
  }, [searchParams])

  // Fetch all user stats including followers and following counts
  useEffect(() => {
    fetchUserStats()
    fetchUserGroups()
  }, [])

  const fetchUserStats = async () => {
    try {
      setLoading(true)
      
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        console.error("No user found")
        return
      }

      const [
        followersResult,
        followingResult,
        hashtagData,
        pagesData
      ] = await Promise.all([
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', user.id)
          .eq('status', 'active'),
        
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', user.id)
          .eq('status', 'active'),
        
        supabase
          .from('hashtag_follows')
          .select('hashtag')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        
        supabase
          .from('companypages')
          .select('id, name, logo_url, tagline, industry')
          .eq('created_by', user.id)
          .order('created_at', { ascending: false })
          .limit(20)
      ])

      console.log('User stats fetched:', {
        followers: followersResult.count,
        following: followingResult.count,
        hashtags: hashtagData.data?.length,
        pages: pagesData.data?.length
      })

      if (!followersResult.error) {
        setFollowersCount(followersResult.count || 0)
      }

      if (!followingResult.error) {
        setFollowingCount(followingResult.count || 0)
      }

      if (!hashtagData.error) {
        const hashtags = hashtagData.data?.map(item => item.hashtag) || []
        setUserHashtags(hashtags)
        setHashtagCount(hashtags.length)
      }

      if (!pagesData.error) {
        setUserPages(pagesData.data || [])
        setPagesCount(pagesData.data?.length || 0)
      }

    } catch (error) {
      console.error("Error in fetchUserStats:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserGroups = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        console.error("No user found")
        return
      }

      // Fetch groups the user has joined (approved members)
      const { data: joinedGroups, error: joinedError } = await supabase
        .from('group_members')
        .select(`
          group_id,
          joined_at,
          role,
          groups!inner (
            id,
            title,
            name,
            avatar_url,
            cover_url,
            members_count,
            group_type,
            created_by
          )
        `)
        .eq('user_id', user.id)
        .eq('status', 'approved')
        .order('joined_at', { ascending: false })

      if (joinedError) {
        console.error('Error fetching joined groups:', joinedError)
      }

      // Fetch groups the user has created
      const { data: createdGroups, error: createdError } = await supabase
        .from('groups')
        .select('*')
        .eq('created_by', user.id)
        .order('created_at', { ascending: false })

      if (createdError) {
        console.error('Error fetching created groups:', createdError)
      }

      const getImageUrl = (path) => {
        if (!path) return null
        if (path.startsWith('http')) return path
        return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/group-images/${path}`
      }

      // Format joined groups
      const formattedJoinedGroups = joinedGroups?.map(membership => ({
        id: membership.groups.id,
        title: membership.groups.title,
        name: membership.groups.name,
        avatar_url: getImageUrl(membership.groups.avatar_url),
        cover_url: getImageUrl(membership.groups.cover_url),
        members_count: membership.groups.members_count,
        group_type: membership.groups.group_type,
        joined_at: membership.joined_at,
        role: membership.role,
        created_by: membership.groups.created_by,
        isOwner: membership.groups.created_by === user.id
      })) || []

      // Format created groups
      const formattedCreatedGroups = createdGroups?.map(group => ({
        id: group.id,
        title: group.title,
        name: group.name,
        avatar_url: getImageUrl(group.avatar_url),
        cover_url: getImageUrl(group.cover_url),
        members_count: group.members_count,
        group_type: group.group_type,
        created_at: group.created_at,
        isOwner: true
      })) || []

      // Remove duplicates (if a group is both joined and created, show only in created)
      const filteredJoinedGroups = formattedJoinedGroups.filter(
        joinedGroup => !formattedCreatedGroups.some(createdGroup => createdGroup.id === joinedGroup.id)
      )

      setUserGroups(filteredJoinedGroups)
      setUserCreatedGroups(formattedCreatedGroups)

      console.log('Groups fetched:', {
        joined: filteredJoinedGroups.length,
        created: formattedCreatedGroups.length
      })

    } catch (error) {
      console.error("Error in fetchUserGroups:", error)
    }
  }

  const fetchFollowDetails = async (type = 'followers') => {
    try {
      setModalLoading(true)
      setError(null)
      
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setFollowData([])
        setError("Please login to view followers/following")
        return
      }

      console.log(`Fetching ${type} for user:`, user.id)

      let followQuery
      
      if (type === 'followers') {
        followQuery = supabase
          .from('follows')
          .select('id, created_at, status, follower_id')
          .eq('following_id', user.id)
          .eq('status', 'active')
      } else {
        followQuery = supabase
          .from('follows')
          .select('id, created_at, status, following_id')
          .eq('follower_id', user.id)
          .eq('status', 'active')
      }

      const { data: followData, error: followError } = await followQuery
        .order('created_at', { ascending: false })
        .limit(100)

      console.log(`Fetched follow records for ${type}:`, { 
        dataLength: followData?.length, 
        error: followError
      })

      if (followError) {
        console.error(`Error fetching ${type} records:`, followError)
        setError(followError.message || `Failed to fetch ${type}`)
        setFollowData([])
        return
      }

      if (!followData || followData.length === 0) {
        console.log(`No ${type} found`)
        setFollowData([])
        return
      }

      const profileIds = followData.map(item => 
        type === 'followers' ? item.follower_id : item.following_id
      )

      console.log(`Profile IDs to fetch:`, profileIds)

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, bio, occupation, headline, business_name, is_active, is_verified, location, follower_count, following_count')
        .in('id', profileIds)
        .eq('is_active', true)

      if (profilesError) {
        console.error(`Error fetching profiles:`, profilesError)
        setError(profilesError.message || "Failed to fetch profiles")
        setFollowData([])
        return
      }

      console.log(`Fetched profiles:`, profilesData?.length)

      const profileMap = {}
      profilesData?.forEach(profile => {
        profileMap[profile.id] = profile
      })

      const formattedData = followData
        .map(item => {
          const profileId = type === 'followers' ? item.follower_id : item.following_id
          const profile = profileMap[profileId]
          
          if (!profile || !profile.full_name) {
            return null
          }

          return {
            id: item.id,
            profile_id: profile.id,
            full_name: profile.full_name || 'Unknown User',
            username: profile.username,
            avatar_url: profile.avatar_url,
            bio: profile.bio,
            occupation: profile.occupation || profile.headline,
            business_name: profile.business_name,
            is_verified: profile.is_verified,
            location: profile.location,
            follower_count: profile.follower_count || 0,
            following_count: profile.following_count || 0,
            followed_at: item.created_at,
            type: type
          }
        })
        .filter(item => item !== null)

      console.log(`Formatted ${type} data:`, formattedData.length)
      setFollowData(formattedData)
      
    } catch (error) {
      console.error(`Error in fetchFollowDetails:`, error)
      setError(error.message || "An unexpected error occurred")
      setFollowData([])
    } finally {
      setModalLoading(false)
    }
  }

  const handleFollowersClick = async (e) => {
    e?.preventDefault()
    e?.stopPropagation()
    
    console.log('Opening followers modal')
    setModalType('followers')
    setShowFollowModal(true)
    await fetchFollowDetails('followers')
  }

  const handleFollowingClick = async (e) => {
    e?.preventDefault()
    e?.stopPropagation()
    
    console.log('Opening following modal')
    setModalType('following')
    setShowFollowModal(true)
    await fetchFollowDetails('following')
  }

  const handleCloseModal = () => {
    console.log('Closing modal')
    setShowFollowModal(false)
    setSearchQuery("")
    setError(null)
  }

  const filteredFollowData = () => {
    if (!searchQuery.trim()) return followData

    const query = searchQuery.toLowerCase().trim()
    return followData.filter(item =>
      item.full_name?.toLowerCase().includes(query) ||
      item.username?.toLowerCase().includes(query) ||
      item.occupation?.toLowerCase().includes(query) ||
      item.business_name?.toLowerCase().includes(query) ||
      item.location?.toLowerCase().includes(query)
    )
  }

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return "Recently"
      
      const now = new Date()
      const diffInSeconds = Math.floor((now - date) / 1000)

      if (diffInSeconds < 60) return "Just now"
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
      if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`
      if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)}mo ago`
      return `${Math.floor(diffInSeconds / 31536000)}y ago`
    } catch (e) {
      return "Recently"
    }
  }

  const navigateToProfile = (profile) => {
    if (!profile || !profile.full_name) {
      console.error("No profile or full_name found:", profile)
      return
    }
    
    console.log("Navigating to profile:", profile.full_name)
    
    const slug = profile.full_name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
    
    if (!slug) {
      console.error("Could not create slug from name:", profile.full_name)
      return
    }
    
    router.push(`/profile/${slug}`)
    
    setTimeout(() => {
      handleCloseModal()
    }, 100)
  }

  const handleModalChange = (open) => {
    if (!open) {
      handleCloseModal()
    }
  }

  const handleHashtagClick = () => {
    if (userHashtags.length > 0) {
      const firstHashtag = userHashtags[0]
      router.push(`/hashtage/${encodeURIComponent(firstHashtag)}`)
    } else {
      router.push('/hashtage/discover')
    }
  }

  const handlePagesClick = () => {
    if (pagesCount > 0) {
      router.push('/business/my-pages')
    } else {
      router.push('/business/create-page')
    }
  }

  const navigateToHashtag = (tag) => {
    router.push(`/hashtag/${encodeURIComponent(tag)}`)
  }

  const navigateToPage = (pageId, pageName) => {
    router.push(`/community/companypage/${pageId}`)
  }

  const navigateToGroup = (groupId) => {
    router.push(`/community/all-groups/${groupId}`)
  }

  const handleCreateGroup = () => {
    router.push('/community/groups?create=true')
  }

  const toggleShowAllHashtags = () => {
    setShowAllHashtags(!showAllHashtags)
  }

  const toggleShowAllPages = () => {
    setShowAllPages(!showAllPages)
  }

  const toggleShowAllGroups = () => {
    setShowAllGroups(!showAllGroups)
  }

  const toggleShowAllCreatedGroups = () => {
    setShowAllCreatedGroups(!showAllCreatedGroups)
  }

  const networkItems = [
    {
      icon: Users,
      label: "Connections",
      count: networkStats?.connections || 0,
      href: "/community/invite-connect",
    },
    {
      icon: UserPlus,
      label: "People I Follow",
      count: loading ? "..." : followingCount,
      onClick: handleFollowingClick,
    },
    {
      icon: Users,
      label: "Followers",
      count: loading ? "..." : followersCount,
      onClick: handleFollowersClick,
    },
    {
      icon: Building2,
      label: "Pages",
      count: loading ? "..." : pagesCount,
      onClick: handlePagesClick,
    },
    {
      icon: Hash,
      label: "Hashtags",
      count: loading ? "..." : hashtagCount,
      onClick: handleHashtagClick,
    },
    {
      icon: Calendar,
      label: "Events",
      count: networkStats?.events || 0,
      href: "/community/events",
    },
  ]

  // Enhanced Followers/Following Modal Component with Cross Icon
  const FollowModalContent = () => {
    const data = filteredFollowData()
    const totalCount = modalType === 'followers' ? followersCount : followingCount
    
    return (
      <div className="flex flex-col h-full max-h-[85vh]">
        {/* Header with Cross Icon */}
        <div className="bg-white px-6 pt-6 pb-4 border-b sticky top-0 z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex flex-col flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {modalType === 'followers' ? 'Followers' : 'People I Follow'}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    {totalCount} total • {data.length} shown
                  </p>
                </div>
                {/* Close Button (Cross Icon) */}
                <button
                  onClick={handleCloseModal}
                  className="ml-4 p-2 hover:bg-gray-100 rounded-full transition-colors"
                  aria-label="Close"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder={`Search ${modalType} by name, occupation, location...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchFollowDetails(modalType)}
              className="mt-2 text-xs"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Content with smooth scrolling */}
        <div className="flex-1 overflow-y-auto">
          {modalLoading ? (
            <div className="py-8 px-6 space-y-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 animate-pulse">
                  <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-32"></div>
                    <div className="h-3 bg-gray-200 rounded w-24"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : data.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-blue-50 to-purple-50 flex items-center justify-center">
                {modalType === 'followers' ? (
                  <Users className="w-10 h-10 text-blue-400" />
                ) : (
                  <UserPlus className="w-10 h-10 text-purple-400" />
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? "No matching results" : `No ${modalType} yet`}
              </h3>
              <p className="text-gray-600 text-sm mb-6 max-w-sm mx-auto">
                {searchQuery 
                  ? "Try changing your search criteria" 
                  : modalType === 'followers' 
                    ? "Start sharing your content and engaging with others to get more followers" 
                    : "Start following people to build your network and see them here"}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {data.map((item, index) => (
                <div 
                  key={item.id || index} 
                  className="flex items-start gap-4 p-4 hover:bg-gray-50 cursor-pointer transition-colors active:bg-gray-100"
                  onClick={() => navigateToProfile(item)}
                >
                  <Avatar className="h-12 w-12 flex-shrink-0">
                    <AvatarImage src={item.avatar_url || "/placeholder.svg"} />
                    <AvatarFallback className="bg-gradient-to-r from-blue-100 to-purple-100 text-gray-700 font-medium">
                      {item.full_name?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-gray-900 truncate">
                            {item.full_name || 'Unknown User'}
                          </h4>
                          {item.is_verified && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              ✓ Verified
                            </Badge>
                          )}
                        </div>
                        
                        {item.occupation || item.business_name ? (
                          <p className="text-xs text-gray-600 truncate mt-1">
                            {item.occupation || item.business_name}
                          </p>
                        ) : null}
                        
                        {item.location && (
                          <p className="text-xs text-gray-500 truncate mt-1 flex items-center gap-1">
                            <span>📍</span> {item.location}
                          </p>
                        )}
                      </div>
                      
                      <div className="text-right ml-2 flex-shrink-0">
                        <div className="text-xs font-medium text-gray-500 whitespace-nowrap">
                          {formatDate(item.followed_at)}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">
                          {modalType === 'followers' ? 'Follower' : 'Following'}
                        </div>
                      </div>
                    </div>
                    
                    {item.bio && (
                      <p className="text-xs text-gray-600 mt-3 line-clamp-2">
                        {item.bio}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              
              {/* End of list indicator */}
              <div className="p-4 text-center border-t bg-gray-50">
                <div className="text-sm text-gray-600">
                  Showing {data.length} of {totalCount} {modalType}
                </div>
                {data.length >= 100 && (
                  <p className="text-xs text-gray-400 mt-1">
                    Showing most recent 100 {modalType}
                  </p>
                )}
                {searchQuery && data.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSearchQuery("")}
                    className="mt-2 text-xs"
                  >
                    Clear Search
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t bg-white px-6 py-3">
          <div className="flex items-center justify-between text-sm">
            <div className="text-gray-600">
              <span className="font-semibold">{data.length}</span> {modalType} shown
            </div>
            <div className="text-gray-500 text-xs">
              Click profile to visit
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold mb-4">Manage my network</h3>
          <div className="space-y-2">
            {networkItems.map((item, index) => {
              const IconComponent = item.icon
              const linkContent = (
                <div className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 rounded-md bg-gray-100 group-hover:bg-gray-200 transition-colors">
                      <IconComponent className="h-4 w-4 text-gray-600" />
                    </div>
                    <span className="text-sm font-medium text-gray-700">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{item.count}</span>
                    <ChevronRight className="h-4 w-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              )

              if (item.onClick) {
                return (
                  <div
                    key={index}
                    onClick={item.onClick}
                    className="cursor-pointer"
                  >
                    {linkContent}
                  </div>
                )
              }

              return (
                <Link
                  key={index}
                  href={item.href}
                  className="block"
                >
                  {linkContent}
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Groups You've Joined Section */}
      {(userGroups.length > 0 || userCreatedGroups.length > 0) && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Your Groups</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCreateGroup}
                className="text-xs text-blue-600 hover:text-blue-700 h-auto p-1"
              >
                <PlusCircle className="h-3 w-3 mr-1" />
                Create Group
              </Button>
            </div>
            
            {/* Created Groups Section */}
            {userCreatedGroups.length > 0 && (
              <div className="mb-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-gray-500">Groups You Created</span>
                  <span className="text-xs text-gray-400">{userCreatedGroups.length} total</span>
                </div>
                <div className="space-y-1">
                  {userCreatedGroups.slice(0, showAllCreatedGroups ? userCreatedGroups.length : 3).map((group) => (
                    <div
                      key={group.id}
                      onClick={() => navigateToGroup(group.id)}
                      className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group-item"
                    >
                      {/* Group Avatar */}
                      <div className="flex-shrink-0">
                        {group.avatar_url ? (
                          <div className="h-8 w-8 rounded-md border border-gray-200 overflow-hidden bg-white">
                            <img 
                              src={group.avatar_url} 
                              alt={group.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="h-8 w-8 rounded-md bg-gradient-to-r from-purple-100 to-pink-100 border border-purple-200 flex items-center justify-center">
                            <Users2 className="h-4 w-4 text-purple-600" />
                          </div>
                        )}
                      </div>
                      
                      {/* Group Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{group.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-purple-50 text-purple-700 border-purple-200">
                            Owner
                          </Badge>
                          <span className="text-xs text-gray-500">{group.members_count || 0} members</span>
                        </div>
                      </div>
                      
                      <ChevronRight className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </div>
                  ))}
                  
                  {/* Show More/Show Less Button for created groups */}
                  {userCreatedGroups.length > 3 && (
                    <div className="pt-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleShowAllCreatedGroups}
                        className="w-full text-xs flex items-center justify-center gap-1 hover:bg-gray-100"
                      >
                        {showAllCreatedGroups ? (
                          <>
                            <span>Show Less</span>
                            <ChevronRight className="h-3 w-3 rotate-90" />
                          </>
                        ) : (
                          <>
                            <span>View More ({userCreatedGroups.length - 3})</span>
                            <ChevronRight className="h-3 w-3 -rotate-90" />
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Joined Groups Section */}
            {userGroups.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-gray-500">Groups You Joined</span>
                  <span className="text-xs text-gray-400">{userGroups.length} total</span>
                </div>
                <div className="space-y-1">
                  {userGroups.slice(0, showAllGroups ? userGroups.length : 3).map((group) => (
                    <div
                      key={group.id}
                      onClick={() => navigateToGroup(group.id)}
                      className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group-item"
                    >
                      {/* Group Avatar */}
                      <div className="flex-shrink-0">
                        {group.avatar_url ? (
                          <div className="h-8 w-8 rounded-md border border-gray-200 overflow-hidden bg-white">
                            <img 
                              src={group.avatar_url} 
                              alt={group.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="h-8 w-8 rounded-md bg-gradient-to-r from-blue-100 to-cyan-100 border border-blue-200 flex items-center justify-center">
                            <Users2 className="h-4 w-4 text-blue-600" />
                          </div>
                        )}
                      </div>
                      
                      {/* Group Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{group.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-gray-500">{group.members_count || 0} members</span>
                          {group.group_type === 'private' && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                              Private
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <ChevronRight className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </div>
                  ))}
                  
                  {/* Show More/Show Less Button for joined groups */}
                  {userGroups.length > 3 && (
                    <div className="pt-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleShowAllGroups}
                        className="w-full text-xs flex items-center justify-center gap-1 hover:bg-gray-100"
                      >
                        {showAllGroups ? (
                          <>
                            <span>Show Less</span>
                            <ChevronRight className="h-3 w-3 rotate-90" />
                          </>
                        ) : (
                          <>
                            <span>View More ({userGroups.length - 3})</span>
                            <ChevronRight className="h-3 w-3 -rotate-90" />
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Empty State */}
            {userGroups.length === 0 && userCreatedGroups.length === 0 && (
              <div className="py-4 text-center">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-gray-100 flex items-center justify-center">
                  <Users2 className="h-6 w-6 text-gray-400" />
                </div>
                <p className="text-sm text-gray-600 mb-2">No groups yet</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCreateGroup}
                  className="text-xs"
                >
                  <PlusCircle className="h-3 w-3 mr-1" />
                  Create a Group
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Display user's hashtags list */}
      {userHashtags.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Your Hashtags</h3>
              <span className="text-xs text-gray-500">{hashtagCount} total</span>
            </div>
            
            <div className="space-y-1">
              {userHashtags.slice(0, showAllHashtags ? userHashtags.length : 5).map((hashtag, index) => (
                <div
                  key={index}
                  onClick={() => navigateToHashtag(hashtag)}
                  className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="p-1 rounded bg-gray-100">
                      <Hash className="h-3 w-3 text-gray-500 flex-shrink-0" />
                    </div>
                    <span className="text-sm font-medium truncate">#{hashtag}</span>
                  </div>
                  <ChevronRight className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                </div>
              ))}
              
              {/* Show More/Show Less Button for hashtags */}
              {userHashtags.length > 5 && (
                <div className="pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleShowAllHashtags}
                    className="w-full text-xs flex items-center justify-center gap-1 hover:bg-gray-100"
                  >
                    {showAllHashtags ? (
                      <>
                        <span>Show Less</span>
                        <ChevronRight className="h-3 w-3 rotate-90" />
                      </>
                    ) : (
                      <>
                        <span>View More ({userHashtags.length - 5})</span>
                        <ChevronRight className="h-3 w-3 -rotate-90" />
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Display user's pages list */}
      {userPages.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Your Pages</h3>
              <span className="text-xs text-gray-500">{pagesCount} total</span>
            </div>
            
            <div className="space-y-2">
              {userPages.slice(0, showAllPages ? userPages.length : 5).map((page, index) => (
                <div
                  key={page.id}
                  onClick={() => navigateToPage(page.id, page.name)}
                  className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group"
                >
                  {/* Page Logo/Icon */}
                  <div className="flex-shrink-0">
                    {page.logo_url ? (
                      <div className="h-10 w-10 rounded-lg border border-gray-200 overflow-hidden bg-white">
                        <img 
                          src={page.logo_url} 
                          alt={page.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-gradient-to-r from-blue-100 to-blue-200 border border-blue-200 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-blue-600" />
                      </div>
                    )}
                  </div>
                  
                  {/* Page Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{page.name}</p>
                    {page.tagline && (
                      <p className="text-xs text-gray-500 truncate">{page.tagline}</p>
                    )}
                  </div>
                  
                  <ChevronRight className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Followers/Following Modal */}
      <Dialog open={showFollowModal} onOpenChange={handleModalChange}>
        <DialogContent className="sm:max-w-md w-[95vw] max-w-[95vw] max-h-[85vh] p-0 overflow-hidden border-0 shadow-xl">
          {/* VisuallyHidden DialogTitle for accessibility */}
          <VisuallyHidden>
            <DialogTitle>
              {modalType === 'followers' ? 'Followers' : 'People I Follow'}
            </DialogTitle>
          </VisuallyHidden>
          
          {/* Content */}
          <FollowModalContent />
        </DialogContent>
      </Dialog>
    </div>
  )
}
"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { 
  Heart, 
  MessageCircle, 
  Repeat2, 
  Send, 
  ThumbsUp,
  Lightbulb,
  TrendingUp,
  Award,
  Laugh,
  Globe,
  Users,
  ExternalLink,
  Play,
  X,
  Undo,
  UserMinus,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import LinkedInVideoCard from "@/components/ui/linkedin-video-card"
import useAuthStore from "@/stores/authStore"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import { formatDistanceToNow } from 'date-fns'
import { useRealtimeMutations } from "@/hooks/useRealtimeData"
import { toast } from "sonner"
import useFeedStore from "@/stores/community/feed-store"
import PostMenuActions from "./post-actions/post-menu-actions"
import NotInterestedModal from "./post-actions/not-interested-modal"
import SavePostModal from "./post-actions/save-post-modal"
import EmbedPostModal from "./post-actions/embed-post-modal"
import PostListingCard from "./PostListingCard"
import CommentSection from "./comment-section"
import { useRouter } from "next/navigation"
import { formatButtonText } from '@/lib/utils/case-converter'
import DOMPurify from 'dompurify'
import ArticleModal from "./ArticleModal"
import CelebrationPostCard from "./post-variants/CelebrationPostCard"
import HashtagSuggestions from "@/components/ui/hashtag-suggestions"

// Animation styles for reactions
const reactionAnimationStyle = `
  @keyframes reactionPop {
    0% {
      transform: scale(0) rotate(-10deg);
      opacity: 0;
    }
    30% {
      transform: scale(1.2) rotate(5deg);
      opacity: 1;
    }
    60% {
      transform: scale(1.1) rotate(-2deg);
      opacity: 1;
    }
    100% {
      transform: scale(1) rotate(0deg);
      opacity: 0;
    }
  }
  
  .animate-reaction-pop {
    animation: reactionPop 0.8s ease-out forwards;
  }

  @keyframes reactionHover {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.2);
    }
    100% {
      transform: scale(1);
    }
  }

  .reaction-hover:hover {
    animation: reactionHover 0.3s ease-in-out;
  }
`

// Reaction Types - Only GIFs, no emojis
const reactionTypes = [
  { 
    type: 'like', 
    icon: ThumbsUp,
    gif: '/animations/like.gif',
    label: formatButtonText('Like'),
    color: 'text-blue-600',
    bg: 'bg-blue-600'
  },
  { 
    type: 'love', 
    icon: Heart,
    gif: '/animations/Heart.gif',
    label: 'Love',
    color: 'text-red-600',
    bg: 'bg-red-600'
  },
  { 
    type: 'insightful', 
    icon: Lightbulb,
    gif: '/animations/hhhh.gif',
    label: 'Insightful',
    color: 'text-yellow-600',
    bg: 'bg-yellow-600'
  },
  { 
    type: 'celebrate', 
    icon: Award,
    gif: '/animations/wow.gif',
    label: 'Celebrate',
    color: 'text-green-600',
    bg: 'bg-green-600'
  },
  { 
    type: 'support', 
    icon: TrendingUp,
    gif: '/animations/hhhh.gif',
    label: 'Support',
    color: 'text-purple-600',
    bg: 'bg-purple-600'
  },
  { 
    type: 'funny', 
    icon: Laugh,
    gif: '/animations/gussa.gif',
    label: 'Funny',
    color: 'text-orange-600',
    bg: 'bg-orange-600'
  },
  { 
    type: 'sad', 
    icon: Laugh,
    gif: '/animations/sad.gif',
    label: 'Sad',
    color: 'text-blue-600',
    bg: 'bg-blue-600'
  }
]

// Add these functions at the top of your component, after reactionTypes
const isCompanyPost = (post) => {
  const hasCompanyData = 
    post?.company_id || 
    post?.company_name || 
    post?.company_page_id ||
    post?.page_id ||
    post?.author?.user_type === 'company' ||
    post?.post_type === 'company_post' ||
    post?.page_type === 'company' ||
    post?.source === 'company_page' ||
    (post?.author?.id && post?.author?.page_category === 'Company')
  
  return hasCompanyData
}

const getCompanyInfo = async (post) => {
  try {
    if (post.company_id || post.company_page_id || post.page_id) {
      const { supabase } = await import('@/lib/supabase')
      
      const companyId = post.company_id || post.company_page_id || post.page_id
      
      const { data: companyData, error } = await supabase
        .from('companypages')
        .select('*')
        .eq('id', companyId)
        .single()
      
      if (error) throw error
      
      return {
        id: companyData.id,
        name: companyData.name,
        avatar: companyData.logo_url,
        description: companyData.tagline,
        industry: companyData.industry,
        size: companyData.size,
        type: companyData.type,
        website: companyData.website,
        headquarters: companyData.headquarters,
        foundedYear: companyData.founded_year,
        communityMembers: companyData.community_members,
        location: companyData.location,
        linkedinAddress: companyData.linkedin_address,
        isVerified: true
      }
    }
    
    if (post.author?.page_category === 'Company') {
      return {
        id: post.author.id,
        name: post.author.name,
        avatar: post.author.logo_url,
        description: post.author.tagline,
        industry: post.author.industry,
        size: post.author.size,
        type: post.author.type,
        website: post.author.website,
        headquarters: post.author.headquarters,
        foundedYear: post.author.founded_year,
        communityMembers: post.author.community_members,
        location: post.author.location,
        linkedinAddress: post.author.linkedin_address,
        isVerified: true
      }
    }
    
    return null
  } catch (error) {
    console.error('Error fetching company info:', error)
    return null
  }
}

// Company Post Header Component
function CompanyPostHeader({ 
  companyInfo, 
  authorId, 
  createdAt, 
  post, 
  showMenu, 
  setShowMenu, 
  currentUser, 
  isCurrentUserPost,
  onNotInterested,
  onSavePost,
  onEmbedPost,
  onUnfollow,
  onPostUpdated,
  onPostDeleted,
  onClose
}) {
  const router = useRouter()
  const { user, setShowLoginModal, setRedirectUrl } = useAuthStore()
  
  const [author, setAuthor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isFollowingCompany, setIsFollowingCompany] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        const { supabase } = await import('@/lib/supabase')
        
        if (authorId && authorId !== companyInfo.id) {
          const { data: authorData, error: authorError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authorId)
            .single()
          
          if (!authorError && authorData) {
            setAuthor(authorData)
          }
        }

        if (user?.id && companyInfo.id) {
          const { data: followData, error: followError } = await supabase
            .from('company_followers')
            .select('id')
            .eq('company_id', companyInfo.id)
            .eq('user_id', user.id)
            .single()
          
          if (!followError && followData) {
            setIsFollowingCompany(true)
          }
        }

      } catch (error) {
        console.error('Error fetching company post data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [authorId, companyInfo.id, user?.id])

  const handleFollowCompany = async () => {
    if (!user?.id) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }

    setFollowLoading(true)
    try {
      const { supabase } = await import('@/lib/supabase')
      
      if (isFollowingCompany) {
        const { error } = await supabase
          .from('company_followers')
          .delete()
          .eq('company_id', companyInfo.id)
          .eq('user_id', user.id)
        
        if (!error) {
          setIsFollowingCompany(false)
          toast.success(`Unfollowed ${companyInfo.name}`)
        }
      } else {
        const { error } = await supabase
          .from('company_followers')
          .insert({
            company_id: companyInfo.id,
            user_id: user.id,
            followed_at: new Date().toISOString()
          })
        
        if (!error) {
          setIsFollowingCompany(true)
          toast.success(`Following ${companyInfo.name}`)
        }
      }
    } catch (error) {
      console.error('Error following company:', error)
      toast.error('Failed to update follow status')
    } finally {
      setFollowLoading(false)
    }
  }

  const handleCompanyClick = () => {
    if (companyInfo.name) {
      const urlFriendlyName = companyInfo.name
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
      
      router.push(`/community/companypage/${urlFriendlyName}`)
    }
  }

  const handleAuthorClick = () => {
    if (author?.full_name || author?.name) {
      const fullName = author.full_name || author.name
      const urlFriendlyName = fullName
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
      
      router.push(`/profile/${urlFriendlyName}`)
    }
  }

  if (loading) {
    return (
      <div className="mb-3 p-4 bg-white border-b border-gray-200">
        <div className="flex items-start space-x-3">
          <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-32 animate-pulse" />
            <div className="h-3 bg-gray-200 rounded w-40 animate-pulse" />
            <div className="h-3 bg-gray-200 rounded w-24 animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  if (!companyInfo) return null

  return (
    <div className="mb-3 p-4 bg-white border-b border-gray-200">
      <div className="flex items-start justify-between">
        <div className="flex items-start flex-1 min-w-0">
          <div 
            className="cursor-pointer flex-shrink-0 mr-3"
            onClick={handleCompanyClick}
          >
            <Avatar className="w-12 h-12 border-2 border-white shadow-sm">
              <AvatarImage src={companyInfo.avatar} alt={companyInfo.name} />
              <AvatarFallback className="bg-blue-100 text-blue-600 font-medium text-sm">
                {companyInfo.name?.charAt(0)?.toUpperCase() || 'C'}
              </AvatarFallback>
            </Avatar>
          </div>
          
          <div className="flex-1 min-w-0">
            <div 
              className="cursor-pointer hover:underline mb-1"
              onClick={handleCompanyClick}
            >
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-gray-900 text-sm hover:text-blue-700 truncate">
                  {companyInfo.name}
                </h4>
                {companyInfo.isVerified && (
                  <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 text-xs text-gray-600">
              <span>{formatTimeAgo(createdAt)}</span>
              <span>•</span>
              <div className="flex items-center space-x-1">
                <Globe className="w-3 h-3" />
                <span>Company Page</span>
              </div>
            </div>

            {companyInfo.description && (
              <div className="text-xs text-gray-500 mt-1 line-clamp-2">
                {companyInfo.description}
              </div>
            )}

            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
              {companyInfo.communityMembers > 0 && (
                <span>{companyInfo.communityMembers.toLocaleString()} followers</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleFollowCompany}
            disabled={followLoading}
            className={`h-7 px-2 text-xs font-medium hidden xs:inline-flex ${
              isFollowingCompany 
                ? 'text-gray-700 border-gray-300 hover:bg-red-50 hover:border-red-500 hover:text-red-600' 
                : 'text-blue-600 border-blue-600 hover:bg-blue-50'
            }`}
          >
            {followLoading ? (
              <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
            ) : isFollowingCompany ? (
              'Following'
            ) : (
              '+ Follow'
            )}
          </Button>

          <PostMenuActions
            post={post}
            showMenu={showMenu}
            setShowMenu={setShowMenu}
            onNotInterested={onNotInterested}
            onSavePost={onSavePost}
            onEmbedPost={onEmbedPost}
            currentUser={currentUser}
            onUnfollow={onUnfollow}
            isCurrentUserPost={isCurrentUserPost}
            onPostUpdated={onPostUpdated}
            onPostDeleted={onPostDeleted}
          />

          <button 
            onClick={onClose} 
            className="p-1 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  )
}

// LinkedIn Style GroupPostHeader
function GroupPostHeader({ 
  groupId, 
  authorId, 
  createdAt, 
  post, 
  showMenu, 
  setShowMenu, 
  currentUser, 
  isCurrentUserPost,
  onNotInterested,
  onSavePost,
  onEmbedPost,
  onUnfollow,
  onPostUpdated,
  onPostDeleted,
  onClose
}) {
  const router = useRouter()
  const { user, setShowLoginModal, setRedirectUrl } = useAuthStore()
  
  const [group, setGroup] = useState(null)
  const [author, setAuthor] = useState(null)
  const [membersCount, setMembersCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        const { supabase } = await import('@/lib/supabase')
        
        if (groupId) {
          const { data: groupData, error: groupError } = await supabase
            .from('groups')
            .select('*')
            .eq('id', groupId)
            .single()
          
          if (!groupError && groupData) {
            setGroup(groupData)
          }
        }

        if (authorId) {
          const { data: authorData, error: authorError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authorId)
            .single()
          
          if (!authorError && authorData) {
            setAuthor(authorData)
          }
        }

        if (groupId) {
          const { count, error: countError } = await supabase
            .from('group_members')
            .select('*', { count: 'exact', head: true })
            .eq('group_id', groupId)
            .eq('status', 'approved')
          
          if (!countError) {
            setMembersCount(count || 0)
          }
        }

      } catch (error) {
        console.error('Error fetching group post data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [groupId, authorId])

  if (loading) {
    return (
      <div className="mb-3 p-4 bg-white border-b border-gray-200">
        <div className="flex items-start space-x-3">
          <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-32 animate-pulse" />
            <div className="h-3 bg-gray-200 rounded w-40 animate-pulse" />
            <div className="h-3 bg-gray-200 rounded w-24 animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  if (!group) return null

  const handleGroupClick = () => {
    if (group.name) {
      const urlFriendlyName = group.name
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
      
      router.push(`/community/groups/${urlFriendlyName}`)
    }
  }

  const handleAuthorClick = () => {
    if (author?.full_name || author?.name) {
      const fullName = author.full_name || author.name
      const urlFriendlyName = fullName
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
      
      router.push(`/profile/${urlFriendlyName}`)
    }
  }

  const isCurrentUser = user?.id === author?.id

  return (
    <div className="mb-3 p-4 bg-white border-b border-gray-200">
      <div className="flex items-start justify-between">
        <div className="flex items-start flex-1 min-w-0">
          <div className="flex items-center flex-shrink-0 mr-3">
            <div 
              className="cursor-pointer relative z-10"
              onClick={handleGroupClick}
            >
              <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
                <AvatarImage src={group.avatar_url} alt={group.name} />
                <AvatarFallback className="bg-blue-100 text-blue-600 font-medium text-sm">
                  {group.name?.charAt(0)?.toUpperCase() || 'G'}
                </AvatarFallback>
              </Avatar>
            </div>
            
            <div 
              className="cursor-pointer relative -ml-3 z-0" 
              onClick={handleAuthorClick}
            >
              <Avatar className="w-10 h-10 border-2 border-white shadow-sm"> 
                <AvatarImage src={author?.avatar_url} alt={author?.full_name || author?.name} />
                <AvatarFallback className="bg-gray-100 text-gray-600 text-xs">
                  {(author?.full_name?.charAt(0) || author?.name?.charAt(0) || 'U').toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <div 
              className="cursor-pointer hover:underline mb-1"
              onClick={handleGroupClick}
            >
              <h4 className="font-semibold text-gray-900 text-sm hover:text-blue-700 truncate">
                {group.name}
              </h4>
            </div>
            
            <div className="flex flex-wrap items-center gap-1 text-xs text-gray-600">
              <span>Post by</span>
              <span 
                className="cursor-pointer hover:underline font-medium text-gray-900"
                onClick={handleAuthorClick}
              >
                {isCurrentUser ? 'You' : author?.full_name || author?.name || 'User'}
              </span>
              <span>•</span>
              <span>{formatTimeAgo(createdAt)}</span>
            </div>

            {membersCount > 0 && (
              <div className="text-xs text-gray-500 mt-1">
                {membersCount.toLocaleString()} members
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
          {!isCurrentUserPost && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!user) {
                  setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
                  setShowLoginModal(true)
                }
              }}
              className="h-7 px-2 text-xs font-medium text-blue-600 border-blue-600 hover:bg-blue-50 hidden xs:inline-flex"
            >
              Follow
            </Button>
          )}

          <PostMenuActions
            post={post}
            showMenu={showMenu}
            setShowMenu={setShowMenu}
            onNotInterested={onNotInterested}
            onSavePost={onSavePost}
            onEmbedPost={onEmbedPost}
            currentUser={currentUser}
            onUnfollow={onUnfollow}
            isCurrentUserPost={isCurrentUserPost}
            onPostUpdated={onPostUpdated}
            onPostDeleted={onPostDeleted}
          />

          <button 
            onClick={onClose} 
            className="p-1 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  )
}

// Remove Connection Modal Component
function RemoveConnectionModal({ isOpen, onClose, userName, onConfirm }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Remove Connection</h3>
          <p className="text-gray-600 mb-6">
            Are you sure you want to remove {userName} from your connections?
          </p>
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={onClose} className="px-4 py-2">
              Cancel
            </Button>
            <Button variant="destructive" onClick={onConfirm} className="px-4 py-2">
              Remove
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Reactions List Modal Component - With GIFs only
function ReactionsListModal({ isOpen, onClose, postId }) {
  const [reactionsData, setReactionsData] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [activeFilter, setActiveFilter] = useState('all')
  const router = useRouter()

  const fetchReactionsData = useCallback(async () => {
    setIsLoading(true)
    try {
      const { supabase } = await import('@/lib/supabase')
      
      const { data: reactions, error: reactionsError } = await supabase
        .from('post_reactions')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: false })

      if (reactionsError || !reactions || reactions.length === 0) {
        setReactionsData([])
        return
      }

      const userIds = reactions.map(r => r.user_id)
      
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .in('id', userIds)

      const formattedReactions = reactions.map(reaction => {
        const profile = profiles?.find(p => p.id === reaction.user_id)
        return {
          id: reaction.id,
          name: profile?.full_name || profile?.username || `User ${reaction.user_id.substring(0, 8)}`,
          avatar: profile?.avatar_url,
          username: profile?.username,
          full_name: profile?.full_name,
          user_id: reaction.user_id,
          reaction: reaction.reaction_type,
          timestamp: new Date(reaction.created_at)
        }
      })

      const filteredReactions = activeFilter === 'all' 
        ? formattedReactions 
        : formattedReactions.filter(r => r.reaction === activeFilter)
      
      setReactionsData(filteredReactions)

    } catch (error) {
      setReactionsData([])
    } finally {
      setIsLoading(false)
    }
  }, [postId, activeFilter])

  useEffect(() => {
    if (isOpen && postId) {
      fetchReactionsData()
    }
  }, [isOpen, postId, fetchReactionsData])

  const handleProfileClick = (reactionUser) => {
    if (!reactionUser) return
    
    const userId = reactionUser.user_id || reactionUser.id
    const fullName = reactionUser.full_name || reactionUser.name || reactionUser.username
    
    onClose()

    if (fullName && fullName !== 'User' && fullName !== 'profile') {
      const urlFriendlyName = fullName
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')

      router.push(`/profile/${urlFriendlyName}`)
      return
    } else if (userId) {
      router.push(`/profile/${userId}`)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
          <h3 className="font-medium text-lg">Reactions</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        {/* Reaction Filters with GIFs */}
        <div className="p-4 border-b">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1 rounded-full text-sm ${
                activeFilter === 'all' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
              }`}
            >
              All
            </button>
            {reactionTypes.map(reaction => (
              <button
                key={reaction.type}
                onClick={() => setActiveFilter(reaction.type)}
                className={`px-3 py-1 rounded-full text-sm flex items-center gap-1 ${
                  activeFilter === reaction.type ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                }`}
              >
                <img src={reaction.gif} alt={reaction.label} className="w-5 h-5 object-contain" />
                <span>{reaction.label}</span>
              </button>
            ))}
          </div>
        </div>
        
        <div className="p-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : reactionsData.length > 0 ? (
            <ul className="divide-y">
              {reactionsData.map((reaction) => {
                const reactionInfo = reactionTypes.find(r => r.type === reaction.reaction)
                return (
                  <li key={reaction.id} className="py-3 flex items-center">
                    <div 
                      className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 overflow-hidden cursor-pointer"
                      onClick={() => handleProfileClick(reaction)}
                    >
                      {reaction.avatar ? (
                        <img 
                          src={reaction.avatar} 
                          alt={reaction.name} 
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.target.onerror = null
                            e.target.src = "/default-avatar.png"
                          }}
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-gray-300 text-gray-600 font-medium">
                          {reaction.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="ml-3 flex-1">
                      <div 
                        className="flex items-center space-x-2 cursor-pointer hover:underline"
                        onClick={() => handleProfileClick(reaction)}
                      >
                        <p className="text-sm font-medium text-gray-900">
                          {reaction.name}
                        </p>
                        {reaction.username && (
                          <p className="text-sm text-gray-500">@{reaction.username}</p>
                        )}
                      </div>
                      <div className="flex items-center mt-1">
                        <img
                          src={reactionInfo?.gif}
                          alt={reactionInfo?.label}
                          className="w-5 h-5 mr-2 object-contain"
                        />
                        <span className="text-xs text-gray-500">
                          {reactionInfo?.label}
                        </span>
                        <span className="text-xs text-gray-400 ml-2">
                          • {formatTimeAgo(reaction.timestamp)}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-gray-500 text-center py-4">No reactions yet</p>
          )}
        </div>
      </div>
    </div>
  )
}

// Enhanced Video URL detection functions
const isYouTubeUrl = (url) => {
  if (!url) return false
  const lowerUrl = url.toLowerCase()
  return lowerUrl.includes('youtube.com/watch') || lowerUrl.includes('youtu.be/') || lowerUrl.includes('youtube.com/shorts')
}

const isVimeoUrl = (url) => {
  if (!url) return false
  const lowerUrl = url.toLowerCase()
  return lowerUrl.includes('vimeo.com/')
}

const isVideoUrl = (url) => {
  if (!url) return false
  
  const lowerUrl = url.toLowerCase()
  
  const videoPlatforms = [
    'youtube.com/watch',
    'youtu.be/',
    'youtube.com/shorts',
    'vimeo.com/',
    'dailymotion.com/',
    'twitch.tv/',
    'facebook.com/watch',
    'instagram.com/p/',
    'instagram.com/reel/',
    'tiktok.com/'
  ]
  
  const isVideoPlatform = videoPlatforms.some(platform => lowerUrl.includes(platform))
  
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.wmv', '.m3u8', '.mkv', '.flv', '.3gp', '.mp4?', '.webm?', '.mov?']
  const hasVideoExtension = videoExtensions.some(ext => {
    return lowerUrl.includes(ext) || lowerUrl.endsWith(ext.replace('?', '')) || lowerUrl.includes(ext)
  })
  
  return isVideoPlatform || hasVideoExtension
}

const extractYouTubeId = (url) => {
  if (!url) return false
  
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/)([^#&?]*)/,
    /youtube\.com\/shorts\/([^#&?]*)/
  ]
  
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1] && match[1].length === 11) {
      return match[1]
    }
  }
  
  return false
}

const extractVimeoId = (url) => {
  if (!url) return false
  const regExp = /(?:vimeo)\.com.*(?:videos|video|channels|)\/([\d]+)/i
  const match = url.match(regExp)
  return match ? match[1] : false
}

const getVideoThumbnail = (url) => {
  if (!url) return null
  
  if (isYouTubeUrl(url)) {
    const videoId = extractYouTubeId(url)
    if (videoId) {
      return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
    }
  }
  
  return null
}

const isLikelyHexColorTag = (tag) => /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(tag)

const normalizePastedLinkArtifacts = (text) => {
  if (!text) return ""

  let cleanedText = text

  // Convert existing anchor tags to plain text while preserving URL intent.
  cleanedText = cleanedText.replace(/<a[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, label) => {
    const readableLabel = String(label || "").replace(/<[^>]+>/g, "").trim()
    if (!readableLabel || readableLabel === href) return href
    return `${readableLabel} ${href}`
  })

  // Remove partially pasted anchor style/attribute fragments that leak as plain text.
  cleanedText = cleanedText
    .replace(/(?:#?[0-9a-f]{3,6};\s*)?text-decoration:\s*none;\s*font-weight:\s*\d+;?"\s*target="_blank"(?:\s+class="[^"]*")?\s*rel="[^"]*"\s*>/gi, "")
    .replace(/target="_blank"(?:\s+class="[^"]*")?\s*rel="[^"]*"\s*>/gi, "")
    .replace(/<\/a>/gi, "")

  return cleanedText
}

const formatPostContent = (content) => {
  if (!content) return "";

  let formattedContent = normalizePastedLinkArtifacts(content);
  
  // Handle Windows line breaks first
  formattedContent = formattedContent.replace(/\r\n/g, '\n');
  formattedContent = formattedContent.replace(/\r/g, '\n');
  
  // Split into paragraphs based on double newlines or natural breaks
  // First, check if there are any line breaks
  if (!formattedContent.includes('\n')) {
    // If no line breaks, split by sentences to create natural paragraphs
    const sentences = formattedContent.match(/[^.!?]+[.!?]+/g) || [formattedContent];
    const paragraphs = [];
    let currentParagraph = "";
    
    for (let i = 0; i < sentences.length; i++) {
      currentParagraph += sentences[i];
      // Group 3-4 sentences per paragraph
      if ((i + 1) % 4 === 0 || i === sentences.length - 1) {
        if (currentParagraph.trim()) {
          paragraphs.push(currentParagraph.trim());
          currentParagraph = "";
        }
      }
    }
    
    formattedContent = paragraphs.join('\n\n');
  }
  
  // Now process the content with line breaks
  let processedContent = "";
  const paragraphs = formattedContent.split(/\n\s*\n/);
  
  for (let i = 0; i < paragraphs.length; i++) {
    let paragraph = paragraphs[i];
    if (!paragraph.trim()) continue;
    
    // Handle single line breaks within paragraph
    const lines = paragraph.split(/\n/);
    let paragraphHtml = "";
    
    for (let j = 0; j < lines.length; j++) {
      let line = lines[j];
      if (!line.trim() && j < lines.length - 1) {
        paragraphHtml += "<br>";
        continue;
      }
      
      // Process inline formatting
      line = line
        .replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight: 600;">$1</strong>')
        .replace(/\*(.*?)\*/g, '<em style="font-style: italic;">$1</em>')
        .replace(/(https?:\/\/[^\s<>"]+)/gi, '<a href="$1" style="color: #0a66c2; text-decoration: none; font-weight: 500;" target="_blank" rel="noopener noreferrer">$1</a>')
        .replace(/(^|\s)(#[a-zA-Z0-9_]+)/g, (match, prefix, tag) => {
          if (isLikelyHexColorTag(tag)) return match
          return `${prefix}<a href="#" style="color: #0a66c2; text-decoration: none; font-weight: 500;">${tag}</a>`
        })
        .replace(/(^|\s)(@[a-zA-Z0-9_.\-]+)/g, '$1<a href="#" style="color: #0a66c2; text-decoration: none; font-weight: 500;">$2</a>');
      
      paragraphHtml += line;
      if (j < lines.length - 1) {
        paragraphHtml += "<br>";
      }
    }
    
    processedContent += `<p style="margin: 0 0 12px 0; line-height: 1.5; word-break: break-word;">${paragraphHtml}</p>`;
  }
  
  if (typeof window !== "undefined" && DOMPurify) {
    return DOMPurify.sanitize(processedContent, {
      ALLOWED_TAGS: ["p", "br", "strong", "em", "a"],
      ALLOWED_ATTR: ["href", "target", "rel", "style"],
      KEEP_CONTENT: true
    });
  }
  
  return processedContent;
};


// When saving post content, preserve line breaks
const savePostContent = (content) => {
  // Store as is with \n characters
  return content;
};

// Display with proper formatting
const displayPostContent = (content) => {
  if (!content) return "";
  
  // Split into paragraphs
  const paragraphs = content.split(/\n\s*\n/);
  
  return paragraphs.map((paragraph, idx) => {
    // Split into lines
    const lines = paragraph.split(/\n/);
    
    return (
      <p 
        key={idx}
        style={{
          margin: "0 0 0.75rem 0",
          lineHeight: "1.5",
          wordBreak: "break-word",
          whiteSpace: "pre-wrap"
        }}
      >
        {lines.map((line, lineIdx) => (
          <React.Fragment key={lineIdx}>
            {line}
            {lineIdx < lines.length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>
    );
  });
};




const getVideoEmbedUrl = (url) => {
  if (!url) return null
  
  if (isYouTubeUrl(url)) {
    const videoId = extractYouTubeId(url)
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0` : null
  }
  
  if (isVimeoUrl(url)) {
    const videoId = extractVimeoId(url)
    return videoId ? `https://player.vimeo.com/video/${videoId}?autoplay=1` : null
  }
  
  return null
}

// Media Viewer Modal
function MediaViewerModal({ isOpen, onClose, media, currentIndex, onIndexChange, post, user, onLike, onComment, onShare }) {
  const [currentMediaIndex, setCurrentMediaIndex] = useState(currentIndex)
  const [showComments, setShowComments] = useState(false)

  useEffect(() => {
    setCurrentMediaIndex(currentIndex)
  }, [currentIndex])

  const goToNext = () => {
    const nextIndex = (currentMediaIndex + 1) % media.length
    setCurrentMediaIndex(nextIndex)
    onIndexChange(nextIndex)
  }

  const goToPrevious = () => {
    const prevIndex = (currentMediaIndex - 1 + media.length) % media.length
    setCurrentMediaIndex(prevIndex)
    onIndexChange(prevIndex)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') goToNext()
    if (e.key === 'ArrowLeft') goToPrevious()
    if (e.key === 'Escape') onClose()
  }

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, currentMediaIndex])

  if (!isOpen || !media?.length) return null

  const currentMedia = media[currentMediaIndex]

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col sm:flex-row">
      <div className="flex-1 relative flex items-center justify-center min-h-[50vh] sm:min-h-full">
        <button
          onClick={onClose}
          className="absolute top-2 sm:top-4 left-2 sm:left-4 z-20 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
        >
          <X className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <div className="absolute top-2 sm:top-4 right-2 sm:right-4 z-20 bg-black/50 text-white text-xs sm:text-sm px-2 sm:px-3 py-1 rounded-full">
          {currentMediaIndex + 1} / {media.length}
        </div>

        {media.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 p-2 sm:p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <button
              onClick={goToNext}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 p-2 sm:p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </>
        )}

        <div className="w-full h-full flex items-center justify-center p-2 sm:p-4">
          {currentMedia.type === 'image' ? (
            <img
              src={currentMedia.url}
              alt={`Media ${currentMediaIndex + 1}`}
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                e.target.src = '/placeholder.svg'
              }}
              loading="lazy"
            />
          ) : (
            <div className="w-full max-w-4xl">
              <LinkedInVideoCard
                url={currentMedia.url}
                autoplay={true}
                muted={false}
              />
            </div>
          )}
        </div>
      </div>

      <div className="w-full sm:w-80 md:w-96 bg-white h-full flex flex-col">
        <div className="p-3 sm:p-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <Avatar className="h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0">
              <AvatarImage src={user?.profile_picture || user?.avatar_url} alt={user?.name} />
              <AvatarFallback>{user?.name?.[0] || 'U'}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-900 text-sm sm:text-base truncate">{user?.name}</div>
              <div className="text-xs sm:text-sm text-gray-500">
                {post?.created_at && formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
              </div>
            </div>
          </div>
        </div>

        {post?.content && (
          <div className="p-3 sm:p-4 border-b border-gray-200">
            <p className="text-gray-900 whitespace-pre-wrap text-sm sm:text-base break-words">{post.content}</p>
          </div>
        )}

        <div className="p-3 sm:p-4 border-b border-gray-200">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => onLike && onLike()}
              className="flex items-center space-x-1 sm:space-x-2 text-gray-600 hover:text-blue-600 transition-colors flex-1 justify-center py-2 hover:bg-gray-50 rounded"
            >
              <Heart className={`w-4 h-4 sm:w-5 sm:h-5 ${post?.user_has_liked ? 'fill-red-500 text-red-500' : ''}`} />
              <span className="text-xs sm:text-sm">{post?.likes_count || 0}</span>
            </button>
            
            <button
              onClick={() => setShowComments(!showComments)}
              className="flex items-center space-x-1 sm:space-x-2 text-gray-600 hover:text-blue-600 transition-colors flex-1 justify-center py-2 hover:bg-gray-50 rounded"
            >
              <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-xs sm:text-sm">{post?.comments_count || 0}</span>
            </button>
            
            <button
              onClick={() => onShare && onShare()}
              className="flex items-center space-x-1 sm:space-x-2 text-gray-600 hover:text-blue-600 transition-colors flex-1 justify-center py-2 hover:bg-gray-50 rounded"
            >
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-xs sm:text-sm hidden sm:inline">Share</span>
              <span className="text-xs sm:hidden">Share</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {showComments ? (
            <div className="p-3 sm:p-4">
              <div className="text-xs sm:text-sm text-gray-500 mb-4">Comments coming soon...</div>
            </div>
          ) : (
            <div className="p-3 sm:p-4 text-center text-gray-500">
              <MessageCircle className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs sm:text-sm">Click to view comments</p>
            </div>
          )}
        </div>
      </div>

      {media.length > 1 && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-2 sm:p-4 sm:flex hidden">
          <div className="flex justify-center space-x-1 sm:space-x-2 overflow-x-auto max-w-full">
            {media.map((item, index) => (
              <button
                key={index}
                onClick={() => {
                  setCurrentMediaIndex(index)
                  onIndexChange(index)
                }}
                className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded overflow-hidden border-2 transition-all ${
                  index === currentMediaIndex ? 'border-white' : 'border-white/30 hover:border-white/60'
                }`}
              >
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                    <Play className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Share Modal Component
function ShareModal({ isOpen, onClose, shareOptions }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div 
        className="bg-white rounded-lg shadow-xl max-w-sm w-full mx-4 transform transition-all duration-200 scale-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Share via</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-2">
          {shareOptions.map((option) => (
            <button
              key={option.id}
              onClick={option.action}
              className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left"
            >
              <div className="flex-shrink-0 text-gray-600">{option.icon}</div>
              <span className="text-sm font-medium text-gray-900">{option.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// Repost Modal Component
function RepostModal({ isOpen, onClose, post, onRepost, isLoading }) {
  const [repostComment, setRepostComment] = useState('')
  const [showCommentBox, setShowCommentBox] = useState(false)
  const { user } = useAuthStore()
  
  const [showMentionDropdown, setShowMentionDropdown] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionResults, setMentionResults] = useState([])
  const [mentionIndex, setMentionIndex] = useState(0)
  const [mentionStartPos, setMentionStartPos] = useState(0)
  
  const textareaRef = useRef(null)

  useEffect(() => {
    if (!isOpen) {
      setRepostComment('')
      setShowCommentBox(false)
      setShowMentionDropdown(false)
      setMentionQuery('')
    }
  }, [isOpen])

  const checkForMention = () => {
    const textarea = textareaRef.current
    if (!textarea) return

    const cursorPos = textarea.selectionStart
    const textBeforeCursor = repostComment.substring(0, cursorPos)
    
    const lastAtIndex = textBeforeCursor.lastIndexOf('@')
    
    if (lastAtIndex >= 0) {
      const charBeforeAt = textBeforeCursor[lastAtIndex - 1]
      if (!charBeforeAt || /\s/.test(charBeforeAt)) {
        const query = textBeforeCursor.substring(lastAtIndex + 1)
        if (!query.includes(' ')) {
          setMentionQuery(query)
          setMentionStartPos(lastAtIndex)
          setShowMentionDropdown(true)
          searchMentions(query)
          return
        }
      }
    }
    
    setShowMentionDropdown(false)
  }

  const searchMentions = async (query) => {
    if (query.length < 1) {
      setMentionResults([])
      return
    }

    try {
      const response = await fetch(`/api/mentions?q=${encodeURIComponent(query)}`)
      const data = await response.json()
      setMentionResults(data.users || [])
    } catch (error) {
      setMentionResults([])
    }
  }

  const handleSelectMention = (selectedUser) => {
    const displayName = selectedUser.full_name || selectedUser.name || selectedUser.username
    const mentionText = `${displayName} `
    
    const beforeMention = repostComment.substring(0, mentionStartPos)
    const afterMention = repostComment.substring(textareaRef.current.selectionStart)
    
    const newComment = beforeMention + mentionText + afterMention
    setRepostComment(newComment)
    
    setShowMentionDropdown(false)
    setMentionQuery('')
    
    setTimeout(() => {
      if (textareaRef.current) {
        const newPos = mentionStartPos + mentionText.length
        textareaRef.current.focus()
        textareaRef.current.setSelectionRange(newPos, newPos)
      }
    }, 0)
  }

  const handleKeyDown = (e) => {
    if (showMentionDropdown) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setMentionIndex(prev => Math.min(prev + 1, mentionResults.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setMentionIndex(prev => Math.max(prev - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (mentionResults[mentionIndex]) {
          handleSelectMention(mentionResults[mentionIndex])
        }
      } else if (e.key === 'Escape') {
        setShowMentionDropdown(false)
      }
    }
  }

  const handleCommentChange = (e) => {
    setRepostComment(e.target.value)
    checkForMention()
  }

  const handleInstantRepost = async (e) => {
    e?.preventDefault()
    e?.stopPropagation()
    try {
      await onRepost(post.id, null)
      onClose()
    } catch (error) {
      console.error('RepostModal - Instant repost error:', error)
    }
  }

  const handleRepostWithThoughts = async (e) => {
    e?.preventDefault()
    e?.stopPropagation()
    
    if (showCommentBox) {
      if (repostComment.trim()) {
        try {
          await onRepost(post.id, repostComment.trim())
          setRepostComment('')
          setShowCommentBox(false)
          onClose()
        } catch (error) {
          console.error('RepostModal - Repost with thoughts error:', error)
        }
      }
    } else {
      setShowCommentBox(true)
      setTimeout(() => {
        textareaRef.current?.focus()
      }, 100)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Repost to feed</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center space-x-3">
            <Avatar className="w-10 h-10">
              <AvatarImage src={user?.avatar_url} alt={user?.full_name} />
              <AvatarFallback>{user?.full_name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-gray-900">{user?.full_name}</p>
              <p className="text-sm text-gray-500">Repost • Anyone</p>
            </div>
          </div>

          {showCommentBox && (
            <div className="space-y-3 relative">
              <div className="border rounded-lg p-3 bg-white min-h-[120px]">
                <textarea
                  ref={textareaRef}
                  value={repostComment}
                  onChange={handleCommentChange}
                  onKeyDown={handleKeyDown}
                  onKeyUp={checkForMention}
                  placeholder="What do you think? Use @ to mention people..."
                  className="w-full min-h-[80px] p-0 border-none resize-none focus:outline-none text-sm bg-transparent text-gray-900"
                />
              </div>

              {repostComment.length > 10 && (
                <div className="mt-2">
                  <HashtagSuggestions 
                    postContent={repostComment}
                    onHashtagSelect={(hashtag) => {
                      const currentContent = repostComment
                      const newContent = currentContent + (currentContent.endsWith(' ') ? '' : ' ') + hashtag + ' '
                      setRepostComment(newContent)
                      setTimeout(() => {
                        if (textareaRef.current) {
                          textareaRef.current.focus()
                        }
                      }, 0)
                    }}
                    className="mb-2"
                    showTrending={true}
                    compact={true}
                  />
                </div>
              )}

              {showMentionDropdown && (
                <div className="absolute left-0 top-full mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  <div className="p-2 border-b font-medium text-gray-700 bg-gray-50">
                    Mention People
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {mentionResults.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        <Users className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                        <p>No people found</p>
                      </div>
                    ) : (
                      mentionResults.map((user, index) => (
                        <button
                          key={user.id}
                          className={`w-full text-left p-2 hover:bg-gray-50 flex items-center gap-2 ${
                            index === mentionIndex ? 'bg-gray-100' : ''
                          }`}
                          onClick={() => handleSelectMention(user)}
                        >
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={user.avatar} />
                            <AvatarFallback>
                              {(user.full_name || user.name || 'U').charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 truncate">
                              {user.full_name || user.name}
                            </div>
                            <div className="text-sm text-gray-500 truncate">
                              @{user.username}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
              
              <div className="text-xs text-gray-500 text-right">
                {repostComment.length} / 1000 characters
              </div>
            </div>
          )}

          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
            <div className="flex items-start space-x-3">
              <Avatar className="w-8 h-8">
                <AvatarImage src={post.author?.avatar || post.profiles?.avatar_url} />
                <AvatarFallback>
                  {(post.author?.name || post.profiles?.full_name || 'U').charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="font-medium text-sm text-gray-900">
                    {post.author?.name || post.profiles?.full_name || 'User'}
                  </p>
                  <span className="text-xs text-gray-500">•</span>
                  <span className="text-xs text-gray-500">
                    {formatTimeAgo(post.created_at)}
                  </span>
                </div>
                <div className="mt-1">
                  <p className="text-sm text-gray-700 line-clamp-3">
                    {post.content}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Button
              onClick={handleInstantRepost}
              disabled={isLoading}
              className="w-full flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white py-3"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Reposting...</span>
                </>
              ) : (
                <>
                  <Repeat2 className="w-4 h-4" />
                  <span>Repost</span>
                </>
              )}
            </Button>

            <Button
              onClick={handleRepostWithThoughts}
              disabled={isLoading}
              variant="outline"
              className="w-full flex items-center justify-center space-x-2 py-3"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {showCommentBox 
                  ? (repostComment.trim() ? 'Post with thoughts' : 'Add your thoughts') 
                  : 'Add your thoughts'
                }
              </span>
            </Button>

            {showCommentBox && (
              <Button
                onClick={() => {
                  setShowCommentBox(false)
                  setRepostComment('')
                }}
                variant="ghost"
                className="w-full text-gray-600 hover:text-gray-800"
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


function SendModal({ isOpen, onClose, post, connections = [], loadingConnections = false }) {
    const [selectedConnections, setSelectedConnections] = useState([])
    const [message, setMessage] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [isSending, setIsSending] = useState(false)
    const router = useRouter()
    const { user } = useAuthStore()

    if (!isOpen) return null

    // Filter connections based on search term
    const filteredConnections = connections.filter(conn =>
      conn.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (conn.headline && conn.headline.toLowerCase().includes(searchTerm.toLowerCase()))
    )

    const toggleConnection = (connectionId) => {
      setSelectedConnections(prev =>
        prev.includes(connectionId)
          ? prev.filter(id => id !== connectionId)
          : [...prev, connectionId]
      )
    }

const handleSend = async () => {
  if (!user?.id) {
    toast.error('Please login to send posts')
    return
  }
  if (selectedConnections.length === 0) return

  setIsSending(true)
  let successCount = 0

  try {
    const { supabase } = await import('@/lib/supabase')

    for (const receiverId of selectedConnections) {
      try {
        // Find existing conversation between these two users
        const { data: existingConvs, error: findError } = await supabase
          .from('conversation_participants')
          .select('conversation_id')
          .eq('user_id', user.id)
          .in('conversation_id', (
            await supabase
              .from('conversation_participants')
              .select('conversation_id')
              .eq('user_id', receiverId)
          ).data?.map(c => c.conversation_id) || []
          )
          .limit(1)

        let convId = existingConvs?.[0]?.conversation_id

        if (!convId) {
          // Create new conversation
          const { data: newConv, error: convError } = await supabase
            .from('conversations')
            .insert({ 
              conversation_type: 'direct',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .select()
            .single()
          
          if (convError || !newConv) {
            console.error('Failed to create conversation:', convError)
            continue
          }
          
          convId = newConv.id

          // Add both participants
          const { error: participantError } = await supabase
            .from('conversation_participants')
            .insert([
              { conversation_id: convId, user_id: user.id },
              { conversation_id: convId, user_id: receiverId }
            ])

          if (participantError) {
            console.error('Failed to add participants:', participantError)
            continue
          }
        }

        // Send message
        const messageText = message?.trim() || ''
        
        const { error: msgError } = await supabase
  .from('messages')
  .insert({
    conversation_id: convId,
    sender_id: user.id,
    content: messageText, // Optional user message
    message_type: 'post', // 'post' type use karo
    post_id: post.id, // Direct post_id column mein store karo
    created_at: new Date().toISOString()
  })
        if (msgError) {
          console.error('Error sending message:', msgError)
        } else {
          successCount++
        }

      } catch (innerErr) {
        console.error('Error processing receiver:', receiverId, innerErr)
      }
    }

    if (successCount > 0) {
      toast.success(`Post sent to ${successCount} connection${successCount > 1 ? 's' : ''}!`)
      onClose()
      setSelectedConnections([])
      setMessage('')
      setSearchTerm('')
    } else {
      toast.error('Failed to send post. Please try again.')
    }

  } catch (error) {
    console.error('Failed to send post:', error)
    toast.error('Failed to send post. Please try again.')
  } finally {
    setIsSending(false)
  }
}
const handleConnectionClick = async (connectionId, connectionName) => {
  try {
    onClose()
    const url = generatePostUrl()
    const prefill = encodeURIComponent((message && message.trim()) || url)
    router.push(`/chat?user=${connectionId}&name=${encodeURIComponent(connectionName || '')}&prefill=${prefill}`)
  } catch (err) {
    console.error('Failed to open conversation:', err)
    router.push('/chat')
  }
}

    const generatePostUrl = () => {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://community.sheconomy.in'
      return `${baseUrl}/community/post/${post.id}`
    }

    const copyLink = async () => {
      const url = generatePostUrl()
      try {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied to clipboard!')
      } catch (err) {
        const textArea = document.createElement('textarea')
        textArea.value = url
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
        toast.success('Link copied to clipboard!')
      }
      onClose()
    }

    const shareToLinkedIn = () => {
      const url = generatePostUrl()
      const title = encodeURIComponent(post.content?.substring(0, 200) + '...' || 'Check out this post on SHEconomy')
      const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}&title=${title}`
      window.open(linkedinUrl, '_blank', 'width=600,height=600')
      toast.success('Opening LinkedIn to share post')
      onClose()
    }

    const shareToTwitter = () => {
      const url = generatePostUrl()
      const text = encodeURIComponent(post.content?.substring(0, 200) + '...' || 'Check out this post on SHEconomy')
      const twitterUrl = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}&via=SHEconomy`
      window.open(twitterUrl, '_blank', 'width=600,height=600')
      toast.success('Opening X (Twitter) to share post')
      onClose()
    }

    const shareToFacebook = () => {
      const url = generatePostUrl()
      const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
      window.open(facebookUrl, '_blank', 'width=600,height=600')
      toast.success('Opening Facebook to share post')
      onClose()
    }

    const shareToWhatsApp = () => {
      const url = generatePostUrl()
      const text = encodeURIComponent(`${post.content?.substring(0, 100) + '...' || 'Check out this post'}\n\n${url}`)
      const whatsappUrl = `https://wa.me/?text=${text}`
      window.open(whatsappUrl, '_blank')
      toast.success('Opening WhatsApp to share post')
      onClose()
    }

    const shareOptions = [
      {
        id: 'copy-link',
        name: 'Copy link',
        icon: <ExternalLink className="w-5 h-5" />,
        action: copyLink
      },
      {
        id: 'linkedin',
        name: 'Share on LinkedIn',
        icon: (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
          </svg>
        ),
        action: shareToLinkedIn
      },
      {
        id: 'x-twitter',
        name: 'Share on X (Twitter)',
        icon: (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
        ),
        action: shareToTwitter
      },
      {
        id: 'facebook',
        name: 'Share on Facebook',
        icon: (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
        ),
        action: shareToFacebook
      },
      {
        id: 'whatsapp',
        name: 'Share on WhatsApp',
        icon: (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.863 3.488"/>
          </svg>
        ),
        action: shareToWhatsApp
      }
    ]

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div 
          className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Share post</h3>
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Connections Section - pehle yeh */}
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <h4 className="font-medium text-gray-700 mb-2">Send to Connections</h4>
            
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search connections..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 pl-9 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <svg
                className="absolute left-3 top-2.5 w-4 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
          </div>

          {/* Connections List */}
          <div className="flex-1 overflow-y-auto max-h-[250px]">
            {loadingConnections ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : filteredConnections.length === 0 ? (
              <div className="text-center py-8 px-4">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">
                  {searchTerm ? 'No connections found' : 'No connections yet'}
                </p>
                {!searchTerm && (
                  <p className="text-sm text-gray-400 mt-1">
                    Connect with people to share posts
                  </p>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {filteredConnections.map((connection) => (
                  <div
                    key={connection.id}
                    className="p-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div 
                        className="flex items-center space-x-3 flex-1 min-w-0 cursor-pointer"
                        onClick={() => handleConnectionClick(connection.id, connection.name)}
                      >
                        <Avatar className="w-10 h-10 flex-shrink-0">
                          <AvatarImage src={connection.avatar} alt={connection.name} />
                          <AvatarFallback className="bg-blue-100 text-blue-600">
                            {connection.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">
                            {connection.name}
                          </p>
                          {connection.headline && (
                            <p className="text-xs text-gray-500 truncate">
                              {connection.headline}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {/* Checkbox for selection */}
                      <input
                        type="checkbox"
                        checked={selectedConnections.includes(connection.id)}
                        onChange={() => toggleConnection(connection.id)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 ml-2 flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Message Input and Send Button */}
          {selectedConnections.length > 0 && (
            <div className="p-4 border-t border-gray-200 bg-gray-50">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Add a message (optional) to send with the post...`}
                className="w-full h-20 p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-3"
              />
              
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">
                  {selectedConnections.length} connection{selectedConnections.length > 1 ? 's' : ''} selected
                </span>
                
                <Button
                  onClick={handleSend}
                  disabled={isSending}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium"
                >
                  {isSending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Sending...
                    </>
                  ) : (
                    'Send'
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Social Share Options - ab niche */}
          <div className="p-4 border-t border-gray-200">
            <h4 className="font-medium text-gray-700 mb-3 text-sm">Share on Social Media</h4>
            <div className="grid grid-cols-5 gap-2">
              {shareOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={option.action}
                  className="flex flex-col items-center justify-center p-2 hover:bg-gray-50 rounded-lg transition-colors"
                  title={option.name}
                >
                  <div className="text-gray-600 mb-1">{option.icon}</div>
                  <span className="text-xs text-gray-600 text-center">
                    {option.id === 'copy-link' ? 'Copy' : 
                     option.id === 'linkedin' ? 'In' :
                     option.id === 'x-twitter' ? 'X' :
                     option.id === 'facebook' ? 'Fb' : 'Wa'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

export default function SHEconomyPostCard({ 
  post = {}, 
  groupId = null, 
  showOnlyGroupPosts = false,
  onPostUpdate 
}) {
  const { user, setShowLoginModal, setRedirectUrl } = useAuthStore()
  
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(false)
  const [companyInfo, setCompanyInfo] = useState(null) 
  const [groupInfo, setGroupInfo] = useState(null)
  
  const [showReactions, setShowReactions] = useState(false)
  const [reactionTimeout, setReactionTimeout] = useState(null)
  const [userReaction, setUserReaction] = useState(post?.userReaction || null)
  const [showReactionGif, setShowReactionGif] = useState(null)
  const [gifTimeout, setGifTimeout] = useState(null)
  
  const [showComments, setShowComments] = useState(false)
  const [saved, setSaved] = useState(post?.saved || false)
  const [newComment, setNewComment] = useState("")
  const [isFollowing, setIsFollowing] = useState(post?.author?.isFollowing || false)
  const [isFollowLoading, setIsFollowLoading] = useState(false)
  
  const [reactionCounts, setReactionCounts] = useState(post?.reactionCounts || {})
  const [totalReactions, setTotalReactions] = useState(post?.stats?.reactions || 0)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isVoting, setIsVoting] = useState(false)
  const [isLoadingVoters, setIsLoadingVoters] = useState(false)
  const [isLoadingAllVoters, setIsLoadingAllVoters] = useState(false)
  const [showVotersPopup, setShowVotersPopup] = useState(false)
  const [showAllVotersPopup, setShowAllVotersPopup] = useState(false)
  const [votersList, setVotersList] = useState([])
  const [allVotersList, setAllVotersList] = useState([])
  const [selectedOptionId, setSelectedOptionId] = useState(null)
  const [showMenu, setShowMenu] = useState(false)
  const [showNotInterestedModal, setShowNotInterestedModal] = useState(false)
  const [showSavePostModal, setShowSavePostModal] = useState(false)
  const [showEmbedPostModal, setShowEmbedPostModal] = useState(false)
  const [showVideoModal, setShowVideoModal] = useState(false)
  const [currentVideoUrl, setCurrentVideoUrl] = useState("")
  const [showMediaViewer, setShowMediaViewer] = useState(false)
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0)
  const [allMedia, setAllMedia] = useState([])
  const [playingInlineVideo, setPlayingInlineVideo] = useState(null)
  const [showArticleModal, setShowArticleModal] = useState(false)
  const [showUnfollowNotification, setShowUnfollowNotification] = useState(false)
  const [unfollowedUserName, setUnfollowedUserName] = useState("")
  const [showRemoveConnectionModal, setShowRemoveConnectionModal] = useState(false)
  const [showReactionsListModal, setShowReactionsListModal] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showRepostModal, setShowRepostModal] = useState(false)
  const [showSendModal, setShowSendModal] = useState(false)
  const [isReposting, setIsReposting] = useState(false)
  const [connections, setConnections] = useState([])
  const [loadingConnections, setLoadingConnections] = useState(false)
  const [status, setStatus] = useState("visible")

  const { togglePostReaction, addComment } = useRealtimeMutations()
  const { voteInPoll, getPollVoters, getPollAllVoters, loadComments } = useFeedStore()
  const router = useRouter()

  // Gate any auth-required action — opens login modal for guests
  const requireAuth = (fn) => (...args) => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    return fn(...args)
  }

  const postId = post?.id || ''
  const author = post?.author || {}
  const displayName = author.name || post?.profiles?.full_name || post?.profiles?.username || 'User'
  const shopInfo = author.shop || post?.shop || null
  if (shopInfo && !author.shop_name) {
    author.shop_name = shopInfo.shop_name || shopInfo.name
  }
  const stats = post?.stats || { reactions: 0, comments: 0, shares: 0, views: 0 }
  const content = post?.content || ''
  const createdAt = post?.createdAt || new Date()
  const imageUrls = post?.imageUrls || post?.image_urls || []
  const videoUrls = post?.videoUrls || post?.video_urls || []
  const linkPreview = post?.linkPreview
  const poll = post?.poll
  const postType = post?.postType || post?.post_type || 'post'
  const isCurrentUserPost = (post?.userId || post?.user_id) === user?.id
  const maxLength = 300
  const shouldTruncate = content.length > maxLength
  const displayContent = shouldTruncate && !isExpanded 
    ? `${content.substring(0, maxLength)}...` 
    : content

  // Add animation styles
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = reactionAnimationStyle
    document.head.appendChild(style)
    return () => document.head.removeChild(style)
  }, [])

  useEffect(() => {
    const checkCompanyPost = async () => {
      if (isCompanyPost(post)) {
        const companyData = await getCompanyInfo(post)
        setCompanyInfo(companyData)
      }
    }

    checkCompanyPost()
  }, [post])

  useEffect(() => {
    const groupData = post?.group || 
                     post?.group_data || 
                     (post?.group_id ? { 
                       id: post.group_id, 
                       name: post.group_name,
                       avatar_url: post.group_avatar_url,
                       members_count: post.group_members_count,
                       group_type: post.group_type
                     } : null)
    
    setGroupInfo(groupData)
  }, [post?.group, post?.group_data, post?.group_id])

  useEffect(() => {
    const fetchGroupPosts = async () => {
      if (groupId && !post.id) {
        setLoading(true)
        try {
          const { supabase } = await import('@/lib/supabase')
          
          const { data, error } = await supabase
            .from('posts')
            .select('*')
            .eq('group_id', groupId)
            .order('created_at', { ascending: false })

          if (error) throw error

          setPosts(data || [])
          
        } catch (error) {
          console.error('Error fetching group posts:', error)
          setPosts([])
        } finally {
          setLoading(false)
        }
      }
    }

    fetchGroupPosts()
  }, [groupId, post.id])

  useEffect(() => {
    const initializeFollowStatus = async () => {
      const authorId = author?.id || author?.user_id || author?.userId || post?.user_id || post?.userId || post?.author_id
      if (!user || !authorId || post?.author?.hasOwnProperty('isFollowing') || isCurrentUserPost) return

      try {
        const response = await fetch('/api/community/check-follow-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            targetUserId: authorId
          })
        })

        if (response.ok) {
          const { isFollowing: followStatus } = await response.json()
          setIsFollowing(followStatus)
        }
      } catch (error) {}
    }

    initializeFollowStatus()
  }, [user, author?.id, post?.author?.isFollowing, isCurrentUserPost])

  if (showOnlyGroupPosts && groupId && post.group_id !== groupId) {
    return null
  }

  if (groupId && !post.id) {
    if (loading) {
      return <div className="text-center py-4">Loading posts...</div>
    }

    if (posts.length === 0) {
      return (
        <div className="text-center py-8">
          <div className="text-gray-500 mb-2">No posts yet in this group</div>
          <div className="text-sm text-gray-400">Be the first to post something!</div>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {posts.map((postItem) => (
          <SHEconomyPostCard 
            key={postItem.id} 
            post={postItem}
            groupId={groupId}
            showOnlyGroupPosts={showOnlyGroupPosts}
            onPostUpdate={onPostUpdate}
          />
        ))}
      </div>
    )
  }

  const handleReaction = async (reactionType) => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    const previousReaction = userReaction
    const newReaction = userReaction === reactionType ? null : reactionType

    // Show GIF animation
    if (newReaction) {
      setShowReactionGif(reactionType)
      if (gifTimeout) clearTimeout(gifTimeout)
      const timeout = setTimeout(() => setShowReactionGif(null), 800)
      setGifTimeout(timeout)
    }

    // Update UI immediately
    setUserReaction(newReaction)
    setShowReactions(false)

    // Update reaction counts
    const newCounts = { ...reactionCounts }
    if (previousReaction) {
      newCounts[previousReaction] = Math.max(0, (newCounts[previousReaction] || 0) - 1)
    }
    if (newReaction) {
      newCounts[newReaction] = (newCounts[newReaction] || 0) + 1
    }
    setReactionCounts(newCounts)
    setTotalReactions(Object.values(newCounts).reduce((sum, count) => sum + count, 0))

    // API call
    try {
      await togglePostReaction(post.id, reactionType)
    } catch (error) {
      // Revert on error
      setUserReaction(previousReaction)
      setReactionCounts(post?.reactionCounts || {})
      setTotalReactions(post?.stats?.reactions || 0)
    }
  }

  const handleProfileClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    
    const authorObj = post?.author || {}
    
    const fullName = authorObj.full_name || 
                     authorObj.name || 
                     authorObj.username || 
                     displayName || 
                     'User'
    
    if (!fullName || fullName === 'User' || fullName === 'profile') {
      const userId = authorObj.id || post?.user_id || post?.userId
      if (userId) {
        router.push(`/profile/${userId}`)
        return
      }
      toast.error('User profile not available')
      return
    }

    const urlFriendlyName = fullName
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')

    const currentUserId = user?.id || user?.userId
    const authorId = authorObj.id || authorObj.user_id || authorObj.userId
    
    if (currentUserId && authorId && currentUserId === authorId) {
      const userFullName = user?.full_name || user?.name || user?.username || 'profile'
      const userUrlName = userFullName
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
      
      router.push(`/profile/${userUrlName}`)
      return
    }

    router.push(`/profile/${urlFriendlyName}`)
  }

  const handleHashtagClick = (hashtag) => {
    router.push(`/community/hashtag/${encodeURIComponent(hashtag.replace('#', ''))}`)
  }

  const handleMentionClick = async (mentionText) => {
    if (!mentionText || 
        typeof mentionText !== 'string' || 
        mentionText.trim() === '' || 
        mentionText === '@' || 
        mentionText === '{}' || 
        mentionText === 'null' || 
        mentionText === 'undefined' ||
        mentionText.includes('{}') ||
        mentionText.includes('@ ')) {
      console.error('Blocked invalid mention input:', mentionText)
      return
    }
    
    const cleanMention = mentionText.replace('@', '').trim()
    
    if (!cleanMention || 
        cleanMention === '{}' || 
        cleanMention.length < 1 || 
        cleanMention.length > 100) {
      console.error('Blocked invalid mention after cleaning:', cleanMention)
      return
    }

    try {
      const { supabase } = await import('@/lib/supabase')
      
      const { data: userByUsername, error: usernameError } = await supabase
        .from('profiles')
        .select('id, username, full_name')
        .eq('username', cleanMention)
        .single()

      if (!usernameError && userByUsername) {
        router.push(`/profile/${userByUsername.id}`)
        return
      }

      const { data: userByName, error: nameError } = await supabase
        .from('profiles')
        .select('id, username, full_name')
        .eq('full_name', cleanMention)
        .single()

      if (!nameError && userByName) {
        router.push(`/profile/${userByName.id}`)
        return
      }

      const { data: users, error: searchError } = await supabase
        .from('profiles')
        .select('id, username, full_name')
        .or(`username.ilike.%${cleanMention}%,full_name.ilike.%${cleanMention}%`)
        .limit(1)

      if (!searchError && users && users.length > 0) {
        router.push(`/profile/${users[0].id}`)
        return
      }

      if (cleanMention.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
        router.push(`/profile/${cleanMention}`)
        return
      }

      toast.error('User not found')

    } catch (error) {
      console.error('Error in mention click:', error)
      toast.error('Error finding user')
    }
  }

  const handlePostClick = (e) => {
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) return

    if (
      e.target.closest('button') ||
      e.target.closest('a') ||
      e.target.closest('[role="button"]') ||
      e.target.closest('.dropdown-menu') ||
      e.target.closest('input') ||
      e.target.closest('textarea') ||
      e.target.closest('.reaction-button') ||
      e.target.closest('.comment-input') ||
      e.target.closest('.avatar-click') ||
      e.target.closest('.profile-click') ||
      e.target.closest('img') ||
      e.target.closest('video') ||
      e.target.closest('.media-viewer') ||
      e.target.closest('.video-player') ||
      e.target.closest('.hashtag-link') ||
      e.target.tagName === 'IMG' ||
      e.target.tagName === 'VIDEO'
    ) {
      return
    }

    const postId = post?.id
    if (postId) {
      if (window.innerWidth < 768) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      router.push(`/community/post/${postId}`)
    }
  }

  const getVisibilityIcon = () => {
    switch (post?.visibility) {
      case 'public':
        return <Globe className="w-3 h-3" />
      case 'connections':
        return <Users className="w-3 h-3" />
      default:
        return <Globe className="w-3 h-3" />
    }
  }

  const handleVideoPlay = (url) => {
    setCurrentVideoUrl(url)
    setShowVideoModal(true)
  }

  const handleMediaClick = (clickedIndex, type = 'image') => {
    const combinedMedia = [
      ...imageUrls.map(url => ({ url, type: 'image' })),
      ...videoUrls.map(url => ({ url, type: 'video' }))
    ]
    
    setAllMedia(combinedMedia)
    setCurrentMediaIndex(clickedIndex)
    setShowMediaViewer(true)
  }

  const handleVideoPlayInline = (videoUrl, videoIndex) => {
    setPlayingInlineVideo(videoIndex)
  }

  const handleCardClick = (clickedIndex) => {
    const totalMedia = imageUrls.length + videoUrls.length
    const isVideo = clickedIndex >= imageUrls.length
    
    if (totalMedia > 1) {
      handleMediaClick(clickedIndex)
    } else if (isVideo && totalMedia === 1) {
      const videoIndex = clickedIndex - imageUrls.length
      if (playingInlineVideo === videoIndex) {
        setPlayingInlineVideo(null)
      } else {
        setPlayingInlineVideo(videoIndex)
      }
    } else {
      handleMediaClick(clickedIndex)
    }
  }

  const handleMediaIndexChange = (newIndex) => {
    setCurrentMediaIndex(newIndex)
  }

  useEffect(() => {
    const handleLinkPreviewClick = (event) => {
      if (event.target.closest('[data-dropdown-menu]') || 
          event.target.closest('.dropdown-menu') ||
          event.target.closest('[role="menu"]') ||
          event.target.closest('button[title="More options"]')) {
        return
      }
      
      const linkPreviewElement = event.target.closest('[data-link-preview]')
      if (!linkPreviewElement) return

      const url = linkPreviewElement.getAttribute('data-url')
      if (!url) return

      if (isVideoUrl(url)) {
        event.preventDefault()
        event.stopPropagation()
        event.stopImmediatePropagation()
        
        const combinedMedia = [
          ...imageUrls.map(url => ({ url, type: 'image' })),
          ...videoUrls.map(url => ({ url, type: 'video' })),
          { url: url, type: 'video' }
        ]
        setAllMedia(combinedMedia)
        setCurrentMediaIndex(combinedMedia.length - 1)
        setShowMediaViewer(true)
        return
      }

      window.open(url, '_blank', 'noopener,noreferrer')
    }

    document.addEventListener('click', handleLinkPreviewClick, true)

    return () => {
      document.removeEventListener('click', handleLinkPreviewClick, true)
    }
  }, [])

  useEffect(() => {
    const preventDefaultOnLinks = (event) => {
      if (event.target.closest('[data-dropdown-menu]') || 
          event.target.closest('.dropdown-menu') ||
          event.target.closest('[role="menu"]') ||
          event.target.closest('button[title="More options"]')) {
        return
      }
      
      const linkPreviewElement = event.target.closest('[data-link-preview]')
      if (linkPreviewElement && isVideoUrl(linkPreviewElement.getAttribute('data-url'))) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    document.addEventListener('click', preventDefaultOnLinks, true)
    
    return () => {
      document.removeEventListener('click', preventDefaultOnLinks, true)
    }
  }, [])

  const handleSave = () => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    setSaved(!saved)
  }

  const handleComment = async () => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    if (!newComment.trim()) return

    try {
      await addComment(post.id, newComment.trim())
      setNewComment("")
    } catch (error) {}
  }

  const handleShare = () => {
    setShowShareModal(true)
  }

  const handleRepostClick = () => {
    if (!user?.id) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    setShowRepostModal(true)
  }

  const handleSendClick = async () => {
    if (!user?.id) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    await loadConnections()
    setShowSendModal(true)
  }

  const handleArticleClick = () => {
    setShowArticleModal(true)
  }

  const loadConnections = async () => {
    setLoadingConnections(true)
    try {
      const { supabase } = await import('@/lib/supabase')
      
      const { data: connectionsData, error } = await supabase
        .from('connections')
        .select('*')
        .eq('status', 'accepted')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)

      if (error) {
        console.error('Error loading connections:', error)
        setConnections([])
        return
      }

      if (connectionsData && connectionsData.length > 0) {
        const userIds = connectionsData.map(conn => 
          conn.sender_id === user.id ? conn.receiver_id : conn.sender_id
        )

        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, username, avatar_url, occupation')
          .in('id', userIds)

        if (!profilesError && profiles) {
          const formattedConnections = profiles.map(profile => ({
            id: profile.id,
            name: profile.full_name || profile.username || 'User',
            headline: profile.occupation || 'Connection',
            avatar: profile.avatar_url
          }))
          setConnections(formattedConnections)
        } else {
          setConnections([])
        }
      } else {
        setConnections([])
      }
    } catch (error) {
      console.error('Failed to load connections:', error)
      setConnections([])
    } finally {
      setLoadingConnections(false)
    }
  }

  const handleRepost = async (postId, comment = null) => {
    if (!user?.id) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }

    setIsReposting(true)
    try {
      const { useRepostStore } = await import('@/stores/community/repost-store')
      const { createRepostWithComment, toggleRepost } = useRepostStore.getState()
      
      let result
      if (comment) {
        result = await createRepostWithComment(postId, comment)
      } else {
        result = await toggleRepost(postId)
      }

      if (result.success) {
        toast.success(comment ? 'Post shared with your thoughts!' : 'Post reposted successfully!')
        setShowRepostModal(false)
      } else {
        toast.error(result.error || 'Failed to repost. Please try again.')
      }
    } catch (error) {
      console.error('Failed to repost:', error)
      toast.error('Failed to repost. Please try again.')
    } finally {
      setIsReposting(false)
    }
  }

  const generatePostUrl = () => {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://community.sheconomy.in'
    return `${baseUrl}/post/${post.id}`
  }

  const shareOptions = [
    {
      id: 'copy-link',
      name: 'Copy link',
      icon: <ExternalLink className="w-5 h-5" />,
      action: async () => {
        const url = generatePostUrl()
        try {
          await navigator.clipboard.writeText(url)
          toast.success('Link copied to clipboard!')
          setShowShareModal(false)
        } catch (err) {
          const textArea = document.createElement('textarea')
          textArea.value = url
          document.body.appendChild(textArea)
          textArea.select()
          document.execCommand('copy')
          document.body.removeChild(textArea)
          toast.success('Link copied to clipboard!')
          setShowShareModal(false)
        }
      }
    },
    {
      id: 'linkedin',
      name: 'Share on LinkedIn',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
        </svg>
      ),
      action: () => {
        const url = generatePostUrl()
        const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
        window.open(linkedinUrl, '_blank', 'width=600,height=600')
        setShowShareModal(false)
      }
    },
    {
      id: 'x-twitter',
      name: 'Share on X (Twitter)',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      ),
      action: () => {
        const url = generatePostUrl()
        const text = encodeURIComponent(post.content?.substring(0, 200) + '...' || 'Check out this post')
        const twitterUrl = `https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}`
        window.open(twitterUrl, '_blank', 'width=600,height=600')
        setShowShareModal(false)
      }
    },
    {
      id: 'facebook',
      name: 'Share on Facebook',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      ),
      action: () => {
        const url = generatePostUrl()
        const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
        window.open(facebookUrl, '_blank', 'width=600,height=600')
        setShowShareModal(false)
      }
    },
    {
      id: 'whatsapp',
      name: 'Share on WhatsApp',
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.863 3.488"/>
        </svg>
      ),
      action: () => {
        const url = generatePostUrl()
        const text = encodeURIComponent(`Check out this post: ${url}`)
        const whatsappUrl = `https://wa.me/?text=${text}`
        window.open(whatsappUrl, '_blank')
        setShowShareModal(false)
      }
    }
  ]

  const handleFollowToggle = async () => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    
    const authorId = author?.id || author?.user_id || author?.userId || post?.user_id || post?.userId || post?.author_id
    
    if (!authorId) return
    
    if (isFollowLoading) return
    
    setIsFollowLoading(true)
    
    try {
      const endpoint = isFollowing ? '/api/community/unfollow' : '/api/community/follow'
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          targetUserId: authorId
        })
      })
      
      if (response.ok) {
        setIsFollowing(!isFollowing)
        
        if (isFollowing) {
          setUnfollowedUserName(author.name || "this user")
          setShowUnfollowNotification(true)
        }
      } else {
        throw new Error('Failed to update follow status')
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setIsFollowLoading(false)
    }
  }

  const handleUnfollow = (author) => {
    setUnfollowedUserName(author.name || "this user")
    setShowUnfollowNotification(true)
    setStatus("hidden")
    setShowMenu(false)
  }

  const handleUndoUnfollow = () => {
    setShowUnfollowNotification(false)
    setStatus("visible")
  }

  const handleRemoveConnection = () => {
    setShowUnfollowNotification(false)
    setStatus("hidden")
    setShowRemoveConnectionModal(false)
  }

  const handleShowReactions = () => {
    if (totalReactions > 0) {
      setShowReactionsListModal(true)
    }
  }

  const handleVote = async (optionId) => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      return
    }
    if (!poll?.id || isVoting) return
    
    if (poll.hasVoted) {
      toast.error("You've already voted in this poll")
      return
    }
    
    if (!poll.isActive) {
      toast.error("This poll has ended")
      return
    }

    setIsVoting(true)
    try {
      const result = await voteInPoll(poll.id, optionId)
      if (!result.success) {
        toast.error(result.error || "Failed to vote")
      }
    } catch (error) {
      toast.error(error.message || "An error occurred while voting")
    } finally {
      setIsVoting(false)
    }
  }

  const fetchVoters = async (optionId) => {
    if (!poll?.id || isLoadingVoters) return
    
    setIsLoadingVoters(true)
    setSelectedOptionId(optionId)
    
    try {
      const result = await getPollVoters(poll.id, optionId)
      if (result.success) {
        setVotersList(result.voters)
        setShowVotersPopup(true)
      } else {
        throw new Error(result.error || "Failed to fetch voters")
      }
    } catch (error) {
      toast.error(error.message || "Failed to load voters list")
    } finally {
      setIsLoadingVoters(false)
    }
  }

  const fetchAllVoters = async () => {
    if (!poll?.id || isLoadingAllVoters) return

    setIsLoadingAllVoters(true)
    
    try {
      const result = await getPollAllVoters(poll.id)
      
      if (result.success) {
        setAllVotersList(result.voters)
        setShowAllVotersPopup(true)
      } else {
        throw new Error(result.error)
      }
    } catch (error) {
      toast.error(error.message || "Could not load voters list")
    } finally {
      setIsLoadingAllVoters(false)
    }
  }

  const renderVotersList = (voters) => {
    return (
      <ul className="divide-y">
        {voters.map((user, index) => (
          <li key={index} className="py-3 flex items-center">
            <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 overflow-hidden">
              {user.avatar && (
                <img 
                  src={user.avatar} 
                  alt={user.name} 
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null
                    e.target.src = "/default-avatar.png"
                  }}
                />
              )}
              {!user.avatar && (
                <div className="h-full w-full flex items-center justify-center bg-gray-300 text-gray-600">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">
                {user.name}
                {user.optionText && (
                  <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                    Voted: {user.optionText}
                  </span>
                )}
              </p>
              {user.username && (
                <p className="text-sm text-gray-500">@{user.username}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    )
  }

  // Get top reactions for display
  const topReactions = Object.entries(reactionCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3)
    .map(([type]) => reactionTypes.find(r => r.type === type))
    .filter(Boolean)

  return (
    <>
      {showUnfollowNotification && (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4 p-4 w-full max-w-3xl">
          <div className="flex justify-between items-start">
            <p className="font-medium text-sm text-gray-800">
              You unfollowed {unfollowedUserName}
            </p>
            <button
              onClick={handleUndoUnfollow}
              className="text-sm text-blue-600 font-semibold hover:underline flex items-center"
            >
              <Undo className="w-4 h-4 mr-1" />
              Undo
            </button>
          </div>

          <hr className="my-3" />

          <p className="text-sm text-gray-600 mb-3">
            This will update on next feed refresh
          </p>

          <p className="text-sm text-gray-800 font-medium mb-2">
            You may also want to:
          </p>
          
          <button 
            onClick={() => setShowRemoveConnectionModal(true)}
            className="text-sm text-gray-700 hover:text-gray-900 hover:bg-gray-50 px-2 py-1 rounded transition-colors flex items-center"
          >
            <UserMinus className="w-4 h-4 mr-2" />
            Remove connection with {unfollowedUserName.split(" ")[0]}
          </button>
        </div>
      )}

      <RemoveConnectionModal
        isOpen={showRemoveConnectionModal}
        onClose={() => setShowRemoveConnectionModal(false)}
        userName={unfollowedUserName}
        onConfirm={handleRemoveConnection}
      />

      <ReactionsListModal
        isOpen={showReactionsListModal}
        onClose={() => setShowReactionsListModal(false)}
        postId={post.id}
      />

      {/* Reaction GIF Animation Overlay */}
      {showReactionGif && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="w-32 h-32 animate-reaction-pop">
            <img
              src={reactionTypes.find(r => r.type === showReactionGif)?.gif}
              alt="Reaction"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}

      {status === "undo" && (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4 p-4 w-full max-w-3xl">
          <div className="flex justify-between items-start">
            <p className="font-medium text-sm text-gray-800">
              Post removed from your feed
            </p>
            <button
              onClick={() => setStatus("visible")}
              className="text-sm text-blue-600 font-semibold hover:underline"
            >
              Undo
            </button>
          </div>

          <hr className="my-3" />

          <p className="text-sm text-gray-600 mb-3">
            Tell us more to help improve your feed.
          </p>

          <div className="flex flex-wrap gap-2">
            <button className="border border-gray-300 text-sm text-gray-700 px-3 py-1 rounded-full hover:bg-gray-100 transition">
              Not interested in {author?.name?.split(" ")[0] || "this user"}'s posts
            </button>

            <button className="border border-gray-300 text-sm text-gray-700 px-3 py-1 rounded-full hover:bg-gray-100 transition">
              Not appropriate for SHEconomy
            </button>
          </div>
        </div>
      )}

      {status === "visible" && (
        <>
          {postType === 'celebration' ? (
            <CelebrationPostCard
              post={post}
              author={author}
              isExpanded={isExpanded}
              shouldTruncate={shouldTruncate}
              displayContent={displayContent}
              onExpandToggle={() => setIsExpanded(!isExpanded)}
              onProfileClick={handleProfileClick}
              onArticleClick={handleArticleClick}
              getVisibilityIcon={getVisibilityIcon}
            />
          ) : (
            <Card 
              className="bg-white transition-all duration-200 mb-3 w-full max-w-full overflow-hidden mx-auto" 
              style={{ maxWidth: '100vw' }}
              onClick={handlePostClick}
            >
              <CardContent className="p-0">
                
                {groupInfo ? (
                  <GroupPostHeader 
                    groupId={groupInfo.id}
                    authorId={post.user_id || post.author_id}
                    createdAt={post.created_at}
                    post={post}
                    showMenu={showMenu}
                    setShowMenu={setShowMenu}
                    currentUser={user}
                    isCurrentUserPost={isCurrentUserPost}
                    onNotInterested={() => setShowNotInterestedModal(true)}
                    onSavePost={() => setShowSavePostModal(true)}
                    onEmbedPost={() => setShowEmbedPostModal(true)}
                    onUnfollow={handleUnfollow}
                    onPostUpdated={(updatedPost) => {
                      if (post.id === updatedPost.id) {
                        setpost({ ...post, ...updatedPost })
                      }
                    }}
                    onPostDeleted={(postId) => {
                      setStatus("deleted")
                    }}
                    onClose={() => setStatus("undo")}
                  />
                ) : companyInfo ? (
                  <CompanyPostHeader 
                    companyInfo={companyInfo}
                    authorId={post.user_id || post.author_id}
                    createdAt={post.created_at}
                    post={post}
                    showMenu={showMenu}
                    setShowMenu={setShowMenu}
                    currentUser={user}
                    isCurrentUserPost={isCurrentUserPost}
                    onNotInterested={() => setShowNotInterestedModal(true)}
                    onSavePost={() => setShowSavePostModal(true)}
                    onEmbedPost={() => setShowEmbedPostModal(true)}
                    onUnfollow={handleUnfollow}
                    onPostUpdated={(updatedPost) => {
                      if (post.id === updatedPost.id) {
                        setpost({ ...post, ...updatedPost })
                      }
                    }}
                    onPostDeleted={(postId) => {
                      setStatus("deleted")
                    }}
                    onClose={() => setStatus("undo")}
                  />
                ) : (
                  <div className="p-2 sm:p-3 pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start space-x-2 flex-1 min-w-0">
                        <div className="cursor-pointer flex-shrink-0 avatar-click" onClick={handleProfileClick}>
                          <Avatar className="w-10 h-10 sm:w-12 sm:h-12">
                            <AvatarImage src={author.avatar || "/placeholder.svg"} alt={author.name} />
                            <AvatarFallback className="bg-gray-200 text-gray-700 font-medium text-sm">
                              {(author.name || "U").charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <div className="flex-1 min-w-0 overflow-hidden">
                          <div className="flex items-center space-x-1 flex-wrap">
                            <h3 
                              className="font-semibold text-gray-900 hover:text-blue-700 cursor-pointer hover:underline text-sm leading-tight truncate max-w-full profile-click"
                              onClick={() => {
                                const fullName = author.full_name || author.name || displayName
                                const urlFriendlyName = fullName
                                  .toLowerCase()
                                  .replace(/\s+/g, '-')
                                  .replace(/[^a-z0-9-]/g, '')
                                
                                router.push(`/profile/${urlFriendlyName}`)
                              }}
                            >
                              {isCurrentUserPost ? 'You' : displayName}
                            </h3>
                            {author.isVerified && (
                              <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                                <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                            <span className="text-gray-500 flex-shrink-0">•</span>
                          </div>

                          <p 
                            className="text-xs text-gray-600 line-clamp-2 leading-4 cursor-pointer hover:underline break-words profile-click"
                            onClick={() => {
                              const fullName = author.full_name || author.name || displayName
                              const urlFriendlyName = fullName
                                .toLowerCase()
                                .replace(/\s+/g, '-')
                                .replace(/[^a-z0-9-]/g, '')
                              
                              router.push(`/profile/${urlFriendlyName}`)
                            }}
                          >
                            {author.headline || 
                             (author.job_title && author.company ? `${author.job_title} at ${author.company}` : 
                              author.job_title || 
                              author.company || 
                              "Professional")}
                          </p>

                          {author.shop_name && (
                            <p className="text-xs text-gray-600 mt-0.5 break-words">
                              <span className="text-blue-700 font-medium cursor-pointer hover:underline profile-click" onClick={handleProfileClick}>
                                {author.shop_name}
                              </span> • Business Owner
                            </p>
                          )}

                          <div className="flex items-center space-x-1 mt-1 text-xs text-gray-500 flex-wrap">
                            <span className="flex-shrink-0">{formatTimeAgo(createdAt)}</span>
                            <span className="flex-shrink-0">•</span>
                            <div className="flex items-center space-x-1 flex-shrink-0">
                              {getVisibilityIcon()}
                            </div>
                            {post.listing && (
                              <>
                                <span className="flex-shrink-0">•</span>
                                <span className="text-gray-500 font-medium flex-shrink-0">Promoted</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
                        {!isCurrentUserPost && (
                          <div className="relative group cursor-pointer">
                            <Button
                              variant="outline"
                              size="sm"
                              className={`px-2 sm:px-4 py-1 h-7 sm:h-8 text-xs sm:text-sm font-medium transition-all duration-200 min-w-[60px] sm:min-w-[80px] ${
                                isFollowing 
                                  ? 'text-gray-700 border-gray-300 hover:bg-red-50 hover:border-red-500 hover:text-red-600' 
                                  : 'text-blue-600 border-blue-600 hover:bg-blue-50'
                              }`}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleFollowToggle()
                              }}
                              disabled={isFollowLoading}
                            >
                              {isFollowLoading ? (
                                <div className="flex items-center space-x-1">
                                  <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin"></div>
                                  <span className="hidden sm:inline">
                                    {isFollowing ? 'Unfollowing...' : 'Following...'}
                                  </span>
                                  <span className="inline sm:hidden">
                                    {isFollowing ? 'Unfollowing...' : 'Following...'}
                                  </span>
                                </div>
                              ) : (
                                <span className="relative inline-block">
                                  {isFollowing ? (
                                    <>
                                      <span className="hidden sm:block group-hover:opacity-0 transition-opacity duration-200">
                                        Following
                                      </span>
                                      <span className="hidden sm:block absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                        Unfollow
                                      </span>
                                      <span className="sm:hidden">
                                        Unfollow
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="hidden sm:inline">+ Follow</span>
                                      <span className="sm:hidden">Follow</span>
                                    </>
                                  )}
                                </span>
                              )}
                            </Button>
                          </div>
                        )}

                        <PostMenuActions
                          post={post}
                          showMenu={showMenu}
                          setShowMenu={setShowMenu}
                          onNotInterested={() => setShowNotInterestedModal(true)}
                          onSavePost={() => setShowSavePostModal(true)}
                          onEmbedPost={() => setShowEmbedPostModal(true)}
                          currentUser={user}
                          onUnfollow={handleUnfollow}
                          isCurrentUserPost={isCurrentUserPost}
                          onPostUpdated={(updatedPost) => {
                            if (post.id === updatedPost.id) {
                              setpost({ ...post, ...updatedPost })
                            }
                          }}
                          onPostDeleted={(postId) => {
                            setStatus("deleted")
                          }}
                        />

                        <button 
                          onClick={() => setStatus("undo")} 
                          className="p-1 sm:p-1.5 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
                        >
                          <X className="w-4 h-4 text-gray-600" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

<div className="px-3 sm:px-4 py-2">
  <div
    style={{
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      fontSize: "14px",
      lineHeight: "1.5",
      color: "rgba(0, 0, 0, 0.9)",
      wordBreak: "break-word",
      whiteSpace: "pre-wrap",
      maxWidth: "100%",
      width: "100%"
    }}
    className={shouldTruncate && !isExpanded ? "line-clamp-3" : ""}
    onClick={(e) => {
      if (e.target.tagName === "A") {
        e.preventDefault();
        e.stopPropagation();
        
        const href = e.target.getAttribute("href");
        const text = e.target.textContent;
        
        if (text.startsWith("#")) {
          handleHashtagClick(text);
        } else if (text.startsWith("@")) {
          handleMentionClick(text);
        } else if (href && (href.startsWith("http://") || href.startsWith("https://"))) {
          window.open(href, "_blank", "noopener,noreferrer");
        }
      }
      
      if (postType === "article") {
        handleArticleClick();
      }
    }}
    dangerouslySetInnerHTML={{
      __html: formatPostContent(displayContent)
    }}
  />
  
  {shouldTruncate && (
    <button
      onClick={() => setIsExpanded(!isExpanded)}
      style={{
        background: "none",
        border: "none",
        color: "rgba(0, 0, 0, 0.6)",
        fontSize: "14px",
        fontWeight: "500",
        marginTop: "8px",
        padding: "0",
        cursor: "pointer",
        fontFamily: "inherit"
      }}
      onMouseEnter={(e) => e.target.style.color = "#0a66c2"}
      onMouseLeave={(e) => e.target.style.color = "rgba(0, 0, 0, 0.6)"}
    >
      {isExpanded ? "Show less" : "Show more"}
    </button>
  )}
</div>

                {post.listing && (
                  <div className="px-2 sm:px-3 pb-3">
                    <div className="w-full overflow-hidden">
                      <PostListingCard listing={post.listing} />
                    </div>
                  </div>
                )}

                {poll && (
                  <div className="px-2 sm:px-3 pb-3">
                    <div className="border border-gray-200 rounded-lg p-2 sm:p-3 w-full overflow-hidden">
                      <h3 className="font-medium text-gray-900 mb-3 break-words">{poll.question}</h3>
                      <div className="space-y-2">
                        {poll.options.map((option) => (
                          <div key={option.id}>
                            <div
                              onClick={() => !poll.hasVoted && poll.isActive && !isVoting && handleVote(option.id)}
                              className={`w-full text-left p-2 rounded-md border overflow-hidden ${
                                poll.userVote === option.id
                                  ? "border-blue-500 bg-blue-50"
                                  : "border-gray-200 hover:bg-gray-50"
                              } ${
                                (poll.hasVoted || !poll.isActive || isVoting) 
                                  ? "opacity-80 cursor-not-allowed" 
                                  : "cursor-pointer"
                              }`}
                            >
                              <div className="flex justify-between items-center gap-2">
                                <span className="flex-1 min-w-0 break-words text-sm">
                                  {isVoting && poll.userVote === option.id 
                                    ? "Voting..." 
                                    : option.text}
                                </span>
                                {poll.hasVoted && (
                                  <span 
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      fetchVoters(option.id)
                                    }}
                                    className="text-sm text-gray-500 hover:text-gray-700 hover:underline cursor-pointer flex-shrink-0"
                                  >
                                    {option.percentage}% ({option.voteCount})
                                  </span>
                                )}
                              </div>
                              {poll.hasVoted && (
                                <div className="w-full bg-blue-100 h-1 mt-1 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-blue-500 rounded-full transition-all duration-300"
                                    style={{ width: `${option.percentage}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <p 
                        onClick={fetchAllVoters}
                        className="text-xs text-gray-500 mt-2 cursor-pointer hover:underline break-words"
                      >
                        {poll.totalVotes} votes • {poll.isActive ? "Live" : "Closed"}
                        {poll.isActive && !poll.hasVoted && " - Click to vote"}
                      </p>
                    </div>
                  </div>
                )}

                {videoUrls.length > 0 && imageUrls.length === 0 && (
                  <div className="w-full">
                    <LinkedInVideoCard
                      url={videoUrls[0]}
                      title={content.substring(0, 100) + (content.length > 100 ? '...' : '')}
                      description={author.headline}
                      thumbnail={getVideoThumbnail(videoUrls[0])}
                      autoplay={false}
                      muted={true}
                      className="rounded-none"
                    />
                  </div>
                )}

                {(imageUrls.length > 0 || (videoUrls.length > 0 && imageUrls.length > 0)) && (
                  <div className="pb-3 w-full overflow-hidden">
                    {(() => {
                      const totalMedia = imageUrls.length + videoUrls.length
                      const allMediaUrls = [...imageUrls, ...videoUrls]
                      
                      let gridClass = 'grid-cols-1'
                      let heightClass = 'h-64 sm:h-80 md:h-96'
                      
                      if (totalMedia === 2) {
                        gridClass = 'grid-cols-1 sm:grid-cols-2'
                        heightClass = 'h-48 sm:h-64'
                      } else if (totalMedia === 3) {
                        gridClass = 'grid-cols-1 sm:grid-cols-2'
                        heightClass = 'h-48 sm:h-64'
                      } else if (totalMedia >= 4) {
                        gridClass = 'grid-cols-2'
                        heightClass = 'h-32 sm:h-40 md:h-48'
                      }

                      return (
                        <div className={`grid gap-1 rounded-lg overflow-hidden w-full ${gridClass}`}>
                          {allMediaUrls.slice(0, totalMedia >= 4 ? 4 : totalMedia).map((url, index) => {
                            const isVideo = index >= imageUrls.length
                            const actualIndex = index
                            
                            const isFirstOfThree = totalMedia === 3 && index === 0
                            const containerClass = isFirstOfThree ? 'sm:row-span-2' : ''
                            
                            return (
                              <div 
                                key={index} 
                                className={`relative ${isVideo ? 'cursor-default' : 'cursor-pointer'} ${containerClass} w-full overflow-hidden`}
                                onClick={isVideo ? undefined : (e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  handleCardClick(actualIndex)
                                }}
                              >
                                {isVideo ? (
                                  <div className="relative w-full h-full">
                                    {(() => {
                                      const videoIndex = actualIndex - imageUrls.length
                                      const isPlayingInline = playingInlineVideo === videoIndex
                                      const isYouTube = isYouTubeUrl(url)
                                      const isVimeo = isVimeoUrl(url)

                                      if (isPlayingInline) {
                                        if (isYouTube) {
                                          const videoId = extractYouTubeId(url)
                                          const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`
                                          return (
                                            <div className="relative">
                                              <iframe
                                                src={embedUrl}
                                                className={`w-full ${isFirstOfThree ? 'h-full' : heightClass}`}
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                                title="YouTube video"
                                              />
                                              <button
                                                className="absolute top-2 right-2 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center z-10 transition-colors"
                                                onClick={(e) => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                  setPlayingInlineVideo(null)
                                                }}
                                              >
                                                <X className="w-4 h-4" />
                                              </button>
                                            </div>
                                          )
                                        } else if (isVimeo) {
                                          const videoId = url.match(/vimeo\.com\/(\d+)/)?.[1]
                                          const embedUrl = `https://player.vimeo.com/video/${videoId}?autoplay=1`
                                          return (
                                            <div className="relative">
                                              <iframe
                                                src={embedUrl}
                                                className={`w-full ${isFirstOfThree ? 'h-full' : heightClass}`}
                                                allow="autoplay; fullscreen; picture-in-picture"
                                                allowFullScreen
                                                title="Vimeo video"
                                              />
                                              <button
                                                className="absolute top-2 right-2 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center z-10 transition-colors"
                                                onClick={(e) => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                  setPlayingInlineVideo(null)
                                                }}
                                              >
                                                <X className="w-4 h-4" />
                                              </button>
                                            </div>
                                          )
                                        } else {
                                          return (
                                            <div className="relative">
                                              <video
                                                className={`w-full object-cover ${isFirstOfThree ? 'h-full' : heightClass}`}
                                                controls
                                                autoPlay
                                                crossOrigin="anonymous"
                                                playsInline
                                              >
                                                <source src={url} type="video/mp4" />
                                                <source src={url} type="video/webm" />
                                                <source src={url} type="video/ogg" />
                                              </video>
                                              <button
                                                className="absolute top-2 right-2 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center z-10 transition-colors"
                                                onClick={(e) => {
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                  setPlayingInlineVideo(null)
                                                }}
                                              >
                                                <X className="w-4 h-4" />
                                              </button>
                                            </div>
                                          )
                                        }
                                      }

                                      if (isYouTube) {
                                        const videoId = extractYouTubeId(url)
                                        const thumbnailUrl = videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null
                                        
                                        return (
                                          <>
                                            <img
                                              src={thumbnailUrl || '/placeholder-video.svg'}
                                              alt="Video thumbnail"
                                              className={`w-full object-cover ${
                                                isFirstOfThree ? 'h-full' : heightClass
                                              }`}
                                              onError={(e) => {
                                                e.target.src = videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : '/placeholder-video.svg'
                                              }}
                                              loading="lazy"
                                            />
                                            <div className="absolute top-3 right-3 bg-red-600 text-white text-xs px-2 py-1 rounded">
                                              YouTube
                                            </div>
                                          </>
                                        )
                                      } else if (isVimeo) {
                                        return (
                                          <>
                                            <div className={`w-full bg-gray-900 flex items-center justify-center ${
                                              isFirstOfThree ? 'h-full' : heightClass
                                            }`}>
                                              <div className="text-center text-white">
                                                <Play className="w-16 h-16 mx-auto mb-2 opacity-80" />
                                                <p className="text-sm">Vimeo Video</p>
                                              </div>
                                            </div>
                                            <div className="absolute top-3 right-3 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                                              Vimeo
                                            </div>
                                          </>
                                        )
                                      } else {
                                        return (
                                          <>
                                            <video
                                              className={`w-full object-cover ${
                                                isFirstOfThree ? 'h-full' : heightClass
                                              }`}
                                              preload="metadata"
                                              poster="/placeholder-video.svg"
                                              muted
                                              controls={false}
                                              disablePictureInPicture
                                              controlsList="nodownload noremoteplayback"
                                            >
                                              <source src={url} type="video/mp4" />
                                              <source src={url} type="video/webm" />
                                              <source src={url} type="video/ogg" />
                                            </video>
                                            <div className="absolute top-3 right-3 bg-purple-600 text-white text-xs px-2 py-1 rounded">
                                              Video
                                            </div>
                                          </>
                                        )
                                      }
                                    })()}
                                    
                                    {playingInlineVideo !== (actualIndex - imageUrls.length) && (
                                      <div 
                                        className="absolute inset-0 bg-black/30 hover:bg-black/40 transition-colors flex flex-col items-center justify-center"
                                        onClick={(e) => {
                                          e.preventDefault()
                                          e.stopPropagation()
                                          const videoIndex = actualIndex - imageUrls.length
                                          const totalMedia = imageUrls.length + videoUrls.length
                                          
                                          if (totalMedia === 1) {
                                            handleVideoPlayInline(url, videoIndex)
                                          } else {
                                            handleMediaClick(actualIndex)
                                          }
                                        }}
                                      >
                                        <div className="w-16 h-16 rounded-full bg-white/90 hover:bg-white hover:scale-110 transition-all flex items-center justify-center shadow-lg mb-2">
                                          <Play className="w-8 h-8 text-gray-900 ml-1" fill="currentColor" />
                                        </div>
                                        <div className="text-white text-xs text-center opacity-0 hover:opacity-100 transition-opacity">
                                          {totalMedia === 1 ? 'Click to play inline' : 'Click to view all media'}
                                        </div>
                                      </div>
                                    )}
                                    
                                    <div className="absolute bottom-3 right-3 bg-black/70 text-white text-xs px-2 py-1 rounded">
                                      {playingInlineVideo === (actualIndex - imageUrls.length) ? (
                                        <div className="flex items-center gap-1">
                                          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                                          Playing
                                        </div>
                                      ) : (
                                        'Video'
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className={`relative ${isFirstOfThree ? '' : heightClass} w-full overflow-hidden`}>
                                    <img
                                      src={url}
                                      alt={`Post media ${index + 1}`}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        e.target.src = '/placeholder.svg'
                                      }}
                                      loading="lazy"
                                    />
                                  </div>
                                )}
                                
                                {index === 3 && totalMedia > 4 && (
                                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                    <span className="text-white font-semibold text-xl">
                                      +{totalMedia - 4}
                                    </span>
                                  </div>
                                )}
                                
                                {isVideo && (
                                  <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors" />
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )
                    })()}
                  </div>
                )}

             {linkPreview && (
  <div className="px-2 sm:px-4 pb-2 w-full overflow-hidden">
    {isVideoUrl(linkPreview.url) && videoUrls.length === 0 ? (
      <div className="w-full overflow-hidden rounded-lg">
        <LinkedInVideoCard
          url={linkPreview.url}
          title={linkPreview.title}
          description={linkPreview.description}
          thumbnail={linkPreview.image || getVideoThumbnail(linkPreview.url)}
          autoplay={true}
          muted={true}
          className="rounded-lg"
        />
      </div>
    ) : (
      <div
        className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-sm transition-shadow cursor-pointer relative w-full"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          window.open(linkPreview.url, '_blank', 'noopener,noreferrer');
        }}
      >
        {/* LinkedIn Style Layout */}
        <div className="flex gap-3 p-3">
          {/* Thumbnail */}
          {linkPreview.image && (
            <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
              <img
                src={linkPreview.image}
                alt={linkPreview.title}
                className="w-full h-full object-cover"
                loading="lazy"
                onError={(e) => {
                  e.target.src = `https://www.google.com/s2/favicons?domain=${linkPreview.domain}&sz=64`;
                }}
              />
            </div>
          )}
          
          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="text-xs text-gray-500 mb-1 flex items-center gap-1">
              <span className="truncate">{linkPreview.domain}</span>
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
            </div>
            <h4 className="font-semibold text-gray-900 line-clamp-2 text-sm break-words mb-1">
              {linkPreview.title}
            </h4>
            <p className="text-xs text-gray-600 line-clamp-2 break-words">
              {linkPreview.description}
            </p>
          </div>
        </div>
      </div>
    )}
  </div>
)}

                {(totalReactions > 0 || stats.comments > 0 || stats.shares > 0) && (
                  <div className="px-2 sm:px-3 pb-2">
                    <div className="flex items-center justify-between text-xs text-gray-600 border-b border-gray-100 pb-3 gap-2">
                      <div className="flex items-center space-x-2 min-w-0 flex-1">
                        {totalReactions > 0 && (
                          <button 
                            onClick={handleShowReactions}
                            className="flex items-center space-x-1 hover:underline cursor-pointer min-w-0 flex-shrink-0"
                          >
                            <div className="flex -space-x-0.5">
                              {topReactions.slice(0, 3).map((reaction, index) => (
                                <div 
                                  key={index} 
                                  className="w-8 h-8 rounded-full border-2 border-white overflow-hidden bg-white"
                                >
                                  <img
                                    src={reaction.gif}
                                    alt={reaction.label}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ))}
                            </div>
                            <span className="text-gray-600 hover:text-blue-700 whitespace-nowrap">
                              {totalReactions === 1 ? '1' : totalReactions.toLocaleString()}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                        {stats.comments > 0 && (
                          <button
                            onClick={() => setShowComments(!showComments)}
                            className="hover:text-blue-700 hover:underline whitespace-nowrap text-xs"
                          >
                            <span className="hidden sm:inline">{stats.comments} comment{stats.comments !== 1 ? 's' : ''}</span>
                            <span className="sm:hidden">{stats.comments}</span>
                          </button>
                        )}
                        {stats.shares > 0 && (
                          <span className="hover:text-blue-700 hover:underline cursor-pointer whitespace-nowrap text-xs">
                            <span className="hidden sm:inline">{stats.shares} repost{stats.shares !== 1 ? 's' : ''}</span>
                            <span className="sm:hidden">{stats.shares}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="px-1 py-1 w-full">
                  <div className="flex items-center justify-between w-full gap-1">
                    
                    {/* Like Button with Facebook-style Reactions */}
                    <div 
                      className="relative flex-1 min-w-0"
                      onMouseEnter={() => {
                        if (reactionTimeout) clearTimeout(reactionTimeout)
                        setShowReactions(true)
                      }}
                      onMouseLeave={() => {
                        const timeout = setTimeout(() => setShowReactions(false), 500)
                        setReactionTimeout(timeout)
                      }}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        className={`w-full flex items-center justify-center gap-1 py-1.5 hover:bg-gray-100 rounded-md transition-all text-gray-700 text-sm ${
                          userReaction ? reactionTypes.find(r => r.type === userReaction)?.color || 'text-blue-600' : ''
                        }`}
                        onClick={(e) => {
                          e.stopPropagation()
                          e.preventDefault()
                          if (!userReaction) {
                            handleReaction('like')
                          } else {
                            handleReaction(userReaction)
                          }
                        }}
                      >
                        {userReaction ? (
                          <>
                            <img 
                              src={reactionTypes.find(r => r.type === userReaction)?.gif}
                              alt={reactionTypes.find(r => r.type === userReaction)?.label}
                              className="w-8 h-8 object-contain"
                            />
                            <span className="font-medium text-sm">
                              {reactionTypes.find(r => r.type === userReaction)?.label}
                            </span>
                          </>
                        ) : (
                          <>
                            <ThumbsUp className="w-12 h-12" />
                            <span className="text-sm">Like</span>
                          </>
                        )}
                      </Button>

                      {/* Facebook-style Reactions Popup */}
                      {showReactions && (
                        <div 
                          className="absolute -top-14 left-0 bg-white rounded-full shadow-xl px-3 py-2 flex gap-1 z-50"
                          style={{
                            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                          }}
                          onMouseEnter={() => {
                            if (reactionTimeout) clearTimeout(reactionTimeout)
                            setShowReactions(true)
                          }}
                          onMouseLeave={() => {
                            const timeout = setTimeout(() => setShowReactions(false), 300)
                            setReactionTimeout(timeout)
                          }}
                        >
                          {reactionTypes.map((reaction) => (
                            <button
                              key={reaction.type}
                              onClick={(e) => {
                                e.stopPropagation()
                                e.preventDefault()
                                handleReaction(reaction.type)
                              }}
                              className="w-10 h-10 rounded-full hover:scale-125 transition-transform duration-150 hover:bg-gray-50 flex items-center justify-center"
                              title={reaction.label}
                            >
                              <img 
                                src={reaction.gif}
                                alt={reaction.label}
                                className="w-18 h-18 object-contain"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1 min-w-0 flex items-center justify-center gap-1 py-1.5 hover:bg-gray-100 rounded-md transition-all text-gray-700 text-sm"
                      onClick={() => {
                        if (!user) {
                          setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
                          setShowLoginModal(true)
                          return
                        }
                        setShowComments(!showComments)
                        if (!showComments && postId) {
                          loadComments(postId)
                        }
                      }}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span className="text-sm">Comment</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1 min-w-0 flex items-center justify-center gap-1 py-1.5 hover:bg-gray-100 rounded-md transition-all text-gray-700 text-sm"
                      onClick={handleRepostClick}
                    >
                      <Repeat2 className="w-4 h-4" />
                      <span className="text-sm">Repost</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1 min-w-0 flex items-center justify-center gap-1 py-1.5 hover:bg-gray-100 rounded-md transition-all text-gray-700 text-sm"
                      onClick={handleSendClick}
                    >
                      <Send className="w-4 h-4" />
                      <span className="text-sm">Send</span>
                    </Button>
                  </div>
                </div>

                {showComments && (
                  <CommentSection postId={post.id} post={post} />
                )}
              </CardContent>

              {showVotersPopup && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
                    <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
                      <h3 className="font-medium text-lg">
                        Voters for: {poll.options.find(o => o.id === selectedOptionId)?.text}
                      </h3>
                      <button onClick={() => setShowVotersPopup(false)} className="text-gray-500 hover:text-gray-700">
                        <X size={24} />
                      </button>
                    </div>
                    
                    <div className="p-4">
                      {isLoadingVoters ? (
                        <div className="flex justify-center py-4">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                      ) : votersList.length > 0 ? (
                        renderVotersList(votersList)
                      ) : (
                        <p className="text-gray-500 text-center py-4">No voters found</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {showAllVotersPopup && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
                    <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
                      <h3 className="font-medium text-lg">
                        All Voters ({poll.totalVotes})
                      </h3>
                      <button onClick={() => setShowAllVotersPopup(false)} className="text-gray-500 hover:text-gray-700">
                        <X size={24} />
                      </button>
                    </div>
                    
                    <div className="p-4">
                      {isLoadingAllVoters ? (
                        <div className="flex justify-center py-4">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        </div>
                      ) : allVotersList.length > 0 ? (
                        renderVotersList(allVotersList)
                      ) : (
                        <p className="text-gray-500 text-center py-4">No voters found</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <NotInterestedModal isOpen={showNotInterestedModal} onClose={() => setShowNotInterestedModal(false)} post={post} />
              <SavePostModal isOpen={showSavePostModal} onClose={() => setShowSavePostModal(false)} post={post} />
              <EmbedPostModal isOpen={showEmbedPostModal} onClose={() => setShowEmbedPostModal(false)} post={post} />
              
              {showMediaViewer && (
                <MediaViewerModal 
                  isOpen={showMediaViewer}
                  onClose={() => setShowMediaViewer(false)}
                  media={allMedia}
                  currentIndex={currentMediaIndex}
                  onIndexChange={handleMediaIndexChange}
                  post={post}
                  user={user}
                  onLike={() => handleReaction('like')}
                  onComment={handleComment}
                  onShare={handleShare}
                />
              )}

              <ShareModal
                isOpen={showShareModal}
                onClose={() => setShowShareModal(false)}
                shareOptions={shareOptions}
              />

              <RepostModal
                isOpen={showRepostModal}
                onClose={() => setShowRepostModal(false)}
                post={post}
                onRepost={handleRepost}
                isLoading={isReposting}
              />

              <SendModal
                isOpen={showSendModal}
                onClose={() => setShowSendModal(false)}
                post={post}
                connections={connections}
                loadingConnections={loadingConnections}
              />
            </Card>
          )}

          <ArticleModal
            isOpen={showArticleModal}
            onClose={() => setShowArticleModal(false)}
            post={post}
            author={author}
          />
        </>
      )}
    </>
  )
}
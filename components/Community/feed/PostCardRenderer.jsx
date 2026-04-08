"use client"

"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Globe, Users, Lock } from 'lucide-react'
import useAuthStore from '@/stores/authStore'
import useFeedStore from '@/stores/community/feed-store'
import { useRealtimeMutations } from '@/hooks/useRealtimeData'

// Import all post variants
import StandardPostCard from './post-variants/StandardPostCard'
import ProductPostCard from './post-variants/ProductPostCard'
import EnhancedProductPostCard from './post-variants/EnhancedProductPostCard'
import EventPostCard from './post-variants/EventPostCard'
import RepostCard from './post-variants/RepostCard'
import ServicePostCard from './post-variants/ServicePostCard'
import ShopPostCard from './post-variants/ShopPostCard'
import CelebrationPostCard from './post-variants/CelebrationPostCard'
import JobPostCard from './post-variants/JobPostCard'
import NetworkSuggestionCard from './post-variants/NetworkSuggestionCard'
import CompanyPageCard from './post-variants/CompanyPageCard'
import GroupPostCard from './post-variants/GroupPostCard'
import VideoPostCard from './post-variants/VideoPostCard'

// Import post actions and modals
import PostMenuActions from './post-actions/post-menu-actions'
import NotInterestedModal from './post-actions/not-interested-modal'
import SavePostModal from './post-actions/save-post-modal'
import EmbedPostModal from './post-actions/embed-post-modal'
import PostActionsBar from './PostActionsBar'
import PostCommentsSection from './PostCommentsSection'
import PostDeleteButton from './post-actions/post-delete-button'
import ArticleModal from './ArticleModal'
import { Button } from '@/components/ui/button'

/**
 * PostCardRenderer Component
 * Renders the appropriate post card variant based on post_type
 */
export default function PostCardRenderer({ post = {} }) {
  const { user } = useAuthStore()
  const router = useRouter()
  
  // State management
  const [isExpanded, setIsExpanded] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [showNotInterestedModal, setShowNotInterestedModal] = useState(false)
  const [showSavePostModal, setShowSavePostModal] = useState(false)
  const [showEmbedPostModal, setShowEmbedPostModal] = useState(false)
  const [showArticleModal, setShowArticleModal] = useState(false)
  const [status, setStatus] = useState("visible")
  const [following, setFollowing] = useState(typeof post?.following === 'boolean' ? post.following : null)
  const [followBusy, setFollowBusy] = useState(false)

  // Post data: normalize author to a consistent shape for all variants
  const rawAuthor = post?.profiles || post?.author || {}
  const author = {
    ...rawAuthor,
    id: rawAuthor.id || post?.user_id || rawAuthor.userId || rawAuthor.uuid || rawAuthor._id || null,
    username: rawAuthor.username || null,
    name: rawAuthor.name || rawAuthor.full_name || 'Anonymous User',
    avatar: rawAuthor.avatar || rawAuthor.avatar_url || null,
    headline: rawAuthor.headline || rawAuthor.occupation || null,
  }
  const postType = post?.post_type || 'post'
  const isCurrentUserPost = Boolean(post?.isOwner || (user?.id && (post?.user_id === user.id || post?.userId === user.id)))

  // Content processing
  const content = post?.content || ''
  const shouldTruncate = content.length > 300
  const displayContent = content

  // Handlers
  const handleProfileClick = () => {
    if (author.username) {
      router.push(`/profile/${author.username}`)
      return
    }
    if (author.id) {
      router.push(`/profile/${author.id}`)
    }
  }

  const handleExpandToggle = () => {
    setIsExpanded(!isExpanded)
  }

  const handleArticleClick = () => {
    setShowArticleModal(true)
  }

  // Load follow status quickly (seeded from post.following) and subscribe to realtime updates
  useEffect(() => {
    let mounted = true
    const init = async () => {
      try {
        if (!user?.id) return
        const { initFollowRealtime } = await import('@/lib/services/community/follow-realtime')
        initFollowRealtime(user.id)
        if (!author?.id || user.id === author.id) {
          setFollowing(null)
          return
        }
        // If no seed provided, fetch once
        if (typeof following !== 'boolean') {
          const { default: followService } = await import('@/lib/services/community/follow-service')
          const res = await followService.getFollowStatus(author.id)
          if (mounted) setFollowing(res.following)
        }
      } catch {
        if (mounted && typeof following !== 'boolean') setFollowing(false)
      }
    }
    init()

    const onFollowChanged = (e) => {
      const { userId, following: f } = e.detail || {}
      if (userId && author?.id && userId === author.id) {
        setFollowing(Boolean(f))
      }
    }
    window.addEventListener('follow-status-changed', onFollowChanged)
    return () => { mounted = false; window.removeEventListener('follow-status-changed', onFollowChanged) }
  }, [user?.id, author?.id])

  const getVisibilityIcon = () => {
    switch (post?.visibility) {
      case 'public':
        return <Globe className="w-3 h-3" />
      case 'connections':
        return <Users className="w-3 h-3" />
      case 'private':
        return <Lock className="w-3 h-3" />
      default:
        return <Globe className="w-3 h-3" />
    }
  }

  // Create common props for all variants
  const commonProps = {
    post,
    author,
    isExpanded,
    shouldTruncate,
    displayContent,
    onExpandToggle: handleExpandToggle,
    onProfileClick: handleProfileClick,
    onArticleClick: handleArticleClick,
    getVisibilityIcon,
    children: {
      header: (
        <div className="flex items-center gap-1">
          <PostMenuActions
            post={post}
            showMenu={showMenu}
            setShowMenu={setShowMenu}
            onNotInterested={() => setShowNotInterestedModal(true)}
            onSavePost={() => setShowSavePostModal(true)}
            onEmbedPost={() => setShowEmbedPostModal(true)}
            currentUser={user}
            isCurrentUserPost={isCurrentUserPost}
            onPostUpdated={(updatedPost) => {
              // Update the post in the local state
              if (post.id === updatedPost.id) {
                Object.assign(post, updatedPost)
              }
            }}
            onPostDeleted={(postId) => {
              // Post will be removed from feed store automatically
              // The feed will re-render without this post
              setStatus("deleted")
            }}
          />
        </div>
      ),
      // Provide small follow button UI for header sections that opt-in
      followUI: (!isCurrentUserPost && following !== null) ? (
        <Button
          size="sm"
          variant={following ? 'outline' : 'default'}
          className={`h-7 px-3 text-xs ${following ? 'border-gray-300 text-gray-700' : 'bg-blue-600 hover:bg-blue-700'}`}
          disabled={followBusy}
          onClick={async () => {
            try {
              setFollowBusy(true)
              const { default: followService } = await import('@/lib/services/community/follow-service')
              if (following) {
                const res = await followService.unfollowUser(author.id)
                if (res.success) {
                  setFollowing(false)
                  window.dispatchEvent(new CustomEvent('follow-status-changed', { detail: { userId: author.id, following: false } }))
                } else {
                  console.error('Unfollow error:', res.error)
                  alert(res.error || 'Failed to unfollow user')
                }
              } else {
                const res = await followService.followUser(author.id)
                if (res.success) {
                  setFollowing(true)
                  window.dispatchEvent(new CustomEvent('follow-status-changed', { detail: { userId: author.id, following: true } }))
                } else {
                  console.error('Follow error:', res.error)
                  alert(res.error || 'Failed to follow user')
                }
              }
            } finally {
              setFollowBusy(false)
            }
          }}
        >
          {following ? 'Following' : 'Follow'}
        </Button>
      ) : null,
      isCurrentUserPost,
      actions: (
        <>
          <PostActionsBar
            post={post}
            onToggleComments={setShowComments}
          />
          <PostCommentsSection
            post={post}
            showComments={showComments}
          />
        </>
      )
    }
  }

  // Hidden post state
  if (status !== "visible") {
    return null
  }

  // Render appropriate variant based on post_type or content
  const renderPostVariant = () => {
    const pt = String(postType || 'post').toLowerCase()
    
    // Check if post has video content
    const hasVideo = post?.videoUrls?.length > 0 || post?.videoUrl || 
                    (post?.imageUrls?.some(url => url.includes('.mp4') || url.includes('.mov') || url.includes('.webm')))
    
    if (hasVideo || pt === 'video') {
      return <VideoPostCard {...commonProps} />
    }
    
    switch (pt) {
      case 'product':
        return <EnhancedProductPostCard {...commonProps} />
      case 'service':
      case 'services':
      case 'booking':
        return <ServicePostCard {...commonProps} />
      case 'shop':
      case 'store':
      case 'business':
        return <ShopPostCard {...commonProps} />
      case 'celebration':
      case 'celebrate':
      case 'achievement':
        return <CelebrationPostCard {...commonProps} />
      case 'job':
      case 'career':
      case 'position':
      case 'hiring':
        return <JobPostCard {...commonProps} />
      case 'event':
        return <EventPostCard {...commonProps} />
      case 'poll':
        return <StandardPostCard {...commonProps} />
      case 'repost':
      case 'share':
        return <RepostCard {...commonProps} />
      case 'network_suggestion':
      case 'people_suggestion':
      case 'suggestions':
        return <NetworkSuggestionCard {...commonProps} />
      case 'company':
      case 'company_page':
        return <CompanyPageCard {...commonProps} />
      case 'group':
      case 'groups':
        return <GroupPostCard {...commonProps} />
      default:
        return <StandardPostCard {...commonProps} />
    }
  }

  return (
    <>
      {renderPostVariant()}

      {/* Modals */}
      <NotInterestedModal
        isOpen={showNotInterestedModal}
        onClose={() => setShowNotInterestedModal(false)}
        post={post}
      />
      <SavePostModal
        isOpen={showSavePostModal}
        onClose={() => setShowSavePostModal(false)}
        post={post}
      />
      <EmbedPostModal
        isOpen={showEmbedPostModal}
        onClose={() => setShowEmbedPostModal(false)}
        post={post}
      />
      <ArticleModal
        isOpen={showArticleModal}
        onClose={() => setShowArticleModal(false)}
        post={post}
        author={author}
      />
    </>
  )
}

"use client"

import { useState, useRef, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { 
  Heart, 
  MessageCircle, 
  Repeat2, 
  Send, 
  MoreHorizontal,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  ThumbsUp,
  Smile,
  Eye,
  Bookmark,
  Share,
  Flag,
  UserPlus,
  Bell,
  BellOff
} from "lucide-react"
import { formatTimeAgo, formatReactionCount } from "@/lib/utils/community/feed-utils"
import useFeedStore from "@/stores/community/feed-store"
import useAuthStore from "@/stores/authStore"
import CommentSection from "../comment-section"
import PostMenuActions from "../post-actions/post-menu-actions"

const VideoPostCard = ({ 
  post = {},
  onLike,
  onComment,
  onRepost,
  onShare,
  className = ""
}) => {
  const { user } = useAuthStore()
  const { showReactionsModal, loadComments, toggleReaction } = useFeedStore()
  
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [showControls, setShowControls] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [showReactions, setShowReactions] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  
  const videoRef = useRef(null)
  const controlsTimeoutRef = useRef(null)

  // Extract post data with defaults
  const {
    id = '',
    author = { 
      name: 'Unknown User', 
      avatar: '', 
      title: '', 
      headline: '', 
      isVerified: false,
      shop_name: '',
      location: ''
    },
    content = '',
    videoUrls = [],
    videoUrl = '',
    videoThumbnail = '',
    createdAt = new Date(),
    stats = { reactions: 0, comments: 0, shares: 0, views: 0 },
    userReaction = null,
    isOwner = false
  } = post

  const videoSrc = videoUrls?.[0] || videoUrl
  const isCurrentUserPost = isOwner || (post?.user_id && user?.id && post.user_id === user.id)

  // Handle video play/pause
  const handlePlayPause = (e) => {
    e.stopPropagation()
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
        setIsPlaying(false)
      } else {
        videoRef.current.play()
        setIsPlaying(true)
      }
    }
  }

  // Handle mute toggle
  const handleMuteToggle = (e) => {
    e.stopPropagation()
    setIsMuted(!isMuted)
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
    }
  }

  // Handle fullscreen
  const handleFullscreen = () => {
    if (videoRef.current?.requestFullscreen) {
      videoRef.current.requestFullscreen()
    }
  }

  // Show controls on mouse move
  const handleMouseMove = () => {
    setShowControls(true)
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current)
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false)
      }
    }, 3000)
  }

  // Handle reactions
  const handleReaction = async (type) => {
    try {
      await toggleReaction(id, type)
      onLike?.(id, type)
    } catch (error) {
      console.error('Error toggling reaction:', error)
    }
  }

  // Handle comments toggle
  const handleToggleComments = () => {
    if (!showComments) {
      loadComments(id)
    }
    setShowComments(!showComments)
    onComment?.(id)
  }

  // Handle show reactions
  const handleShowReactions = () => {
    if (stats.reactions > 0) {
      showReactionsModal(id)
      setShowReactions(!showReactions)
    }
  }

  // Handle follow toggle
  const handleFollowToggle = () => {
    setIsFollowing(!isFollowing)
  }

  // Handle video time update
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime)
    }
  }

  // Handle video loaded metadata
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration)
      setIsLoading(false)
    }
  }

  // Format time for display
  const formatTime = (time) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current)
      }
    }
  }, [])

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200 mb-4 w-full max-w-none lg:rounded-xl ${className}`}>
      {/* Post Header */}
      <div className="p-4 pb-3 lg:p-6 lg:pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            <Avatar className="w-12 h-12 ring-2 ring-gray-100">
              <AvatarImage src={author.avatar || "/placeholder.svg"} alt={author.name} />
              <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                {author.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-1">
                <h3 className="font-semibold text-gray-900 hover:text-blue-600 cursor-pointer hover:underline">
                  {author.name}
                </h3>
                {author.isVerified && (
                  <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                  </svg>
                )}
                <span className="text-gray-500">•</span>
                <span className="text-sm text-gray-500">{author.title || "1st"}</span>
              </div>

              {/* Shop Name & Owner Heading */}
              <div className="space-y-0.5 mt-0.5">
                {author.shop_name && (
                  <p className="text-xs text-blue-600 font-medium">
                    {author.shop_name} • Owner
                  </p>
                )}
                {author.headline && (
                  <p className="text-sm text-gray-600 line-clamp-2">
                    {author.headline}
                  </p>
                )}
                {author.location && (
                  <p className="text-xs text-gray-500">
                    📍 {author.location}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-1 mt-1">
                <p className="text-xs text-gray-500">
                  {formatTimeAgo(createdAt)}
                </p>
                <span className="text-gray-400">•</span>
                <svg className="w-3 h-3 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {!isCurrentUserPost && !isFollowing && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleFollowToggle}
                className="text-blue-600 border-blue-600 hover:bg-blue-50 flex items-center gap-1"
              >
                <UserPlus className="w-3 h-3" />
                Follow
              </Button>
            )}
            
            <PostMenuActions
              post={post}
              showMenu={showMenu}
              setShowMenu={setShowMenu}
              isCurrentUserPost={isCurrentUserPost}
            />
          </div>
        </div>
      </div>

      {/* Post Content */}
      {content && (
        <div className="px-4 pb-3 lg:px-6 lg:pb-4">
          <p className="text-gray-900 whitespace-pre-wrap leading-relaxed">
            {content}
          </p>
        </div>
      )}

      {/* Video Player */}
      {videoSrc && (
        <div 
          className="relative w-full bg-black"
          style={{ paddingBottom: '56.25%' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setShowControls(false)}
        >
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover cursor-pointer"
            poster={videoThumbnail}
            muted={isMuted}
            controls={false}
            playsInline
            onClick={handlePlayPause}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onError={() => setIsLoading(false)}
          >
            <source src={videoSrc} type="video/mp4" />
            Your browser does not support the video tag.
          </video>

          {/* Loading overlay */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <div className="animate-spin w-12 h-12 border-4 border-white/30 border-t-white rounded-full" />
            </div>
          )}

          {/* Play button overlay */}
          {!isPlaying && !isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
              <button
                onClick={handlePlayPause}
                className="flex items-center justify-center w-20 h-20 rounded-full bg-white/95 hover:bg-white transition-all hover:scale-110 shadow-2xl"
                aria-label="Play video"
              >
                <Play className="w-10 h-10 text-black fill-black ml-1" />
              </button>
            </div>
          )}

          {/* Video controls */}
          {(isPlaying || showControls) && !isLoading && (
            <div className={`absolute bottom-4 right-4 flex gap-2 transition-opacity ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}`}>
              <Button
                onClick={handlePlayPause}
                size="icon"
                variant="ghost"
                className="h-10 w-10 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-sm"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </Button>

              <Button
                onClick={handleMuteToggle}
                size="icon"
                variant="ghost"
                className="h-10 w-10 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-sm"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </Button>

              <Button
                onClick={handleFullscreen}
                size="icon"
                variant="ghost"
                className="h-10 w-10 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-sm"
              >
                <Maximize2 className="w-5 h-5" />
              </Button>
            </div>
          )}

          {/* Progress bar */}
          {duration > 0 && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/30">
              <div 
                className="h-full bg-white transition-all duration-100"
                style={{ width: `${(currentTime / duration) * 100}%` }}
              />
            </div>
          )}

          {/* View count and duration overlay */}
          <div className="absolute top-4 left-4 flex gap-2">
            {stats.views > 0 && (
              <div className="bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full text-white text-xs font-medium flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {formatReactionCount(stats.views)} views
              </div>
            )}
            {duration > 0 && (
              <div className="bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full text-white text-xs font-medium">
                {formatTime(duration)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reaction Summary */}
      {(stats.reactions > 0 || stats.comments > 0 || stats.shares > 0) && (
        <div className="px-4 py-3 border-b border-gray-100 lg:px-6">
          <div className="flex items-center justify-between text-sm text-gray-600">
            {stats.reactions > 0 && (
              <button
                onClick={handleShowReactions}
                className="flex items-center space-x-2 hover:text-gray-900 transition-colors"
              >
                <div className="flex -space-x-1">
                  <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center border border-white">
                    <ThumbsUp className="w-3 h-3 text-white fill-white" />
                  </div>
                  <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center border border-white">
                    <Heart className="w-3 h-3 text-white fill-white" />
                  </div>
                  <div className="w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center border border-white">
                    <Smile className="w-3 h-3 text-white" />
                  </div>
                </div>
                <span className="hover:underline">{formatReactionCount(stats.reactions)}</span>
              </button>
            )}

            <div className="flex items-center space-x-4">
              {stats.comments > 0 && (
                <button
                  onClick={handleToggleComments}
                  className="hover:text-gray-900 hover:underline transition-colors"
                >
                  {stats.comments} comment{stats.comments !== 1 ? "s" : ""}
                </button>
              )}

              {stats.shares > 0 && (
                <span>
                  {stats.shares} repost{stats.shares !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="px-4 py-3 lg:px-6">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleReaction('like')}
            className={`flex items-center space-x-2 hover:bg-blue-50 hover:text-blue-600 transition-colors ${
              userReaction === 'like' ? 'text-blue-600' : 'text-gray-600'
            }`}
          >
            <ThumbsUp className={`w-5 h-5 ${userReaction === 'like' ? 'fill-blue-600' : ''}`} />
            <span>Like</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleComments}
            className="flex items-center space-x-2 hover:bg-green-50 hover:text-green-600 transition-colors text-gray-600"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Comment</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRepost?.(id)}
            className="flex items-center space-x-2 hover:bg-yellow-50 hover:text-yellow-600 transition-colors text-gray-600"
          >
            <Repeat2 className="w-5 h-5" />
            <span>Repost</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onShare?.(id)}
            className="flex items-center space-x-2 hover:bg-purple-50 hover:text-purple-600 transition-colors text-gray-600"
          >
            <Send className="w-5 h-5" />
            <span>Send</span>
          </Button>
        </div>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="border-t border-gray-100">
          <CommentSection postId={id} />
        </div>
      )}

      {/* Reactions Detail Modal */}
      {showReactions && (
        <div className="border-t border-gray-100 px-4 py-3 lg:px-6">
          <div className="flex items-center space-x-4">
            <button className="flex items-center space-x-2 text-sm text-gray-600 hover:text-blue-600">
              <ThumbsUp className="w-4 h-4 text-blue-600" />
              <span>Like ({Math.floor(stats.reactions * 0.6)})</span>
            </button>
            <button className="flex items-center space-x-2 text-sm text-gray-600 hover:text-red-600">
              <Heart className="w-4 h-4 text-red-500" />
              <span>Love ({Math.floor(stats.reactions * 0.3)})</span>
            </button>
            <button className="flex items-center space-x-2 text-sm text-gray-600 hover:text-yellow-600">
              <Smile className="w-4 h-4 text-yellow-500" />
              <span>Celebrate ({Math.floor(stats.reactions * 0.1)})</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default VideoPostCard
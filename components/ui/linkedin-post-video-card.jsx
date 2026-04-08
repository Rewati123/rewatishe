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
  Users,
  Eye
} from "lucide-react"
import { formatTimeAgo, formatReactionCount } from "@/lib/utils/community/feed-utils"

const LinkedInPostVideoCard = ({ 
  post = {},
  onLike,
  onComment,
  onRepost,
  onShare,
  className = ""
}) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [showControls, setShowControls] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [showReactions, setShowReactions] = useState(false)
  const videoRef = useRef(null)
  const controlsTimeoutRef = useRef(null)

  // Extract post data with defaults
  const {
    id = '',
    author = { name: 'Unknown User', avatar: '', title: '', headline: '', isVerified: false },
    content = '',
    videoUrl = '',
    videoThumbnail = '',
    createdAt = new Date(),
    stats = { reactions: 0, comments: 0, shares: 0, views: 0 },
    userReaction = null,
    isFollowing = false
  } = post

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
  const handleReaction = (type) => {
    onLike?.(id, type)
  }

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current)
      }
    }
  }, [])

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200 mb-4 w-full max-w-2xl mx-auto ${className}`}>
      {/* Post Header */}
      <div className="p-4 pb-3">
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

              {author.headline && (
                <p className="text-sm text-gray-600 line-clamp-2 mt-0.5">
                  {author.headline}
                </p>
              )}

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
            {!isFollowing && (
              <Button variant="outline" size="sm" className="text-blue-600 border-blue-600 hover:bg-blue-50">
                + Follow
              </Button>
            )}
            <Button variant="ghost" size="sm">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Post Content */}
      {content && (
        <div className="px-4 pb-3">
          <p className="text-gray-900 whitespace-pre-wrap">
            {content}
          </p>
        </div>
      )}

      {/* Video Player */}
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
        >
          <source src={videoUrl} type="video/mp4" />
          Your browser does not support the video tag.
        </video>

        {/* Play button overlay */}
        {!isPlaying && (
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
        {(isPlaying || showControls) && (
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

        {/* View count overlay */}
        {stats.views > 0 && (
          <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full text-white text-xs font-medium flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {formatReactionCount(stats.views)} views
          </div>
        )}
      </div>

      {/* Reaction Summary */}
      {(stats.reactions > 0 || stats.comments > 0 || stats.shares > 0) && (
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center justify-between text-sm text-gray-600">
            {stats.reactions > 0 && (
              <button
                onClick={() => setShowReactions(!showReactions)}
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
                  onClick={() => setShowComments(!showComments)}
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
      <div className="px-4 py-3">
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
            onClick={() => onComment?.(id)}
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
        <div className="border-t border-gray-100 px-4 py-3">
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <Avatar className="w-8 h-8">
                <AvatarImage src="/placeholder.svg" />
                <AvatarFallback className="bg-gray-100 text-gray-600 text-xs">U</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="bg-gray-100 rounded-lg px-3 py-2">
                  <p className="text-sm text-gray-900">Great content! Thanks for sharing.</p>
                </div>
                <div className="flex items-center space-x-4 mt-1">
                  <button className="text-xs text-gray-500 hover:text-gray-700">Like</button>
                  <button className="text-xs text-gray-500 hover:text-gray-700">Reply</button>
                  <span className="text-xs text-gray-500">2h</span>
                </div>
              </div>
            </div>
          </div>

          {/* Add comment input */}
          <div className="flex items-center space-x-3 mt-4">
            <Avatar className="w-8 h-8">
              <AvatarImage src="/placeholder.svg" />
              <AvatarFallback className="bg-gray-100 text-gray-600 text-xs">Y</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <input
                type="text"
                placeholder="Add a comment..."
                className="w-full px-3 py-2 border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      )}

      {/* Reactions Modal */}
      {showReactions && (
        <div className="border-t border-gray-100 px-4 py-3">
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

export default LinkedInPostVideoCard
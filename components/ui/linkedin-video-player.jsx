"use client"

import { useState, useEffect, useRef } from "react"
import { Volume2, VolumeX, Maximize2, ExternalLink, Play } from "lucide-react"
import { Button } from "@/components/ui/button"

const LinkedInVideoPlayer = ({ 
  url, 
  type = 'local',
  title,
  description,
  thumbnail,
  autoplay = true,
  muted = true,
  onPlay,
  onPause,
  className = ""
}) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(muted)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const containerRef = useRef(null)
  const videoRef = useRef(null)
  const observerRef = useRef(null)

  // Intersection Observer for autoplay + mute on scroll visibility
  useEffect(() => {
    if (type === 'local' && videoRef.current) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && autoplay) {
            videoRef.current?.play().catch(() => {
              setIsPlaying(false)
            })
            setIsPlaying(true)
            setIsMuted(true)
            onPlay?.()
          } else {
            videoRef.current?.pause()
            setIsPlaying(false)
            onPause?.()
          }
        },
        { threshold: 0.5 }
      )
      
      observer.observe(videoRef.current)
      observerRef.current = observer
      
      return () => observer.disconnect()
    }
  }, [autoplay, type, onPlay, onPause])

  // Extract YouTube video ID
  const extractYouTubeId = (url) => {
    if (!url) return null
    const patterns = [
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([^&]*)/,
      /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([^?]*)/,
      /(?:https?:\/\/)?(?:www\.)?youtu\.be\/([^?]*)/,
      /youtube\.com\/shorts\/([^#&?]*)/
    ]
    
    for (let pattern of patterns) {
      const match = url.match(pattern)
      if (match?.[1]) return match[1]
    }
    return null
  }

  // Extract Vimeo video ID
  const extractVimeoId = (url) => {
    if (!url) return null
    const regExp = /^.*(vimeo\.com\/)((channels\/[A-z]+\/)|(groups\/[A-z]+\/videos\/))?([A-z0-9_-]+)/
    const match = url.match(regExp)
    return match?.[5] || null
  }

  // Detect video type
  const detectVideoType = (url) => {
    if (!url) return 'unknown'
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube'
    if (url.includes('vimeo.com')) return 'vimeo'
    return 'local'
  }

  // Get video thumbnail
  const getYouTubeThumbnail = (url) => {
    const videoId = extractYouTubeId(url)
    if (videoId) {
      return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
    }
    return null
  }

  const videoType = detectVideoType(url)
  const youtubeId = extractYouTubeId(url)
  const vimeoId = extractVimeoId(url)
  const displayThumbnail = thumbnail || getYouTubeThumbnail(url) || '/placeholder-video.svg'

  // Handle fullscreen
  const handleFullscreen = () => {
    if (videoRef.current && videoRef.current.requestFullscreen) {
      videoRef.current.requestFullscreen()
    } else if (videoRef.current && videoRef.current.webkitRequestFullscreen) {
      videoRef.current.webkitRequestFullscreen()
    }
  }

  // Handle mute toggle
  const handleMuteToggle = () => {
    setIsMuted(!isMuted)
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
    }
  }

  // Handle external link
  const handleExternalLink = () => {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <div 
      ref={containerRef}
      className={`relative w-full bg-black rounded-lg overflow-hidden group ${className}`}
      style={{ paddingBottom: '56.25%' }}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        {videoType === 'youtube' && youtubeId ? (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=0&rel=0`}
            className="absolute inset-0 w-full h-full"
            frameBorder="0"
            allowFullScreen
            title="YouTube video player"
            onLoad={() => setIsLoading(false)}
          />
        ) : videoType === 'vimeo' && vimeoId ? (
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}?h=&autoplay=0`}
            className="absolute inset-0 w-full h-full"
            frameBorder="0"
            allowFullScreen
            title="Vimeo video player"
            onLoad={() => setIsLoading(false)}
          />
        ) : (
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover"
            poster={displayThumbnail}
            muted={isMuted}
            controls={false}
            playsInline
            onLoadedData={() => setIsLoading(false)}
            onError={() => {
              setHasError(true)
              setIsLoading(false)
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          >
            <source src={url} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        )}

        {/* Error state */}
        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white">
            <div className="text-center">
              <p className="text-sm mb-2">Unable to load video</p>
              {url && (
                <Button
                  onClick={handleExternalLink}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                >
                  Open in new tab
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Play button overlay - only for local videos when not playing */}
        {videoType === 'local' && !isPlaying && !isLoading && !hasError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/50 transition-colors">
            <button
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.play()
                  setIsPlaying(true)
                  setIsMuted(true)
                  onPlay?.()
                }
              }}
              className="flex items-center justify-center w-16 h-16 rounded-full bg-white/90 hover:bg-white transition-all hover:scale-110"
              aria-label="Play video"
            >
              <Play className="w-8 h-8 text-black fill-black ml-1" />
            </button>
          </div>
        )}

        {/* Video info overlay - appears at bottom on hover */}
        {(title || description) && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/60 to-transparent p-3 sm:p-4 opacity-0 group-hover:opacity-100 transition-opacity">
            {title && (
              <p className="text-white font-semibold text-sm sm:text-base line-clamp-2">
                {title}
              </p>
            )}
            {description && (
              <p className="text-gray-200 text-xs sm:text-sm line-clamp-1 mt-1">
                {description}
              </p>
            )}
          </div>
        )}

        {/* Platform badge */}
        {!isLoading && !hasError && (
          <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-sm px-2 sm:px-3 py-1 rounded-full text-white text-xs font-medium">
            {videoType === 'youtube' ? 'YouTube' : videoType === 'vimeo' ? 'Vimeo' : 'Video'}
          </div>
        )}

        {/* Video controls - appear on hover for local videos */}
        {videoType === 'local' && (
          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            {/* Mute button */}
            <Button
              onClick={handleMuteToggle}
              size="icon"
              variant="ghost"
              className="h-8 w-8 sm:h-10 sm:w-10 bg-black/70 hover:bg-black/90 text-white rounded-full"
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </Button>

            {/* Fullscreen button */}
            <Button
              onClick={handleFullscreen}
              size="icon"
              variant="ghost"
              className="h-8 w-8 sm:h-10 sm:w-10 bg-black/70 hover:bg-black/90 text-white rounded-full"
              aria-label="Fullscreen"
            >
              <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>

            {/* External link button */}
            {url && (
              <Button
                onClick={handleExternalLink}
                size="icon"
                variant="ghost"
                className="h-8 w-8 sm:h-10 sm:w-10 bg-black/70 hover:bg-black/90 text-white rounded-full"
                aria-label="Open in new tab"
              >
                <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default LinkedInVideoPlayer

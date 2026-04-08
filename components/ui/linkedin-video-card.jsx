"use client"

import { useState, useEffect, useRef } from "react"
import { Volume2, VolumeX, Maximize2, ExternalLink, Play, Pause } from "lucide-react"
import { Button } from "@/components/ui/button"

const LinkedInVideoCard = ({ 
  url, 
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
  const [showControls, setShowControls] = useState(false)
  const containerRef = useRef(null)
  const videoRef = useRef(null)
  const controlsTimeoutRef = useRef(null)

  // Detect video type
  const detectVideoType = (url) => {
    if (!url) return 'unknown'
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube'
    if (url.includes('vimeo.com')) return 'vimeo'
    return 'local'
  }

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

  // Get YouTube thumbnail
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
  const handleMuteToggle = (e) => {
    e.stopPropagation()
    setIsMuted(!isMuted)
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
    }
  }

  // Handle play/pause
  const handlePlayPause = (e) => {
    e.stopPropagation()
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
        setIsPlaying(false)
      } else {
        videoRef.current.play()
        setIsPlaying(true)
        setIsMuted(true)
      }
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

  // Handle external link
  const handleExternalLink = (e) => {
    e.stopPropagation()
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current)
      }
    }
  }, [])

  return (
    <div 
      ref={containerRef}
      className={`relative w-full bg-black rounded-none sm:rounded-lg overflow-hidden group ${className}`}
      style={{ paddingBottom: '56.25%' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setShowControls(false)}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        {videoType === 'youtube' && youtubeId ? (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
            className="absolute inset-0 w-full h-full"
            frameBorder="0"
            allowFullScreen
            allow="autoplay; encrypted-media"
            title="YouTube video player"
            onLoad={() => setIsLoading(false)}
          />
        ) : videoType === 'vimeo' && vimeoId ? (
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}?autoplay=1`}
            className="absolute inset-0 w-full h-full"
            frameBorder="0"
            allowFullScreen
            allow="autoplay"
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

        {/* Loading state */}
        {isLoading && !hasError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <div className="animate-spin">
              <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full" />
            </div>
          </div>
        )}

        {/* Error state */}
        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white">
            <div className="text-center">
              <p className="text-sm mb-3">Unable to load video</p>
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
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
            <button
              onClick={handlePlayPause}
              className="flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/95 hover:bg-white transition-all hover:scale-110 shadow-2xl"
              aria-label="Play video"
            >
              <Play className="w-10 h-10 sm:w-12 sm:h-12 text-black fill-black ml-1" />
            </button>
          </div>
        )}

        {/* Video info overlay - appears at bottom on hover */}
        {(title || description) && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/60 to-transparent p-4 sm:p-6 opacity-0 group-hover:opacity-100 transition-opacity">
            {title && (
              <p className="text-white font-semibold text-base sm:text-lg line-clamp-2">
                {title}
              </p>
            )}
            {description && (
              <p className="text-gray-200 text-xs sm:text-sm line-clamp-2 mt-2">
                {description}
              </p>
            )}
          </div>
        )}

        {/* Platform badge */}
        {!isLoading && !hasError && (
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full text-white text-xs font-medium">
            {videoType === 'youtube' ? '▶ YouTube' : videoType === 'vimeo' ? '▶ Vimeo' : '▶ Video'}
          </div>
        )}

        {/* Video controls - appear on hover for local videos */}
        {videoType === 'local' && (isPlaying || showControls) && (
          <div className={`absolute bottom-4 right-4 sm:bottom-6 sm:right-6 flex gap-2 transition-opacity ${showControls || !isPlaying ? 'opacity-100' : 'opacity-0'}`}>
            {/* Play/Pause button */}
            <Button
              onClick={handlePlayPause}
              size="icon"
              variant="ghost"
              className="h-10 w-10 sm:h-12 sm:w-12 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-sm"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 sm:w-6 sm:h-6 fill-white" />
              ) : (
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-white ml-0.5" />
              )}
            </Button>

            {/* Mute button */}
            <Button
              onClick={handleMuteToggle}
              size="icon"
              variant="ghost"
              className="h-10 w-10 sm:h-12 sm:w-12 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-sm"
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                <VolumeX className="w-5 h-5 sm:w-6 sm:h-6" />
              ) : (
                <Volume2 className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </Button>

            {/* Fullscreen button */}
            <Button
              onClick={handleFullscreen}
              size="icon"
              variant="ghost"
              className="h-10 w-10 sm:h-12 sm:w-12 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-sm"
              aria-label="Fullscreen"
            >
              <Maximize2 className="w-5 h-5 sm:w-6 sm:h-6" />
            </Button>

            {/* External link button */}
            {url && (
              <Button
                onClick={handleExternalLink}
                size="icon"
                variant="ghost"
                className="h-10 w-10 sm:h-12 sm:w-12 bg-white/20 hover:bg-white/40 text-white rounded-full backdrop-blur-sm"
                aria-label="Open in new tab"
              >
                <ExternalLink className="w-5 h-5 sm:w-6 sm:h-6" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default LinkedInVideoCard

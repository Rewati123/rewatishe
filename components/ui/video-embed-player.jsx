"use client"

import { useState } from 'react'
import { Play, ExternalLink, X } from 'lucide-react'

/**
 * LinkedIn-style Video Embed Player
 * Displays video preview with play button, then shows iframe on click
 */
export default function VideoEmbedPlayer({ preview, className = '' }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [showFullscreen, setShowFullscreen] = useState(false)

  if (!preview || preview.type !== 'video') return null

  const hasEmbed = preview.embedUrl && preview.embedType

  // Handle play button click
  const handlePlay = () => {
    if (hasEmbed) {
      setIsPlaying(true)
    } else {
      // Open in new tab if no embed available
      window.open(preview.url, '_blank', 'noopener,noreferrer')
    }
  }

  // Handle fullscreen
  const handleFullscreen = () => {
    setShowFullscreen(true)
  }

  const closeFullscreen = () => {
    setShowFullscreen(false)
    setIsPlaying(false)
  }

  return (
    <>
      {/* Main embed container */}
      <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
        {!isPlaying ? (
          // Preview state with thumbnail and play button
          <div 
            className="relative group cursor-pointer"
            onClick={handlePlay}
          >
            {/* Thumbnail */}
            {preview.image ? (
              <img
                src={preview.image}
                alt={preview.title}
                className="w-full aspect-video object-cover"
                onError={(e) => {
                  // Try different YouTube thumbnail qualities if available
                  if (preview.url && preview.url.includes('youtube.com')) {
                    const videoId = preview.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^#&?]*)/)?.[1];
                    if (videoId && !e.currentTarget.src.includes('hqdefault')) {
                      e.currentTarget.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                      return;
                    }
                  }
                  // Final fallback to placeholder
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling.style.display = 'flex';
                }}
              />
            ) : null}
            
            {/* Fallback thumbnail */}
            <div className={`w-full aspect-video bg-gray-800 items-center justify-center text-center text-white ${preview.image ? 'hidden' : 'flex'}`}>
              <div>
                <Play className="w-16 h-16 mx-auto mb-2 opacity-80" />
                <p className="text-sm font-medium">{preview.title || 'Video'}</p>
                <p className="text-xs opacity-70 mt-1">Click to play</p>
              </div>
            </div>

            {/* Play button overlay */}
            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-white/90 group-hover:bg-white group-hover:scale-110 transition-all flex items-center justify-center shadow-lg">
                <Play className="w-8 h-8 text-gray-900 ml-1" fill="currentColor" />
              </div>
            </div>

            {/* Video info overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
              <h3 className="text-white font-medium text-sm line-clamp-2">
                {preview.title}
              </h3>
              {preview.description && (
                <p className="text-white/80 text-xs mt-1 line-clamp-1">
                  {preview.description}
                </p>
              )}
            </div>

            {/* Platform badge */}
            <div className="absolute top-3 right-3 bg-black/70 text-white text-xs px-2 py-1 rounded">
              {preview.domain}
            </div>
          </div>
        ) : (
          // Playing state with iframe
          <div className="relative aspect-video bg-black">
            <iframe
              src={preview.embedUrl}
              title={preview.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
              onLoad={() => console.log('Video iframe loaded successfully')}
              onError={() => console.error('Video iframe failed to load')}
            />
            
            {/* Close button */}
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsPlaying(false)
              }}
              className="absolute top-2 right-2 w-8 h-8 bg-black/70 hover:bg-black text-white rounded-full flex items-center justify-center transition-colors z-10"
              aria-label="Close video"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Fullscreen button */}
            <button
              onClick={handleFullscreen}
              className="absolute bottom-2 right-2 bg-black/70 hover:bg-black text-white text-xs px-3 py-1 rounded transition-colors z-10"
            >
              Fullscreen
            </button>
          </div>
        )}

        {/* Footer with link */}
        <div className="bg-gray-50 px-4 py-2 flex items-center justify-between border-t">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <span className="font-medium">{preview.embedType || 'Video'}</span>
            {preview.domain && (
              <>
                <span>•</span>
                <span>{preview.domain}</span>
              </>
            )}
          </div>
          <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-700"
            onClick={(e) => e.stopPropagation()}
          >
            <span>Open</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Fullscreen modal */}
      {showFullscreen && (
        <div 
          className="fixed inset-0 bg-black z-50 flex items-center justify-center"
          onClick={closeFullscreen}
        >
          <button
            onClick={closeFullscreen}
            className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors"
            aria-label="Close fullscreen"
          >
            <X className="w-6 h-6" />
          </button>

          <div 
            className="w-full max-w-6xl aspect-video mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={preview.embedUrl}
              title={preview.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        </div>
      )}
    </>
  )
}

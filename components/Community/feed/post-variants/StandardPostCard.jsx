"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import VideoEmbedPlayer from "@/components/ui/video-embed-player"
import { Clock, Globe, Users } from "lucide-react"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import SafeContentRenderer from "../SafeContentRenderer"

/**
 * StandardPostCard Component
 * Default post card layout for regular text/media posts
 */
export default function StandardPostCard({ 
  post, 
  author, 
  isExpanded,
  shouldTruncate,
  displayContent,
  onExpandToggle,
  onProfileClick,
  onArticleClick,
  getVisibilityIcon,
  children // For action buttons, comments, etc.
}) {
  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4">
      <CardContent className="p-0">
        {/* Header */}
        <div className="p-4 pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <div 
                className="cursor-pointer"
                onClick={onProfileClick}
              >
                <Avatar className="w-12 h-12 ring-2 ring-gray-100">
                  <AvatarImage src={author.avatar || "/placeholder.svg"} alt={author.name} />
                  <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
                    {(author.name || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h3
                    className="font-semibold text-gray-900 hover:text-blue-600 cursor-pointer hover:underline text-sm"
                    onClick={onProfileClick}
                  >
                    {author.name || "Anonymous User"}
                  </h3>

                  {author.isVerified && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5">
                      ✓
                    </Badge>
                  )}

                  {/* Follow button for other users */}
                  {typeof children?.isCurrentUserPost === 'boolean' && !children.isCurrentUserPost && typeof children?.followUI !== 'undefined' && (
                    <div className="ml-1">
                      {children.followUI}
                    </div>
                  )}
                </div>

                <p 
                  className="text-xs text-gray-600 mt-0.5 line-clamp-1 cursor-pointer"
                  onClick={onProfileClick}
                >
                  {author.headline || "Professional"}
                </p>

                <div className="flex items-center space-x-2 mt-1">
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>{formatTimeAgo(post.created_at)}</span>
                  </div>
                  <span className="text-gray-300">•</span>
                  <div className="flex items-center space-x-1 text-xs text-gray-500">
                    {getVisibilityIcon()}
                  </div>
                </div>
              </div>
            </div>

            {/* Post actions menu placeholder */}
            <div className="flex items-center space-x-2">
              {children?.header}
            </div>
          </div>
        </div>

        {/* Content */}
        {displayContent && (
          <div className="px-4 pb-3">
            <div 
              className={`cursor-pointer ${shouldTruncate && !isExpanded ? "line-clamp-3" : ""}`}
              onClick={onArticleClick}
            >
              <SafeContentRenderer
                content={displayContent}
                className="text-gray-900 whitespace-pre-wrap leading-relaxed text-sm hover:text-gray-700 transition-colors"
              />
            </div>
            {shouldTruncate && (
              <div className="flex gap-2 mt-1">
                <button 
                  onClick={onExpandToggle} 
                  className="text-blue-600 hover:text-blue-700 font-medium text-sm hover:underline"
                >
                  {isExpanded ? "See less" : "See more"}
                </button>
                <span className="text-gray-400">•</span>
                <button
                  onClick={onArticleClick}
                  className="text-blue-600 hover:text-blue-700 font-medium text-sm hover:underline"
                >
                  View full article
                </button>
              </div>
            )}
          </div>
        )}

        {/* Media Content */}
        {(post.image_urls || post.video_urls || post.link_preview_data) && (
          <div className="px-4 pb-3">
            {/* Image Gallery */}
            {post.image_urls && post.image_urls.length > 0 && (
              <div className="rounded-lg overflow-hidden border">
                {post.image_urls.length === 1 ? (
                  <img
                    src={post.image_urls[0]}
                    alt="Post content"
                    className="w-full h-auto max-h-96 object-cover"
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-1">
                    {post.image_urls.slice(0, 4).map((url, index) => (
                      <div key={index} className="relative">
                        <img
                          src={url}
                          alt={`Post content ${index + 1}`}
                          className="w-full h-48 object-cover"
                        />
                        {index === 3 && post.image_urls.length > 4 && (
                          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                            <span className="text-white font-semibold">
                              +{post.image_urls.length - 4} more
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Video Content */}
            {post.video_urls && post.video_urls.length > 0 && (
              <div className="rounded-lg overflow-hidden border">
                <video
                  src={post.video_urls[0]}
                  controls
                  className="w-full h-auto max-h-96"
                  poster={post.image_urls?.[0]}
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            )}

            {/* Link Preview */}
            {post.link_preview_data && (
              <>
                {/* Video Embed Player for video URLs */}
                {post.link_preview_data.type === 'video' && post.link_preview_data.embedUrl ? (
                  <VideoEmbedPlayer preview={post.link_preview_data} />
                ) : (
                  /* Regular link preview for non-video URLs */
                  <div className="border border-gray-200 rounded-lg overflow-hidden hover:border-gray-300 transition-colors">
                    <a
                      href={post.link_preview_data.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      {post.link_preview_data.image && (
                        <div className="w-full h-64 bg-gray-100 overflow-hidden">
                          <img
                            src={post.link_preview_data.image}
                            alt={post.link_preview_data.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-3">
                        <p className="text-xs text-gray-500 uppercase">
                          {post.link_preview_data.domain}
                        </p>
                        <h4 className="font-medium text-gray-900 mt-1 line-clamp-2">
                          {post.link_preview_data.title}
                        </h4>
                        {post.link_preview_data.description && (
                          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                            {post.link_preview_data.description}
                          </p>
                        )}
                      </div>
                    </a>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Actions, Comments, etc. */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}

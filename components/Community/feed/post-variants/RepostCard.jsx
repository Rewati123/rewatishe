"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Clock, Repeat2 } from "lucide-react"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import StandardPostCard from "./StandardPostCard"

/**
 * RepostCard Component
 * Specialized post card layout for repost/shared posts
 */
export default function RepostCard({ 
  post, 
  author, 
  isExpanded,
  shouldTruncate,
  displayContent,
  onExpandToggle,
  onProfileClick,
  getVisibilityIcon,
  children // For action buttons, comments, etc.
}) {
  const originalPost = post.original_post_id ? {
    // This would be populated from the original post data
    // For now, we'll use placeholder data
    ...post,
    content: post.original_content || post.content,
    author: post.original_author || author
  } : null

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4">
      <CardContent className="p-0">
        {/* Repost Header */}
        <div className="p-4 pb-2 border-b border-gray-100">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Repeat2 className="w-4 h-4" />
            <span>
              <span className="font-medium text-gray-900">{author.name}</span> reposted this
            </span>
          </div>
          
          {/* Repost Comment */}
          {post.repost_comment && (
            <div className="mt-2 text-sm text-gray-700">
              {post.repost_comment}
            </div>
          )}
        </div>

        {/* Original Post Content */}
        <div className="p-4">
          {originalPost ? (
            <StandardPostCard
              post={originalPost}
              author={originalPost.author}
              isExpanded={isExpanded}
              shouldTruncate={shouldTruncate}
              displayContent={originalPost.content}
              onExpandToggle={onExpandToggle}
              onProfileClick={onProfileClick}
              getVisibilityIcon={getVisibilityIcon}
              children={children}
            />
          ) : (
            <div className="text-gray-500 text-sm">
              Original post is no longer available
            </div>
          )}
        </div>

        {/* Actions for the repost itself */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}

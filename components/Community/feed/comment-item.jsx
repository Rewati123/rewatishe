"use client"

import { useState, useRef, useEffect } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import MentionInput from "@/components/ui/mention-input"
import LoadingSpinner from "@/components/ui/loading-spinner"
import useFeedStore from "@/stores/community/feed-store"
import useAuthStore from "@/stores/authStore"
import CommentActionsMenu from "./comment-actions-menu"
import EditCommentDialog from "./edit-comment-dialog"
import { formatTimeAgo, validateCommentContent } from "@/lib/utils/community/feed-utils"
import RichTextDisplay from "@/components/ui/rich-text-display"
import CommentAISuggestions from "./comment-ai-suggestions"

/**
 * CommentItem Component
 * Individual comment with like and reply functionality
 */
export default function CommentItem({ comment, postId, isReply = false }) {
  const { profile } = useAuthStore()
  const {
    toggleCommentLike,
    setReplyingTo,
    replyingTo,
    updateCommentInput,
    addComment,
    clearReplyingTo,
    commentInput,
  } = useFeedStore()
  
  const [showReplies, setShowReplies] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showAISuggestions, setShowAISuggestions] = useState(false)
  const [editComment, setEditComment] = useState(null)

  const inputValue = commentInput[postId] || ""
  const isReplyEditorOpen = replyingTo?.id === comment.id

  const isOwner = comment.user_id === profile?.id || comment.isOwner

  const handleLike = (e) => {
    e?.stopPropagation() // ADD THIS
    toggleCommentLike(postId, comment.id)
  }

  const handleReply = (e) => {
    e?.stopPropagation() // ADD THIS
    setReplyingTo(comment)
  }

  const handleToggleReplies = (e) => {
    e?.stopPropagation() // ADD THIS
    setShowReplies(!showReplies)
  }

  const handleInlineSubmit = async (e) => {
    e.preventDefault()
    e.stopPropagation() // ADD THIS
    const validation = validateCommentContent(inputValue)
    if (!validation.isValid) {
      alert(validation.error)
      return
    }
    setIsSubmitting(true)
    await addComment(postId, inputValue, comment.id)
    setIsSubmitting(false)
    setShowReplies(true)
  }

  const handleReplyInputChange = (value) => {
    updateCommentInput(postId, value)
    const hasContent = value.trim().length > 2
    const isReasonableLength = value.length <= 100
    const parentHasContent = comment?.content && comment.content.trim().length > 0
    setShowAISuggestions(hasContent && isReasonableLength && parentHasContent)
  }

  if (comment.is_deleted && !comment.content) {
    return null
  }

  return (
    <>
      <div 
        className={`${isReply ? "ml-8" : ""}`}
        onClick={(e) => e.stopPropagation()} // ADD THIS - prevents click bubbling to parent
      >
        <div className="flex space-x-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src={comment.author.avatar || "/placeholder.svg"} alt={comment.author.name} />
            <AvatarFallback>{comment.author.name?.charAt(0) || "U"}</AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            {/* Comment Content */}
            <div 
              className="bg-gray-50 rounded-lg px-3 py-2"
              onClick={(e) => e.stopPropagation()} // ADD THIS
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium text-sm text-gray-900">{comment.author.name}</h4>
                  {comment.is_edited && !comment.is_deleted && (
                    <span className="text-xs text-gray-400">(edited)</span>
                  )}
                  {comment.is_deleted && (
                    <span className="text-xs text-red-400">(deleted)</span>
                  )}
                </div>
                
                {/* Three-dot menu */}
                {isOwner && !comment.is_deleted && (
                  <div onClick={(e) => e.stopPropagation()}> {/* ADD THIS wrapper */}
                    <CommentActionsMenu 
                      comment={comment} 
                      postId={postId}
                      onEdit={() => setEditComment(comment)}
                    />
                  </div>
                )}
              </div>

              {comment.author.headline && !comment.is_deleted && (
                <p className="text-xs text-gray-600 mb-2">{comment.author.headline}</p>
              )}

              {comment.is_deleted ? (
                <p className="text-sm text-gray-400 italic">This comment has been deleted</p>
              ) : (
                <RichTextDisplay 
                  content={comment.content}
                  className="text-sm text-gray-900"
                />
              )}
            </div>

            {/* Comment Actions */}
            {!comment.is_deleted && (
              <div 
                className="flex items-center space-x-4 mt-2 text-xs text-gray-500"
                onClick={(e) => e.stopPropagation()} // ADD THIS
              >
                <span>{formatTimeAgo(comment.createdAt)}</span>

                <button
                  onClick={handleLike}
                  className={`hover:text-gray-700 transition-colors ${
                    comment.userLiked ? "text-blue-600 font-medium" : ""
                  }`}
                >
                  {comment.userLiked ? "Liked" : "Like"}
                  {comment.stats?.likes > 0 && ` (${comment.stats.likes})`}
                </button>

                {!isReply && (
                  <button onClick={handleReply} className="hover:text-gray-700 transition-colors">
                    Reply
                  </button>
                )}

                {comment.stats?.replies > 0 && !isReply && (
                  <button onClick={handleToggleReplies} className="hover:text-gray-700 transition-colors font-medium">
                    {showReplies ? "Hide" : "Show"} {comment.stats.replies}{" "}
                    {comment.stats.replies === 1 ? "reply" : "replies"}
                  </button>
                )}
              </div>
            )}

            {/* Inline Reply Editor */}
            {isReplyEditorOpen && !isReply && !comment.is_deleted && (
              <div 
                className="mt-3 ml-10"
                onClick={(e) => e.stopPropagation()} // ADD THIS
              >
                <form onSubmit={handleInlineSubmit} className="flex items-start gap-2">
                  <Avatar className="w-7 h-7 mt-1">
                    <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} alt={profile?.full_name} />
                    <AvatarFallback>{profile?.full_name?.charAt(0) || "U"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="relative">
                      <MentionInput
                        value={inputValue}
                        onChange={handleReplyInputChange}
                        placeholder={`Reply to ${comment.author.name}...`}
                        className="min-h-[44px]"
                        onMentionSelect={(user) => console.log('Mentioned:', user)}
                        onHashtagSelect={(hashtag) => console.log('Hashtag:', hashtag)}
                      />
                    </div>

                    <CommentAISuggestions
                      parentCommentContent={comment.content}
                      commentText={inputValue}
                      show={showAISuggestions}
                      isReply={true}
                      onSuggestionSelect={(suggestion) => {
                        updateCommentInput(postId, suggestion)
                        setShowAISuggestions(false)
                      }}
                      commentAuthor={comment.author}
                    />

                    <div className="flex items-center justify-end gap-2 mt-2">
                      <Button type="button" variant="outline" size="sm" onClick={clearReplyingTo}>
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" disabled={isSubmitting || inputValue.trim().length === 0}>
                        {isSubmitting ? <LoadingSpinner size="sm" /> : "Post"}
                      </Button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* Replies */}
            {showReplies && comment.replies && comment.replies.length > 0 && (
              <div 
                className="mt-3 space-y-3"
                onClick={(e) => e.stopPropagation()} // ADD THIS
              >
                {comment.replies.map((reply) => (
                  <CommentItem key={reply.id} comment={reply} postId={postId} isReply={true} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Comment Dialog */}
      {editComment && (
        <EditCommentDialog
          comment={editComment}
          postId={postId}
          isOpen={!!editComment}
          onClose={() => setEditComment(null)}
        />
      )}
    </>
  )
}
"use client"

import { useState, useEffect, useRef } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import MentionInput from "@/components/ui/mention-input"
import useFeedStore from "@/stores/community/feed-store"
import useAuthStore from "@/stores/authStore"

import { validateCommentContent } from "@/lib/utils/community/feed-utils"
import CommentItem from "./comment-item"
import LoadingSpinner from "@/components/ui/loading-spinner"
import CelebrationEffects from "@/components/ui/celebration-effects"
import { detectCelebrationKind } from "@/lib/utils/community/celebration-utils"
import CommentAISuggestions from "./comment-ai-suggestions"


/**
 * CommentSection Component
 * Displays comments and handles new comment creation
 */
export default function CommentSection({ postId, post }) {
  const { profile } = useAuthStore()
  const {
    comments,
    commentsLoading,
    commentsError,
    commentInput,
    replyingTo,
    addComment,
    updateCommentInput,
    clearReplyingTo,
    loadComments,
  } = useFeedStore()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [celebration, setCelebration] = useState({ kind: null, triggerKey: null, lastAt: 0 })
  const [showAISuggestions, setShowAISuggestions] = useState(false)

  const postComments = comments[postId] || []
  const isLoading = commentsLoading[postId]
  const error = commentsError[postId]
  const inputValue = commentInput[postId] || ""

  // Load comments when component mounts
  useEffect(() => {
    if (postId && !postComments.length && !isLoading) {
      loadComments(postId)
    }
  }, [postId, postComments.length, isLoading])



  const handleInputChange = (value) => {
    updateCommentInput(postId, value)

    // Trigger AI suggestions intelligently
    // Show suggestions when:
    // 1. User starts typing (more than 2 chars)
    // 2. Post has content
    // 3. User hasn't exceeded reasonable comment length
    const hasContent = value.trim().length > 2
    const isReasonableLength = value.length <= 100
    const postHasContent = post?.content && post.content.trim().length > 0

    setShowAISuggestions(hasContent && isReasonableLength && postHasContent)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const validation = validateCommentContent(inputValue)
    if (!validation.isValid) {
      alert(validation.error)
      return
    }

    setIsSubmitting(true)
    const contentBeforeSubmit = inputValue
    const result = await addComment(postId, contentBeforeSubmit, replyingTo?.id)
    if (result && result.success) {
      const kind = detectCelebrationKind(contentBeforeSubmit)
      if (kind) {
        const now = Date.now()
        setCelebration({ kind, triggerKey: now, lastAt: now })
      }
    }
    setIsSubmitting(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      handleSubmit(e)
    }
  }

  const canSubmit = inputValue.trim().length > 0 && !isSubmitting

  return (
    <div className="p-4 space-y-4">
      {/* Celebration overlay */}
      {celebration.triggerKey && celebration.kind && (
        <CelebrationEffects kind={celebration.kind} triggerKey={celebration.triggerKey} />
      )}

      {/* Top-level Comment Input and AI panel (hidden when replying inline) */}
      {!replyingTo && (
        <>
          <div className="flex space-x-3">
            <Avatar className="w-8 h-8">
              <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} alt={profile?.full_name} />
              <AvatarFallback>{profile?.full_name?.charAt(0) || "U"}</AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <form onSubmit={handleSubmit} className="space-y-2">
                <div className="relative">
                  <MentionInput
                    value={inputValue}
                    onChange={handleInputChange}
                    placeholder="Add a comment..."
                    className="min-h-[60px]"
                    onMentionSelect={(user) => console.log('Mentioned:', user)}
                    onHashtagSelect={(hashtag) => console.log('Hashtag:', hashtag)}
                  />
                </div>

                {/* AI Suggestions for comments */}
                <CommentAISuggestions
                  postContent={post?.content}
                  commentText={inputValue}
                  show={showAISuggestions}
                  onSuggestionSelect={(suggestion) => {
                    updateCommentInput(postId, suggestion)
                    setShowAISuggestions(false)
                  }}
                  postAuthor={post?.author}
                />

                {/* Basic comment starters */}
                {!inputValue && (
                  <div className="mb-2">
                    <div className="text-xs text-gray-600 mb-2">Quick starters:</div>
                    <div className="flex flex-wrap gap-2">
                      {['Thanks for sharing!', 'Great point!', 'Interesting perspective!'].map((starter, index) => (
                        <button
                          key={index}
                          onClick={() => updateCommentInput(postId, starter)}
                          className="text-xs bg-white border border-gray-200 hover:border-blue-300 hover:bg-blue-50 rounded-full px-3 py-1 transition-colors"
                        >
                          {starter}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">{inputValue.length}/1000 • Press Ctrl+Enter to post</div>

                  <div className="flex items-center space-x-2">
                    <Button type="submit" size="sm" disabled={!canSubmit} className="min-w-[60px]">
                      {isSubmitting ? <LoadingSpinner size="sm" /> : "Post"}
                    </Button>
                  </div>
                </div>


              </form>
            </div>
          </div>


        </>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {isLoading && postComments.length === 0 ? (
          <div className="flex justify-center py-4">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div className="text-center py-4 text-red-600">
            <p>Failed to load comments</p>
          </div>
        ) : postComments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <svg className="w-8 h-8 mx-auto mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <p>No comments yet</p>
            <p className="text-sm">Be the first to comment!</p>
          </div>
        ) : (
          postComments.map((comment) => <CommentItem key={comment.id} comment={comment} postId={postId} />)
        )}
      </div>
    </div>
  )
}
"use client"

import { useEffect } from 'react'
import { Separator } from '@/components/ui/separator'
import useFeedStore from '@/stores/community/feed-store'
import CommentSection from './comment-section'

/**
 * PostCommentsSection Component
 * Reusable comments section for all post types
 */
export default function PostCommentsSection({ post, showComments = false }) {
  const loadComments = useFeedStore((s) => s.loadComments)

  useEffect(() => {
    if (showComments && post?.id) {
      loadComments(post.id)
    }
  }, [showComments, post?.id, loadComments])

  if (!showComments) return null

  return (
    <>
      <Separator />
      <div className="p-4">
        <CommentSection postId={post.id} />
      </div>
    </>
  )
}

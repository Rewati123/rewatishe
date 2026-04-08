"use client"

import { useState } from "react"
import { Trash2, AlertCircle, Loader2, CheckCircle2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import useFeedStore from "@/stores/community/feed-store"
import { 
  showSuccessToast, 
  showErrorToast, 
  handleAsyncWithToast,
  postToastMessages 
} from "@/lib/toast-utils"

/**
 * DeletePostModal Component
 * LinkedIn-style post deletion with enhanced UX
 * 
 * Features:
 * - Clear warning about permanent deletion
 * - Shows post preview
 * - Confirmation required
 * - Loading state during deletion
 * - Success feedback
 * - Error handling with retry
 */
export default function DeletePostModal({ isOpen, onClose, post, onPostDeleted }) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteSuccess, setDeleteSuccess] = useState(false)
  const { deletePost } = useFeedStore()
  const { toast } = useToast()

  const handleDelete = async () => {
    setIsDeleting(true)

    try {
      await handleAsyncWithToast(
        async () => {
          const result = await deletePost(post.id)
          if (!result.success) {
            throw new Error(result.error || "Failed to delete post")
          }
          return result
        },
        postToastMessages.delete
      )

      setDeleteSuccess(true)

      // Wait a moment to show success state, then close and notify parent
      setTimeout(() => {
        if (onPostDeleted) {
          onPostDeleted()
        }
        onClose()
      }, 1000)
    } catch (error) {
      console.error("Delete post error:", error)
      setIsDeleting(false)
    }
  }

  // Get post preview text
  const getPostPreview = () => {
    const content = post?.content || ""
    if (content.length > 100) {
      return content.substring(0, 100) + "..."
    }
    return content || "This post"
  }

  // Get post stats
  const hasEngagement = () => {
    const stats = post?.stats || {}
    const reactions = stats.reactions || 0
    const comments = stats.comments || 0
    const shares = stats.shares || 0
    return reactions > 0 || comments > 0 || shares > 0
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Trash2 className="w-5 h-5 text-red-600" />
            <span>Delete post?</span>
          </DialogTitle>
          <DialogDescription className="text-base pt-2">
            This action cannot be undone. Your post will be permanently removed from your profile, the feed, and search results.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4">
          {/* Post Preview */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                {post?.author?.avatar_url ? (
                  <img
                    src={post.author.avatar_url}
                    alt={post?.author?.full_name || post?.author?.username || "User"}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                    <span className="text-gray-600 font-semibold text-sm">
                      {(post?.author?.name || "U").charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-gray-900">
                  {post?.author?.name || "You"}
                </div>
                <div className="text-sm text-gray-600 mt-1 line-clamp-3">
                  {getPostPreview()}
                </div>
                {post?.media && post.media.length > 0 && (
                  <div className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                    📎 {post.media.length} {post.media.length === 1 ? "attachment" : "attachments"}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Engagement Warning */}
          {hasEngagement() && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800">
                <p className="font-medium">This post has engagement</p>
                <p className="text-amber-700 mt-1">
                  {post?.stats?.reactions || 0} reactions, {post?.stats?.comments || 0} comments, and {post?.stats?.shares || 0} shares will also be removed.
                </p>
              </div>
            </div>
          )}

          {/* What will be deleted */}
          <div className="text-sm text-gray-600 space-y-1">
            <p className="font-medium text-gray-900">What will be deleted:</p>
            <ul className="list-disc list-inside space-y-1 pl-2">
              <li>Post content and media</li>
              <li>All reactions and comments</li>
              <li>Shares and reposts</li>
              <li>Post analytics and views</li>
            </ul>
          </div>

          {/* Alternative suggestion */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <span className="font-medium">Tip:</span> You can edit your post instead of deleting it if you want to make changes while keeping the engagement.
            </p>
          </div>
        </div>

        <DialogFooter className="flex-row gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isDeleting || deleteSuccess}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting || deleteSuccess}
            className="flex-1 bg-red-600 hover:bg-red-700"
          >
            {deleteSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Deleted
              </>
            ) : isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                Delete permanently
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

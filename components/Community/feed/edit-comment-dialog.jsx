"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabase"
import useAuthStore from "@/stores/authStore"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { validateCommentContent } from "@/lib/utils/community/feed-utils"

export default function EditCommentDialog({ comment, postId, isOpen, onClose, onSuccess }) {
  const { profile } = useAuthStore()
  const [content, setContent] = useState(comment.content)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    e.stopPropagation()

    const validation = validateCommentContent(content)
    if (!validation.isValid) {
      toast.error(validation.error)
      return
    }

    if (content === comment.content) {
      onClose()
      return
    }

    setIsSubmitting(true)
    try {
      // DIRECT UPDATE - No store
      const { error } = await supabase
        .from("comments")
        .update({
          content: content,
          is_edited: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", comment.id)
        .eq("user_id", profile?.id)

      if (error) throw error

      toast.success("Comment updated successfully")
      onClose()
      
      // Refresh the page to show updated comment
      if (onSuccess) {
        onSuccess()
      } else {
        window.location.reload()
      }
      
    } catch (error) {
      console.error("Error updating comment:", error)
      toast.error("Failed to update comment: " + error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent onClick={(e) => e.stopPropagation()} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Comment</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Edit your comment..."
            className="min-h-[100px]"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
          <div className="text-xs text-gray-500 mt-2">
            {content.length}/1000 characters
          </div>
          <DialogFooter className="mt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onClose()
              }}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting || !content.trim()}
              onClick={(e) => e.stopPropagation()}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
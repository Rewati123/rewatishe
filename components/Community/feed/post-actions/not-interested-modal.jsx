"use client"

import { useState } from "react"
import { EyeOff } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import {useRealtimePosts} from "@/hooks/useRealtimeData"
import { 
  showSuccessToast, 
  showErrorToast, 
  showWarningToast,
  handleAsyncWithToast,
  postToastMessages 
} from "@/lib/toast-utils"

/**
 * NotInterestedModal Component
 * Modal for handling "Not Interested" feedback with multiple options
 */
export default function NotInterestedModal({ isOpen, onClose, post }) {
  const [selectedReasons, setSelectedReasons] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)
const { data: posts, hidePost } = useRealtimePosts()
  const { toast } = useToast()

  const reasons = [
    {
      id: "not_interested_author",
      label: "I'm not interested in the author",
      description: "Don't show me posts from this person",
    },
    {
      id: "too_many_topic",
      label: "I've seen too many posts on this topic",
      description: "Show me fewer posts like this",
    },
    {
      id: "seen_before",
      label: "I've seen this post before",
      description: "This content has already been shown to me",
    },
    {
      id: "post_old",
      label: "This post is old",
      description: "I prefer to see more recent content",
    },
    {
      id: "something_else",
      label: "It's something else",
      description: "Other reason not listed above",
    },
  ]

  const handleReasonToggle = (reasonId) => {
    setSelectedReasons((prev) => (prev.includes(reasonId) ? prev.filter((id) => id !== reasonId) : [...prev, reasonId]))
  }

  const handleSubmit = async () => {
    if (selectedReasons.length === 0) {
      showWarningToast("Please select at least one reason to help us improve your feed.")
      return
    }

    setIsSubmitting(true)

    try {
      await handleAsyncWithToast(
        async () => {
          // Hide the post from feed
          await hidePost(post.id, selectedReasons)
        },
        {
          loading: postToastMessages.hide.loading,
          success: "We'll use this to improve your feed. You won't see this post again.",
          error: postToastMessages.hide.error
        }
      )

      onClose()
    } catch (error) {
      console.error("Submit not interested error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setSelectedReasons([])
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <EyeOff className="w-5 h-5 text-gray-600" />
            <span>Don't want to see this?</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Help us understand why you don't want to see this post. Your feedback helps us improve your feed.
          </p>

          <div className="space-y-3">
            {reasons.map((reason) => (
              <div key={reason.id} className="flex items-start space-x-3">
                <Checkbox
                  id={reason.id}
                  checked={selectedReasons.includes(reason.id)}
                  onCheckedChange={() => handleReasonToggle(reason.id)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <label htmlFor={reason.id} className="text-sm font-medium text-gray-900 cursor-pointer">
                    {reason.label}
                  </label>
                  <p className="text-xs text-gray-500 mt-1">{reason.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || selectedReasons.length === 0}
              className="bg-pink-600 hover:bg-pink-700"
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

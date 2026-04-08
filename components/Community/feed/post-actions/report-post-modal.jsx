// components/Community/post-card/report-post-modal.jsx
"use client"

import { useState, useRef, useEffect } from "react"
import { X, ChevronLeft, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { handleAsyncWithToast, postToastMessages } from "@/lib/toast-utils"
import useAuthStore from "@/stores/authStore"

const reportReasons = [
  "Harassment",
  "Fraud or scam",
  "Spam",
  "Misinformation",
  "Hateful speech",
  "Threats or violence",
  "Self-harm",
  "Graphic content",
  "Dangerous or extremist organizations",
  "Sexual content",
  "Fake account",
  "Child exploitation",
  "Illegal goods and services",
  "Infringement",
]

export default function ReportPostModal({ isOpen, onClose, postId, authorName }) {
  const { toast } = useToast()
  const { user, setShowLoginModal, setRedirectUrl } = useAuthStore()
  const [selectedReason, setSelectedReason] = useState(null)
  const [showFeedbackForm, setShowFeedbackForm] = useState(false)
  const [feedbackText, setFeedbackText] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const modalRef = useRef(null)
  
  // Focus trap and scroll lock
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      modalRef.current?.focus()
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen) return null

  const requireAuth = () => {
    if (!user) {
      setRedirectUrl(typeof window !== 'undefined' ? window.location.pathname : '/')
      setShowLoginModal(true)
      onClose()
      return false
    }
    return true
  }

  const handleReasonSelect = (reason) => {
    if (!requireAuth()) return
    setSelectedReason(reason)
    setShowFeedbackForm(true)
  }

  const handleBack = () => {
    if (showFeedbackForm) {
      setShowFeedbackForm(false)
      setSelectedReason(null)
      setFeedbackText("")
    } else {
      onClose()
    }
  }

  const handleSubmitReport = async () => {
    if (!requireAuth()) return
    if (!selectedReason) return

    setIsSubmitting(true)
    try {
      const { default: feedService } = await import("@/lib/services/community/feed-service")
      
      await handleAsyncWithToast(
        async () => {
          const res = await feedService.reportPost(
            postId, 
            selectedReason, 
            feedbackText.trim() || null
          )
          if (!res?.success) {
            throw new Error(res?.error || "Failed to submit report")
          }
          return res
        },
        {
          loading: "Submitting report...",
          success: "Thanks for your report. We'll review it shortly.",
          error: postToastMessages.report.error
        }
      )
      
      // Close modal after successful report
      setTimeout(() => {
        onClose()
        setSelectedReason(null)
        setShowFeedbackForm(false)
        setFeedbackText("")
      }, 1500)
      
    } catch (error) {
      console.error("Report submission error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-50 animate-in fade-in duration-200"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div
        ref={modalRef}
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-xl shadow-2xl z-50 animate-in zoom-in-95 duration-200 focus:outline-none"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            {showFeedbackForm && (
              <button
                onClick={handleBack}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                aria-label="Go back"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <h2 id="report-modal-title" className="text-lg font-semibold">
              {showFeedbackForm ? "Provide additional feedback" : "Report this post"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 max-h-[60vh] overflow-y-auto">
          {!showFeedbackForm ? (
            // Step 1: Select reason
            <div className="space-y-1">
              <p className="text-sm text-gray-600 mb-4">
                Tell us why you're reporting this post. Your report is anonymous.
              </p>
              {reportReasons.map((reason) => (
                <button
                  key={reason}
                  onClick={() => handleReasonSelect(reason)}
                  className="w-full text-left px-3 py-2.5 text-sm rounded-lg hover:bg-gray-100 transition-colors focus:bg-gray-100 focus:outline-none"
                >
                  {reason}
                </button>
              ))}
            </div>
          ) : (
            // Step 2: Additional feedback (optional)
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <span className="font-medium">Report reason: </span>
                  {selectedReason}
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="feedback" className="text-sm font-medium text-gray-700">
                  Additional details <span className="text-gray-400">(optional)</span>
                </label>
                <textarea
                  id="feedback"
                  rows={4}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Provide any additional context that might help our review team..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  disabled={isSubmitting}
                />
                <p className="text-xs text-gray-500">
                  Your report is confidential. We'll use this information to review the content.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 p-4 border-t bg-gray-50 rounded-b-xl">
          {!showFeedbackForm ? (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="default" disabled>
                Next
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handleBack} disabled={isSubmitting}>
                Back
              </Button>
              <Button 
                variant="default" 
                onClick={handleSubmitReport}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Submit report"}
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  )
}
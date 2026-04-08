"use client"

import { useState } from "react"
import { Code, Copy, Check } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { copyToClipboard } from "@/lib/utils/community/chat-utils"
import { 
  showSuccessToast, 
  showErrorToast, 
  showWarningToast,
  postToastMessages 
} from "@/lib/toast-utils"

/**
 * EmbedPostModal Component
 * Modal for generating and copying embed code for posts
 */
export default function EmbedPostModal({ isOpen, onClose, post }) {
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const embedCode = `<iframe
  src="${origin}/embed/post/${post.id}"
  width="100%"
  height="400"
  frameborder="0"
  scrolling="no"
  title="Embedded post by ${post?.author?.full_name || post?.author?.username || 'User'}">
</iframe>`

  const handleCopyCode = async () => {
    try {
      const ok = await copyToClipboard(embedCode)
      setCopied(true)
      if (ok) {
        showSuccessToast(postToastMessages.embed.success)
      } else {
        showWarningToast("Clipboard is blocked. A prompt should appear with the code.")
      }
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.warn("Copy embed code error:", error)
      showErrorToast(postToastMessages.embed.error)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleClose = () => {
    setCopied(false)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Code className="w-5 h-5 text-pink-600" />
            <span>Embed this post</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              Copy and paste this code into your website or blog to embed this post.
            </p>

            {/* Preview */}
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div className="text-xs text-gray-500 mb-2">Preview:</div>
              <div className="bg-white border border-gray-200 rounded-lg p-4 text-sm">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
                  <div>
                    <div className="font-medium">
                      {post?.author?.full_name || post?.author?.username || 'User'}
                    </div>
                    <div className="text-xs text-gray-500">Embedded post</div>
                  </div>
                </div>
                <div className="text-gray-700 line-clamp-3">{post.content}</div>
              </div>
            </div>
          </div>

          {/* Embed Code */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Embed code:</label>
            <div className="relative">
              <Textarea value={embedCode} readOnly className="font-mono text-xs resize-none" rows={8} />
              <Button
                size="sm"
                onClick={handleCopyCode}
                className="absolute top-2 right-2 bg-pink-600 hover:bg-pink-700"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 mr-1" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 mr-1" />
                    Copy
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Usage Notes */}
          <div className="text-xs text-gray-500 space-y-1">
            <p>
              <strong>Note:</strong> The embedded post will display the content as it appears now.
            </p>
            <p>If the original post is deleted or made private, the embed will no longer work.</p>
          </div>

          {/* Actions */}
          <div className="flex justify-end pt-4 border-t">
            <Button onClick={handleClose}>Done</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

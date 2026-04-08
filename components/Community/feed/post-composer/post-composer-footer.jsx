"use client"

import { Button } from "@/components/ui/button"
import LoadingSpinner from "@/components/ui/loading-spinner"

/**
 * Post Composer Footer Component
 * Handles character count, validation, and submission
 */
export default function PostComposerFooter({ charCount, isOverLimit, canPost, isLoading, onSubmit, onCancel }) {
  const isNearLimit = charCount > 2700

  return (
    <div className="px-6 py-4 border-t border-gray-200 bg-white flex-shrink-0">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {/* Character Counter */}
          {charCount > 0 && (
            <div className="flex items-center space-x-2">
              <div
                className={`text-sm font-medium ${
                  isOverLimit ? "text-red-600" : isNearLimit ? "text-orange-600" : "text-gray-500"
                }`}
              >
                {charCount}/3000
              </div>
              {isNearLimit && (
                <div className={`w-2 h-2 rounded-full ${isOverLimit ? "bg-red-500" : "bg-orange-500"}`} />
              )}
            </div>
          )}

        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            onClick={onCancel}
            disabled={isLoading}
            className="text-gray-600 hover:text-gray-800 hover:bg-gray-100"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            onClick={onSubmit}
            disabled={!canPost || isOverLimit || isLoading}
            className={`min-w-[100px] font-medium ${
              canPost && !isOverLimit && !isLoading
                ? "bg-pink-600 hover:bg-pink-700 text-white"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            }`}
          >
            {isLoading ? (
              <div className="flex items-center space-x-2">
                <LoadingSpinner size="sm" />
                <span>Posting...</span>
              </div>
            ) : (
              "Post"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

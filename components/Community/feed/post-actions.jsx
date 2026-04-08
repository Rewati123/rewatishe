"use client"

import { useState } from "react"
import LikeButton from "./like-button"
import RepostButton from "./repost-button"
import EnhancedShareModal from "./post-actions/enhanced-share-modal"

export default function PostActions({ post, onToggleComments, showComments, userReposted }) {
  const [showShareModal, setShowShareModal] = useState(false)

  const actionButtonClass = "flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 hover:text-gray-900 flex-1 min-w-0"
  const activeButtonClass = "flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 flex-1 min-w-0"

  const handleSend = () => {
    setShowShareModal(true)
  }

  return (
    <>
      <div className="px-1 sm:px-2 py-1">
        <div className="flex items-center justify-between gap-1 sm:gap-2">
          {/* Like Button */}
          <div className="flex-1 min-w-0">
            <LikeButton post={post} />
          </div>

          {/* Comment Button */}
          <button
            onClick={onToggleComments}
            className={showComments ? activeButtonClass : actionButtonClass}
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            <span>Comment</span>
          </button>

          {/* Repost Button */}
          <div className="flex-1 min-w-0">
            <RepostButton
            postId={post.id}
            initialReposted={userReposted}
            repostCount={post.stats?.reposts || 0}
            post={post}
            author={post.author || post.profiles}
          />
          </div>

          {/* Share Button */}
          <button
            onClick={handleSend}
            className={actionButtonClass}
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Enhanced Share Modal */}
      <EnhancedShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        post={post}
        author={post.author || post.profiles}
      />
    </>
  );
}

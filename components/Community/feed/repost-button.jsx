"use client";

import { useState } from "react";
import { Repeat2, MessageSquareQuote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRepostStore } from "@/stores/community/repost-store";
import { formatRepostCount } from "@/lib/utils/community/repost-utils";
import RepostWithThoughtsModal from "./post-actions/repost-with-thoughts-modal";

export default function RepostButton({
  postId,
  initialReposted = false,
  repostCount = 0,
  post = {},
  author = {},
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [showRepostMenu, setShowRepostMenu] = useState(false);
  const [showRepostModal, setShowRepostModal] = useState(false);

  const {
    userRepostedPosts,
    repostCounts,
    toggleRepost,
  } = useRepostStore();

  const isReposted = userRepostedPosts.has(postId);
  const count = repostCounts[postId] ?? repostCount;

  const handleQuickRepost = async () => {
    setIsLoading(true);
    try {
      const result = await toggleRepost(postId);
      if (result.success) {
        setShowRepostMenu(false);
      } else {
        alert(result.error || "Failed to repost");
      }
    } catch (error) {
      console.error("Repost failed:", error);
      alert("Failed to repost. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRepostWithThoughts = () => {
    setShowRepostMenu(false);
    setShowRepostModal(true);
  };

  // Close menu when clicking outside
  const handleClickOutside = () => {
    setShowRepostMenu(false);
  };

  return (
    <>
      <div className="relative flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className={`flex items-center gap-1 ${
            isReposted ? "text-green-600 hover:text-green-700" : "text-gray-600 hover:text-gray-700"
          }`}
          onClick={() => {
            if (isReposted) {
              handleQuickRepost();
            } else {
              setShowRepostMenu(true);
            }
          }}
          disabled={isLoading}
          aria-label={isReposted ? "Undo repost" : "Repost"}
        >
          <Repeat2 className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          <span className="text-sm">
            {count > 0 && `${formatRepostCount(count)} `}Repost
          </span>
        </Button>

        {/* Repost Menu */}
        {showRepostMenu && (
          <>
            {/* Backdrop to close menu */}
            <div
              className="fixed inset-0 z-[9]"
              onClick={handleClickOutside}
            />
            <div className="absolute bottom-full left-0 mb-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-10">
              <button
                onClick={handleQuickRepost}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                disabled={isLoading}
              >
                <Repeat2 className="w-4 h-4" />
                <span>Repost</span>
              </button>
              <button
                onClick={handleRepostWithThoughts}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                disabled={isLoading}
              >
                <MessageSquareQuote className="w-4 h-4" />
                <span>Repost with your thoughts</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Repost with Thoughts Modal */}
      <RepostWithThoughtsModal
        isOpen={showRepostModal}
        onClose={() => setShowRepostModal(false)}
        post={post}
        author={author}
      />
    </>
  );
}

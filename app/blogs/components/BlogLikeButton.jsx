"use client";

import { useState, useCallback } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import useCmsStore from "@/stores/cms-store";
import useAuthStore from "@/stores/authStore";
import { toast } from "sonner";

/**
 * Like button with optimistic updates.
 * Requires authentication – shows a prompt if not logged in.
 */
export default function BlogLikeButton({ contentId, initialLiked = false, initialCount = 0 }) {
  const { toggleLike, likedContentIds, likeCounts } = useCmsStore();
  const { isAuthenticated } = useAuthStore();

  const isLiked = likedContentIds[contentId] ?? initialLiked;
  const count = likeCounts[contentId] ?? initialCount;
  const [isAnimating, setIsAnimating] = useState(false);

  const handleLike = useCallback(async () => {
    if (!isAuthenticated) {
      toast.info("Please log in to like this article");
      return;
    }

    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 600);

    const result = await toggleLike(contentId);
    if (!result.success) {
      toast.error("Failed to update like");
    }
  }, [contentId, isAuthenticated, toggleLike]);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleLike}
      className={cn(
        "gap-2 rounded-full transition-all duration-300",
        isLiked
          ? "text-pink-600 hover:text-pink-700 hover:bg-pink-50"
          : "text-gray-500 hover:text-pink-600 hover:bg-pink-50"
      )}
    >
      <Heart
        className={cn(
          "h-5 w-5 transition-all duration-300",
          isLiked && "fill-pink-600",
          isAnimating && "scale-125"
        )}
      />
      <span className="text-sm font-medium">{count}</span>
    </Button>
  );
}

"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { ThumbsUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function LikeButton({ programId, initialLikes = 0 }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(initialLikes);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [reactionId, setReactionId] = useState(null);

  useEffect(() => {
    checkAuthAndLikeStatus();
  }, [programId]);

  const checkAuthAndLikeStatus = async () => {
    try {
      // Get current user
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        await checkUserLike(session.user.id);
      }
    } catch (error) {
      console.error("Error checking auth:", error);
    }
  };

  const checkUserLike = async (uid) => {
    try {
      const { data, error } = await supabase
        .from("program_reactions")
        .select("id, reaction_type")
        .eq("user_id", uid)
        .eq("context_type", "program")
        .eq("context_id", programId)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      if (data) {
        setLiked(data.reaction_type === "like");
        setReactionId(data.id);
      }
    } catch (error) {
      console.error("Error checking like status:", error);
    }
  };

  const handleLike = async () => {
    if (!userId) {
      toast.error("Please sign in to like this class");
      return;
    }

    try {
      setLoading(true);

      if (liked && reactionId) {
        // Unlike - delete reaction
        const { error } = await supabase
          .from("program_reactions")
          .delete()
          .eq("id", reactionId);

        if (error) throw error;

        setLiked(false);
        setLikeCount((prev) => Math.max(0, prev - 1));
        setReactionId(null);
        toast.success("Unliked!");
      } else {
        // Like - insert or update reaction
        const { data, error } = await supabase
          .from("program_reactions")
          .upsert(
            {
              user_id: userId,
              context_type: "program",
              context_id: programId,
              reaction_type: "like",
            },
            {
              onConflict: "user_id,context_type,context_id",
            }
          )
          .select()
          .single();

        if (error) throw error;

        setLiked(true);
        setLikeCount((prev) => prev + 1);
        setReactionId(data.id);
        toast.success("Liked!");
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      toast.error("Failed to update like");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={liked ? "default" : "outline"}
      size="lg"
      onClick={handleLike}
      disabled={loading}
      className={`gap-2 ${
        liked
          ? "bg-pink-600 hover:bg-pink-700 text-white"
          : "hover:bg-pink-50"
      }`}
    >
      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <ThumbsUp className={`w-5 h-5 ${liked ? "fill-pink-600 text-pink-600" : ""}`} />
      )}
      <span className="font-semibold">
        {liked ? "Liked" : "Like"} {likeCount > 0 && `(${likeCount})`}
      </span>
    </Button>
  );
}

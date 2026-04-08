"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  MessageCircle,
  Send,
  ThumbsUp,
  ThumbsDown,
  MoreVertical,
  Trash2,
  Edit3,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Skeleton Components
const CommentSkeleton = ({ isReply = false }) => (
  <div className={`flex gap-3 ${isReply ? "ml-12" : ""}`}>
    <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse flex-shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="flex gap-2">
        <div className="h-4 bg-gray-200 rounded animate-pulse w-24" />
        <div className="h-4 bg-gray-200 rounded animate-pulse w-16" />
      </div>
      <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />
      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
      <div className="flex gap-3 mt-2">
        <div className="h-6 bg-gray-200 rounded animate-pulse w-12" />
        <div className="h-6 bg-gray-200 rounded animate-pulse w-12" />
      </div>
    </div>
  </div>
);

export default function CommentsSection({ programId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [editingComment, setEditingComment] = useState(null);
  const [editText, setEditText] = useState("");
  const [userId, setUserId] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [expandedComments, setExpandedComments] = useState({});
  const [sortBy, setSortBy] = useState("top"); // 'top' or 'newest'
  const [userReactions, setUserReactions] = useState({}); // Track user's reaction per comment

  useEffect(() => {
    checkAuth();
    loadComments();
  }, [programId]);

  const checkAuth = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        // Load user profile
        const { data } = await supabase
          .from("profiles")
          .select("full_name, avatar_url")
          .eq("id", session.user.id)
          .single();
        setUserProfile(data);
      }
    } catch (error) {
      console.error("Error checking auth:", error);
    }
  };

  const loadComments = async () => {
    try {
      setLoading(true);
      const orderBy = sortBy === "top" ? "total_reactions" : "created_at";
      
      const { data, error } = await supabase
        .from("program_comments_with_stats")
        .select(
          `
          *,
          profiles:user_id (
            full_name,
            avatar_url
          )
        `
        )
        .eq("program_id", programId)
        .is("parent_id", null)
        .order(orderBy, { ascending: false });

      if (error) throw error;

      // Load replies for each comment
      const commentsWithReplies = await Promise.all(
        (data || []).map(async (comment) => {
          const { data: replies } = await supabase
            .from("program_comments_with_stats")
            .select(
              `
              *,
              profiles:user_id (
                full_name,
                avatar_url
              )
            `
            )
            .eq("parent_id", comment.id)
            .order("created_at", { ascending: true });

          return { ...comment, replies: replies || [] };
        })
      );

      setComments(commentsWithReplies);
      
      // Load user's reactions if authenticated
      if (userId) {
        await loadUserReactions(commentsWithReplies);
      }
    } catch (error) {
      console.error("Error loading comments:", error);
      toast.error("Failed to load comments");
    } finally {
      setLoading(false);
    }
  };

  const loadUserReactions = async (commentsList) => {
    if (!userId) return;
    
    try {
      // Get all comment IDs (including replies)
      const allCommentIds = [];
      commentsList.forEach(comment => {
        allCommentIds.push(comment.id);
        if (comment.replies) {
          comment.replies.forEach(reply => allCommentIds.push(reply.id));
        }
      });

      // Fetch user's reactions for all comments
      const { data, error } = await supabase
        .from("program_reactions")
        .select("context_id, reaction_type")
        .eq("user_id", userId)
        .eq("context_type", "comment")
        .in("context_id", allCommentIds);

      if (error) throw error;

      // Create map of comment_id -> reaction_type
      const reactionsMap = {};
      (data || []).forEach(reaction => {
        reactionsMap[reaction.context_id] = reaction.reaction_type;
      });
      
      setUserReactions(reactionsMap);
    } catch (error) {
      console.error("Error loading user reactions:", error);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!userId) {
      toast.error("Please sign in to comment");
      return;
    }
    if (!newComment.trim()) {
      toast.error("Please enter a comment");
      return;
    }

    try {
      setSubmitting(true);
      const { error } = await supabase.from("program_comments").insert({
        program_id: programId,
        user_id: userId,
        comment_text: newComment.trim(),
        parent_id: null,
      });

      if (error) throw error;

      setNewComment("");
      toast.success("Comment posted");
      loadComments();
    } catch (error) {
      console.error("Error posting comment:", error);
      toast.error("Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentId) => {
    if (!userId) {
      toast.error("Please sign in to reply");
      return;
    }
    if (!replyText.trim()) {
      toast.error("Please enter a reply");
      return;
    }

    try {
      setSubmitting(true);
      const { error } = await supabase.from("program_comments").insert({
        program_id: programId,
        user_id: userId,
        comment_text: replyText.trim(),
        parent_id: parentId,
      });

      if (error) throw error;

      setReplyText("");
      setReplyingTo(null);
      toast.success("Reply posted");
      loadComments();
    } catch (error) {
      console.error("Error posting reply:", error);
      toast.error("Failed to post reply");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditComment = async (commentId) => {
    if (!editText.trim()) {
      toast.error("Comment cannot be empty");
      return;
    }

    try {
      const { error } = await supabase
        .from("program_comments")
        .update({
          comment_text: editText.trim(),
          is_edited: true,
          edited_at: new Date().toISOString(),
        })
        .eq("id", commentId)
        .eq("user_id", userId);

      if (error) throw error;

      setEditingComment(null);
      setEditText("");
      toast.success("Comment updated");
      loadComments();
    } catch (error) {
      console.error("Error updating comment:", error);
      toast.error("Failed to update comment");
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;

    try {
      const { error } = await supabase
        .from("program_comments")
        .delete()
        .eq("id", commentId)
        .eq("user_id", userId);

      if (error) throw error;

      toast.success("Comment deleted");
      loadComments();
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast.error("Failed to delete comment");
    }
  };

  const handleLikeComment = async (commentId, reactionType = "like") => {
    if (!userId) {
      toast.error("Please sign in to react");
      return;
    }

    try {
      // Check if user already reacted
      const { data: existing } = await supabase
        .from("program_reactions")
        .select("id, reaction_type")
        .eq("user_id", userId)
        .eq("context_type", "comment")
        .eq("context_id", commentId)
        .maybeSingle();

      if (existing) {
        // If same reaction, remove it (toggle off)
        if (existing.reaction_type === reactionType) {
          await supabase
            .from("program_reactions")
            .delete()
            .eq("id", existing.id);
          
          // Update local state
          setUserReactions(prev => {
            const updated = { ...prev };
            delete updated[commentId];
            return updated;
          });
        } else {
          // Different reaction, update it
          await supabase
            .from("program_reactions")
            .update({ reaction_type: reactionType, updated_at: new Date().toISOString() })
            .eq("id", existing.id);
          
          // Update local state
          setUserReactions(prev => ({
            ...prev,
            [commentId]: reactionType
          }));
        }
      } else {
        // No existing reaction, create new one
        await supabase.from("program_reactions").insert({
          user_id: userId,
          context_type: "comment",
          context_id: commentId,
          reaction_type: reactionType,
        });
        
        // Update local state
        setUserReactions(prev => ({
          ...prev,
          [commentId]: reactionType
        }));
      }

      loadComments();
    } catch (error) {
      console.error("Error toggling reaction:", error);
      toast.error("Failed to update reaction");
    }
  };

  const getUserReaction = (comment) => {
    if (!userId || !comment.reaction_summary) return null;
    // Parse reaction_summary to check if user has reacted
    // This would need to be enhanced if tracking individual users
    return null; // Simplified for now
  };

  const toggleReplies = (commentId) => {
    setExpandedComments((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now - past;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    const diffWeek = Math.floor(diffDay / 7);
    const diffMonth = Math.floor(diffDay / 30);
    const diffYear = Math.floor(diffDay / 365);

    if (diffSec < 60) return "just now";
    if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? "s" : ""} ago`;
    if (diffHour < 24) return `${diffHour} hour${diffHour > 1 ? "s" : ""} ago`;
    if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? "s" : ""} ago`;
    if (diffWeek < 4) return `${diffWeek} week${diffWeek > 1 ? "s" : ""} ago`;
    if (diffMonth < 12) return `${diffMonth} month${diffMonth > 1 ? "s" : ""} ago`;
    return `${diffYear} year${diffYear > 1 ? "s" : ""} ago`;
  };

  const CommentItem = ({ comment, isReply = false }) => {
    const isOwner = userId === comment.user_id;
    const isEditing = editingComment === comment.id;
    const hasReplies = comment.replies && comment.replies.length > 0;
    const isExpanded = expandedComments[comment.id];

    return (
      <div className={`${isReply ? "ml-12" : ""}`}>
        <div className="flex gap-3">
          {/* Avatar */}
          <div className="flex-shrink-0">
            {comment.profiles?.avatar_url ? (
              <img
                src={comment.profiles.avatar_url}
                alt={comment.profiles.full_name}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-600 to-purple-600 flex items-center justify-center">
                <span className="text-white font-semibold text-sm">
                  {comment.profiles?.full_name?.charAt(0)?.toUpperCase() || "U"}
                </span>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-sm text-gray-900">
                @{comment.profiles?.full_name?.toLowerCase().replace(/\s+/g, '') || "user"}
              </span>
              <span className="text-xs text-gray-500">
                {formatTimeAgo(comment.created_at)}
              </span>
              {comment.is_edited && (
                <span className="text-xs text-gray-400">(edited)</span>
              )}
            </div>

            {/* Comment Text or Edit Form */}
            {isEditing ? (
              <div className="mt-2 space-y-2">
                <Textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="min-h-[80px] text-sm"
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleEditComment(comment.id)}
                    className="bg-pink-600 hover:bg-pink-700 text-white"
                  >
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingComment(null);
                      setEditText("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-900 leading-relaxed whitespace-pre-wrap">
                {comment.comment_text}
              </p>
            )}

            {/* Actions */}
            {!isEditing && (
              <div className="flex items-center gap-4 mt-2">
                {/* Reactions - Show active or show all on hover */}
                <div className="flex items-center gap-1 group relative">
                  {(() => {
                    const userReaction = userReactions[comment.id];
                    const reactionCount = comment.total_reactions || 0;
                    
                    return (
                      <>
                        {/* Active Reaction Display */}
                        {userReaction && (
                          <div className="flex items-center gap-1">
                            {userReaction === "like" && (
                              <Button
                                onClick={() => handleLikeComment(comment.id, "like")}
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 rounded-full bg-pink-50"
                              >
                                <ThumbsUp className="w-4 h-4 fill-pink-600 text-pink-600" />
                                {reactionCount > 0 && (
                                  <span className="text-xs ml-1 text-pink-600 font-medium">{reactionCount}</span>
                                )}
                              </Button>
                            )}
                            {userReaction === "dislike" && (
                              <Button
                                onClick={() => handleLikeComment(comment.id, "dislike")}
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 rounded-full bg-gray-100"
                              >
                                <ThumbsDown className="w-4 h-4 fill-gray-600 text-gray-600" />
                                {reactionCount > 0 && (
                                  <span className="text-xs ml-1 text-gray-600 font-medium">{reactionCount}</span>
                                )}
                              </Button>
                            )}
                            {!['like', 'dislike'].includes(userReaction) && (
                              <button
                                onClick={() => handleLikeComment(comment.id, userReaction)}
                                className="h-8 px-2 rounded-full bg-pink-50 hover:bg-pink-100 transition-colors flex items-center gap-1"
                              >
                                <span className="text-base">{userReaction}</span>
                                {reactionCount > 0 && (
                                  <span className="text-xs text-pink-600 font-medium">{reactionCount}</span>
                                )}
                              </button>
                            )}
                          </div>
                        )}
                        
                        {/* Show all reactions on hover or if no active reaction */}
                        <div className={`flex items-center gap-1 ${
                          userReaction ? 'opacity-0 group-hover:opacity-100 absolute left-0 bg-white shadow-lg rounded-full p-1 z-10' : ''
                        } transition-opacity`}>
                          {/* Like */}
                          <Button
                            onClick={() => handleLikeComment(comment.id, "like")}
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 rounded-full hover:bg-pink-50"
                            title="Like"
                          >
                            <ThumbsUp className={`w-4 h-4 ${
                              userReaction === 'like' ? 'fill-pink-600 text-pink-600' : 'text-gray-600 hover:text-pink-600'
                            }`} />
                          </Button>

                          {/* Dislike */}
                          <Button
                            onClick={() => handleLikeComment(comment.id, "dislike")}
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 rounded-full hover:bg-gray-100"
                            title="Dislike"
                          >
                            <ThumbsDown className={`w-4 h-4 ${
                              userReaction === 'dislike' ? 'fill-gray-600 text-gray-600' : 'text-gray-600'
                            }`} />
                          </Button>

                          {/* Emoji Reactions */}
                          {['❤️', '😂', '😢', '😍', '🔥', '👏'].map((emoji) => (
                            <button
                              key={emoji}
                              onClick={() => handleLikeComment(comment.id, emoji)}
                              className={`text-base hover:scale-125 transition-transform px-1 ${
                                userReaction === emoji ? 'scale-125' : ''
                              }`}
                              title={`React with ${emoji}`}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                        
                        {/* Show reaction count if no user reaction */}
                        {!userReaction && reactionCount > 0 && (
                          <span className="text-xs text-gray-500 ml-2">
                            {reactionCount}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>

                {/* Reply Button */}
                {!isReply && (
                  <Button
                    onClick={() => {
                      setReplyingTo(comment.id);
                      setReplyText("");
                    }}
                    variant="ghost"
                    size="sm"
                    className="h-8 px-3 rounded-full hover:bg-gray-100 font-medium text-gray-600"
                  >
                    Reply
                  </Button>
                )}

                {/* More Options */}
                {isOwner && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 rounded-full hover:bg-gray-100 ml-auto"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingComment(comment.id);
                          setEditText(comment.comment_text);
                        }}
                      >
                        <Edit3 className="w-4 h-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleDeleteComment(comment.id)}
                        className="text-red-600 focus:text-red-600"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            )}

            {/* Reply Form */}
            {replyingTo === comment.id && (
              <div className="mt-3 flex gap-3">
                <div className="flex-shrink-0">
                  {userProfile?.avatar_url ? (
                    <img
                      src={userProfile.avatar_url}
                      alt="Your avatar"
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-600 to-purple-600 flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        {userProfile?.full_name?.charAt(0)?.toUpperCase() || "U"}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <Textarea
                    placeholder="Add a reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="min-h-[80px] text-sm"
                    autoFocus
                  />
                  <div className="flex justify-end gap-2 mt-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyText("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleSubmitReply(comment.id)}
                      disabled={submitting || !replyText.trim()}
                      className="bg-pink-600 hover:bg-pink-700 text-white"
                    >
                      Reply
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Show Replies Button */}
            {hasReplies && !isReply && (
              <Button
                onClick={() => toggleReplies(comment.id)}
                variant="ghost"
                size="sm"
                className="mt-2 h-8 px-3 rounded-full text-pink-600 hover:bg-pink-50 font-medium"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="w-4 h-4 mr-1" />
                    Hide {comment.reply_count} {comment.reply_count === 1 ? "reply" : "replies"}
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 mr-1" />
                    {comment.reply_count} {comment.reply_count === 1 ? "reply" : "replies"}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-6 bg-gray-200 rounded animate-pulse w-32" />
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <CommentSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-gray-900">
          {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
        </h3>
        
        {/* Sort Options */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              </svg>
              {sortBy === "top" ? "Top comments" : "Newest first"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setSortBy("top")}>
              Top comments
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setSortBy("newest")}>
              Newest first
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* New Comment Form */}
      {userId ? (
        <form onSubmit={handleSubmitComment} className="flex gap-3">
          <div className="flex-shrink-0">
            {userProfile?.avatar_url ? (
              <img
                src={userProfile.avatar_url}
                alt="Your avatar"
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-600 to-purple-600 flex items-center justify-center">
                <span className="text-white font-semibold text-sm">
                  {userProfile?.full_name?.charAt(0)?.toUpperCase() || "U"}
                </span>
              </div>
            )}
          </div>
          <div className="flex-1">
            <Textarea
              placeholder="Add a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className=" border-gray-300 text-sm"
            />
            <div className="flex justify-end gap-2 mt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setNewComment("")}
                disabled={!newComment.trim()}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting || !newComment.trim()}
                className="bg-pink-600 hover:bg-pink-700 text-white"
              >
                Comment
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <div className="flex gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <MessageCircle className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-gray-900">Join the conversation</p>
            <p className="text-sm text-gray-600 mt-1">
              Sign in to leave a comment and engage with the community
            </p>
          </div>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-6">
        {comments.map((comment) => (
          <div key={comment.id} className="space-y-4">
            <CommentItem comment={comment} />
            {/* Replies */}
            {expandedComments[comment.id] && comment.replies?.length > 0 && (
              <div className="space-y-4 pt-2">
                {comment.replies.map((reply) => (
                  <CommentItem key={reply.id} comment={reply} isReply />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Empty State */}
      {comments.length === 0 && (
        <div className="text-center py-12">
          <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h4 className="text-lg font-semibold text-gray-900 mb-2">
            No comments yet
          </h4>
          <p className="text-gray-600 text-sm">
            Be the first to share what you think!
          </p>
        </div>
      )}
    </div>
  );
}
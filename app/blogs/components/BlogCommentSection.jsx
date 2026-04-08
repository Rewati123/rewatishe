"use client";

import { useState, useEffect, useCallback } from "react";
import { MessageCircle, Send, Loader2, CornerDownRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import useCmsStore from "@/stores/cms-store";
import useAuthStore from "@/stores/authStore";
import { toast } from "sonner";

/**
 * Blog comment section with top-level comments and replies.
 * Lists approved comments; lets authenticated users post new ones.
 */
export default function BlogCommentSection({ contentId, commentCount = 0 }) {
  const {
    comments,
    commentMeta,
    isFetching,
    isCreating,
    fetchComments,
    createComment,
    softDeleteComment,
  } = useCmsStore();
  const { user, isAuthenticated } = useAuthStore();

  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState(null); // { id, authorName }
  const [replyBody, setReplyBody] = useState("");
  const [page, setPage] = useState(1);

  // Load comments on mount / page change
  useEffect(() => {
    if (contentId) {
      fetchComments({ content_id: contentId, page, limit: 20, is_approved: true });
    }
  }, [contentId, page, fetchComments]);

  const handlePostComment = useCallback(async () => {
    if (!body.trim()) return;
    if (!isAuthenticated) {
      toast.info("Please log in to comment");
      return;
    }

    const result = await createComment({
      content_id: contentId,
      body: body.trim(),
    });

    if (result.success) {
      setBody("");
      toast.success("Comment posted! It will appear after review.");
      // Refresh comments
      fetchComments({ content_id: contentId, page: 1, limit: 20, is_approved: true });
    } else {
      toast.error(result.error || "Failed to post comment");
    }
  }, [body, contentId, isAuthenticated, createComment, fetchComments]);

  const handlePostReply = useCallback(async () => {
    if (!replyBody.trim() || !replyTo) return;
    if (!isAuthenticated) {
      toast.info("Please log in to reply");
      return;
    }

    const result = await createComment({
      content_id: contentId,
      parent_id: replyTo.id,
      body: replyBody.trim(),
    });

    if (result.success) {
      setReplyBody("");
      setReplyTo(null);
      toast.success("Reply posted! It will appear after review.");
      fetchComments({ content_id: contentId, page, limit: 20, is_approved: true });
    } else {
      toast.error(result.error || "Failed to post reply");
    }
  }, [replyBody, replyTo, contentId, isAuthenticated, createComment, fetchComments, page]);

  const handleDeleteComment = useCallback(
    async (commentId) => {
      const result = await softDeleteComment(commentId);
      if (result.success) {
        toast.success("Comment deleted");
        fetchComments({ content_id: contentId, page, limit: 20, is_approved: true });
      } else {
        toast.error("Failed to delete comment");
      }
    },
    [softDeleteComment, fetchComments, contentId, page]
  );

  // Group comments: top-level (parent_id = null) and replies
  const topLevel = comments.filter((c) => !c.parent_id);
  const replies = comments.filter((c) => c.parent_id);
  const getReplies = (parentId) => replies.filter((r) => r.parent_id === parentId);

  return (
    <section className="space-y-6">
      <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-purple-600" />
        Comments ({commentCount})
      </h3>

      {/* Comment input */}
      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
        {isAuthenticated ? (
          <>
            <div className="flex items-center gap-3 mb-2">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.user_metadata?.avatar_url} />
                <AvatarFallback className="bg-purple-100 text-purple-700 text-xs">
                  {getInitials(user?.user_metadata?.full_name || user?.email)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium text-gray-700">
                {user?.user_metadata?.full_name || "You"}
              </span>
            </div>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share your thoughts..."
              rows={3}
              className="resize-none bg-white"
            />
            <div className="flex justify-end">
              <Button
                onClick={handlePostComment}
                disabled={isCreating || !body.trim()}
                className="gap-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
                size="sm"
              >
                {isCreating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Post Comment
              </Button>
            </div>
          </>
        ) : (
          <p className="text-center text-gray-500 text-sm py-2">
            Please{" "}
            <button
              onClick={() => toast.info("Please log in to comment")}
              className="text-purple-600 font-medium hover:underline"
            >
              log in
            </button>{" "}
            to leave a comment.
          </p>
        )}
      </div>

      <Separator />

      {/* Comments list */}
      {isFetching && comments.length === 0 ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
        </div>
      ) : topLevel.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-8">
          No comments yet. Be the first to share your thoughts!
        </p>
      ) : (
        <div className="space-y-4">
          {topLevel.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUserId={user?.id}
              onReply={(c) => setReplyTo({ id: c.id, authorName: c.profiles?.full_name || "User" })}
              onDelete={handleDeleteComment}
              replies={getReplies(comment.id)}
              replyTo={replyTo}
              replyBody={replyBody}
              onReplyBodyChange={setReplyBody}
              onPostReply={handlePostReply}
              onCancelReply={() => { setReplyTo(null); setReplyBody(""); }}
              isCreating={isCreating}
              isAuthenticated={isAuthenticated}
            />
          ))}
        </div>
      )}

      {/* Load more */}
      {commentMeta?.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => p + 1)}
            disabled={isFetching}
            className="rounded-full"
          >
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Load more comments
          </Button>
        </div>
      )}
    </section>
  );
}

// ─── Comment Item ────────────────────────────────────────────────────────────

function CommentItem({
  comment,
  currentUserId,
  onReply,
  onDelete,
  replies = [],
  replyTo,
  replyBody,
  onReplyBodyChange,
  onPostReply,
  onCancelReply,
  isCreating,
  isAuthenticated,
}) {
    const author = comment.author ?? comment.profiles;
  const isOwner = currentUserId && comment.author_id === currentUserId;
  const timeAgo = getTimeAgo(comment.created_at);
  const isReplyingToThis = replyTo?.id === comment.id;

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <Avatar className="h-9 w-9 flex-shrink-0">
          <AvatarImage src={author?.avatar_url} />
          <AvatarFallback className="bg-purple-100 text-purple-700 text-xs">
            {getInitials(author?.full_name)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-800">
              {author?.full_name || "Anonymous"}
            </span>
            <span className="text-xs text-gray-400">{timeAgo}</span>
          </div>
          <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap break-words">
            {comment.body}
          </p>
          <div className="flex items-center gap-3 mt-2">
            {isAuthenticated && (
              <button
                onClick={() => onReply(comment)}
                className="text-xs text-gray-400 hover:text-purple-600 font-medium flex items-center gap-1"
              >
                <CornerDownRight className="h-3 w-3" /> Reply
              </button>
            )}
            {isOwner && (
              <button
                onClick={() => onDelete(comment.id)}
                className="text-xs text-gray-400 hover:text-red-500 font-medium flex items-center gap-1"
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Reply input */}
      {isReplyingToThis && (
        <div className="ml-12 bg-gray-50 rounded-lg p-3 space-y-2">
          <p className="text-xs text-gray-500">
            Replying to <span className="font-medium">{replyTo.authorName}</span>
          </p>
          <Textarea
            value={replyBody}
            onChange={(e) => onReplyBodyChange(e.target.value)}
            placeholder="Write your reply..."
            rows={2}
            className="resize-none text-sm bg-white"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={onCancelReply} className="rounded-full text-xs">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={onPostReply}
              disabled={isCreating || !replyBody.trim()}
              className="rounded-full text-xs gap-1 bg-purple-600 hover:bg-purple-700"
            >
              {isCreating && <Loader2 className="h-3 w-3 animate-spin" />}
              Reply
            </Button>
          </div>
        </div>
      )}

      {/* Replies */}
      {replies.length > 0 && (
        <div className="ml-8 sm:ml-12 space-y-3 border-l-2 border-purple-100 pl-4">
          {replies.map((reply) => (
            <div key={reply.id} className="flex gap-3">
              <Avatar className="h-7 w-7 flex-shrink-0">
                <AvatarImage src={(reply.author ?? reply.profiles)?.avatar_url} />
                <AvatarFallback className="bg-pink-100 text-pink-700 text-[10px]">
                  {getInitials((reply.author ?? reply.profiles)?.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-gray-800">
                    {(reply.author ?? reply.profiles)?.full_name || "Anonymous"}
                  </span>
                  <span className="text-xs text-gray-400">{getTimeAgo(reply.created_at)}</span>
                </div>
                <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap break-words">
                  {reply.body}
                </p>
                {currentUserId && reply.author_id === currentUserId && (
                  <button
                    onClick={() => onDelete(reply.id)}
                    className="text-xs text-gray-400 hover:text-red-500 font-medium flex items-center gap-1 mt-1"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name = "") {
  return name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";
}

function getTimeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

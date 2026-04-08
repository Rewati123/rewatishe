"use client";

/**
 * ListingReviewsList
 * Paginated list of listing reviews with reply support.
 * Mirrors ShopReviewsList but uses listing-specific utils.
 */

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  ChevronDown,
  CheckCircle,
  Image as ImageIcon,
  Reply,
} from "lucide-react";
import {
  formatReviewDate,
  formatReviewStatus,
  formatHelpfulnessRatio,
  formatReviewText,
  REVIEW_STATUS,
} from "@/lib/utils/reviews/listing-reviews";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_BADGE_VARIANT = {
  [REVIEW_STATUS.APPROVED]: "default",
  [REVIEW_STATUS.PENDING]: "secondary",
  [REVIEW_STATUS.REJECTED]: "destructive",
  [REVIEW_STATUS.FLAGGED]: "outline",
  [REVIEW_STATUS.HIDDEN]: "outline",
  [REVIEW_STATUS.SPAM]: "destructive",
};

const STATUS_COLORS = {
  [REVIEW_STATUS.APPROVED]: "bg-green-100 text-green-700",
  [REVIEW_STATUS.PENDING]: "bg-yellow-100 text-yellow-700",
  [REVIEW_STATUS.REJECTED]: "bg-red-100 text-red-700",
  [REVIEW_STATUS.FLAGGED]: "bg-orange-100 text-orange-700",
  [REVIEW_STATUS.HIDDEN]: "bg-gray-100 text-gray-600",
  [REVIEW_STATUS.SPAM]: "bg-red-100 text-red-700",
};

function StarRow({ rating, size = 4 }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`h-${size} w-${size} ${
            s <= Math.round(rating)
              ? "text-yellow-400 fill-yellow-400"
              : "text-gray-300"
          }`}
        />
      ))}
    </div>
  );
}

function ReviewSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-1 flex-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-8 w-24" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ─── Category Ratings ─────────────────────────────────────────────────────────
const CATEGORY_FIELDS = [
  { key: "quality_rating", label: "Quality" },
  { key: "value_rating", label: "Value" },
  { key: "shipping_rating", label: "Shipping" },
  { key: "service_rating", label: "Service" },
];

function CategoryRatings({ review }) {
  const has = CATEGORY_FIELDS.filter(
    (f) => review[f.key] && typeof review[f.key] === "number"
  );
  if (has.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-1 mt-2">
      {has.map(({ key, label }) => (
        <div key={key} className="flex items-center justify-between">
          <span className="text-xs text-gray-500">{label}</span>
          <div className="flex items-center gap-1">
            <StarRow rating={review[key]} size={3} />
            <span className="text-xs text-gray-500">{review[key]}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Reply Block ──────────────────────────────────────────────────────────────
function ReplyBlock({ replies = [] }) {
  if (!replies || replies.length === 0) return null;

  return (
    <div className="ml-4 pl-4 border-l-2 border-purple-200 space-y-2 mt-3">
      {replies.map((reply, i) => (
        <div key={reply.id || i} className="bg-purple-50 rounded-md p-3">
          <div className="flex items-center gap-2 mb-1">
            <Reply className="h-3.5 w-3.5 text-purple-500" />
            <span className="text-xs font-medium text-purple-700">
              Vendor Reply
            </span>
            {reply.created_at && (
              <span className="text-xs text-gray-400">
                · {formatReviewDate(reply.created_at)}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-700">{reply.reply_text}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Single Review Card ───────────────────────────────────────────────────────
function ReviewCard({ review, onReply, highlightNeedReply, showStatus }) {
  const [expanded, setExpanded] = useState(false);

  const reviewerName =
    review.reviewer?.display_name ||
    review.reviewer?.username ||
    review.reviewer?.full_name ||
    "Anonymous";

  const avatarUrl = review.reviewer?.avatar_url || review.reviewer?.profile_image_url;
  const initials = reviewerName.slice(0, 2).toUpperCase();

  const hasReplied =
    (review.reply_count > 0) ||
    (Array.isArray(review.replies) && review.replies.length > 0);

  const needsReply =
    review.review_status === REVIEW_STATUS.APPROVED && !hasReplied;

  const statusDisplay = formatReviewStatus(review.review_status);

  const text = review.review_text || "";
  const truncated = text.length > 200;
  const displayText =
    expanded || !truncated ? text : formatReviewText(text, 200);

  return (
    <Card
      className={`${
        highlightNeedReply && needsReply
          ? "border-orange-200 bg-orange-50/30"
          : ""
      }`}
    >
      <CardContent className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={avatarUrl} alt={reviewerName} />
              <AvatarFallback className="text-sm">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900">
                  {reviewerName}
                </span>
                {review.is_verified_purchase && (
                  <span className="flex items-center gap-0.5 text-xs text-green-600">
                    <CheckCircle className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <StarRow rating={review.rating} size={3} />
                <span className="text-xs text-gray-400">
                  {formatReviewDate(review.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Status badge */}
          {showStatus && (
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                STATUS_COLORS[review.review_status] || "bg-gray-100 text-gray-600"
              }`}
            >
              {statusDisplay.label}
            </span>
          )}
        </div>

        {/* Listing title */}
        {review.listing?.title && (
          <p className="text-xs text-gray-500 mt-2">
            Listing:{" "}
            <span className="font-medium text-gray-700">
              {review.listing.title}
            </span>
          </p>
        )}

        {/* Review title */}
        {review.title && (
          <p className="text-sm font-semibold text-gray-800 mt-2">
            {review.title}
          </p>
        )}

        {/* Review text */}
        <p className="text-sm text-gray-700 mt-2 leading-relaxed">
          {displayText}
        </p>
        {truncated && (
          <button
            onClick={() => setExpanded((e) => !e)}
            className="text-xs text-blue-600 hover:underline mt-1"
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        )}

        {/* Category ratings */}
        <CategoryRatings review={review} />

        {/* Images */}
        {Array.isArray(review.review_images) &&
          review.review_images.length > 0 && (
            <div className="flex items-center gap-1 mt-2 text-xs text-gray-500">
              <ImageIcon className="h-3.5 w-3.5" />
              {review.review_images.length} photo
              {review.review_images.length > 1 ? "s" : ""}
            </div>
          )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t">
          {/* Helpfulness */}
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <ThumbsUp className="h-3.5 w-3.5" />
              {review.helpful_count || 0}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <ThumbsDown className="h-3.5 w-3.5" />
              {review.not_helpful_count || 0}
            </span>
            {(review.helpful_count > 0 || review.not_helpful_count > 0) && (
              <span className="text-xs text-gray-400">
                {formatHelpfulnessRatio(
                  review.helpful_count,
                  review.not_helpful_count
                )}{" "}
                helpful
              </span>
            )}
            {review.reply_count > 0 && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <MessageSquare className="h-3.5 w-3.5" />
                {review.reply_count}
              </span>
            )}
          </div>

          {/* Reply button */}
          {onReply && review.review_status === REVIEW_STATUS.APPROVED && (
            <Button
              variant={needsReply ? "default" : "outline"}
              size="sm"
              onClick={() => onReply(review)}
              className="h-7 text-xs"
            >
              <Reply className="h-3.5 w-3.5 mr-1" />
              {hasReplied ? "Add Reply" : "Reply"}
            </Button>
          )}
        </div>

        {/* Existing replies */}
        <ReplyBlock replies={review.replies} />
      </CardContent>
    </Card>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
/**
 * @param {{
 *   reviews: Array,
 *   loading: boolean,
 *   pagination: { total: number, hasMore: boolean, isLoading: boolean }|null,
 *   onReply: (review: Object) => void,
 *   onLoadMore: () => void,
 *   showAllStatuses: boolean,
 *   emptyMessage: string,
 *   highlightNeedReply: boolean
 * }} props
 */
export default function ListingReviewsList({
  reviews = [],
  loading = false,
  pagination = null,
  onReply,
  onLoadMore,
  showAllStatuses = true,
  emptyMessage = "No reviews found.",
  highlightNeedReply = false,
}) {
  if (loading && reviews.length === 0) return <ReviewSkeleton />;

  if (!loading && reviews.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <MessageSquare className="h-10 w-10 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 text-sm">{emptyMessage}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {reviews.map((review) => (
        <ReviewCard
          key={review.id}
          review={review}
          onReply={onReply}
          highlightNeedReply={highlightNeedReply}
          showStatus={showAllStatuses}
        />
      ))}

      {/* Load more */}
      {pagination?.hasMore && (
        <div className="pt-2 flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={onLoadMore}
            disabled={pagination.isLoading}
            className="flex items-center gap-2"
          >
            {pagination.isLoading ? (
              "Loading…"
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Load More
              </>
            )}
          </Button>
        </div>
      )}

      {/* Summary */}
      {pagination && (
        <p className="text-xs text-center text-gray-400">
          Showing {reviews.length} of {pagination.total} reviews
        </p>
      )}
    </div>
  );
}

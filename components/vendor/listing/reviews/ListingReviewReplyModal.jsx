"use client";

/**
 * ListingReviewReplyModal
 * Modal for vendors to reply to a listing review.
 * Mirrors ShopReviewResponseModal but uses listing schemas/utils.
 */

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, Reply, AlertCircle } from "lucide-react";
import {
  formatReviewDate,
  formatReviewText,
  validateReplyData,
} from "@/lib/utils/reviews/listing-reviews";

// ─── Constants ────────────────────────────────────────────────────────────────
const REPLY_MIN = 5;
const REPLY_MAX = 1000;

// ─── Star display ─────────────────────────────────────────────────────────────
function StarRow({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`h-3.5 w-3.5 ${
            s <= Math.round(rating)
              ? "text-yellow-400 fill-yellow-400"
              : "text-gray-300"
          }`}
        />
      ))}
    </div>
  );
}

// ─── Review preview ───────────────────────────────────────────────────────────
function ReviewPreview({ review }) {
  if (!review) return null;

  const reviewerName =
    review.reviewer?.display_name ||
    review.reviewer?.username ||
    review.reviewer?.full_name ||
    "Anonymous";

  const avatarUrl =
    review.reviewer?.avatar_url || review.reviewer?.profile_image_url;
  const initials = reviewerName.slice(0, 2).toUpperCase();

  return (
    <div className="bg-gray-50 rounded-lg p-3 border">
      <div className="flex items-center gap-2 mb-2">
        <Avatar className="h-8 w-8">
          <AvatarImage src={avatarUrl} alt={reviewerName} />
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium text-gray-800">{reviewerName}</p>
          <div className="flex items-center gap-2">
            <StarRow rating={review.rating} />
            <span className="text-xs text-gray-400">
              {formatReviewDate(review.created_at)}
            </span>
          </div>
        </div>
      </div>
      {review.title && (
        <p className="text-sm font-semibold text-gray-800 mb-1">
          {review.title}
        </p>
      )}
      <p className="text-sm text-gray-600 leading-relaxed">
        {formatReviewText(review.review_text, 250)}
      </p>
      {review.listing?.title && (
        <p className="text-xs text-gray-400 mt-1">
          Listing: <span className="font-medium">{review.listing.title}</span>
        </p>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   review: Object|null,
 *   onSubmit: (reviewId: string, replyText: string) => Promise<void>,
 *   loading: boolean,
 * }} props
 */
export default function ListingReviewReplyModal({
  open,
  onOpenChange,
  review,
  onSubmit,
  loading = false,
}) {
  const [replyText, setReplyText] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Reset state when modal opens with a new review
  useEffect(() => {
    if (open) {
      setReplyText("");
      setError(null);
    }
  }, [open, review?.id]);

  const charCount = replyText.length;
  const remaining = REPLY_MAX - charCount;
  const isOverLimit = charCount > REPLY_MAX;
  const isTooShort = charCount > 0 && charCount < REPLY_MIN;

  const handleSubmit = async () => {
    const replyData = {
      review_id: review?.id,
      reply_text: replyText.trim(),
    };

    const validation = validateReplyData(replyData);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setError(firstError);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await onSubmit(review.id, replyText.trim());
      setReplyText("");
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "Failed to submit reply. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return; // prevent close mid-submit
    setReplyText("");
    setError(null);
    onOpenChange(false);
  };

  const isDisabled = submitting || loading || isOverLimit;
  const canSubmit =
    !isDisabled && replyText.trim().length >= REPLY_MIN;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Reply className="h-5 w-5 text-purple-500" />
            Reply to Review
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Review Preview */}
          <ReviewPreview review={review} />

          {/* Reply Textarea */}
          <div className="space-y-1.5">
            <Label htmlFor="reply-text">
              Your Reply
              <span className="text-gray-400 font-normal ml-1 text-xs">
                (required)
              </span>
            </Label>
            <Textarea
              id="reply-text"
              value={replyText}
              onChange={(e) => {
                setReplyText(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Write a professional, helpful reply to this customer's review…"
              rows={5}
              className={`resize-none ${
                isOverLimit
                  ? "border-red-400 focus-visible:ring-red-400"
                  : isTooShort
                  ? "border-yellow-400"
                  : ""
              }`}
              disabled={submitting || loading}
            />

            {/* Character count */}
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-400">
                Min {REPLY_MIN} · Max {REPLY_MAX} characters
              </p>
              <span
                className={`text-xs font-medium ${
                  isOverLimit
                    ? "text-red-500"
                    : remaining < 100
                    ? "text-orange-500"
                    : "text-gray-400"
                }`}
              >
                {charCount} / {REPLY_MAX}
              </span>
            </div>
          </div>

          {/* Error */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Tips */}
          <div className="bg-blue-50 rounded-lg p-3">
            <p className="text-xs font-medium text-blue-700 mb-1">
              Tips for a great reply
            </p>
            <ul className="text-xs text-blue-600 space-y-0.5 list-disc list-inside">
              <li>Thank the customer for their review</li>
              <li>Address any specific concerns they raised</li>
              <li>Keep it professional and helpful</li>
              <li>Invite them to reach out for further assistance</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="min-w-[100px]"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full" />
                Posting…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Reply className="h-4 w-4" />
                Post Reply
              </span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Review Response Modal - Modal for shop owners to respond to reviews
 * Includes validation and rich text input
 */

"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Utils and Validation
import { validateReviewResponse } from "@/lib/schemas/reviews/shop-review";
import { TEXT_LIMITS, formatReviewForDisplay } from "@/lib/utils/reviews/shop-reviews";

// Icons
import { 
  Star, 
  User, 
  MessageSquare, 
  CheckCircle,
  AlertCircle,
  Send
} from "lucide-react";

export default function ReviewResponseModal({
  open = false,
  onOpenChange,
  review = null,
  onSubmit,
  loading = false,
}) {
  const [responseText, setResponseText] = useState("");
  const [validationError, setValidationError] = useState(null);
  const [charCount, setCharCount] = useState(0);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!open) {
      setResponseText("");
      setValidationError(null);
      setCharCount(0);
    }
  }, [open]);

  // Update character count
  useEffect(() => {
    setCharCount(responseText.length);
  }, [responseText]);

  // Handle input change with real-time validation
  const handleInputChange = (value) => {
    setResponseText(value);
    
    // Clear previous validation error when user starts typing
    if (validationError) {
      setValidationError(null);
    }

    // Real-time validation
    const validation = validateReviewResponse({ responseText: value });
    if (!validation.success && value.trim().length > 0) {
      const errors = validation.error.flatten().fieldErrors;
      if (errors.responseText) {
        setValidationError(errors.responseText[0]);
      }
    }
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate input
    const validation = validateReviewResponse({ responseText });
    if (!validation.success) {
      const errors = validation.error.flatten().fieldErrors;
      if (errors.responseText) {
        setValidationError(errors.responseText[0]);
      }
      return;
    }

    // Submit response
    onSubmit(review.id, validation.data.responseText);
  };

  // Handle modal close
  const handleClose = () => {
    if (loading) return; // Prevent closing during submission
    onOpenChange(false);
  };

  // Format review for display
  const formattedReview = review ? formatReviewForDisplay(review) : null;

  // Calculate remaining characters
  const remainingChars = TEXT_LIMITS.RESPONSE_MAX - charCount;
  const isNearLimit = remainingChars <= 100;
  const isOverLimit = remainingChars < 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Respond to Review
          </DialogTitle>
          <DialogDescription>
            Write a thoughtful response to address the customer's feedback.
          </DialogDescription>
        </DialogHeader>

        {formattedReview && (
          <div className="space-y-6">
            {/* Original Review Display */}
            <div className="p-4 bg-gray-50 rounded-lg border">
              <div className="flex items-start gap-4 mb-4">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={formattedReview.profiles?.avatar_url} />
                  <AvatarFallback>
                    <User className="h-5 w-5" />
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-gray-900">
                        {formattedReview.profiles?.display_name || 'Anonymous User'}
                      </h4>
                      {formattedReview.is_verified_purchase && (
                        <Badge variant="secondary" className="text-xs">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < formattedReview.rating 
                              ? 'text-yellow-500 fill-current' 
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                      <span className="text-sm font-medium ml-1">
                        {formattedReview.rating}
                      </span>
                    </div>
                  </div>

                  {formattedReview.title && (
                    <h5 className="font-medium text-gray-900 mb-2">
                      {formattedReview.title}
                    </h5>
                  )}

                  {formattedReview.review_text && (
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {formattedReview.review_text}
                    </p>
                  )}

                  <div className="flex items-center gap-2 mt-3 text-sm text-gray-600">
                    <span>{formattedReview.timeAgo}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Response Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="response" className="flex items-center justify-between">
                  <span>Your Response</span>
                  <span className={`text-xs ${
                    isOverLimit ? 'text-red-500' : 
                    isNearLimit ? 'text-orange-500' : 
                    'text-gray-500'
                  }`}>
                    {charCount}/{TEXT_LIMITS.RESPONSE_MAX}
                  </span>
                </Label>
                
                <Textarea
                  id="response"
                  placeholder="Write a professional and helpful response to this review..."
                  value={responseText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  disabled={loading}
                  rows={6}
                  className={`resize-none ${
                    validationError ? 'border-red-300 focus:border-red-500' : ''
                  }`}
                />

                {/* Character Limit Warning */}
                {isNearLimit && !isOverLimit && (
                  <p className="text-xs text-orange-600">
                    {remainingChars} characters remaining
                  </p>
                )}

                {isOverLimit && (
                  <p className="text-xs text-red-600">
                    {Math.abs(remainingChars)} characters over limit
                  </p>
                )}
              </div>

              {/* Validation Error */}
              {validationError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{validationError}</AlertDescription>
                </Alert>
              )}

              {/* Response Guidelines */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Response Guidelines:</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Thank the customer for their feedback</li>
                  <li>• Address specific concerns mentioned in the review</li>
                  <li>• Offer solutions or explanations when appropriate</li>
                  <li>• Keep the tone professional and friendly</li>
                  <li>• Invite further communication if needed</li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                
                <Button
                  type="submit"
                  disabled={loading || !responseText.trim() || isOverLimit || validationError}
                  className="w-full sm:w-auto flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Posting Response...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Post Response
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

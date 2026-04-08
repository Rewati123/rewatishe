/**
 * Reviews List Component - Displays paginated list of reviews
 * Handles different view modes and user interactions
 */

"use client";

import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Utils
import { 
  formatReviewForDisplay, 
  getReviewStatusBadge,
  calculateHelpfulness,
  REVIEWS_STATUS
} from "@/lib/utils/reviews/shop-reviews";

// Icons
import { 
  Star, 
  MessageSquare, 
  ThumbsUp, 
  ThumbsDown, 
  Calendar,
  User,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

export default function ReviewsList({ 
  reviews = [], 
  loading = false,
  pagination = {},
  onRespond = null,
  onLoadMore = null,
  showAllStatuses = true,
  emptyMessage = "No reviews found.",
  highlightNeedResponse = false,
}) {
  const [expandedReviews, setExpandedReviews] = useState(new Set());

  // Format and sort reviews
  const formattedReviews = useMemo(() => {
    return reviews.map(formatReviewForDisplay);
  }, [reviews]);

  // Toggle review expansion
  const toggleReviewExpansion = (reviewId) => {
    const newExpanded = new Set(expandedReviews);
    if (newExpanded.has(reviewId)) {
      newExpanded.delete(reviewId);
    } else {
      newExpanded.add(reviewId);
    }
    setExpandedReviews(newExpanded);
  };

  // Render loading state
  if (loading && reviews.length === 0) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-8 w-24" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Render empty state
  if (!loading && formattedReviews.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 sm:p-12 text-center">
          <MessageSquare className="h-12 w-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Reviews</h3>
          <p className="text-gray-600">{emptyMessage}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Reviews List */}
      {formattedReviews.map((review) => {
        const isExpanded = expandedReviews.has(review.id);
        const statusInfo = getReviewStatusBadge(review.REVIEWS_STATUS);
        const helpfulness = calculateHelpfulness(review);
        const needsResponse = review.REVIEWS_STATUS === REVIEWS_STATUS.APPROVED && !review.hasResponse;

        return (
          <Card 
            key={review.id}
            className={`transition-all duration-200 hover:shadow-md ${
              highlightNeedResponse && needsResponse ? 'ring-2 ring-orange-200 bg-orange-50' : ''
            }`}
          >
            <CardContent className="p-4 sm:p-6">
              <div className="space-y-4">
                {/* Review Header */}
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  {/* User Avatar */}
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={review.profiles?.avatar_url} />
                    <AvatarFallback>
                      <User className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    {/* User and Rating Info */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-gray-900 truncate">
                          {review.profiles?.display_name || 'Anonymous User'}
                        </h4>
                        {review.is_verified_purchase && (
                          <Badge variant="secondary" className="text-xs">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Rating */}
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < review.rating 
                                  ? 'text-yellow-500 fill-current' 
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                          <span className="text-sm font-medium ml-1">
                            {review.rating}
                          </span>
                        </div>

                        {/* Status Badge */}
                        {showAllStatuses && (
                          <Badge 
                            variant={statusInfo.color === 'green' ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {statusInfo.icon} {statusInfo.text}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Review Title */}
                    {review.title && (
                      <h5 className="font-medium text-gray-900 mb-2 line-clamp-2">
                        {review.title}
                      </h5>
                    )}

                    {/* Review Text */}
                    {review.review_text && (
                      <div className="text-gray-700 mb-3">
                        <p className={`whitespace-pre-wrap ${
                          isExpanded ? '' : 'line-clamp-3'
                        }`}>
                          {review.review_text}
                        </p>
                        
                        {review.review_text.length > 200 && (
                          <button
                            onClick={() => toggleReviewExpansion(review.id)}
                            className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-1"
                          >
                            {isExpanded ? 'Show less' : 'Read more'}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Category Ratings */}
                    {review.categoryRatings && review.categoryRatings.length > 0 && (
                      <div className="flex flex-wrap gap-3 mb-3">
                        {review.categoryRatings.map((category) => (
                          <div key={category.key} className="flex items-center gap-1 text-sm">
                            <span className="text-gray-600">{category.icon}</span>
                            <span className="text-gray-700">{category.label}:</span>
                            <div className="flex items-center">
                              {Array.from({ length: category.rating }).map((_, i) => (
                                <Star key={i} className="h-3 w-3 text-yellow-500 fill-current" />
                              ))}
                              <span className="ml-1 font-medium">{category.rating}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Review Footer */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t">
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          <span>{review.timeAgo}</span>
                        </div>
                        
                        {helpfulness.total > 0 && (
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <ThumbsUp className="h-4 w-4" />
                              <span>{helpfulness.helpful}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <ThumbsDown className="h-4 w-4" />
                              <span>{helpfulness.notHelpful}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2">
                        {needsResponse && onRespond && (
                          <Button 
                            size="sm" 
                            onClick={() => onRespond(review)}
                            className="flex items-center gap-1"
                          >
                            <MessageSquare className="h-4 w-4" />
                            Respond
                          </Button>
                        )}
                        
                        {review.hasResponse && (
                          <Badge variant="outline" className="text-xs">
                            <MessageSquare className="h-3 w-3 mr-1" />
                            Responded
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Shop Response */}
                    {review.shop_review_responses && review.shop_review_responses.length > 0 && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                        <div className="flex items-center gap-2 mb-2">
                          <MessageSquare className="h-4 w-4 text-blue-600" />
                          <span className="font-medium text-blue-900">Shop Response</span>
                        </div>
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {review.shop_review_responses[0].response_text}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      {/* Load More Button */}
      {pagination?.hasMore && onLoadMore && (
        <div className="text-center pt-4">
          <Button 
            variant="outline" 
            onClick={onLoadMore}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {loading ? "Loading..." : "Load More Reviews"}
          </Button>
        </div>
      )}
    </div>
  );
}

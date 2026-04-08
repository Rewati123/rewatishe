'use client';

import { useState } from 'react';
import { Star, User, MessageSquare, Shield, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

// Individual review item component
function ReviewItem({ review, compact = false }) {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const renderStars = (rating) => {
    return [...Array(5)].map((_, index) => (
      <Star
        key={index}
        className={`w-3 h-3 ${
          index < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  if (compact) {
    return (
      <div className="p-2 bg-gray-50 rounded text-xs">
        <div className="flex items-center gap-1 mb-1">
          <div className="flex">{renderStars(review.rating)}</div>
          {review.is_verified_purchase && (
            <Shield className="w-3 h-3 text-green-500" title="Verified Purchase" />
          )}
        </div>
        <p className="text-gray-700 line-clamp-2">
          {review.title || review.review_text}
        </p>
        <p className="text-gray-500 mt-1">{formatDate(review.created_at)}</p>
      </div>
    );
  }

  return (
    <div className="border-b border-gray-200 pb-4 last:border-b-0">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="flex">{renderStars(review.rating)}</div>
          <span className="text-sm font-medium">{review.rating}/5</span>
          {review.is_verified_purchase && (
            <Badge variant="outline" className="text-xs gap-1">
              <Shield className="w-3 h-3" />
              Verified
            </Badge>
          )}
        </div>
        <span className="text-xs text-gray-500">{formatDate(review.created_at)}</span>
      </div>
      
      {review.title && (
        <h4 className="font-medium text-sm mb-1">{review.title}</h4>
      )}
      
      <p className="text-sm text-gray-700 mb-2">{review.review_text}</p>
      
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <User className="w-3 h-3" />
        <span>Anonymous User</span>
      </div>
    </div>
  );
}

// Compact reviews preview for ProductCard
export function CompactReviewsPreview({ reviews, totalReviews, averageRating }) {
  if (!reviews || reviews.length === 0) {
    return (
      <div className="text-xs text-gray-500 text-center py-2">
        No reviews yet
      </div>
    );
  }

  // Show only the most recent 2 reviews in compact mode
  const recentReviews = reviews
    .filter(review => review.review_status === 'approved')
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 2);

  return (
    <div className="space-y-1">
      {recentReviews.map(review => (
        <ReviewItem key={review.id} review={review} compact />
      ))}
      {totalReviews > 2 && (
        <div className="text-xs text-brand text-center pt-1">
          +{totalReviews - 2} more reviews
        </div>
      )}
    </div>
  );
}

// Full reviews modal
export function ReviewsModal({ reviews, totalReviews, averageRating, productTitle }) {
  const [showAll, setShowAll] = useState(false);
  
  const approvedReviews = reviews?.filter(review => 
    review.review_status === 'approved'
  ) || [];
  
  const displayReviews = showAll 
    ? approvedReviews 
    : approvedReviews.slice(0, 5);

  const renderStars = (rating) => {
    return [...Array(5)].map((_, index) => (
      <Star
        key={index}
        className={`w-4 h-4 ${
          index < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="p-0 h-auto text-xs">
          <span>View all reviews</span>
          <ChevronRight className="w-3 h-3 ml-1" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Reviews for {productTitle}
          </DialogTitle>
          <DialogDescription>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <div className="flex">{renderStars(Math.round(averageRating || 0))}</div>
                <span className="font-medium">{averageRating?.toFixed(1) || 'N/A'}</span>
                <span className="text-gray-500">({totalReviews} reviews)</span>
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {displayReviews.length > 0 ? (
            <>
              {displayReviews.map(review => (
                <ReviewItem key={review.id} review={review} />
              ))}
              
              {!showAll && approvedReviews.length > 5 && (
                <Button 
                  variant="outline" 
                  onClick={() => setShowAll(true)}
                  className="w-full"
                >
                  Show {approvedReviews.length - 5} more reviews
                </Button>
              )}
            </>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No reviews available yet</p>
              <p className="text-sm">Be the first to review this product!</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Main reviews preview component
export default function ReviewsPreview({ 
  reviews, 
  totalReviews, 
  averageRating, 
  productTitle,
  mode = 'compact' // 'compact' | 'full' | 'modal'
}) {
  if (mode === 'compact') {
    return (
      <CompactReviewsPreview 
        reviews={reviews}
        totalReviews={totalReviews}
        averageRating={averageRating}
      />
    );
  }

  if (mode === 'modal') {
    return (
      <ReviewsModal
        reviews={reviews}
        totalReviews={totalReviews}
        averageRating={averageRating}
        productTitle={productTitle}
      />
    );
  }

  // Full mode - render all reviews inline
  const approvedReviews = reviews?.filter(review => 
    review.review_status === 'approved'
  ) || [];

  return (
    <div className="space-y-4">
      {approvedReviews.map(review => (
        <ReviewItem key={review.id} review={review} />
      ))}
    </div>
  );
}

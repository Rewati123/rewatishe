"use client";

import { useState, useEffect } from 'react';
import { Star, User, CheckCircle } from 'lucide-react';
import { RatingService } from '@/lib/services/rating-service';
import RatingDisplay from './RatingDisplay';

export default function ReviewList({ listingId, shopId, type = 'listing' }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        let data;
        if (type === 'listing' && listingId) {
          data = await RatingService.getListingRatings(listingId);
        } else if (type === 'shop' && shopId) {
          data = await RatingService.getShopRatings(shopId);
        }
        setReviews(data || []);
      } catch (error) {
        console.error('Error fetching reviews:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [listingId, shopId, type]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-1/4 mb-1"></div>
                <div className="h-3 bg-gray-200 rounded w-1/3"></div>
              </div>
            </div>
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <Star className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">No reviews yet</p>
        <p className="text-sm text-gray-400">Be the first to leave a review!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {reviews.map((review) => (
        <div key={review.id} className="border-b border-gray-100 pb-6 last:border-b-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
              {review.profiles?.avatar_url ? (
                <img 
                  src={review.profiles.avatar_url} 
                  alt={review.profiles.full_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-5 h-5 text-gray-400" />
              )}
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm">
                  {review.profiles?.full_name || 'Anonymous'}
                </span>
                {review.is_verified_purchase && (
                  <div className="flex items-center gap-1 text-green-600">
                    <CheckCircle className="w-3 h-3" />
                    <span className="text-xs">Verified Purchase</span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2 mb-2">
                <RatingDisplay 
                  rating={review.rating} 
                  size="xs" 
                  showCount={false}
                />
                <span className="text-xs text-gray-500">
                  {new Date(review.created_at).toLocaleDateString()}
                </span>
              </div>
              
              {review.title && (
                <h4 className="font-medium text-sm mb-2">{review.title}</h4>
              )}
              
              <p className="text-sm text-gray-700 mb-3">{review.review_text}</p>
              
              {/* Detailed ratings for listings */}
              {type === 'listing' && (review.quality_rating || review.value_rating || review.shipping_rating || review.service_rating) && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {review.quality_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Quality:</span>
                      <RatingDisplay rating={review.quality_rating} size="xs" showCount={false} />
                    </div>
                  )}
                  {review.value_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Value:</span>
                      <RatingDisplay rating={review.value_rating} size="xs" showCount={false} />
                    </div>
                  )}
                  {review.shipping_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Shipping:</span>
                      <RatingDisplay rating={review.shipping_rating} size="xs" showCount={false} />
                    </div>
                  )}
                  {review.service_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Service:</span>
                      <RatingDisplay rating={review.service_rating} size="xs" showCount={false} />
                    </div>
                  )}
                </div>
              )}
              
              {/* Detailed ratings for shops */}
              {type === 'shop' && (review.product_quality_rating || review.customer_service_rating || review.shipping_speed_rating || review.value_for_money_rating) && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {review.product_quality_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Quality:</span>
                      <RatingDisplay rating={review.product_quality_rating} size="xs" showCount={false} />
                    </div>
                  )}
                  {review.customer_service_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Service:</span>
                      <RatingDisplay rating={review.customer_service_rating} size="xs" showCount={false} />
                    </div>
                  )}
                  {review.shipping_speed_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Shipping:</span>
                      <RatingDisplay rating={review.shipping_speed_rating} size="xs" showCount={false} />
                    </div>
                  )}
                  {review.value_for_money_rating && (
                    <div className="flex items-center gap-1">
                      <span className="text-gray-500">Value:</span>
                      <RatingDisplay rating={review.value_for_money_rating} size="xs" showCount={false} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
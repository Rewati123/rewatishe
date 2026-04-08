"use client";

import { memo } from "react";
import { Star } from "lucide-react";

/**
 * Shop Reviews Tab Component - Displays reviews with summary
 */
const ShopReviewsTab = memo(({ reviews, reviewStats, reviewsLoading, shopName }) => {
  if (reviewsLoading) {
    return (
      <div className="max-w-4xl">
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto mb-4"></div>
          <p className="text-gray-600">Loading reviews...</p>
        </div>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="max-w-4xl">
        <div className="text-center py-16">
          <Star className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No reviews yet
          </h3>
          <p className="text-gray-500">
            Be the first to review items from this shop!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="space-y-6">
        {/* Review Summary */}
        {reviewStats?.total_reviews > 0 && (
          <ReviewSummary reviewStats={reviewStats} />
        )}

        {/* Individual Reviews */}
        <div className="space-y-6">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} shopName={shopName} />
          ))}
        </div>
      </div>
    </div>
  );
});

ShopReviewsTab.displayName = "ShopReviewsTab";

/**
 * Review Summary Component
 */
const ReviewSummary = memo(({ reviewStats }) => (
  <div className="bg-gray-50 rounded-lg p-6">
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="text-xl font-semibold text-gray-900">
          Customer Reviews
        </h3>
        <p className="text-gray-600">{reviewStats.total_reviews} reviews</p>
      </div>
      <div className="text-center">
        <div className="text-3xl font-bold text-gray-900">
          {reviewStats.average_rating}
        </div>
        <div className="flex items-center justify-center mb-1">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`w-5 h-5 ${
                i < Math.floor(reviewStats.average_rating)
                  ? "text-yellow-400 fill-current"
                  : "text-gray-300"
              }`}
            />
          ))}
        </div>
        <p className="text-sm text-gray-500">out of 5</p>
      </div>
    </div>

    {/* Rating Distribution */}
    <RatingDistribution reviewStats={reviewStats} />
  </div>
));

ReviewSummary.displayName = "ReviewSummary";

/**
 * Rating Distribution Component
 */
const RatingDistribution = memo(({ reviewStats }) => (
  <div className="space-y-2">
    {[5, 4, 3, 2, 1].map((rating) => (
      <div key={rating} className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-700 w-6">{rating}</span>
        <Star className="w-4 h-4 text-yellow-400 fill-current" />
        <div className="flex-1 bg-gray-200 rounded-full h-2">
          <div
            className="bg-yellow-400 h-2 rounded-full"
            style={{
              width: `${reviewStats.rating_percentages?.[rating] || 0}%`,
            }}
          ></div>
        </div>
        <span className="text-sm text-gray-600 w-12 text-right">
          {reviewStats.rating_distribution?.[rating] || 0}
        </span>
      </div>
    ))}
  </div>
));

RatingDistribution.displayName = "RatingDistribution";

/**
 * Individual Review Card Component
 */
const ReviewCard = memo(({ review, shopName }) => (
  <div className="border-b border-gray-200 pb-6">
    <div className="flex items-start gap-4">
      <img
        src={review.reviewer_avatar || "/placeholder.svg"}
        alt={review.reviewer_name}
        className="w-12 h-12 rounded-full object-cover"
      />
      <div className="flex-1">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="font-medium text-gray-900">{review.reviewer_name}</h4>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < review.rating
                        ? "text-yellow-400 fill-current"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              {review.is_verified_purchase && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  Verified Purchase
                </span>
              )}
            </div>
          </div>
          <span className="text-sm text-gray-500">
            {new Date(review.created_at).toLocaleDateString()}
          </span>
        </div>

        {review.title && (
          <h5 className="font-medium text-gray-900 mb-2">{review.title}</h5>
        )}

        {review.review_text && (
          <p className="text-gray-700 leading-relaxed mb-3">
            {review.review_text}
          </p>
        )}

        {/* Additional Ratings */}
        <AdditionalRatings review={review} />

        {/* Shop Response */}
        {review.has_response && review.response && (
          <ShopResponse response={review.response} shopName={shopName} />
        )}
      </div>
    </div>
  </div>
));

ReviewCard.displayName = "ReviewCard";

/**
 * Additional Ratings Component
 */
const AdditionalRatings = memo(({ review }) => {
  if (
    !review.product_quality_rating &&
    !review.customer_service_rating &&
    !review.shipping_speed_rating &&
    !review.value_for_money_rating
  ) {
    return null;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 mb-3">
      {review.product_quality_rating && (
        <div>
          <span className="font-medium">Quality:</span>{" "}
          {review.product_quality_rating}/5
        </div>
      )}
      {review.customer_service_rating && (
        <div>
          <span className="font-medium">Service:</span>{" "}
          {review.customer_service_rating}/5
        </div>
      )}
      {review.shipping_speed_rating && (
        <div>
          <span className="font-medium">Shipping:</span>{" "}
          {review.shipping_speed_rating}/5
        </div>
      )}
      {review.value_for_money_rating && (
        <div>
          <span className="font-medium">Value:</span>{" "}
          {review.value_for_money_rating}/5
        </div>
      )}
    </div>
  );
});

AdditionalRatings.displayName = "AdditionalRatings";

/**
 * Shop Response Component
 */
const ShopResponse = memo(({ response, shopName }) => (
  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
    <div className="flex items-center gap-2 mb-2">
      <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-medium">
        {shopName?.charAt(0).toUpperCase()}
      </div>
      <div>
        <span className="font-medium text-gray-900">{shopName}</span>
        <span className="text-sm text-gray-500 ml-2">
          {new Date(response.created_at).toLocaleDateString()}
        </span>
      </div>
    </div>
    <p className="text-gray-700">{response.response_text}</p>
  </div>
));

ShopResponse.displayName = "ShopResponse";

export default ShopReviewsTab;

"use client";

import { Check, Circle, Clock, Star } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

const statusOrder = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

const statusLabels = {
  pending: "Order Placed",
  confirmed: "Order Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
};

export default function OrderDetailsTimeline({ 
  order, 
  statusHistory, 
  currentStatus, 
  estimatedDelivery,
  onReviewClick,
  showReviewPrompt 
}) {
  const [orderItemsWithReviews, setOrderItemsWithReviews] = useState([]);
  const [loading, setLoading] = useState(false);

  // Support either being passed a full `order` object or individual props
  const localOrder = order || {};

  const history =
    statusHistory || localOrder.status_history || localOrder.statusHistory || [];

  const current =
    currentStatus || localOrder.order_status || localOrder.orderStatus || null;

  const estDelivery =
    estimatedDelivery || localOrder.estimated_delivery_date || localOrder.estimatedDeliveryDate || null;

  const statusHistoryNormalized = Array.isArray(history) ? history : [];
  const currentStatusIndex = statusOrder.indexOf(current);

  // Check if order is delivered
  const isDelivered = current === "delivered";
  
  // Fetch review status for items
  useEffect(() => {
    const fetchReviewStatus = async () => {
      const items = localOrder.order_items || [];
      
      if (!items.length || !isDelivered) {
        setOrderItemsWithReviews(items);
        return;
      }

      setLoading(true);
      
      try {
        // Get current user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError || !user) {
          console.log("No user logged in or error:", userError);
          setOrderItemsWithReviews(items);
          setLoading(false);
          return;
        }

        // Get all listing IDs from items
        const listingIds = items
          .map(item => item.listing_id || item.product_id)
          .filter(Boolean);

        if (listingIds.length === 0) {
          setOrderItemsWithReviews(items);
          setLoading(false);
          return;
        }

        // Query to check which items have reviews
        const { data: reviews, error } = await supabase
          .from('listing_reviews')
          .select('listing_id')
          .in('listing_id', listingIds)
          .eq('reviewer_id', user.id);

        if (error) {
          console.error("Error fetching review status:", error);
          setOrderItemsWithReviews(items);
          setLoading(false);
          return;
        }

        // Create a set of listing IDs that have reviews
        const reviewedListingIds = new Set(
          (reviews || []).map(review => review.listing_id)
        );

        // Map items with review status
        const itemsWithStatus = items.map((item) => {
          const listingId = item.listing_id || item.product_id;
          return {
            ...item,
            has_review: reviewedListingIds.has(listingId),
            listing_id: listingId
          };
        });

        setOrderItemsWithReviews(itemsWithStatus);
      } catch (error) {
        console.error("Unexpected error:", error);
        setOrderItemsWithReviews(items);
      } finally {
        setLoading(false);
      }
    };

    fetchReviewStatus();
  }, [localOrder.order_items, isDelivered]);

  // Use items with review status
  const orderItems = orderItemsWithReviews.length ? orderItemsWithReviews : (localOrder.order_items || []);
  const totalItems = orderItems.length;
  const reviewedItems = orderItems.filter(item => item.has_review).length;
  const allItemsReviewed = totalItems > 0 && reviewedItems === totalItems;
  const hasUnreviewedItems = isDelivered && !allItemsReviewed;

  // Merge status order with history
  const timelineSteps = statusOrder.map((status) => {
    const historyItem = statusHistoryNormalized.find((h) => h.status === status);
    const stepIndex = statusOrder.indexOf(status);
    const isCompleted = stepIndex <= currentStatusIndex;
    const isCurrent = stepIndex === currentStatusIndex;

    return {
      status,
      label: statusLabels[status] || status.charAt(0).toUpperCase() + status.slice(1),
      timestamp: historyItem?.created_at,
      isCompleted,
      isCurrent,
    };
  });

  return (
    <div className="bg-white rounded-lg p-6 border border-gray-200">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">
        Order Timeline
      </h2>

      <div className="space-y-6">
        {timelineSteps.map((step, index) => (
          <div key={`timeline-${step.status}-${index}`} className="relative flex gap-4">
            {/* Timeline line */}
            {index < timelineSteps.length - 1 && (
              <div
                className={`absolute left-[15px] top-8 w-[2px] h-full ${
                  step.isCompleted ? "bg-brand" : "bg-gray-300"
                }`}
                style={{ height: `calc(100% - 2rem)` }}
              />
            )}

            {/* Status icon */}
            <div className="relative flex-shrink-0">
              {step.isCompleted ? (
                <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center">
                  <Check className="w-5 h-5 text-white" />
                </div>
              ) : step.isCurrent ? (
                <div className="w-8 h-8 rounded-full bg-blue-100 border-2 border-brand flex items-center justify-center">
                  <Clock className="w-4 h-4 text-brand" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                  <Circle className="w-4 h-4 text-gray-400" />
                </div>
              )}
            </div>

            {/* Status details */}
            <div className="flex-1 pb-6">
              <div className="flex items-center justify-between">
                <h3
                  className={`font-medium ${
                    step.isCompleted || step.isCurrent
                      ? "text-gray-900"
                      : "text-gray-500"
                  }`}
                >
                  {step.label}
                </h3>
                {step.timestamp && (
                  <span className="text-sm text-gray-600">
                    {new Date(step.timestamp).toLocaleString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                )}
              </div>
              
              {/* Current status message */}
              {step.isCurrent && !localOrder.is_final && step.status !== "delivered" && (
                <p className="text-sm text-gray-600 mt-1">
                  Your order is currently being {step.status}
                </p>
              )}

              {/* Delivered status with review progress */}
              {step.status === "delivered" && step.isCompleted && (
                <div className="mt-2">
                  {loading ? (
                    <div className="inline-flex items-center gap-1 text-sm text-gray-400 bg-gray-50 px-3 py-1 rounded-full">
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-brand rounded-full animate-spin" />
                      <span>Checking reviews...</span>
                    </div>
                  ) : allItemsReviewed ? (
                    <div className="inline-flex items-center gap-1 text-sm text-green-600 bg-green-50 px-3 py-1 rounded-full">
                      <Check className="w-4 h-4" />
                      <span>All items reviewed - Thank you!</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        const unreviewedItem = orderItems.find(item => !item.has_review);
                        const itemToReview = unreviewedItem || orderItems[0];
                        
                        console.log("Item to review from timeline:", itemToReview);
                        
                        onReviewClick({
                          ...itemToReview,
                          product_id: itemToReview.product_id || itemToReview.id || itemToReview.listing_id,
                          product_title: itemToReview.product_title || itemToReview.name,
                          product_name: itemToReview.product_name || itemToReview.name,
                          product_image: itemToReview.product_image || itemToReview.image,
                          shop_id: localOrder?.shop_id || itemToReview.vendor_id || localOrder?.vendor_id,
                          id: itemToReview.id,
                          order_item_id: itemToReview.order_item_id,
                          listing_id: itemToReview.listing_id
                        });
                      }}
                      className="inline-flex items-center gap-1 text-sm text-brand hover:text-brand/80 transition-colors font-medium"
                    >
                      <Star className="w-4 h-4" />
                      <span>Leave a review ({reviewedItems}/{totalItems} completed)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Estimated Delivery */}
      {estDelivery && !localOrder.is_final && current !== "delivered" && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-gray-700 font-medium">
              Estimated Delivery
            </span>
            <span className="text-gray-900 font-semibold">
              {new Date(estDelivery).toLocaleDateString(
                "en-US",
                { weekday: "short", year: "numeric", month: "short", day: "numeric" }
              )}
            </span>
          </div>
        </div>
      )}

      {/* Review Summary Banner - Only show if there are unreviewed items */}
 {hasUnreviewedItems && showReviewPrompt && !loading && (
  <div key="review-banner" className="mt-6 pt-6 border-t border-gray-200">
    <div className="bg-gradient-to-r from-brand/5 to-brand/10 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <Star className="w-5 h-5 text-brand" />
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-gray-900 mb-1">
            Share Your Feedback
          </h3>
          <p className="text-sm text-gray-600 mb-3">
            You've reviewed {reviewedItems} of {totalItems} items. Your reviews help other shoppers make better decisions.
          </p>
          
          {/* Review Progress Bar */}
          <div className="w-full h-2 bg-gray-200 rounded-full mb-4">
            <div 
              className="h-full bg-brand rounded-full transition-all duration-500"
              style={{ width: `${(reviewedItems / totalItems) * 100}%` }}
            />
          </div>

          {/* Items needing review */}
          {orderItems.some(item => !item.has_review) && (
            <div className="space-y-3">
              <p className="text-xs font-medium text-gray-700">Items waiting for your review:</p>
              <div className="space-y-2">
                {orderItems.map((item) => (
                  !item.has_review && (
                    <button
                      key={`review-item-${item.id || item.order_item_id || item.product_id}`}
                      onClick={() => {
                        console.log("Item from banner:", item);
                        onReviewClick({
                          ...item,
                          product_id: item.product_id || item.id || item.listing_id,
                          product_title: item.product_title || item.name,
                          product_name: item.product_name || item.name,
                          product_image: item.product_image || item.image,
                          shop_id: localOrder?.shop_id || item.vendor_id || localOrder?.vendor_id,
                          listing_id: item.listing_id
                        });
                      }}
                      className="w-full flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-lg hover:border-brand hover:shadow-sm transition-all group"
                    >
                      {/* Product Image */}
                      <div className="w-12 h-12 flex-shrink-0 bg-gray-100 rounded-md overflow-hidden">
                        {item.product_image ? (
                          <img 
                            src={item.product_image} 
                            alt={item.product_title || "Product"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-xs text-gray-400">No img</span>
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 min-w-0 text-left">
                        <h4 className="text-sm font-medium text-gray-900 group-hover:text-brand transition-colors line-clamp-1">
                          {item.product_title || item.product_name || "Product"}
                        </h4>
                        {item.variant_title && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            {item.variant_title}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-500">
                            Qty: {item.quantity}
                          </span>
                          {item.unit_price && (
                            <>
                              <span className="text-xs text-gray-300">•</span>
                              <span className="text-xs text-gray-500">
                                ₹{item.unit_price}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Review Button */}
                      <div className="flex-shrink-0">
                        <span className="inline-flex items-center gap-1 text-xs text-brand bg-brand/5 px-3 py-1.5 rounded-full group-hover:bg-brand group-hover:text-white transition-colors">
                          <Star className="w-3 h-3" />
                          Write Review
                        </span>
                      </div>
                    </button>
                  )
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
)}
      {/* Loading state for banner */}
      {loading && showReviewPrompt && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-center">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 border-2 border-gray-300 border-t-brand rounded-full animate-spin" />
              <span className="text-sm text-gray-600">Checking review status...</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
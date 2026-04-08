"use client";

import Image from "next/image";
import { Package, Star, Check } from "lucide-react";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

const itemStatusColors = {
  pending: "text-yellow-600 bg-yellow-50",
  confirmed: "text-blue-600 bg-blue-50",
  processing: "text-purple-600 bg-purple-50",
  shipped: "text-indigo-600 bg-indigo-50",
  delivered: "text-green-600 bg-green-50",
  cancelled: "text-red-600 bg-red-50",
  refunded: "text-gray-600 bg-gray-50",
};

export default function OrderItemsList({ 
  order, 
  items: itemsProp, 
  currency,
  orderStatus,
  onReviewClick 
}) {
  const [itemsWithReviewStatus, setItemsWithReviewStatus] = useState([]);
  const [loading, setLoading] = useState(false);

  // Support either being passed a full `order` object or individual props
  const items = itemsProp || order?.order_items || order?.items || [];
  const currCurrency = currency || order?.currency || "INR";
  const currentOrderStatus = orderStatus || order?.order_status;
  const isDelivered = currentOrderStatus === "delivered";

  // Fetch review status for items when component mounts or items change
  useEffect(() => {
    const fetchReviewStatus = async () => {
      if (!items.length || !isDelivered) {
        setItemsWithReviewStatus(items);
        return;
      }

      setLoading(true);
      
      try {
        // Get current user
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError || !user) {
          console.log("No user logged in or error:", userError);
          setItemsWithReviewStatus(items);
          setLoading(false);
          return;
        }

        // Get all listing IDs from items and filter out undefined/null
        const listingIds = items
          .map(item => item.listing_id || item.product_id)
          .filter(id => id && typeof id === 'string' && id.trim() !== '');

        console.log("Valid listing IDs:", listingIds);

        if (listingIds.length === 0) {
          console.log("No valid listing IDs found");
          setItemsWithReviewStatus(items);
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
          console.error("Error fetching review status:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code
          });
          setItemsWithReviewStatus(items);
          setLoading(false);
          return;
        }

        console.log("Reviews found:", reviews);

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

        setItemsWithReviewStatus(itemsWithStatus);
      } catch (error) {
        console.error("Unexpected error:", error);
        setItemsWithReviewStatus(items);
      } finally {
        setLoading(false);
      }
    };

    fetchReviewStatus();
  }, [items, isDelivered]);

  // Use items with review status, or fallback to original items
  const displayItems = itemsWithReviewStatus.length ? itemsWithReviewStatus : items;

  // Calculate reviewed count
  const reviewedCount = displayItems.filter(item => item.has_review).length;

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Order Items</h2>
      </div>

      <div className="divide-y divide-gray-200">
        {displayItems.map((item) => {
          const statusClass =
            itemStatusColors[item.item_status] || itemStatusColors.pending;

          const itemId = item.id || item.order_item_id || item.listing_id || item.product_id;
          const unitPrice = item.price_per_unit || item.unit_price || item.current_price || 0;
          const itemSubtotal = item.subtotal || item.total_price || 0;
          
          // Check if this item has been reviewed
          const hasReview = item.has_review || false;

          return (
            <div
              key={itemId}
              className="p-6 flex flex-col md:flex-row gap-4 hover:bg-gray-50 transition-colors"
            >
              {/* Product Image */}
              <div className="flex-shrink-0">
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                  {item.product_image ? (
                    <Image
                      src={item.product_image}
                      alt={item.product_title}
                      width={96}
                      height={96}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                </div>
              </div>

              {/* Product Details */}
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 mb-1">
                  {item.product_title}
                </h3>

                {/* Variant Details */}
                {item.variant_title && (
                  <p className="text-sm text-gray-600 mb-2">
                    {item.variant_title}
                  </p>
                )}

                {/* Quantity and Price */}
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span>Qty: {item.quantity}</span>
                  <span>•</span>
                  <ShopCurrency
                    currency={currCurrency}
                    price={unitPrice}
                    className="inline"
                  />
                  <span>each</span>
                </div>

                {/* Item Status */}
                {item.item_status && (
                  <div className="mt-2">
                    <span
                      className={`inline-flex px-2 py-1 rounded text-xs font-medium ${statusClass}`}
                    >
                      {item.item_status.charAt(0).toUpperCase() +
                        item.item_status.slice(1)}
                    </span>
                  </div>
                )}

                {/* Review Section - Only show for delivered orders */}
                {isDelivered && !hasReview && !loading && (
                  <button
                    onClick={() => {
                      console.log("Item being sent for review:", item);
                      onReviewClick({
                        ...item,
                        product_id: item.product_id || item.id || item.listing_id,
                        product_title: item.product_title || item.name,
                        product_name: item.product_name || item.name,
                        product_image: item.product_image || item.image,
                        shop_id: order?.shop_id || item.shop_id || item.vendor_id,
                        id: item.id,
                        order_item_id: item.order_item_id,
                        listing_id: item.listing_id || item.product_id
                      });
                    }}
                    className="inline-flex items-center gap-1 text-xs text-brand hover:text-brand/80 transition-colors font-medium bg-brand/5 px-2 py-1 rounded-full hover:bg-brand/10"
                  >
                    <Star className="w-3 h-3" />
                    <span>Write a Review</span>
                  </button>
                )}

                {/* Loading state */}
                {isDelivered && loading && (
                  <div className="inline-flex items-center gap-1 text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded-full">
                    <div className="w-3 h-3 border-2 border-gray-300 border-t-brand rounded-full animate-spin" />
                    <span>Checking...</span>
                  </div>
                )}
              </div>

              {/* Item Total */}
              <div className="flex-shrink-0 text-right">
                <div className="text-sm text-gray-600 mb-1">Item Total</div>
                <div className="text-lg font-semibold text-gray-900">
                  <ShopCurrency
                    currency={currCurrency}
                    price={itemSubtotal}
                    className="inline"
                  />
                </div>
                
                {/* Review Status Icon */}
                {isDelivered && hasReview && (
                  <div className="mt-2">
                    <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                      <Check className="w-3 h-3" />
                      Reviewed
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Items Summary */}
      <div className="p-6 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>Total Items: {displayItems.length}</span>
          <span>
            Total Quantity:{" "}
            {displayItems.reduce((sum, item) => sum + (item.quantity || 0), 0)}
          </span>
        </div>
        
        {/* Review Summary for Delivered Orders */}
        {isDelivered && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                Reviews Summary
              </span>
              {!loading ? (
                <span className="text-sm text-gray-600">
                  {reviewedCount} of {displayItems.length} reviewed
                </span>
              ) : (
                <span className="text-sm text-gray-400">Loading...</span>
              )}
            </div>
            
            {/* Progress Bar */}
            {!loading && displayItems.length > 0 && (
              <div className="mt-2 w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-brand rounded-full transition-all duration-500"
                  style={{ 
                    width: `${(reviewedCount / displayItems.length) * 100}%` 
                  }}
                />
              </div>
            )}
            
            {/* Quick Review Buttons for Unreviewed Items */}
            {!loading && displayItems.some(item => !item.has_review) && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 mb-2">
                  Items waiting for your review:
                </p>
                <div className="flex flex-wrap gap-2">
                  {displayItems.map(item => (
                    !item.has_review && (
                      <button
                        key={item.id || item.order_item_id}
                        onClick={() => {
                          onReviewClick({
                            ...item,
                            product_id: item.product_id || item.id || item.listing_id,
                            product_title: item.product_title || item.name,
                            product_name: item.product_name || item.name,
                            product_image: item.product_image || item.image,
                            shop_id: order?.shop_id || item.shop_id || item.vendor_id,
                            listing_id: item.listing_id || item.product_id
                          });
                        }}
                        className="inline-flex items-center gap-1 text-xs bg-white border border-gray-200 rounded-full px-3 py-1 hover:border-brand hover:text-brand transition-colors"
                      >
                        <Star className="w-3 h-3" />
                        {item.product_title?.length > 20 
                          ? item.product_title.substring(0, 20) + '...' 
                          : item.product_title}
                      </button>
                    )
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
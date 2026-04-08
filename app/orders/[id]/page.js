"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft,Star } from "lucide-react";

// Hooks and Stores
import useCustomerOrderStore from "@/stores/orders/customerOrderStore";
import { useUserProtection } from "@/hooks/useRouteProtection";
import useReviewsStore from "@/stores/reviews/listing/listingReviewsStore";

// Components
import OrderDetailsHeader from "@/components/orders/details/OrderDetailsHeader";
import OrderDetailsTimeline from "@/components/orders/details/OrderDetailsTimeline";
import OrderItemsList from "@/components/orders/details/OrderItemsList";
import OrderAddressInfo from "@/components/orders/details/OrderAddressInfo";
import OrderPaymentInfo from "@/components/orders/details/OrderPaymentInfo";
import OrderSuccessModal from "@/components/orders/OrderSuccessModal";
import OrderReviewModal from "@/components/reviews/OrderReviewModal";
import ReviewSuccessToast from "@/components/reviews/ReviewSuccessToast";

export default function OrderDetailsPage({ params }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const showSuccessModal = searchParams.get("success") === "true";

  // Hooks
  const { isAuthorized, isChecking, user } = useUserProtection();
  const { currentOrder, loading, fetchOrder } = useCustomerOrderStore();
  const { fetchReviews } = useReviewsStore();

  // State
  const [hasLoadedOrder, setHasLoadedOrder] = useState(false);
  const [showSuccess, setShowSuccess] = useState(showSuccessModal);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showReviewSuccess, setShowReviewSuccess] = useState(false);
  const [orderWithReviewStatus, setOrderWithReviewStatus] = useState(null);

  const orderId = resolvedParams.id;

  // Fetch order once authorized
  useEffect(() => {
    if (isAuthorized && user && orderId && !hasLoadedOrder) {
      fetchOrder(orderId);
      setHasLoadedOrder(true);
    }
  }, [isAuthorized, user, orderId, hasLoadedOrder, fetchOrder]);

  // Update local order state when currentOrder changes
  useEffect(() => {
    if (currentOrder) {
      // Ensure each item has has_review flag
      const orderWithReviewFlag = {
        ...currentOrder,
        order_items: currentOrder.order_items?.map(item => ({
          ...item,
          has_review: item.has_review || false,
          product_name: item.product_name || item.name,
          product_image: item.product_image || item.image || item.thumbnail,
        })) || []
      };
      setOrderWithReviewStatus(orderWithReviewFlag);
    }
  }, [currentOrder]);

  // Check if order is delivered and has unreviewed items
  const isDelivered = currentOrder?.order_status === "delivered";
  const hasUnreviewedItems = currentOrder?.order_items?.some(item => !item.has_review) || false;
  const shouldShowReviewPrompt = isDelivered && hasUnreviewedItems;

  // Handlers
  const handleCloseSuccessModal = () => {
    setShowSuccess(false);
    router.replace(`/orders/${orderId}`);
  };

// In your OrderDetailsPage component, update the handleOpenReviewModal function:

const handleOpenReviewModal = (product) => {
  console.log("Selected product for review:", product); // Debug log
  
  // Find the correct product ID from various possible fields
  const productId = product.product_id || 
                    product.id || 
                    product.listing_id || 
                    product.order_item_id;
  
  const productName = product.product_title || 
                      product.product_name || 
                      product.name || 
                      "Product";
  
  const productImage = product.product_image || 
                       product.image || 
                       product.thumbnail || 
                       null;

  console.log("Extracted product info:", {
    productId,
    productName,
    productImage,
    originalProduct: product
  });

  if (!productId) {
    console.error("Could not find product ID in:", product);
    // You might want to show an error toast here
    return;
  }

  setSelectedProduct({
    ...product,
    product_id: productId,
    product_name: productName,
    product_image: productImage
  });
  
  setShowReviewModal(true);
};

  const handleReviewSuccess = async (reviewData) => {
    // Refresh order data to get updated review status
    await fetchOrder(orderId);
    
    // Refresh reviews if needed
    if (currentOrder?.shop_id) {
      fetchReviews({ shop_id: currentOrder.shop_id });
    }
    
    // Show success toast
    setShowReviewSuccess(true);
    
    // Auto-hide toast after 3 seconds
    setTimeout(() => {
      setShowReviewSuccess(false);
    }, 3000);
  };

  const getUnreviewedItemsCount = () => {
    if (!currentOrder?.order_items) return 0;
    return currentOrder.order_items.filter(item => !item.has_review).length;
  };

  // Loading state
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-brand" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Not authorized
  if (!isAuthorized) {
    return null;
  }

  // Order loading
  if (loading.currentOrder && !currentOrder) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-brand" />
          <p className="text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  // Order not found
  if (!currentOrder) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Order Not Found
          </h2>
          <p className="text-gray-600 mb-6">
            The order you're looking for doesn't exist or you don't have access to it.
          </p>
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 bg-brand text-white px-6 py-2 rounded-lg hover:bg-brand/90 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Back Button */}
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-brand mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Orders
          </Link>

          {/* Order Header */}
          <OrderDetailsHeader order={currentOrder} />

          {/* Review Status Banner - Mobile/Tablet */}
          {shouldShowReviewPrompt && (
            <div className="lg:hidden mt-4 bg-blue-50 border border-blue-100 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <Star className="w-5 h-5 text-brand flex-shrink-0" />
                <p className="text-sm text-gray-700">
                  <span className="font-medium">{getUnreviewedItemsCount()} items</span> waiting for your review
                </p>
              </div>
            </div>
          )}

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
            {/* Left Column - Timeline and Items */}
            <div className="lg:col-span-2 space-y-6">
              {/* Timeline */}
              <OrderDetailsTimeline
                order={orderWithReviewStatus || currentOrder}
                statusHistory={currentOrder.status_history}
                currentStatus={currentOrder.order_status}
                estimatedDelivery={currentOrder.estimated_delivery_date}
                onReviewClick={handleOpenReviewModal}
                showReviewPrompt={shouldShowReviewPrompt}
              />

              {/* Order Items */}
              <OrderItemsList
                items={currentOrder.order_items}
                currency={currentOrder.currency || "USD"}
                orderStatus={currentOrder.order_status}
                onReviewClick={handleOpenReviewModal}
              />
            </div>

            {/* Right Column - Summary Info */}
            <div className="space-y-6">
              {/* Payment Info */}
              <OrderPaymentInfo order={currentOrder} />

              {/* Address Info */}
              <OrderAddressInfo
                shippingAddress={currentOrder.shipping_address}
                billingAddress={currentOrder.billing_address}
              />

              {/* Quick Review Summary for Delivered Orders */}
              {isDelivered && (
                <div className="bg-white rounded-lg border border-gray-200 p-4">
                  <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <Star className="w-4 h-4 text-brand" />
                    Reviews Summary
                  </h3>
                  
                  {hasUnreviewedItems ? (
                    <>
                      <p className="text-sm text-gray-600 mb-3">
                        You have {getUnreviewedItemsCount()} item{getUnreviewedItemsCount() > 1 ? 's' : ''} to review
                      </p>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {currentOrder.order_items?.map(item => (
                          !item.has_review && (
                            <button
                            key={item.id || item.order_item_id || item.product_id}
                              onClick={() => handleOpenReviewModal(item)}
                              className="w-full text-left text-sm p-2 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                            >
                              <div className="w-8 h-8 bg-gray-100 rounded flex-shrink-0 overflow-hidden">
                                {item.image || item.product_image ? (
                                  <img 
                                    src={item.image || item.product_image} 
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gray-200" />
                                )}
                              </div>
                              <span className="flex-1 truncate">
                                {item.product_name || item.name}
                              </span>
                              <Star className="w-3 h-3 text-brand flex-shrink-0" />
                            </button>
                          )
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-green-600">
                      <Check className="w-4 h-4" />
                      <span className="text-sm">All items reviewed!</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showSuccess && (
        <OrderSuccessModal
          open={showSuccess}
          onClose={handleCloseSuccessModal}
          order={currentOrder}
        />
      )}


{showReviewModal && selectedProduct && (
  <OrderReviewModal
    orderId={orderId}
    productId={selectedProduct.product_id || selectedProduct.id || selectedProduct.listing_id}
    shopId={selectedProduct.shop_id || currentOrder?.shop_id || currentOrder?.vendor_id || selectedProduct.vendor_id}
    productName={selectedProduct.product_name || selectedProduct.name || selectedProduct.product_title || "Product"}
    productImage={selectedProduct.product_image || selectedProduct.image || selectedProduct.thumbnail}
    onClose={() => {
      setShowReviewModal(false);
      setSelectedProduct(null);
    }}
    onSuccess={handleReviewSuccess}
  />
)}

      {/* Toast Notifications */}
      {showReviewSuccess && (
        <ReviewSuccessToast
          message="Review submitted successfully! Thank you for your feedback."
          onClose={() => setShowReviewSuccess(false)}
        />
      )}
    </>
  );
}
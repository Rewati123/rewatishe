// components/reviews/ReviewButton.jsx
import { useState } from "react";
import { Star } from "lucide-react";
import OrderReviewForm from "./OrderReviewModal";

export default function ReviewButton({ orderId, productId, shopId }) {
  const [showReviewForm, setShowReviewForm] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowReviewForm(true)}
        className="inline-flex items-center gap-2 px-4 py-2 bg-brand text-white rounded-lg hover:bg-brand/90 transition-colors"
      >
        <Star className="w-4 h-4" />
        Write a Review
      </button>

      {showReviewForm && (
        <OrderReviewForm
          orderId={orderId}
          productId={productId}
          shopId={shopId}
          onClose={() => setShowReviewForm(false)}
          onSuccess={() => {
            // Optionally refresh order or show success message
            console.log("Review submitted successfully");
          }}
        />
      )}
    </>
  );
}
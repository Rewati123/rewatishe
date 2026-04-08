import { useState } from "react";
import { CreditCard, Lock, AlertCircle } from "lucide-react";
import VendorPaymentMethods from "@/components/checkout/VendorPaymentMethods";

export default function PaymentStep({
  items,
  vendorPaymentStatus,
  onPaymentStatusChange,
  paymentValidation,
  showPaymentTooltip,
  onShowPaymentTooltipChange,
  onBack,
  onReviewOrder,
}) {
  const [showCODModal, setShowCODModal] = useState(false);
  return (
    <div>
      <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
        <CreditCard className="w-5 h-5" />
        Payment Information
      </h2>

      {/* Vendor Payment Methods Display */}
      <div className="mb-6">
        <VendorPaymentMethods
          cartItems={items}
          onPaymentStatusChange={onPaymentStatusChange}
        />
      </div>

      {/* Payment Warning */}
      {/* {!paymentValidation.canProceed && Object.keys(vendorPaymentStatus).length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-900 mb-1">
                Payment Configuration Required
              </p>
              <p className="text-sm text-amber-700">
                {paymentValidation.message}
              </p>
            </div>
          </div>
        </div>
      )} */}

      {/* Information Note */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <Lock className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-blue-900 mb-1">
              Secure Payment Processing
            </p>
            <p className="text-sm text-blue-700">
              You'll be redirected to the vendor's payment gateway to complete your payment securely. Each vendor may have different payment options available based on their configured payment methods shown above.
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-between mt-6">
        <button
          onClick={onBack}
          className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-50"
        >
          Back
        </button>

        <div
          className="relative inline-block"
          tabIndex={0}
          onMouseEnter={() =>
            !paymentValidation.canProceed && onShowPaymentTooltipChange(true)
          }
          onMouseLeave={() => onShowPaymentTooltipChange(false)}
          onFocus={() =>
            !paymentValidation.canProceed && onShowPaymentTooltipChange(true)
          }
          onBlur={() => onShowPaymentTooltipChange(false)}
        >
          <button
            onClick={() => {
              if (paymentValidation.canProceed) {
                onReviewOrder();
              } else {
                // Open COD confirmation modal when vendor payment not configured
                setShowCODModal(true);
              }
            }}
            aria-describedby={
              !paymentValidation.canProceed && showPaymentTooltip
                ? "payment-tooltip"
                : undefined
            }
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              paymentValidation.canProceed
                ? "bg-brand text-white hover:bg-brand-600"
                : "bg-yellow-600 text-white hover:bg-yellow-700"
            }`}
          >
            Review Order
          </button>

          {showPaymentTooltip && !paymentValidation.canProceed && (
            <div
              id="payment-tooltip"
              role="status"
              className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-80 z-50"
            >
              <div className="bg-gray-900 text-white text-sm rounded-lg p-3 shadow-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <p>{paymentValidation.message}</p>
                </div>
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1">
                  <div className="border-8 border-transparent border-t-gray-900"></div>
                </div>
              </div>
            </div>
          )}

          {/* COD Confirmation Modal */}
          {showCODModal && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div
                className="absolute inset-0 bg-black opacity-40"
                onClick={() => setShowCODModal(false)}
              />

              <div className="relative bg-white rounded-lg max-w-lg w-full p-6 shadow-lg">
                <h3 className="text-lg font-semibold mb-2">Proceed with Cash on Delivery</h3>
                <p className="text-sm text-gray-700 mb-4">
                  {paymentValidation.message ||
                    "This vendor hasn't configured payment methods yet so your order can be processed as COD."}
                </p>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowCODModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setShowCODModal(false);
                      // Confirm and proceed as COD
                      onReviewOrder(true);
                    }}
                    className="px-4 py-2 bg-brand text-white rounded-lg"
                  >
                    Proceed as COD
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
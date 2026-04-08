import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle, Package, TruckIcon } from "lucide-react";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
import Link from "next/link";

export default function OrderSuccessModal({ open, onClose, order }) {
  if (!order) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <DialogTitle className="text-2xl font-bold text-gray-900">
              Order Placed Successfully!
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Order Info */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Order Number</span>
              <span className="font-semibold text-gray-900">
                {order.order_number}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Total Amount</span>
              <span className="font-semibold text-gray-900">
                <ShopCurrency
                  currency={order.currency}
                  price={order.total_amount}
                  className="inline"
                />
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Payment Method</span>
              <span className="font-medium text-gray-900 uppercase">
                {order.payment_mode}
              </span>
            </div>
          </div>

          {/* Status Info */}
          <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg">
            <Package className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-blue-900 mb-1">
                What's Next?
              </h4>
              <p className="text-sm text-blue-700">
                We'll send you a confirmation email shortly. You can track your order status from your orders page.
              </p>
            </div>
          </div>

          {order.estimated_delivery_date && (
            <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg">
              <TruckIcon className="w-5 h-5 text-purple-600 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="font-medium text-purple-900 mb-1">
                  Estimated Delivery
                </h4>
                <p className="text-sm text-purple-700">
                  {new Date(order.estimated_delivery_date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 pt-4 border-t">
          <button
            onClick={onClose}
            className="w-full bg-brand text-white py-2.5 rounded-lg font-medium hover:bg-brand-600 transition-colors"
          >
            View Order Details
          </button>
          <Link
            href="/orders"
            onClick={onClose}
            className="w-full text-center text-gray-600 py-2.5 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
          >
            Go to My Orders
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}

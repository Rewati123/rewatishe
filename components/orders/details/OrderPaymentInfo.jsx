import { Receipt, Percent, Truck, CreditCard } from "lucide-react";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";

export default function OrderPaymentInfo({ order }) {
  return (
    <div className="bg-white rounded-lg p-6 border border-gray-200">
      <div className="flex items-center gap-2 mb-6">
        <Receipt className="w-5 h-5 text-brand" />
        <h2 className="text-lg font-semibold text-gray-900">Order Summary</h2>
      </div>

      <div className="space-y-4">
        {/* Subtotal */}
        <div className="flex items-center justify-between">
          <span className="text-gray-600">Subtotal</span>
          <span className="text-gray-900 font-medium">
            <ShopCurrency
              currency={order.currency}
              price={order.subtotal_amount}
              className="inline"
            />
          </span>
        </div>

        {/* Shipping */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-gray-400" />
            <span className="text-gray-600">Shipping</span>
          </div>
          <span className="text-gray-900 font-medium">
            {order.shipping_amount > 0 ? (
              <ShopCurrency
                currency={order.currency}
                price={order.shipping_amount}
                className="inline"
              />
            ) : (
              <span className="text-green-600">FREE</span>
            )}
          </span>
        </div>

        {/* Discount */}
        {order.discount_amount > 0 && (
          <div className="flex items-center justify-between text-green-600">
            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4" />
              <span>Discount</span>
              {order.discount_code && (
                <span className="text-xs font-mono bg-green-50 px-2 py-0.5 rounded">
                  {order.discount_code}
                </span>
              )}
            </div>
            <span className="font-medium">
              -
              <ShopCurrency
                currency={order.currency}
                price={order.discount_amount}
                className="inline"
              />
            </span>
          </div>
        )}

        {/* Tax */}
        {order.tax_amount > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-gray-600">Tax</span>
            <span className="text-gray-900 font-medium">
              <ShopCurrency
                currency={order.currency}
                price={order.tax_amount}
                className="inline"
              />
            </span>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-gray-200 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-lg font-semibold text-gray-900">Total</span>
            <span className="text-2xl font-bold text-brand">
              <ShopCurrency
                currency={order.currency}
                price={order.total_amount}
                className="inline"
              />
            </span>
          </div>
        </div>

        {/* Payment Method */}
        <div className="pt-4 border-t border-gray-200">
          <div className="flex items-center gap-2 mb-2">
            <CreditCard className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">
              Payment Method
            </span>
          </div>
          <div className="text-gray-900">
            {order.payment_method ? (
              <span className="capitalize">{order.payment_method}</span>
            ) : (
              <span className="text-gray-500">Not specified</span>
            )}
          </div>
          {order.payment_status && (
            <div className="mt-1">
              <span
                className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                  order.payment_status === "paid"
                    ? "bg-green-100 text-green-800"
                    : order.payment_status === "pending"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {order.payment_status.charAt(0).toUpperCase() +
                  order.payment_status.slice(1)}
              </span>
            </div>
          )}
        </div>

        {/* Order Notes */}
        {order.notes && (
          <div className="pt-4 border-t border-gray-200">
            <div className="text-sm font-medium text-gray-700 mb-2">
              Order Notes
            </div>
            <p className="text-gray-600 text-sm italic">{order.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}

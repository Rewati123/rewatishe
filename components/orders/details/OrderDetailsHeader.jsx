import { Package, Clock, Calendar } from "lucide-react";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  processing: "bg-purple-100 text-purple-800 border-purple-200",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
  refunded: "bg-gray-100 text-gray-800 border-gray-200",
};

export default function OrderDetailsHeader({ order }) {
  const statusClass = statusColors[order.order_status] || statusColors.pending;

  return (
    <div className="bg-white rounded-lg p-6 border border-gray-200">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Package className="w-6 h-6 text-brand" />
            <h1 className="text-2xl font-bold text-gray-900">
              Order #{order.order_number}
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>Placed on {order.formatted_date}</span>
            </div>
            {order.estimated_delivery_date && (
              <>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>
                    Est. delivery:{" "}
                    {new Date(order.estimated_delivery_date).toLocaleDateString()}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className={`px-4 py-2 rounded-lg border ${statusClass}`}>
            <span className="font-medium capitalize">
              {order.status_display?.label || order.order_status}
            </span>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-600 mb-1">Total Amount</div>
            <div className="text-2xl font-bold text-gray-900">
              <ShopCurrency
                currency={order.currency}
                price={order.total_amount}
                className="inline"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      {!order.is_final && (
        <div className="mt-6">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Order Progress</span>
            <span>{order.progress_percentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-brand h-3 rounded-full transition-all"
              style={{ width: `${order.progress_percentage || 0}%` }}
            ></div>
          </div>
        </div>
      )}
    </div>
  );
}

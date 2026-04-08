import { Package, Clock, CheckCircle, XCircle, TruckIcon } from "lucide-react";
import Link from "next/link";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";

const statusIcons = {
  pending: Clock,
  confirmed: CheckCircle,
  processing: Package,
  shipped: TruckIcon,
  delivered: CheckCircle,
  cancelled: XCircle,
  refunded: XCircle,
};

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-purple-100 text-purple-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  refunded: "bg-gray-100 text-gray-800",
};

export default function OrdersList({ orders, loading, pagination, onPageChange }) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg p-12 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto mb-4"></div>
        <p className="text-gray-600">Loading orders...</p>
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="bg-white rounded-lg p-12 text-center">
        <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No Orders Yet
        </h3>
        <p className="text-gray-600 mb-6">
          You haven't placed any orders yet.
        </p>
        <Link
          href="/"
          className="inline-block bg-brand text-white px-6 py-2 rounded-lg hover:bg-brand-600"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const StatusIcon = statusIcons[order.order_status] || Package;
        const statusColor = statusColors[order.order_status] || statusColors.pending;

        return (
          <Link
            key={order.order_id}
            href={`/orders/${order.order_id}`}
            className="block bg-white rounded-lg p-6 hover:shadow-lg transition-shadow border border-gray-200"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Order #{order.order_number}
                </h3>
                <p className="text-sm text-gray-500">
                  {order.formatted_date}
                </p>
              </div>
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${statusColor}`}>
                <StatusIcon className="w-4 h-4" />
                <span className="text-sm font-medium capitalize">
                  {order.status_display?.label || order.order_status}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t pt-4">
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>{order.total_items} item(s)</span>
                <span>•</span>
                <span className="font-medium text-gray-900">
                  <ShopCurrency
                    currency={order.currency}
                    price={order.total_amount}
                    className="inline"
                  />
                </span>
              </div>
              <div className="text-brand text-sm font-medium">
                View Details →
              </div>
            </div>

            {/* Progress Bar */}
            {!order.is_final && (
              <div className="mt-4">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-brand h-2 rounded-full transition-all"
                    style={{ width: `${order.progress_percentage || 0}%` }}
                  ></div>
                </div>
              </div>
            )}
          </Link>
        );
      })}

      {/* Pagination */}
      {pagination && pagination.total_pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => onPageChange(pagination.page - 1)}
            disabled={pagination.page === 1}
            className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.total_pages}
          </span>
          <button
            onClick={() => onPageChange(pagination.page + 1)}
            disabled={pagination.page === pagination.total_pages}
            className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

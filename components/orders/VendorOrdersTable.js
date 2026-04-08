/**
 * Optimized Vendor Orders Table Component
 * Displays vendor orders with selection and action capabilities
 */

import { useState, useCallback, memo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent } from "@/components/ui/card";
import ReadyToShipButton from "./ReadyToShipButton";
import AcceptRejectButtons from "./AcceptRejectButtons";
import UpdateDeliveryButton from "./UpdateDeliveryButton";
import useShopStore from "@/stores/shopStore";

// Icons
import {
  Eye,
  MoreVertical,
  Package,
  Calendar,
  Phone,
  Mail,
  Globe,
} from "lucide-react";

// Utils
import {
  formatOrderAmount,
  formatOrderDate,
  getStatusDisplay,
} from "@/lib/utils/orders/formatters";
import { ORDER_STATUS } from "@/lib/utils/orders/constants";

const OrderRow = memo(
  ({
    order,
    isSelected,
    onItemSelect,
    onOrderSelect,
    onStatusUpdate,
    onTrackingAdded,
    loading,
    shopCurrency,
  }) => {
    const [openDropdown, setOpenDropdown] = useState(false);

    const statusDisplay = getStatusDisplay(
      order.order_status || order.item_status,
      "order"
    );

    // Use shop currency for all amounts
    const displayCurrency = order.orders?.currency || shopCurrency;
    const customerCurrency = order.orders?.customer_currency;
    const isDifferentCurrency =
      customerCurrency && customerCurrency !== displayCurrency;

    const orderData = {
      id: order.id,
      order_number: order.orders?.order_number || order.order_number,
      order_id: order.order_id || order.orders?.id,
      vendor_order_id: order.id,
      listing_id: order.listing_id,
      listing_title: order.listings?.title,
      product_title: order.product_title,
      product_description: order.product_description,
      product_sku: order.product_sku,
      quantity: order.quantity || 1,
      unit_price: order.unit_price,
      total_amount: order.total_price || order.total_amount,
      item_discount_amount: order.item_discount_amount,
      currency: displayCurrency,
      status: order.order_status || order.item_status,
      created_at: order.created_at,
      updated_at: order.updated_at,
      customer_name: order.orders?.profiles?.full_name || "Anonymous",
      customer_email: order.orders?.profiles?.email,
      customer_phone: order.orders?.profiles?.phone,
      customer_country: order.orders?.customer_country,
      customer_currency: customerCurrency,
      shipping_address: order.orders?.shipping_address,
      shipping_address_id: order.orders?.shipping_address_id,
      digital_download_url: order.digital_download_url,
      download_attempts: order.download_attempts,
      download_expires_at: order.download_expires_at,
      variation_details: order.variation_details,
      customer_notes: order.orders?.customer_notes,
      custom_fields: {
        vendor_order_id: order.id,
        listing_id: order.listing_id,
        unit_price: order.unit_price,
        listing_return_policy_id: order.listing_return_policy_id,
      },
    };

    const handleItemSelect = useCallback(
      (checked) => {
        onItemSelect(order.id, checked);
      },
      [order.id, onItemSelect]
    );

    const handleTrackingAdded = useCallback(
      (trackingData) => {
        onTrackingAdded(order.id, trackingData);
      },
      [order.id, onTrackingAdded]
    );

    const handleDropdownOpenChange = useCallback((open) => {
      setOpenDropdown(open);
    }, []);

    const handleViewDetails = useCallback(() => {
      setOpenDropdown(false);
      onOrderSelect(order);
    }, [order, onOrderSelect]);

    return (
      <TableRow className={isSelected ? "bg-blue-50" : ""}>
        <TableCell>
          <Checkbox
            checked={isSelected}
            onCheckedChange={handleItemSelect}
            aria-label={`Select order ${order.orders?.order_number || "N/A"}`}
          />
        </TableCell>

        <TableCell>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-gray-500" />
              <span className="font-medium text-sm">
                {order.orders?.order_number || "N/A"}
              </span>
            </div>
            {order.listings?.title && (
              <p
                className="text-sm text-gray-600 truncate max-w-[200px]"
                title={order.listings?.title}
              >
                {order.listings?.title}
              </p>
            )}
            {order.product_sku && (
              <p className="text-xs text-gray-500 font-mono">
                SKU: {order.product_sku}
              </p>
            )}
          </div>
        </TableCell>

        <TableCell>
          <div className="flex items-center gap-3">
            <div>
              <p className="font-semibold text-sm text-gray-800">
                {order.orders?.profiles?.full_name || "Anonymous"}
              </p>
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <Mail className="h-3 w-3" />
                <span className="truncate max-w-[140px]">
                  {order.orders?.profiles?.email || "N/A"}
                </span>
              </div>
              {order.orders?.profiles?.phone && (
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Phone className="h-3 w-3" />
                  {order.orders?.profiles?.phone}
                </div>
              )}
              {order.orders?.customer_country && (
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Globe className="h-3 w-3" />
                  {order.orders?.customer_country}
                </div>
              )}
            </div>
          </div>
        </TableCell>

        <TableCell>
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <span className="font-bold text-blue-600 text-base">
                {order.quantity || 1}
              </span>
              <span className="text-sm text-gray-500">qty</span>
            </div>
            {order.total_items > 1 && (
              <p className="text-xs text-blue-500 font-medium">
                +{order.total_items - 1} more items
              </p>
            )}
          </div>
        </TableCell>

        <TableCell>
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <span className="font-semibold text-green-700">
                {formatOrderAmount(
                  order.total_price || order.total_amount,
                  displayCurrency
                )}
              </span>
              {isDifferentCurrency && (
                <span className="text-xs text-gray-500 ml-1">
                  ({displayCurrency})
                </span>
              )}
            </div>
            {order.unit_price && (
              <p className="text-xs text-gray-500">
                {formatOrderAmount(order.unit_price, displayCurrency)} each
              </p>
            )}
            {order.item_discount_amount > 0 && (
              <p className="text-xs text-orange-600 font-medium">
                -
                {formatOrderAmount(order.item_discount_amount, displayCurrency)}{" "}
                discount
              </p>
            )}
            {isDifferentCurrency && (
              <p className="text-xs text-blue-600 flex items-center gap-1">
                <Globe className="h-3 w-3" />
                Paid in {customerCurrency}
              </p>
            )}
          </div>
        </TableCell>

        <TableCell>
          <Badge
            variant={
              statusDisplay.color === "green"
                ? "default"
                : statusDisplay.color === "red"
                ? "destructive"
                : statusDisplay.color === "yellow"
                ? "secondary"
                : statusDisplay.color === "blue"
                ? "outline"
                : "secondary"
            }
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium
            ${
              statusDisplay.color === "green"
                ? "bg-green-100 text-green-800 border-green-200"
                : statusDisplay.color === "red"
                ? "bg-red-100 text-red-800 border-red-200"
                : statusDisplay.color === "yellow"
                ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                : statusDisplay.color === "blue"
                ? "bg-blue-100 text-blue-800 border-blue-200"
                : statusDisplay.color === "purple"
                ? "bg-purple-100 text-purple-800 border-purple-200"
                : statusDisplay.color === "orange"
                ? "bg-orange-100 text-orange-800 border-orange-200"
                : "bg-gray-100 text-gray-800 border-gray-200"
            }`}
          >
            {statusDisplay.label}
          </Badge>
        </TableCell>

        <TableCell>
          <div className="flex items-center gap-1 text-sm">
            <Calendar className="h-3 w-3 text-blue-500" />
            <span className="text-gray-700">
              {formatOrderDate(order.created_at)}
            </span>
          </div>
        </TableCell>

        <TableCell className="text-right">
          <div className="flex items-center gap-2 justify-end">
            {/* Accept/Reject Buttons for pending and confirmed orders */}
            <AcceptRejectButtons
              orderData={orderData}
              onStatusUpdate={onStatusUpdate}
              disabled={loading}
              className="mr-2"
            />

            {/* Ready to Ship Button - show when order is confirmed */}
            {(order.order_status === ORDER_STATUS.CONFIRMED ||
              order.item_status === ORDER_STATUS.CONFIRMED ||
              order.orders?.order_status === ORDER_STATUS.CONFIRMED) && (
              <ReadyToShipButton
                orderData={orderData}
                onTrackingAdded={handleTrackingAdded}
                className="h-8 px-2 text-sm"
                disabled={loading}
              />
            )}

            {(order.tracking_number ||
              orderData.tracking_number ||
              (Array.isArray(order.order_delivery) &&
                order.order_delivery.length > 0 &&
                order.order_delivery[0].tracking_number)) && (
              <UpdateDeliveryButton
                trackingNumber={
                  order.tracking_number ||
                  orderData.tracking_number ||
                  (Array.isArray(order.order_delivery) &&
                  order.order_delivery.length > 0
                    ? order.order_delivery[0].tracking_number
                    : undefined)
                }
                orderData={orderData}
                className="h-8 px-2 text-xs"
                disabled={loading}
              />
            )}

            {/* Dropdown Menu */}
            <DropdownMenu
              open={openDropdown}
              onOpenChange={handleDropdownOpenChange}
            >
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-8 w-8 p-0"
                  disabled={loading}
                >
                  <span className="sr-only">Open menu</span>
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={handleViewDetails}
                  className="flex items-center gap-2"
                >
                  <Eye className="h-4 w-4" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    setOpenDropdown(false);
                    const mailtoUrl = `mailto:${order.orders?.profiles?.email}?subject=Order ${order.orders?.order_number}`;
                    window.location.href = mailtoUrl;
                  }}
                  className="flex items-center gap-2"
                >
                  <Mail className="h-4 w-4" />
                  Email Customer
                </DropdownMenuItem>
                {order.orders?.profiles?.phone && (
                  <DropdownMenuItem
                    onClick={() => setOpenDropdown(false)}
                    className="flex items-center gap-2"
                  >
                    <Phone className="h-4 w-4" />
                    Call Customer
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </TableCell>
      </TableRow>
    );
  }
);

OrderRow.displayName = "OrderRow";

const PaginationControls = memo(
  ({ pagination, onPaginationChange, loading }) => {
    return (
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500">
          Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
          {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
          {pagination.total} orders
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onPaginationChange({ ...pagination, page: pagination.page - 1 })
            }
            disabled={pagination.page <= 1 || loading}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {pagination.page} of {pagination.total_pages || 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onPaginationChange({ ...pagination, page: pagination.page + 1 })
            }
            disabled={
              pagination.page >= (pagination.total_pages || 1) || loading
            }
          >
            Next
          </Button>
        </div>
      </div>
    );
  }
);

PaginationControls.displayName = "PaginationControls";

function VendorOrdersTable({
  orders = [],
  onOrderSelect,
  onStatusUpdate,
  onItemSelect,
  selectedItems = [],
  pagination,
  onPaginationChange,
  onTrackingAdded,
  loading = false,
}) {
  const [selectAll, setSelectAll] = useState(false);
  const { currentShop } = useShopStore();

  // Get shop currency from the store
  const shopCurrency = currentShop?.currency || "EUR";

  const handleSelectAll = useCallback(
    (checked) => {
      setSelectAll(checked);
      if (checked) {
        const allOrderIds = orders.map((order) => order.id);
        onItemSelect(allOrderIds);
      } else {
        onItemSelect([]);
      }
    },
    [orders, onItemSelect]
  );

  const handleItemSelect = useCallback(
    (orderId, checked) => {
      if (checked) {
        onItemSelect([...selectedItems, orderId]);
      } else {
        onItemSelect(selectedItems.filter((id) => id !== orderId));
        setSelectAll(false);
      }
    },
    [selectedItems, onItemSelect]
  );

  const allSelected =
    orders.length > 0 && selectedItems.length === orders.length;

  if (orders.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center space-y-2">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="text-lg font-medium text-gray-900">
              No orders found
            </h3>
            <p className="text-gray-500">
              Orders will appear here when customers place them.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all orders"
                  />
                </TableHead>
                <TableHead>Order Details</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <OrderRow
                  key={order.id}
                  order={order}
                  isSelected={selectedItems.includes(order.id)}
                  onItemSelect={handleItemSelect}
                  onOrderSelect={onOrderSelect}
                  onStatusUpdate={onStatusUpdate}
                  onTrackingAdded={onTrackingAdded}
                  loading={loading}
                  shopCurrency={shopCurrency}
                />
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {pagination && onPaginationChange && (
        <PaginationControls
          pagination={pagination}
          onPaginationChange={onPaginationChange}
          loading={loading}
        />
      )}
    </div>
  );
}

export default memo(VendorOrdersTable);

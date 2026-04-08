/**
 * Accept/Reject Order Buttons Component
 * Allows vendors to accept or reject pending/confirmed orders
 * Implements toggle system: Accept → Processing (Ready to Ship), Reject → Cancelled (disabled)
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Loader2, Ban } from "lucide-react";
import { ORDER_STATUS } from "@/lib/utils/orders";

export default function AcceptRejectButtons({
  orderData,
  onStatusUpdate,
  disabled = false,
  className = "",
}) {
  const [showAcceptDialog, setShowAcceptDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const currentStatus =
    orderData?.status || orderData?.item_status || orderData?.order_status;

  // Show accept/reject buttons for pending or confirmed orders
  // Show accept/reject buttons only for pending orders
  const shouldShowAcceptReject = currentStatus === ORDER_STATUS.PENDING;

  // Show cancelled state for rejected orders
  const isRejected = currentStatus === ORDER_STATUS.CANCELLED;

  // Show processing state for accepted orders (handled by ReadyToShipButton in parent)
  const isAccepted = currentStatus === ORDER_STATUS.PROCESSING;

  // Don't show anything if order is in other states or disabled
  if ((!shouldShowAcceptReject && !isRejected) || disabled) {
    return null;
  }

  const handleAccept = async () => {
    setIsUpdating(true);
    try {
      // For COD orders, go directly to CONFIRMED (skip awaiting_payment/payment_failed)
      // For online orders, also set to CONFIRMED as payment should be verified before vendor sees order
      const result = await onStatusUpdate(
        orderData.vendor_order_id || orderData.id,
        ORDER_STATUS.CONFIRMED,
        "Order accepted by vendor"
      );
      if (result?.success) {
        setShowAcceptDialog(false);
        console.log(
          "✅ Order accepted successfully, status changed to confirmed"
        );
      }
    } catch (error) {
      console.error("❌ Error accepting order:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      return;
    }

    setIsUpdating(true);
    try {
      const result = await onStatusUpdate(
        orderData.vendor_order_id || orderData.id,
        ORDER_STATUS.CANCELLED,
        `Order rejected by vendor: ${rejectReason}`
      );
      if (result?.success) {
        setShowRejectDialog(false);
        setRejectReason("");
        console.log(
          "✅ Order rejected successfully, status changed to cancelled"
        );
      }
    } catch (error) {
      console.error("❌ Error rejecting order:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  // Render rejected state (disabled buttons)
  if (isRejected) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Button
          size="sm"
          variant="secondary"
          disabled={true}
          className="bg-gray-100 text-gray-500 cursor-not-allowed"
        >
          <Ban className="h-3 w-3" />
          <span className="ml-1">Rejected</span>
        </Button>
      </div>
    );
  }

  // Render accept/reject buttons for pending/confirmed orders
  return (
    <>
      <div className={`flex items-center gap-2 ${className}`}>
        <Button
          size="sm"
          variant="default"
          onClick={() => setShowAcceptDialog(true)}
          disabled={isUpdating}
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          {isUpdating ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <CheckCircle className="h-3 w-3" />
          )}
          <span className="ml-1">Accept</span>
        </Button>

        <Button
          size="sm"
          variant="destructive"
          onClick={() => setShowRejectDialog(true)}
          disabled={isUpdating}
        >
          {isUpdating ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <XCircle className="h-3 w-3" />
          )}
          <span className="ml-1">Reject</span>
        </Button>
      </div>

      {/* Accept Confirmation Dialog */}
      <AlertDialog open={showAcceptDialog} onOpenChange={setShowAcceptDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Accept Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to accept this order? This will change the
              status to "Processing" and you'll be able to ship the order.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <p className="text-sm">
                <strong>Order:</strong> {orderData?.order_number}
              </p>
              <p className="text-sm">
                <strong>Product:</strong>{" "}
                {orderData?.listing_title || orderData?.product_title}
              </p>
              <p className="text-sm">
                <strong>Customer:</strong> {orderData?.customer_name}
              </p>
              <p className="text-sm">
                <strong>Amount:</strong>{" "}
                {orderData?.total_amount || orderData?.total_price}
              </p>
              <Badge variant="outline">Current Status: {currentStatus}</Badge>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAccept}
              disabled={isUpdating}
              className="bg-green-600 hover:bg-green-700"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin mr-2" />
                  Accepting...
                </>
              ) : (
                <>
                  <CheckCircle className="h-3 w-3 mr-2" />
                  Accept Order
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Confirmation Dialog */}
      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Order</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a reason for rejecting this order. This action
              cannot be undone and the customer will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm">
                  <strong>Order:</strong> {orderData?.order_number}
                </p>
                <p className="text-sm">
                  <strong>Product:</strong>{" "}
                  {orderData?.listing_title || orderData?.product_title}
                </p>
                <p className="text-sm">
                  <strong>Customer:</strong> {orderData?.customer_name}
                </p>
                <p className="text-sm">
                  <strong>Amount:</strong>{" "}
                  {orderData?.total_amount || orderData?.total_price}
                </p>
                <Badge variant="outline">Current Status: {currentStatus}</Badge>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Reason for rejection *
                </label>
                <Textarea
                  placeholder="Please explain why you're rejecting this order..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  disabled={isUpdating}
                  className="min-h-[80px]"
                />
                <p className="text-xs text-gray-500">
                  This reason will be shared with the customer.
                </p>
              </div>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUpdating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReject}
              disabled={isUpdating || !rejectReason.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin mr-2" />
                  Rejecting...
                </>
              ) : (
                <>
                  <XCircle className="h-3 w-3 mr-2" />
                  Reject Order
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

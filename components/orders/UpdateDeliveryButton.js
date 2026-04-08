"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTrackingById } from "@/lib/services/client/orders/tracking-service";
import { useToast } from "@/hooks/use-toast";

/**
 * Update Delivery Status Button Component
 * Uses getTrackingById to fetch latest tracking data and automatically update order-delivery table
 *
 * @param {Object} props - Component props
 * @param {string} props.trackingId - The tracking ID to fetch and update
 * @param {string} props.trackingNumber - The tracking number for display
 * @param {string} props.orderId - The order ID for identification
 * @param {Function} props.onUpdateSuccess - Callback when update succeeds
 * @param {Function} props.onUpdateError - Callback when update fails
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.disabled - Whether the button is disabled
 * @param {string} props.size - Button size ('sm', 'md', 'lg')
 * @param {string} props.variant - Button variant
 */
export default function UpdateDeliveryButton({
  trackingId,
  trackingNumber,
  orderId,
  onUpdateSuccess,
  onUpdateError,
  className = "",
  disabled = false,
  size = "sm",
  variant = "outline",
}) {
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  /**
   * Handle delivery status update using getTrackingById
   * This function fetches the latest tracking data and automatically updates the delivery status
   */
  const handleUpdateDelivery = async () => {
    if (!trackingId) {
      toast({
        title: "No Tracking ID",
        description: "This order doesn't have a tracking ID assigned.",
        variant: "destructive",
      });
      return;
    }

    setIsUpdating(true);
    console.log(
      `🔄 Updating delivery status for tracking ID: ${trackingId} (${trackingNumber})`
    );

    try {
      // Use getTrackingById to fetch latest data and update delivery status
      const result = await getTrackingById(trackingId);

      if (result.success) {
        console.log("✅ Delivery status update successful:", result.data);

        toast({
          title: "Delivery Updated",
          description: `Tracking data refreshed for ${
            trackingNumber || trackingId
          }`,
          variant: "default",
        });

        // Call success callback if provided
        if (typeof onUpdateSuccess === "function") {
          onUpdateSuccess({
            trackingId,
            trackingNumber,
            orderId,
            updateData: result.data,
          });
        }
      } else {
        console.error("❌ Delivery status update failed:", result.error);

        toast({
          title: "Update Failed",
          description: result.error || "Failed to update delivery status",
          variant: "destructive",
        });

        // Call error callback if provided
        if (typeof onUpdateError === "function") {
          onUpdateError({
            trackingId,
            trackingNumber,
            orderId,
            error: result.error,
          });
        }
      }
    } catch (error) {
      console.error("❌ Delivery status update error:", error);

      toast({
        title: "Update Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });

      // Call error callback if provided
      if (typeof onUpdateError === "function") {
        onUpdateError({
          trackingId,
          trackingNumber,
          orderId,
          error: error.message,
        });
      }
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Button
      onClick={handleUpdateDelivery}
      disabled={disabled || isUpdating || !trackingId}
      size={size}
      variant={variant}
      className={`relative ${className}`}
      title={
        trackingId
          ? `Update delivery status for ${trackingNumber || trackingId}`
          : "No tracking ID available"
      }
    >
      {isUpdating ? (
        <>
          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          Updating...
        </>
      ) : (
        <>
          <RefreshCw className="h-4 w-4 mr-2" />
          Update Status
        </>
      )}
    </Button>
  );
}

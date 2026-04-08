// lib/services/client/orders/trackingService.js

import { deliveryService } from "@/lib/services/shared/orders/delivery-service";
import {
  validateWithSuggestions,
  getCourierName,
  cleanTrackingNumber,
} from "@/lib/utils/orders/trackingValidation";

/**
 * Creates a new tracking entry and stores it with order data in delivery table
 * @param {Object} trackingData - The tracking data to create
 * @returns {Promise<Object>} API response with combined tracking and order data
 */
export const createTracking = async (trackingData) => {
  console.log("Creating tracking with data:", trackingData);

  try {
    // Validate tracking number first
    const validationResult = validateWithSuggestions(
      trackingData.tracking_number,
      trackingData.courier_slug
    );

    if (!validationResult.isValid) {
      console.error("❌ Invalid tracking number:", validationResult.message);
      return {
        success: false,
        data: null,
        error: validationResult.message,
        suggestions: validationResult.suggestions || [],
        metadata: { timestamp: new Date().toISOString() },
      };
    }

    // Clean the tracking number
    const cleanedTrackingNumber = cleanTrackingNumber(
      trackingData.tracking_number
    );

    // Extract order_id from the correct location
    const orderId = trackingData.order_id || trackingData.order_data?.id;

    if (!orderId) {
      console.error("❌ Order ID is required but not found in tracking data");
      return {
        success: false,
        data: null,
        error: "Order ID is required for tracking creation",
        metadata: { timestamp: new Date().toISOString() },
      };
    }

    // Format delivery address from shipping_address or trackingData
    const formatDeliveryAddress = (shippingAddress, trackingData) => {
      // Try to build address from various sources
      const addressData = {
        street: "",
        city: "",
        state: "",
        postal_code: "",
        country: "India",
        name: "",
        phone: "",
      };

      // Extract from shipping_address if available
      if (shippingAddress && typeof shippingAddress === "object") {
        addressData.street =
          shippingAddress.street ||
          shippingAddress.address ||
          shippingAddress.line1 ||
          "";
        addressData.city = shippingAddress.city || "";
        addressData.state = shippingAddress.state || "";
        addressData.postal_code =
          shippingAddress.postal_code || shippingAddress.zip || "";
        addressData.country = shippingAddress.country || "India";
        addressData.name = shippingAddress.name || "";
        addressData.phone = shippingAddress.phone || "";
      } else if (typeof shippingAddress === "string") {
        addressData.street = shippingAddress;
      }

      // Fill in missing data from trackingData
      if (trackingData) {
        addressData.street =
          addressData.street || trackingData.shipping_address || "";
        addressData.city = addressData.city || trackingData.shipping_city || "";
        addressData.state =
          addressData.state || trackingData.shipping_state || "";
        addressData.postal_code =
          addressData.postal_code || trackingData.shipping_postal_code || "";
        addressData.country =
          addressData.country || trackingData.shipping_country || "India";
        addressData.name = addressData.name || trackingData.customer_name || "";
        addressData.phone =
          addressData.phone || trackingData.customer_phone || "";
      }

      // Fill in from order_data if available
      if (trackingData?.order_data?.shipping_address) {
        const orderAddress = trackingData.order_data.shipping_address;
        addressData.street =
          addressData.street ||
          orderAddress.street ||
          orderAddress.address ||
          "";
        addressData.city = addressData.city || orderAddress.city || "";
        addressData.state = addressData.state || orderAddress.state || "";
        addressData.postal_code =
          addressData.postal_code ||
          orderAddress.postal_code ||
          orderAddress.zip ||
          "";
        addressData.country =
          addressData.country || orderAddress.country || "India";
        addressData.name = addressData.name || orderAddress.name || "";
        addressData.phone = addressData.phone || orderAddress.phone || "";
      }

      // Fill in from customer data if available
      if (trackingData?.order_data?.customer) {
        const customer = trackingData.order_data.customer;
        addressData.name = addressData.name || customer.name || "";
        addressData.phone = addressData.phone || customer.phone || "";
      }

      // If we still don't have essential data, create a minimal valid address
      if (!addressData.street && !addressData.city) {
        addressData.street = "Address not provided";
        addressData.city = "City not provided";
      }

      return addressData;
    };

    // Prepare complete payload with tracking and order data
    const payload = {
      tracking: {
        tracking_number: cleanedTrackingNumber,
        courier_slug: trackingData.courier_slug,
        title: trackingData.order_number,
        note: trackingData.note, // Main note from the form
        delivery_mode: trackingData.delivery_mode, // Added delivery mode
        shipping_date: trackingData.shipping_date, // Added shipping date
        estimated_delivery_date: trackingData.estimated_delivery_date, // Added estimated delivery date
      },
      order: trackingData.order_data || {
        order_id: orderId, // Use extracted order_id
        id: orderId, // Also include as 'id' for consistency
        number: trackingData.order_number,
        customer: {
          name: trackingData.customer_name,
          email: trackingData.customer_email,
          phone: trackingData.customer_phone,
          customer_notes: trackingData.customer_notes, // Customer's original notes
        },
        shipping_address: trackingData.shipping_address || {},
        items: trackingData.items || [],
        total_amount: trackingData.total_amount,
        currency: trackingData.currency,
        created_at: trackingData.created_at,
        status: trackingData.status,
      },
    };

    // Ensure order_id is included in the order object even if using order_data
    if (trackingData.order_data && !trackingData.order_data.order_id) {
      payload.order.order_id = orderId;
    }

    console.log("✅ Tracking number validated successfully");
    console.log("Creating tracking with payload:", payload);

    const response = await fetch("/api/tracking", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("❌ Tracking creation failed:", result.error);
      throw new Error(
        result.error || "Failed to create tracking and delivery record"
      );
    }

    // ✅ Tracking created successfully - Now store in delivery table
    console.log(
      "✅ Tracking created successfully, storing in delivery table..."
    );

    // Extract courier_tracking_link from the API response
    const courierTrackingUrl =
      result.data?.tracking?.courier_tracking_link ||
      result.data?.courier_tracking_link ||
      null;

    // FIXED: Extract order_item_id from the correct location
    // Based on your log, the order_item_id is actually in the AfterShip response as order_id
    // and the actual order_id is in custom_fields.internal_order_id

    // Extract order_item_id from order_data.id (ignore items array)
    const orderItemId = trackingData.order_data?.id || null;

    if (!orderItemId) {
      console.warn(
        "⚠️ order_data.id missing - cannot link to order-item record"
      );
    } else {
      console.log("🔍 Using order_data.id as order_item_id:", orderItemId);
    }

    console.log("🔍 Extracted order_item_id:", orderItemId);

    // Prepare delivery data for order_delivery table
    const deliveryData = {
      order_id: orderId, // orders table ID (the actual order ID)
      order_item_id: orderItemId, // order_items table ID (from AfterShip order_id)
      delivery_mode: trackingData.delivery_mode || "standard",
      delivery_address: formatDeliveryAddress(
        trackingData.shipping_address,
        trackingData
      ), // JSON format
      delivery_instructions:
        trackingData.note || trackingData.customer_notes || "", // note from form or customer notes
      estimated_delivery_date: trackingData.estimated_delivery_date,
      carrier_name: getCourierName(trackingData.courier_slug),
      carrier_tracking_url: courierTrackingUrl, // Extract from API response
      tracking_number: cleanedTrackingNumber,
    };

    console.log("🚚 Delivery data prepared:", deliveryData);

    // Store delivery record
    const deliveryResult = await deliveryService.createDelivery(deliveryData);

    if (!deliveryResult.success) {
      console.error(
        "⚠️ Warning: Tracking created but delivery record failed:",
        deliveryResult.error
      );
      // Don't fail the entire operation, just log the warning
    } else {
      console.log("✅ Delivery record created successfully");
    }

    return {
      success: true,
      data: {
        tracking: result.data.tracking,
        order: result.data.order,
        delivery: deliveryResult.success ? deliveryResult.data : null,
      },
      metadata: result.metadata || { timestamp: new Date().toISOString() },
    };
  } catch (error) {
    console.error("❌ Create tracking error:", error);
    return {
      success: false,
      data: null,
      error: error.message || "Failed to create tracking record",
      metadata: { timestamp: new Date().toISOString() },
    };
  }
};

/**
 * Retrieves all tracking entries and updates delivery status
 * @param {Object} options - Query options (limit, cursor)
 * @returns {Promise<Object>} API response with tracking list
 */
export const getTrackings = async (options = {}) => {
  try {
    const { limit = 10, cursor = "" } = options;
    const params = new URLSearchParams();

    if (limit) params.append("limit", limit.toString());
    if (cursor) params.append("cursor", cursor);

    const response = await fetch(`/api/tracking?${params.toString()}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to fetch trackings");
    }

    // Update delivery status for each tracking record
    if (result.success && result.data && Array.isArray(result.data)) {
      console.log("🔄 Updating delivery statuses for tracking records...");

      const updatePromises = result.data.map(async (tracking) => {
        if (tracking.order_id && tracking.tracking_number) {
          try {
            // Get delivery record for this order
            const deliveryResult = await deliveryService.getOrderDeliveries(
              tracking.order_id
            );

            if (deliveryResult.success && deliveryResult.data.length > 0) {
              // Find delivery record with matching tracking number
              const deliveryRecord = deliveryResult.data.find(
                (d) => d.tracking_number === tracking.tracking_number
              );

              if (deliveryRecord) {
                // Map tracking status to delivery status
                const deliveryStatus = mapTrackingToDeliveryStatus(
                  tracking.status
                );

                // Update delivery status if different
                if (deliveryRecord.delivery_status !== deliveryStatus) {
                  await deliveryService.updateDeliveryStatus(
                    deliveryRecord.id,
                    deliveryStatus,
                    {
                      tracking_number: tracking.tracking_number,
                      current_location: tracking.current_location,
                      carrier_notes: tracking.description,
                      carrier_tracking_url: tracking.courier_tracking_link,
                    }
                  );
                }
              }
            }
          } catch (error) {
            console.error(
              "⚠️ Warning: Failed to update delivery status for tracking:",
              tracking.tracking_number,
              error
            );
          }
        }
      });

      // Wait for all updates to complete (non-blocking)
      await Promise.allSettled(updatePromises);
    }

    return result;
  } catch (error) {
    console.error("Get trackings error:", error);
    return {
      success: false,
      data: null,
      error: error.message,
      metadata: { timestamp: new Date().toISOString() },
    };
  }
};

/**
 * Retrieves a specific tracking entry by ID and updates delivery status
 * @param {string} trackingId - The tracking ID
 * @returns {Promise<Object>} API response with tracking details
 */
export const getTrackingById = async (trackingId) => {
  try {
    if (!trackingId) {
      throw new Error("Tracking ID is required");
    }

    const response = await fetch(`/api/tracking/${trackingId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to fetch tracking details");
    }

    // Update delivery status if tracking data is available
    if (result.success && result.data) {
      const tracking = result.data;

      if (tracking.order_id && tracking.tracking_number) {
        try {
          console.log(
            "🔄 Updating delivery status for tracking:",
            tracking.tracking_number
          );

          // Get delivery record for this order
          const deliveryResult = await deliveryService.getOrderDeliveries(
            tracking.order_id
          );

          if (deliveryResult.success && deliveryResult.data.length > 0) {
            // Find delivery record with matching tracking number
            const deliveryRecord = deliveryResult.data.find(
              (d) => d.tracking_number === tracking.tracking_number
            );

            if (deliveryRecord) {
              // Map tracking status to delivery status
              const deliveryStatus = mapTrackingToDeliveryStatus(
                tracking.status
              );

              // Update delivery status if different
              if (deliveryRecord.delivery_status !== deliveryStatus) {
                const updateResult = await deliveryService.updateDeliveryStatus(
                  deliveryRecord.id,
                  deliveryStatus,
                  {
                    tracking_number: tracking.tracking_number,
                    current_location: tracking.current_location,
                    carrier_notes: tracking.description,
                    carrier_tracking_url: tracking.courier_tracking_link,
                    delivered_to: tracking.delivered_to,
                    delivery_notes: tracking.delivery_notes,
                  }
                );

                if (updateResult.success) {
                  console.log("✅ Delivery status updated successfully");
                  // Add updated delivery data to response
                  result.data.delivery = updateResult.data;
                }
              }
            }
          }
        } catch (error) {
          console.error("⚠️ Warning: Failed to update delivery status:", error);
        }
      }
    }

    return result;
  } catch (error) {
    console.error("Get tracking by ID error:", error);
    return {
      success: false,
      data: null,
      error: error.message,
      metadata: { timestamp: new Date().toISOString() },
    };
  }
};

/**
 * Updates a specific tracking entry and corresponding delivery record
 * @param {string} trackingId - The tracking ID
 * @param {Object} updateData - The data to update
 * @returns {Promise<Object>} API response with updated tracking data
 */
export const updateTracking = async (trackingId, updateData) => {
  try {
    if (!trackingId) {
      throw new Error("Tracking ID is required");
    }

    // Validate tracking number if it's being updated
    if (updateData.tracking_number && updateData.courier_slug) {
      const validationResult = validateWithSuggestions(
        updateData.tracking_number,
        updateData.courier_slug
      );

      if (!validationResult.isValid) {
        console.error(
          "❌ Invalid tracking number for update:",
          validationResult.message
        );
        return {
          success: false,
          data: null,
          error: validationResult.message,
          suggestions: validationResult.suggestions || [],
          metadata: { timestamp: new Date().toISOString() },
        };
      }

      // Clean the tracking number if valid
      updateData.tracking_number = cleanTrackingNumber(
        updateData.tracking_number
      );
    }

    console.log(
      "Updating tracking with ID:",
      trackingId,
      "and data:",
      updateData
    );

    const response = await fetch(`/api/tracking/${trackingId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updateData),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("❌ Tracking update failed:", result.error);
      throw new Error(result.error || "Failed to update tracking record");
    }

    // If tracking was updated successfully and has order data, update delivery record
    if (
      result.success &&
      result.data &&
      result.data.order_id &&
      result.data.tracking_number
    ) {
      console.log(
        "🔄 Updating delivery record for tracking:",
        result.data.tracking_number
      );

      try {
        // Get delivery records for this order
        const deliveryResult = await deliveryService.getOrderDeliveries(
          result.data.order_id
        );

        if (deliveryResult.success && deliveryResult.data.length > 0) {
          // Find delivery record with matching tracking number
          const deliveryRecord = deliveryResult.data.find(
            (d) => d.tracking_number === result.data.tracking_number
          );

          if (deliveryRecord) {
            // Prepare delivery update data
            const deliveryUpdate = {
              tracking_number: result.data.tracking_number,
              carrier_name: updateData.courier_slug
                ? getCourierName(updateData.courier_slug)
                : undefined,
              carrier_tracking_url:
                result.data.courier_tracking_link || undefined,
              delivery_status: result.data.status
                ? mapTrackingToDeliveryStatus(result.data.status)
                : undefined,
              current_location: result.data.current_location,
              carrier_notes: result.data.description,
              delivered_to: result.data.delivered_to,
              delivery_notes: result.data.delivery_notes,
            };

            // Filter out undefined values
            const filteredUpdate = Object.fromEntries(
              Object.entries(deliveryUpdate).filter(([_, v]) => v !== undefined)
            );

            // Only update if there are actual changes
            if (Object.keys(filteredUpdate).length > 0) {
              const updateResult = await deliveryService.updateDelivery(
                deliveryRecord.id,
                filteredUpdate
              );

              if (updateResult.success) {
                console.log("✅ Delivery record updated successfully");
                // Add updated delivery data to response
                result.data.delivery = updateResult.data;
              }
            }
          }
        }
      } catch (error) {
        console.error(
          "⚠️ Warning: Tracking updated but delivery record update failed:",
          error
        );
      }
    }

    return result;
  } catch (error) {
    console.error("Update tracking error:", error);
    return {
      success: false,
      data: null,
      error: error.message || "Failed to update tracking record",
      metadata: { timestamp: new Date().toISOString() },
    };
  }
};

/**
 * Maps tracking status to delivery status
 * @param {string} trackingStatus - The tracking status
 * @returns {string} Corresponding delivery status
 */
const mapTrackingToDeliveryStatus = (trackingStatus) => {
  // Import delivery status constants
  const DELIVERY_STATUS = {
    PENDING: "pending",
    CONFIRMED: "confirmed",
    PICKED_UP: "picked_up",
    IN_TRANSIT: "in_transit",
    OUT_FOR_DELIVERY: "out_for_delivery",
    DELIVERED: "delivered",
    FAILED: "failed",
    RETURNED: "returned",
    CANCELLED: "cancelled",
    EXCEPTION: "exception",
  };

  const statusMapping = {
    // Tracking API statuses -> Delivery statuses
    pending: DELIVERY_STATUS.PENDING,
    notfound: DELIVERY_STATUS.PENDING,
    transit: DELIVERY_STATUS.IN_TRANSIT,
    pickup: DELIVERY_STATUS.PICKED_UP,
    delivered: DELIVERY_STATUS.DELIVERED,
    undelivered: DELIVERY_STATUS.FAILED,
    returned: DELIVERY_STATUS.RETURNED,
    exception: DELIVERY_STATUS.EXCEPTION,
    expired: DELIVERY_STATUS.FAILED,
    outfordelivery: DELIVERY_STATUS.OUT_FOR_DELIVERY,
    availableforpickup: DELIVERY_STATUS.PICKED_UP,
    alert: DELIVERY_STATUS.EXCEPTION,
    fail: DELIVERY_STATUS.FAILED,
  };

  return (
    statusMapping[trackingStatus?.toLowerCase()] || DELIVERY_STATUS.PENDING
  );
};

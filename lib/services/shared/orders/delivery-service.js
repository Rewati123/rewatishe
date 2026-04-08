/**
 * Delivery Service
 * Delivery tracking and management operations
 */

import { supabase } from "@/lib/supabase.js";
import { validateDeliveryData } from "@/lib/utils/orders/validators.js";
import { DELIVERY_STATUS, MESSAGES } from "@/lib/utils/orders/constants.js";

export const deliveryService = {
  /**
   * Create delivery record
   * @param {Object} deliveryData - Delivery creation data
   * @returns {Object} Result with success/error status
   */
  async createDelivery(deliveryData) {
    console.log(
      "🚚 DeliveryService.createDelivery - Creating delivery:",
      deliveryData
    );

    try {
      // Validate delivery data
      const validation = validateDeliveryData(deliveryData);
      if (!validation.isValid) {
        return {
          success: false,
          data: null,
          error: validation.errors.join(", "),
        };
      }

      const { data, error } = await supabase
        .from("order_delivery")
        .insert({
          order_id: deliveryData.order_id,
          order_item_id: deliveryData.order_item_id,
          delivery_status: DELIVERY_STATUS.SHIPPED,
          delivery_mode: deliveryData.delivery_mode || "standard",
          delivery_address: deliveryData.delivery_address,
          delivery_instructions: deliveryData.delivery_instructions,
          estimated_delivery_date: deliveryData.estimated_delivery_date,
          carrier_name: deliveryData.carrier_name,
          carrier_tracking_url: deliveryData.carrier_tracking_url,
          tracking_number: deliveryData.tracking_number,
        })
        .select();

      if (error) {
        console.error(
          "❌ DeliveryService.createDelivery - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: error.message || "Failed to create delivery record",
        };
      }

      console.log(
        "✅ DeliveryService.createDelivery - Delivery created successfully"
      );
      return {
        success: true,
        data: data[0],
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.createDelivery - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error: "An unexpected error occurred while creating delivery record",
      };
    }
  },

  /**
   * Update delivery status
   * @param {string} deliveryId - Delivery ID
   * @param {string} status - New delivery status
   * @param {Object} metadata - Additional metadata
   * @returns {Object} Result with success/error status
   */
  async updateDeliveryStatus(deliveryId, status, metadata = {}) {
    console.log("🔄 DeliveryService.updateDeliveryStatus - Updating status:", {
      deliveryId,
      status,
    });

    try {
      if (!deliveryId || !status) {
        return {
          success: false,
          data: null,
          error: "Delivery ID and status are required",
        };
      }

      if (!Object.values(DELIVERY_STATUS).includes(status)) {
        return {
          success: false,
          data: null,
          error: "Invalid delivery status",
        };
      }

      const updateData = {
        delivery_status: status,
        updated_at: new Date().toISOString(),
      };

      // Add status-specific fields
      switch (status) {
        case DELIVERY_STATUS.PICKED_UP:
          updateData.picked_up_at = new Date().toISOString();
          break;
        case DELIVERY_STATUS.IN_TRANSIT:
          updateData.shipped_at = new Date().toISOString();
          updateData.current_location = metadata.current_location;
          break;
        case DELIVERY_STATUS.OUT_FOR_DELIVERY:
          updateData.out_for_delivery_at = new Date().toISOString();
          break;
        case DELIVERY_STATUS.DELIVERED:
          updateData.delivered_at = new Date().toISOString();
          updateData.delivered_to = metadata.delivered_to;
          updateData.delivery_notes = metadata.delivery_notes;
          break;
        case DELIVERY_STATUS.FAILED:
          updateData.delivery_failed_at = new Date().toISOString();
          updateData.failure_reason = metadata.failure_reason;
          updateData.retry_count = (metadata.retry_count || 0) + 1;
          break;
        case DELIVERY_STATUS.RETURNED:
          updateData.returned_at = new Date().toISOString();
          updateData.return_reason = metadata.return_reason;
          break;
        case DELIVERY_STATUS.EXCEPTION:
          updateData.exception_details = metadata.exception_details;
          break;
      }

      if (metadata.tracking_number) {
        updateData.tracking_number = metadata.tracking_number;
      }

      if (metadata.carrier_notes) {
        updateData.carrier_notes = metadata.carrier_notes;
      }

      const { data, error } = await supabase
        .from("order_delivery")
        .update(updateData)
        .eq("id", deliveryId)
        .select();

      if (error) {
        console.error(
          "❌ DeliveryService.updateDeliveryStatus - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: error.message || "Failed to update delivery status",
        };
      }

      console.log(
        "✅ DeliveryService.updateDeliveryStatus - Status updated successfully"
      );
      return {
        success: true,
        data: data[0],
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.updateDeliveryStatus - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error: "An unexpected error occurred while updating delivery status",
      };
    }
  },

  /**
   * Get delivery details for order
   * @param {string} order_item_id - Order Item ID
   * @returns {Object} Result with delivery data
   */
  async getOrderDeliveries(order_item_id) {
    console.log(
      "🔍 DeliveryService.getOrderDeliveries - Fetching deliveries for order item:",
      order_item_id
    );

    try {
      if (!order_item_id) {
        return {
          success: false,
          data: null,
          error: "Order item ID is required",
        };
      }

      const { data, error } = await supabase
        .from("order_delivery")
        .select(
          `
          *,
          order_items (
            id,
            product_title,
            quantity,
            listing_id
          )
        `
        )
        .eq("order_item_id", order_item_id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(
          "❌ DeliveryService.getOrderDeliveries - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: error.message || "Failed to fetch delivery details",
        };
      }

      console.log(
        "✅ DeliveryService.getOrderDeliveries - Deliveries fetched successfully"
      );
      return {
        success: true,
        data: data || [],
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.getOrderDeliveries - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error: "An unexpected error occurred while fetching delivery details",
      };
    }
  },

  /**
   * Track delivery by tracking number
   * @param {string} trackingNumber - Tracking number
   * @returns {Object} Result with delivery tracking data
   */
  async trackDelivery(trackingNumber) {
    console.log(
      "🔍 DeliveryService.trackDelivery - Tracking delivery:",
      trackingNumber
    );

    try {
      if (!trackingNumber) {
        return {
          success: false,
          data: null,
          error: "Tracking number is required",
        };
      }

      const { data, error } = await supabase
        .from("order_delivery")
        .select(
          `
          *,
          orders (
            order_number,
            user_id
          ),
          order_items (
            id,
            product_title,
            quantity
          )
        `
        )
        .eq("tracking_number", trackingNumber)
        .single();

      if (error) {
        console.error(
          "❌ DeliveryService.trackDelivery - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: error.message || "Tracking number not found",
        };
      }

      console.log(
        "✅ DeliveryService.trackDelivery - Delivery tracked successfully"
      );
      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.trackDelivery - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error: "An unexpected error occurred while tracking delivery",
      };
    }
  },

  /**
   * Get vendor deliveries
   * @param {string} vendorId - Vendor shop ID
   * @param {Object} options - Query options
   * @returns {Object} Result with deliveries data
   */
  async getVendorDeliveries(vendorId, options = {}) {
    console.log(
      "🏪 DeliveryService.getVendorDeliveries - Fetching vendor deliveries:",
      vendorId
    );

    try {
      if (!vendorId) {
        return {
          success: false,
          data: null,
          error: "Vendor ID is required",
        };
      }

      const {
        page = 1,
        limit = 20,
        status = null,
        sort_by = "created_at",
        sort_order = "desc",
      } = options;

      const offset = (page - 1) * limit;

      let query = supabase
        .from("order_delivery")
        .select(
          `
          *,
          order_items!inner (
            id,
            product_title,
            vendor_id,
            orders (
              order_number,
              user_id,
              profiles (
                full_name,
                email
              )
            )
          )
        `
        )
        .eq("order_items.vendor_id", vendorId)
        .order(sort_by, { ascending: sort_order === "asc" })
        .range(offset, offset + limit - 1);

      // Apply status filter if provided
      if (status) {
        query = query.eq("delivery_status", status);
      }

      const { data, error, count } = await query;

      if (error) {
        console.error(
          "❌ DeliveryService.getVendorDeliveries - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: error.message || "Failed to fetch vendor deliveries",
        };
      }

      console.log(
        "✅ DeliveryService.getVendorDeliveries - Deliveries fetched successfully"
      );
      return {
        success: true,
        data: {
          deliveries: data || [],
          pagination: {
            page: page,
            limit: limit,
            total: count,
            total_pages: count ? Math.ceil(count / limit) : 0,
          },
        },
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.getVendorDeliveries - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error: "An unexpected error occurred while fetching vendor deliveries",
      };
    }
  },

  /**
   * Get delivery analytics
   * @param {Object} filters - Analytics filters
   * @returns {Object} Result with analytics data
   */
  async getDeliveryAnalytics(filters = {}) {
    console.log(
      "📊 DeliveryService.getDeliveryAnalytics - Fetching delivery analytics"
    );

    try {
      const { date_from, date_to, vendor_id, carrier_name } = filters;

      let query = supabase.from("order_delivery").select(`
          delivery_status,
          carrier_name,
          created_at,
          delivered_at,
          estimated_delivery_date,
          order_items (
            vendor_id
          )
        `);

      // Apply filters
      if (date_from) {
        query = query.gte("created_at", date_from);
      }
      if (date_to) {
        query = query.lte("created_at", date_to);
      }
      if (vendor_id) {
        query = query.eq("order_items.vendor_id", vendor_id);
      }
      if (carrier_name) {
        query = query.eq("carrier_name", carrier_name);
      }

      const { data, error } = await query;

      if (error) {
        console.error(
          "❌ DeliveryService.getDeliveryAnalytics - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: error.message || "Failed to fetch delivery analytics",
        };
      }

      // Process analytics data
      const analytics = {
        total_deliveries: data.length,
        by_status: {},
        by_carrier: {},
        on_time_delivery_rate: 0,
        average_delivery_time: 0,
      };

      let onTimeDeliveries = 0;
      let totalDeliveryTime = 0;
      let completedDeliveries = 0;

      data.forEach((delivery) => {
        // Group by delivery status
        analytics.by_status[delivery.delivery_status] =
          (analytics.by_status[delivery.delivery_status] || 0) + 1;

        // Group by carrier
        if (delivery.carrier_name) {
          analytics.by_carrier[delivery.carrier_name] =
            (analytics.by_carrier[delivery.carrier_name] || 0) + 1;
        }

        // Calculate on-time delivery
        if (delivery.delivered_at && delivery.estimated_delivery_date) {
          const deliveredDate = new Date(delivery.delivered_at);
          const estimatedDate = new Date(delivery.estimated_delivery_date);

          if (deliveredDate <= estimatedDate) {
            onTimeDeliveries++;
          }

          // Calculate delivery time
          const createdDate = new Date(delivery.created_at);
          const deliveryTime =
            (deliveredDate - createdDate) / (1000 * 60 * 60 * 24); // days
          totalDeliveryTime += deliveryTime;
          completedDeliveries++;
        }
      });

      // Calculate rates
      const deliveredCount =
        analytics.by_status[DELIVERY_STATUS.DELIVERED] || 0;
      analytics.on_time_delivery_rate =
        deliveredCount > 0 ? (onTimeDeliveries / deliveredCount) * 100 : 0;
      analytics.average_delivery_time =
        completedDeliveries > 0 ? totalDeliveryTime / completedDeliveries : 0;

      console.log(
        "✅ DeliveryService.getDeliveryAnalytics - Analytics calculated successfully"
      );
      return {
        success: true,
        data: analytics,
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.getDeliveryAnalytics - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error:
          "An unexpected error occurred while calculating delivery analytics",
      };
    }
  },

  /**
   * Get all trackable deliveries
   * @param {Object} options - Query options
   * @returns {Object} Result with trackable deliveries data
   */
  async getTrackableDeliveries(options = {}) {
    console.log(
      "🔍 DeliveryService.getTrackableDeliveries - Fetching trackable deliveries"
    );

    try {
      const {
        status_filter = null,
        limit = 100,
        offset = 0,
        include_completed = false,
      } = options;

      let query = supabase
        .from("order_delivery")
        .select(
          `
          id,
          order_id,
          order_item_id,
          tracking_number,
          carrier_name,
          delivery_status,
          delivery_metadata,
          estimated_delivery_date,
          actual_delivery_date,
          shipped_at,
          delivered_at,
          created_at,
          updated_at
        `
        )
        .not("tracking_number", "is", null)
        .neq("tracking_number", "");

      // Filter out completed deliveries unless specifically requested
      if (!include_completed) {
        query = query.not(
          "delivery_status",
          "in",
          '("delivered", "cancelled", "returned_to_sender")'
        );
      }

      // Apply status filter if provided
      if (status_filter) {
        query = query.eq("delivery_status", status_filter);
      }

      // Apply pagination
      query = query
        .range(offset, offset + limit - 1)
        .order("updated_at", { ascending: true });

      const { data: deliveries, error, count } = await query;

      if (error) {
        console.error(
          "❌ DeliveryService.getTrackableDeliveries - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: "Failed to fetch trackable deliveries",
        };
      }

      console.log(
        `✅ DeliveryService.getTrackableDeliveries - Found ${
          deliveries?.length || 0
        } trackable deliveries`
      );
      return {
        success: true,
        data: {
          deliveries: deliveries || [],
          pagination: {
            limit,
            offset,
            total: count || deliveries?.length || 0,
          },
        },
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.getTrackableDeliveries - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error:
          "An unexpected error occurred while fetching trackable deliveries",
      };
    }
  },

  /**
   * Update delivery status and metadata from tracking data
   * @param {string} trackingNumber - Tracking number
   * @param {Object} trackingData - Tracking data from API
   * @returns {Object} Result with success/error status
   */
  async updateDeliveryFromTracking(trackingNumber, trackingData) {
    console.log(
      "🔄 DeliveryService.updateDeliveryFromTracking - Updating delivery from tracking:",
      trackingNumber
    );

    try {
      // Map tracking status to delivery status
      const statusMap = {
        Pending: "pending",
        InfoReceived: "ready_to_ship",
        InTransit: "in_transit",
        OutForDelivery: "out_for_delivery",
        AttemptFail: "failed_delivery",
        Delivered: "delivered",
        Exception: "failed_delivery",
        Expired: "lost",
        Failed: "failed_delivery",
        Return: "returned_to_sender",
      };

      const deliveryStatus = statusMap[trackingData.tag] || "pending";

      // Prepare update data
      const updateData = {
        delivery_status: deliveryStatus,
        updated_at: new Date().toISOString(),
        delivery_metadata: {
          aftership_data: {
            tag: trackingData.tag,
            subtag: trackingData.subtag,
            last_updated: trackingData.updated_at,
            expected_delivery: trackingData.expected_delivery,
            checkpoints_count: trackingData.checkpoints?.length || 0,
            sync_timestamp: new Date().toISOString(),
          },
        },
      };

      // Add status-specific timestamps
      switch (deliveryStatus) {
        case "ready_to_ship":
          updateData.shipped_at =
            updateData.shipped_at || new Date().toISOString();
          break;
        case "delivered":
          updateData.delivered_at =
            updateData.delivered_at || new Date().toISOString();
          updateData.actual_delivery_date =
            updateData.actual_delivery_date ||
            new Date().toISOString().split("T")[0];
          break;
      }

      // Update expected delivery date if available
      if (trackingData.expected_delivery) {
        updateData.estimated_delivery_date =
          trackingData.expected_delivery.split("T")[0];
      }

      const { data, error } = await supabase
        .from("order_delivery")
        .update(updateData)
        .eq("tracking_number", trackingNumber)
        .select();

      if (error) {
        console.error(
          "❌ DeliveryService.updateDeliveryFromTracking - Database error:",
          error
        );
        return {
          success: false,
          data: null,
          error: "Failed to update delivery from tracking data",
        };
      }

      console.log(
        `✅ DeliveryService.updateDeliveryFromTracking - Updated ${
          data?.length || 0
        } records for tracking: ${trackingNumber}`
      );
      return {
        success: true,
        data: data,
        error: null,
      };
    } catch (error) {
      console.error(
        "❌ DeliveryService.updateDeliveryFromTracking - Unexpected error:",
        error
      );
      return {
        success: false,
        data: null,
        error:
          "An unexpected error occurred while updating delivery from tracking",
      };
    }
  },
};

/**
 * Customer Order Service
 * Customer-specific order management operations
 */

import { supabase } from "@/lib/supabase.js";
import {
  validateOrderData,
  validateStatusTransition,
  sanitizeOrderData,
} from "@/lib/utils/orders/validators.js";
import {
  formatOrderAmount,
  formatOrderDate,
  getStatusDisplay,
  canCancelOrder,
  canRefundOrder,
  calculateOrderProgress,
  isFinalStatus,
  calculateEstimatedDelivery,
} from "@/lib/utils/orders/formatters.js";
import {
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_MODE,
  ANALYTICS_PERIOD,
} from "@/lib/utils/orders/constants.js";
import { logger } from "@/lib/log/logger.js";

export const customerOrderService = {
  /**
   * Get customer orders with filtering and pagination
   * @param {Object} options - Query options
   * @returns {Object} Result with orders list
   */
  async getCustomerOrders(options = {}) {
    logger.info(
      "CustomerOrderService.getCustomerOrders - Fetching customer orders",
      {
        filters: options,
      }
    );

    try {
      // Get current user

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      const {
        status,
        page = 1,
        limit = 20,
        date_from,
        date_to,
        order_by = "order_created_at",
        order_direction = "desc",
        search_query,
      } = options;

      // Use the optimized customer_orders_view

      let query = supabase
        .from("customer_orders_view")
        .select("*", { count: "exact" })
        .eq("customer_id", user.id);

      // Apply filters
      if (status) {
        query = query.eq("order_status", status);
      }

      if (date_from) {
        query = query.gte("order_created_at", date_from);
      }

      if (date_to) {
        query = query.lte("order_created_at", date_to);
      }

      if (search_query) {
        query = query.or(`
          order_number.ilike.%${search_query}%,
          customer_notes.ilike.%${search_query}%,
          special_instructions.ilike.%${search_query}%
        `);
      }

      // Apply pagination and ordering
      const offset = (page - 1) * limit;

      query = query
        .order(order_by, { ascending: order_direction === "asc" })
        .range(offset, offset + limit - 1);

      const queryStartTime = Date.now();

      const { data: orders, error, count } = await query;

      const queryDuration = Date.now() - queryStartTime;

      if (error) {
        logger.error(
          "CustomerOrderService.getCustomerOrders - Database error",
          {
            error: error.message,
            userId: user.id,
            filters: options,
          }
        );
        return {
          success: false,
          error: error.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Check if orders were found
      if (!orders || orders.length === 0) {
      } else {
      }

      // Format orders with computed properties
      const formattedOrders =
        orders?.map((order) => ({
          ...order,
          formatted_total: formatOrderAmount(
            order.total_amount,
            order.currency
          ),
          formatted_date: formatOrderDate(order.order_created_at),
          status_display: getStatusDisplay(order.order_status, "order"),
          progress_percentage: calculateOrderProgress(order.order_status),
          can_cancel: canCancelOrder(order.order_status, "USER"),
          can_refund: canRefundOrder(order.order_status),
          is_final: isFinalStatus(order.order_status),
          delivery_info: {
            tracking_numbers: order.tracking_numbers?.split(", ") || [],
            has_tracking: !!order.tracking_numbers,
          },
        })) || [];

      return {
        success: true,
        data: formattedOrders,
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      };
    } catch (error) {
      logger.error(
        "CustomerOrderService.getCustomerOrders - Unexpected error",
        {
          error: error.message,
          stack: error.stack,
        }
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get single order details for customer
   * @param {string} orderId - Order ID
   * @returns {Object} Result with order data
   */
  async getCustomerOrder(orderId) {
    logger.info(
      "CustomerOrderService.getCustomerOrder - Fetching order details",
      {
        orderId,
      }
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Get order from view

      const { data: order, error: orderError } = await supabase
        .from("customer_orders_view")
        .select("*")
        .eq("order_id", orderId)
        .eq("customer_id", user.id)
        .single();

      if (orderError) {
        if (orderError.code === "PGRST116") {
        }

        return {
          success: false,
          error:
            orderError.code === "PGRST116"
              ? "Order not found"
              : orderError.message,
          error_code:
            orderError.code === "PGRST116"
              ? "ORDER_NOT_FOUND"
              : "DATABASE_ERROR",
        };
      }

      // Get order items from view

      const { data: orderItems, error: itemsError } = await supabase
        .from("customer_order_items_view")
        .select("*")
        .eq("order_id", orderId)
        .eq("customer_id", user.id);

      if (itemsError) {
        logger.error(
          "CustomerOrderService.getCustomerOrder - Items fetch error",
          {
            error: itemsError.message,
            orderId,
          }
        );
      }

      // Get order status history

      const { data: statusLogs, error: logsError } = await supabase
        .from("order_status_logs")
        .select(
          `
          *,
          profiles!changed_by (
            full_name,
            avatar_url
          )
        `
        )
        .eq("order_id", orderId)
        .order("changed_at", { ascending: true });

      if (logsError) {
        logger.error(
          "CustomerOrderService.getCustomerOrder - Status logs fetch error",
          {
            error: logsError.message,
            orderId,
          }
        );
      }

      // Format the complete order data

      const formattedOrder = {
        ...order,
        formatted_total: formatOrderAmount(order.total_amount, order.currency),
        formatted_subtotal: formatOrderAmount(
          order.subtotal_amount,
          order.currency
        ),
        formatted_shipping: formatOrderAmount(
          order.shipping_amount,
          order.currency
        ),
        formatted_tax: formatOrderAmount(order.tax_amount, order.currency),
        formatted_discount: formatOrderAmount(
          order.discount_amount,
          order.currency
        ),
        formatted_date: formatOrderDate(order.order_created_at),
        status_display: getStatusDisplay(order.order_status, "order"),
        progress_percentage: calculateOrderProgress(order.order_status),
        can_cancel: canCancelOrder(order.order_status, "USER"),
        can_refund: canRefundOrder(order.order_status),
        is_final: isFinalStatus(order.order_status),

        // Address formatting
        shipping_address: {
          line_1: order.shipping_address_line_1,
          line_2: order.shipping_address_line_2,
          city: order.shipping_city,
          state: order.shipping_state,
          country: order.shipping_country,
          postal_code: order.shipping_postal_code,
          formatted: [
            order.shipping_address_line_1,
            order.shipping_address_line_2,
            `${order.shipping_city}, ${order.shipping_state}`,
            `${order.shipping_country} ${order.shipping_postal_code}`,
          ]
            .filter(Boolean)
            .join(", "),
        },

        billing_address: {
          line_1: order.billing_address_line_1,
          line_2: order.billing_address_line_2,
          city: order.billing_city,
          state: order.billing_state,
          country: order.billing_country,
          postal_code: order.billing_postal_code,
          formatted: [
            order.billing_address_line_1,
            order.billing_address_line_2,
            `${order.billing_city}, ${order.billing_state}`,
            `${order.billing_country} ${order.billing_postal_code}`,
          ]
            .filter(Boolean)
            .join(", "),
        },

        // Items with formatting
        order_items:
          orderItems?.map((item) => ({
            ...item,
            formatted_unit_price: formatOrderAmount(
              item.unit_price,
              order.currency
            ),
            formatted_total_price: formatOrderAmount(
              item.total_price,
              order.currency
            ),
            formatted_total_tax: formatOrderAmount(
              item.total_tax || 0,
              order.currency
            ),
            formatted_total_discount: formatOrderAmount(
              item.total_discount || 0,
              order.currency
            ),
            status_display: getStatusDisplay(item.item_status, "order"),
            can_cancel_item: canCancelOrder(item.item_status, "USER"),
            estimated_delivery: item.estimated_delivery_date
              ? formatOrderDate(item.estimated_delivery_date)
              : null,
          })) || [],

        // Status history
        status_history:
          statusLogs?.map((log) => ({
            ...log,
            formatted_date: formatOrderDate(log.changed_at),
            from_status_display: getStatusDisplay(log.from_status, "order"),
            to_status_display: getStatusDisplay(log.to_status, "order"),
          })) || [],
      };

      return {
        success: true,
        data: formattedOrder,
      };
    } catch (error) {
      logger.error("CustomerOrderService.getCustomerOrder - Unexpected error", {
        error: error.message,
        orderId,
        stack: error.stack,
      });
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Create a new order from cart
   * @param {Object} orderData - Order creation data
   * @returns {Object} Result with created order
   */
  async createOrder(orderData) {
    logger.info("CustomerOrderService.createOrder - Creating new order", {
      hasItems: !!orderData.cart_items,
      itemCount: orderData.cart_items?.length,
    });
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Validate order data
      const validation = validateOrderData({
        ...orderData,
        user_id: user.id,
      });

      if (!validation.isValid) {
        return {
          success: false,
          error: validation.errors.join(", "),
          error_code: "VALIDATION_ERROR",
          errors: validation.errors,
        };
      }
      // Sanitize order data
      const sanitizedData = sanitizeOrderData({
        ...orderData,
        user_id: user.id,
      });
      // Create order using database function (atomic operation)
      const { data: newOrder, error: orderError } = await supabase.rpc(
        "create_customer_order",
        {
          order_data: sanitizedData,
        }
      );

      if (orderError) {
        logger.error(
          "CustomerOrderService.createOrder - Order creation error",
          {
            error: orderError.message,
            userId: user.id,
          }
        );
        return {
          success: false,
          error: orderError.message,
          error_code: "ORDER_CREATION_ERROR",
        };
      }

      // Get the created order with full details
      const orderResult = await this.getCustomerOrder(newOrder.order_id);

      if (orderResult.success) {
        logger.info(
          "CustomerOrderService.createOrder - Order created successfully",
          {
            orderId: newOrder.order_id,
            orderNumber: orderResult.data.order_number,
          }
        );

        return {
          success: true,
          data: orderResult.data,
          message: "Order created successfully",
        };
      } else {
        return orderResult;
      }
    } catch (error) {
      logger.error("CustomerOrderService.createOrder - Unexpected error", {
        error: error.message,
        stack: error.stack,
      });
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Cancel customer order
   * @param {string} orderId - Order ID
   * @param {string} reason - Cancellation reason
   * @returns {Object} Result with success/error status
   */
  async cancelOrder(orderId, reason = null) {
    logger.info("CustomerOrderService.cancelOrder - Cancelling order", {
      orderId,
      hasReason: !!reason,
    });

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Get current order status
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("id, order_status, user_id, total_amount")
        .eq("id", orderId)
        .eq("user_id", user.id)
        .single();

      if (orderError || !order) {
        return {
          success: false,
          error: "Order not found",
          error_code: "ORDER_NOT_FOUND",
        };
      }

      // Check if order can be cancelled
      if (!canCancelOrder(order.order_status, "USER")) {
        return {
          success: false,
          error: `Order with status '${order.order_status}' cannot be cancelled`,
          error_code: "CANNOT_CANCEL_ORDER",
        };
      }

      // Validate status transition
      const validation = validateStatusTransition(
        order.order_status,
        ORDER_STATUS.CANCELLED
      );
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
          error_code: "INVALID_STATUS_TRANSITION",
        };
      }

      // Update order status to cancelled
      const { data: updatedOrder, error: updateError } = await supabase
        .from("orders")
        .update({
          order_status: ORDER_STATUS.CANCELLED,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
        .eq("user_id", user.id)
        .select()
        .single();

      if (updateError) {
        logger.error("CustomerOrderService.cancelOrder - Update error", {
          error: updateError.message,
          orderId,
        });
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Log the cancellation
      await supabase.from("order_status_logs").insert({
        order_id: orderId,
        from_status: order.order_status,
        to_status: ORDER_STATUS.CANCELLED,
        changed_by: user.id,
        note: reason || "Order cancelled by customer",
        system_generated: false,
        change_metadata: {
          cancellation_reason: reason,
          cancelled_by: "customer",
          cancelled_at: new Date().toISOString(),
        },
      });

      // Note: The trigger will automatically update order items to cancelled status

      return {
        success: true,
        data: updatedOrder,
        message: "Order cancelled successfully",
      };
    } catch (error) {
      logger.error("CustomerOrderService.cancelOrder - Unexpected error", {
        error: error.message,
        orderId,
        stack: error.stack,
      });
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Cancel specific order item
   * @param {string} orderItemId - Order item ID
   * @param {string} reason - Cancellation reason
   * @returns {Object} Result with success/error status
   */
  async cancelOrderItem(orderItemId, reason = null) {
    logger.info(
      "CustomerOrderService.cancelOrderItem - Cancelling order item",
      {
        orderItemId,
        hasReason: !!reason,
      }
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Get order item with order info
      const { data: orderItem, error: itemError } = await supabase
        .from("order_items")
        .select(
          `
          *,
          orders!inner (
            id,
            user_id,
            order_status
          )
        `
        )
        .eq("id", orderItemId)
        .single();

      if (itemError || !orderItem) {
        return {
          success: false,
          error: "Order item not found",
          error_code: "ORDER_ITEM_NOT_FOUND",
        };
      }

      // Verify ownership
      if (orderItem.orders.user_id !== user.id) {
        return {
          success: false,
          error: "Access denied to this order item",
          error_code: "ACCESS_DENIED",
        };
      }

      // Check if item can be cancelled
      if (!canCancelOrder(orderItem.item_status, "USER")) {
        return {
          success: false,
          error: `Order item with status '${orderItem.item_status}' cannot be cancelled`,
          error_code: "CANNOT_CANCEL_ITEM",
        };
      }

      // Update item status to cancelled
      const { data: updatedItem, error: updateError } = await supabase
        .from("order_items")
        .update({
          item_status: ORDER_STATUS.CANCELLED,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderItemId)
        .select()
        .single();

      if (updateError) {
        logger.error("CustomerOrderService.cancelOrderItem - Update error", {
          error: updateError.message,
          orderItemId,
        });
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Log the cancellation
      await supabase.from("order_status_logs").insert({
        order_id: orderItem.order_id,
        from_status: orderItem.item_status,
        to_status: ORDER_STATUS.CANCELLED,
        changed_by: user.id,
        note: reason || `Item ${orderItemId} cancelled by customer`,
        system_generated: false,
        change_metadata: {
          item_id: orderItemId,
          cancellation_reason: reason,
          cancelled_by: "customer",
          cancelled_at: new Date().toISOString(),
        },
      });

      // Note: The trigger will automatically check and update main order status

      return {
        success: true,
        data: updatedItem,
        message: "Order item cancelled successfully",
      };
    } catch (error) {
      logger.error("CustomerOrderService.cancelOrderItem - Unexpected error", {
        error: error.message,
        orderItemId,
        stack: error.stack,
      });
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Request refund for order or order item
   * @param {string} orderItemId - Order item ID
   * @param {Object} refundData - Refund request data
   * @returns {Object} Result with success/error status
   */
  async requestRefund(orderItemId, refundData) {
    logger.info("CustomerOrderService.requestRefund - Requesting refund", {
      orderItemId,
      refundAmount: refundData.refund_amount,
    });

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Get order item with order info
      const { data: orderItem, error: itemError } = await supabase
        .from("order_items")
        .select(
          `
          *,
          orders!inner (
            id,
            user_id,
            order_status
          )
        `
        )
        .eq("id", orderItemId)
        .single();

      if (itemError || !orderItem) {
        return {
          success: false,
          error: "Order item not found",
          error_code: "ORDER_ITEM_NOT_FOUND",
        };
      }

      // Verify ownership
      if (orderItem.orders.user_id !== user.id) {
        return {
          success: false,
          error: "Access denied to this order item",
          error_code: "ACCESS_DENIED",
        };
      }

      // Check if refund can be requested
      if (!canRefundOrder(orderItem.item_status)) {
        return {
          success: false,
          error: `Refund cannot be requested for item with status '${orderItem.item_status}'`,
          error_code: "CANNOT_REQUEST_REFUND",
        };
      }

      // Create refund request
      const refundRecord = {
        order_item_id: orderItemId,
        refund_amount: refundData.refund_amount || orderItem.total_price,
        reason: refundData.reason,
        initiated_by: user.id,
        refund_status: "requested",
        refund_metadata: {
          customer_notes: refundData.customer_notes,
          request_date: new Date().toISOString(),
          original_item_price: orderItem.total_price,
        },
      };

      const { data: refund, error: refundError } = await supabase
        .from("refunds")
        .insert(refundRecord)
        .select()
        .single();

      if (refundError) {
        logger.error(
          "CustomerOrderService.requestRefund - Refund creation error",
          {
            error: refundError.message,
            orderItemId,
          }
        );
        return {
          success: false,
          error: refundError.message,
          error_code: "REFUND_CREATION_ERROR",
        };
      }

      return {
        success: true,
        data: refund,
        message: "Refund request submitted successfully",
      };
    } catch (error) {
      logger.error("CustomerOrderService.requestRefund - Unexpected error", {
        error: error.message,
        orderItemId,
        stack: error.stack,
      });
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get customer order history with analytics
   * @param {Object} options - Query options
   * @returns {Object} Result with order history and analytics
   */
  async getCustomerOrderHistory(options = {}) {
    logger.info(
      "CustomerOrderService.getCustomerOrderHistory - Fetching order history"
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      const { period = ANALYTICS_PERIOD.LAST_30_DAYS, limit = 50 } = options;

      // Use the customer_order_history_view
      const { data: orderHistory, error } = await supabase
        .from("customer_order_history_view")
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) {
        logger.error(
          "CustomerOrderService.getCustomerOrderHistory - Database error",
          {
            error: error.message,
            userId: user.id,
          }
        );
        return {
          success: false,
          error: error.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Calculate analytics
      const analytics = {
        total_orders: orderHistory?.length || 0,
        total_spent:
          orderHistory?.reduce(
            (sum, order) => sum + parseFloat(order.total_amount),
            0
          ) || 0,
        average_order_value: 0,
        order_frequency: 0,
        favorite_shops: [],
        status_distribution: {},
        recent_activity: [],
      };

      if (analytics.total_orders > 0) {
        analytics.average_order_value =
          analytics.total_spent / analytics.total_orders;

        // Calculate order frequency (orders per month)
        const firstOrderDate = new Date(
          orderHistory[orderHistory.length - 1]?.created_at
        );
        const monthsDiff = Math.max(
          1,
          Math.ceil((Date.now() - firstOrderDate) / (1000 * 60 * 60 * 24 * 30))
        );
        analytics.order_frequency = analytics.total_orders / monthsDiff;

        // Status distribution
        analytics.status_distribution = orderHistory.reduce((acc, order) => {
          acc[order.order_status] = (acc[order.order_status] || 0) + 1;
          return acc;
        }, {});

        // Favorite shops (most ordered from)
        const shopCounts = {};
        orderHistory.forEach((order) => {
          if (order.shop_names) {
            order.shop_names.split(", ").forEach((shop) => {
              shopCounts[shop] = (shopCounts[shop] || 0) + 1;
            });
          }
        });
        analytics.favorite_shops = Object.entries(shopCounts)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 5)
          .map(([shop, count]) => ({ shop_name: shop, order_count: count }));

        // Recent activity (last 10 orders)
        analytics.recent_activity = orderHistory.slice(0, 10).map((order) => ({
          order_id: order.order_id,
          order_number: order.order_number,
          status: order.order_status,
          total_amount: order.total_amount,
          created_at: order.created_at,
          formatted_date: formatOrderDate(order.created_at),
          formatted_amount: formatOrderAmount(order.total_amount, "INR"),
          progress_percentage: order.progress_percentage,
        }));
      }

      // Format analytics values
      analytics.formatted_total_spent = formatOrderAmount(
        analytics.total_spent,
        "INR"
      );
      analytics.formatted_average_order_value = formatOrderAmount(
        analytics.average_order_value,
        "INR"
      );

      return {
        success: true,
        data: {
          order_history:
            orderHistory?.map((order) => ({
              ...order,
              formatted_amount: formatOrderAmount(order.total_amount, "INR"),
              formatted_date: formatOrderDate(order.created_at),
              status_display: getStatusDisplay(order.order_status, "order"),
            })) || [],
          analytics,
        },
      };
    } catch (error) {
      logger.error(
        "CustomerOrderService.getCustomerOrderHistory - Unexpected error",
        {
          error: error.message,
          stack: error.stack,
        }
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Track order by order number
   * @param {string} orderNumber - Order number
   * @returns {Object} Result with order tracking data
   */
  async trackOrder(orderNumber) {
    logger.info("CustomerOrderService.trackOrder - Tracking order", {
      orderNumber,
    });

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Get order by number
      const { data: order, error: orderError } = await supabase
        .from("customer_orders_view")
        .select("*")
        .eq("order_number", orderNumber)
        .eq("customer_id", user.id)
        .single();

      if (orderError) {
        return {
          success: false,
          error:
            orderError.code === "PGRST116"
              ? "Order not found"
              : orderError.message,
          error_code:
            orderError.code === "PGRST116"
              ? "ORDER_NOT_FOUND"
              : "DATABASE_ERROR",
        };
      }

      // Get detailed tracking information
      const trackingResult = await this.getCustomerOrder(order.order_id);

      if (trackingResult.success) {
        // Add tracking-specific formatting
        const trackingData = {
          ...trackingResult.data,
          tracking_summary: {
            current_status: trackingResult.data.status_display,
            progress_percentage: trackingResult.data.progress_percentage,
            estimated_delivery:
              trackingResult.data.order_items.find(
                (item) => item.estimated_delivery_date
              )?.estimated_delivery || null,
            tracking_numbers: trackingResult.data.order_items
              .filter((item) => item.tracking_number)
              .map((item) => ({
                item_id: item.order_item_id,
                product_title: item.product_title,
                tracking_number: item.tracking_number,
                carrier_name: item.carrier_name,
                delivery_status: item.delivery_status,
              })),
            next_update: calculateEstimatedDelivery(
              new Date(trackingResult.data.order_created_at),
              3
            ),
          },
        };

        return {
          success: true,
          data: trackingData,
        };
      } else {
        return trackingResult;
      }
    } catch (error) {
      logger.error("CustomerOrderService.trackOrder - Unexpected error", {
        error: error.message,
        orderNumber,
        stack: error.stack,
      });
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Reorder items from a previous order
   * @param {string} orderId - Original order ID
   * @param {Array} itemIds - Optional specific item IDs to reorder
   * @returns {Object} Result with reorder data
   */
  async reorder(orderId, itemIds = null) {
    logger.info("CustomerOrderService.reorder - Reordering items", {
      orderId,
      specificItems: !!itemIds,
      itemCount: itemIds?.length,
    });

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Get original order items
      let query = supabase
        .from("order_items")
        .select(
          `
          *,
          orders!inner (user_id),
          listings (
            id,
            title,
            current_price,
            is_active,
            stock_quantity
          )
        `
        )
        .eq("order_id", orderId);

      if (itemIds) {
        query = query.in("id", itemIds);
      }

      const { data: originalItems, error: itemsError } = await query;

      if (itemsError) {
        return {
          success: false,
          error: itemsError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Verify ownership
      if (
        originalItems.length === 0 ||
        originalItems[0].orders.user_id !== user.id
      ) {
        return {
          success: false,
          error: "Order not found or access denied",
          error_code: "ACCESS_DENIED",
        };
      }

      // Check item availability and prepare cart items
      const availableItems = [];
      const unavailableItems = [];

      originalItems.forEach((item) => {
        if (
          item.listings &&
          item.listings.is_active &&
          item.listings.stock_quantity >= item.quantity
        ) {
          availableItems.push({
            listing_id: item.listing_id,
            quantity: item.quantity,
            current_price: item.listings.current_price,
            original_price: item.unit_price,
            title: item.listings.title,
          });
        } else {
          unavailableItems.push({
            listing_id: item.listing_id,
            title: item.listings?.title || "Unknown Product",
            reason: !item.listings
              ? "Product no longer exists"
              : !item.listings.is_active
              ? "Product is inactive"
              : "Insufficient stock",
          });
        }
      });

      return {
        success: true,
        data: {
          available_items: availableItems,
          unavailable_items: unavailableItems,
          can_reorder: availableItems.length > 0,
          total_available: availableItems.length,
          total_unavailable: unavailableItems.length,
        },
        message: `${availableItems.length} items available for reorder`,
      };
    } catch (error) {
      logger.error("CustomerOrderService.reorder - Unexpected error", {
        error: error.message,
        orderId,
        stack: error.stack,
      });
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get customer order summary/dashboard data
   * @returns {Object} Result with summary data
   */
  async getCustomerOrderSummary() {
    logger.info(
      "CustomerOrderService.getCustomerOrderSummary - Getting summary"
    );

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Get recent orders and analytics
      const { data: recentOrders, error: ordersError } = await supabase
        .from("customer_orders_view")
        .select("*")
        .eq("customer_id", user.id)
        .order("order_created_at", { ascending: false })
        .limit(10);

      if (ordersError) {
        return {
          success: false,
          error: ordersError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Calculate summary statistics
      const summary = {
        recent_orders:
          recentOrders?.slice(0, 5).map((order) => ({
            ...order,
            formatted_total: formatOrderAmount(
              order.total_amount,
              order.currency
            ),
            formatted_date: formatOrderDate(order.order_created_at),
            status_display: getStatusDisplay(order.order_status, "order"),
            progress_percentage: calculateOrderProgress(order.order_status),
          })) || [],

        statistics: {
          total_orders: recentOrders?.length || 0,
          pending_orders:
            recentOrders?.filter((o) =>
              ["pending", "confirmed", "processing"].includes(o.order_status)
            ).length || 0,
          delivered_orders:
            recentOrders?.filter((o) => o.order_status === "delivered")
              .length || 0,
          cancelled_orders:
            recentOrders?.filter((o) => o.order_status === "cancelled")
              .length || 0,
        },

        quick_actions: {
          can_track_orders:
            (recentOrders?.filter((o) => !isFinalStatus(o.order_status))
              .length || 0) > 0,
          has_pending_orders:
            (recentOrders?.filter((o) =>
              ["pending", "awaiting_payment"].includes(o.order_status)
            ).length || 0) > 0,
          can_reorder:
            (recentOrders?.filter((o) =>
              ["delivered", "completed"].includes(o.order_status)
            ).length || 0) > 0,
        },
      };

      return {
        success: true,
        data: summary,
      };
    } catch (error) {
      logger.error(
        "CustomerOrderService.getCustomerOrderSummary - Unexpected error",
        {
          error: error.message,
          stack: error.stack,
        }
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
};

// Create order function to be used as RPC
export const createCustomerOrderRPC = async (orderData) => {
  // This will be implemented as a database function for atomic operations
  // For now, we'll use the service method
  return customerOrderService.createOrder(orderData);
};

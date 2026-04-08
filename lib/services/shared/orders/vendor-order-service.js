/**
 * Vendor Order Service
 * Vendor-specific order management operations
 */

import { supabase } from "@/lib/supabase.js";
import { validateStatusTransition } from "@/lib/utils/orders/index.js";
import { logger } from "@/lib/log/logger.js";

export const vendorOrderService = {
  /**
   * Get vendor orders with filtering and pagination
   * @param {string} vendorId - Vendor/Shop ID
   * @param {Object} options - Query options
   * @returns {Object} Result with orders list
   */
  async getVendorOrders(vendorId, options = {}) {
    logger.info("VendorOrderService.getVendorOrders - Fetching vendor orders", {
      vendorId,
      filters: options,
    });

    // DEBUG: Log the exact parameters being passed
    console.log("🔍 DEBUG - getVendorOrders called with:", {
      vendorId,
      options,
      timestamp: new Date().toISOString(),
    });

    try {
      // Get current user and verify they own the shop
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.log("❌ DEBUG - User not authenticated:", userError);
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      console.log("✅ DEBUG - User authenticated:", user.id);

      // Verify shop ownership
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", vendorId)
        .eq("user_id", user.id)
        .single();

      console.log("🏪 DEBUG - Shop verification result:", { shop, shopError });

      if (shopError || !shop) {
        console.log("❌ DEBUG - Shop not found or access denied:", {
          shopError,
          vendorId,
          userId: user.id,
        });
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      console.log("✅ DEBUG - Shop verified successfully:", shop);

      const {
        status,
        page = 1,
        limit = 20,
        date_from,
        date_to,
        order_by = "created_at",
        order_direction = "desc",
      } = options;

      console.log("🔍 DEBUG - Query parameters:", {
        status,
        page,
        limit,
        date_from,
        date_to,
        order_by,
        order_direction,
      });

      // UPDATED: Changed shipping_address source and added billing_address
      let query = supabase
        .from("order_items")
        .select(
          `
        *,
        orders!inner (
          id,
          shipping_address_id,
          billing_address_id,
          order_number,
          subtotal_amount,
          shipping_amount,
          tax_amount,
          discount_amount,
          total_amount,
          currency,
          created_at,
          updated_at,
          customer_notes,
          customer_currency,
          customer_country,
          billing_address:addresses!billing_address_id (
            address_line_1,
            address_line_2,
            city,
            state,
            country,
            postal_code,
            address_label
          ),
          profiles!user_id (
            full_name,
            phone,
            email
          )
        ),
        listings (
          id,
          title,
          listing_images (
            id,
            image_url,
            is_primary,
            display_order
          )
        ),
        order_delivery (
          tracking_number,
          delivery_address,
          delivery_status,
          estimated_delivery_date
        )
      `,
          { count: "exact" }
        )
        .eq("vendor_id", vendorId);

      console.log("🔍 DEBUG - Base query set for vendor_id:", vendorId);

      // Apply filters
      if (status) {
        console.log("🔍 DEBUG - Applying status filter:", status);
        query = query.eq("item_status", status);
      }
      // Filter by order_number (partial match)
      if (options.order_number) {
        console.log(
          "🔍 DEBUG - Applying order_number filter:",
          options.order_number
        );
        query = query.ilike("orders.order_number", `%${options.order_number}%`);
      }

      if (date_from) {
        console.log("🔍 DEBUG - Applying date_from filter:", date_from);
        query = query.gte("orders.created_at", date_from);
      }

      if (date_to) {
        console.log("🔍 DEBUG - Applying date_to filter:", date_to);
        query = query.lte("orders.created_at", date_to);
      }

      // Apply pagination and ordering
      const offset = (page - 1) * limit;

      console.log("🔍 DEBUG - Applying pagination:", { page, limit, offset });

      // For ordering by order fields, we need to use the column name directly
      if (order_by === "created_at" || order_by === "updated_at") {
        // Order by the order_items table fields first, then by orders
        query = query
          .order(order_by, { ascending: order_direction === "asc" })
          .range(offset, offset + limit - 1);
      } else {
        // For other fields, order by the order_items table
        query = query
          .order(order_by, { ascending: order_direction === "asc" })
          .range(offset, offset + limit - 1);
      }

      console.log("🔍 DEBUG - About to execute query...");

      // First, let's check if the order_items exist without the INNER JOIN
      const { data: rawOrderItems, error: rawError } = await supabase
        .from("order_items")
        .select("*, orders(*)")
        .eq("vendor_id", vendorId);

      console.log("🔍 DEBUG - Raw order items (without INNER JOIN):", {
        rawOrderItems: rawOrderItems?.length || 0,
        rawError: rawError?.message || null,
        sampleItem: rawOrderItems?.[0] || null,
      });

      const { data: orderItems, error, count } = await query;

      console.log("🔍 DEBUG - Query executed (with INNER JOIN):", {
        orderItems: orderItems?.length || 0,
        count,
        error: error?.message || null,
        firstItem: orderItems?.[0] || null,
        // ADDED: Debug delivery_address from order_delivery table
        deliveryAddress:
          orderItems?.[0]?.order_delivery?.delivery_address || null,
        billingAddress: orderItems?.[0]?.orders?.billing_address || null,
      });

      if (error) {
        logger.error("VendorOrderService.getVendorOrders - Database error", {
          error: error.message,
          vendorId,
          filters: options,
        });
        return {
          success: false,
          error: error.message,
          error_code: "DATABASE_ERROR",
        };
      }
      console.log(
        "✅ DEBUG - Orders fetched successfully, transforming data...",
        orderItems
      );
      // ADDED: Transform to add convenient shipping_address field
      const transformedOrderItems =
        orderItems?.map((item) => {
          // Determine primary listing image (prefer image with is_primary=true, else lowest display_order)
          const listing = item.listings || {};
          const images = Array.isArray(listing.listing_images)
            ? listing.listing_images
            : [];

          let primaryImage = null;
          if (images.length > 0) {
            primaryImage =
              images.find((img) => img.is_primary) ||
              images.sort(
                (a, b) => (a.display_order || 0) - (b.display_order || 0)
              )[0];
            primaryImage = primaryImage?.image_url || null;
          }

          return {
            ...item,
            // shipping_address comes from order_delivery.delivery_address (JSONB)
            // `order_delivery` is an array; prefer the first entry's delivery_address
            shipping_address:
              item.order_delivery?.[0]?.delivery_address ||
              item.order_delivery?.delivery_address ||
              null,
            // billing_address comes from orders.billing_address (from addresses table)
            billing_address: item.orders?.billing_address || null,
            // Add a main_image_url field under listings for convenience
            listings: {
              ...(item.listings || {}),
              main_image_url:
                primaryImage || item.listings?.main_image_url || null,
            },
            // Also provide a singular `listing` key for older UI code that expects `item.listing`
            listing: {
              ...(item.listings || {}),
              main_image_url:
                primaryImage || item.listings?.main_image_url || null,
            },
          };
        }) || [];

      logger.info("VendorOrderService.getVendorOrders - Response data", {
        orderItems: transformedOrderItems,
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      });

      return {
        success: true,
        data: transformedOrderItems, // CHANGED: Return transformed data instead of raw
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      };
    } catch (error) {
      logger.error("VendorOrderService.getVendorOrders - Unexpected error", {
        error: error.message,
        vendorId,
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
   * Get single order item details for vendor
   * @param {string} orderItemId - Order item ID
   * @returns {Object} Result with order item data
   */
  async getVendorOrderItem(orderItemId) {
    logger.info(
      { orderItemId },
      "VendorOrderService.getVendorOrderItem - Fetching order item"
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

      const { data: orderItem, error } = await supabase
        .from("order_items")
        .select(
          `
          *,
          orders!inner (
            id,
            order_number,
            order_status,
            total_amount,
            currency,
            created_at,
            updated_at,
            customer_notes,
            special_instructions,
            billing_address:addresses!billing_address_id (*),
            shipping_address:addresses!shipping_address_id (*),
            profiles!user_id (
              full_name,
              email,
              phone_number
            )
          ),
          listings (
            id,
            title,
            description,
            main_image_url,
            listing_images
          ),
          shops!vendor_id (
            id,
            shop_name,
            user_id
          ),
          order_status_logs (
            *,
            profiles!changed_by (full_name)
          )
        `
        )
        .eq("id", orderItemId)
        .single();

      if (error) {
        logger.error(
          { error, orderItemId },
          "VendorOrderService.getVendorOrderItem - Database error"
        );
        return {
          success: false,
          error:
            error.code === "PGRST116" ? "Order item not found" : error.message,
          error_code:
            error.code === "PGRST116"
              ? "ORDER_ITEM_NOT_FOUND"
              : "DATABASE_ERROR",
        };
      }

      // Verify vendor owns this order item
      if (orderItem.shops.user_id !== user.id) {
        return {
          success: false,
          error: "Access denied to this order item",
          error_code: "ACCESS_DENIED",
        };
      }

      return {
        success: true,
        data: orderItem,
      };
    } catch (error) {
      logger.error(
        { error, orderItemId },
        "VendorOrderService.getVendorOrderItem - Unexpected error"
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update order item status (vendor perspective)
   * @param {string} orderItemId - Order item ID
   * @param {string} newStatus - New status
   * @param {string} note - Optional note
   * @returns {Object} Result with success/error status
   */
  async updateOrderItemStatus(orderItemId, newStatus, note = null) {
    logger.info(
      "VendorOrderService.updateOrderItemStatus - Updating item status",
      {
        orderItemId,
        newStatus,
        hasNote: !!note,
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

      // Get current order item and verify ownership
      const { data: orderItem, error: itemError } = await supabase
        .from("order_items")
        .select(
          `
          *,
          shops!vendor_id (user_id),
          orders!inner (id, order_status)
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

      // Verify vendor owns this order item
      if (orderItem.shops.user_id !== user.id) {
        return {
          success: false,
          error: "Access denied to this order item",
          error_code: "ACCESS_DENIED",
        };
      }

      // Validate status transition
      const validation = validateStatusTransition(
        orderItem.item_status,
        newStatus
      );
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error,
          error_code: "INVALID_STATUS_TRANSITION",
        };
      }

      // Update order item status
      const { data: updatedItem, error: updateError } = await supabase
        .from("order_items")
        .update({
          item_status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderItemId)
        .select("*")
        .single();

      if (updateError) {
        logger.error(
          "VendorOrderService.updateOrderItemStatus - Update error",
          {
            error: updateError.message,
            orderItemId,
            newStatus,
          }
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Check if all items in the order have the same status to update main order
      await this.checkAndUpdateMainOrderStatus(orderItem.orders.id);

      // Log status change for the main order
      await this.logOrderStatusChange(
        orderItem.orders.id,
        orderItem.item_status,
        newStatus,
        user.id,
        note || `Item ${orderItemId} status updated to ${newStatus}`
      );

      // console.log('✅ VendorOrderService.updateOrderItemStatus - Status updated successfully')

      return {
        success: true,
        data: updatedItem,
        message: "Order item status updated successfully",
      };
    } catch (error) {
      logger.error(
        "VendorOrderService.updateOrderItemStatus - Unexpected error",
        {
          error: error.message,
          orderItemId,
          newStatus,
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
   * Update multiple order items status in bulk (vendor perspective)
   * @param {Array} orderItemIds - Array of order item IDs
   * @param {string} newStatus - New status
   * @param {string} note - Optional note
   * @returns {Object} Result with success/error status
   */
  async bulkUpdateOrderItemStatus(orderItemIds, newStatus, note = null) {
    logger.info(
      "VendorOrderService.bulkUpdateOrderItemStatus - Bulk updating status",
      {
        itemCount: orderItemIds?.length,
        newStatus,
        hasNote: !!note,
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

      if (!Array.isArray(orderItemIds) || orderItemIds.length === 0) {
        return {
          success: false,
          error: "Order item IDs array is required",
          error_code: "INVALID_INPUT",
        };
      }

      // Verify all order items belong to this vendor
      const { data: orderItems, error: itemsError } = await supabase
        .from("order_items")
        .select(
          `
          id,
          item_status,
          order_id,
          shops!vendor_id (user_id)
        `
        )
        .in("id", orderItemIds);

      if (itemsError) {
        return {
          success: false,
          error: itemsError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Verify ownership
      const unauthorizedItems = orderItems.filter(
        (item) => item.shops.user_id !== user.id
      );
      if (unauthorizedItems.length > 0) {
        return {
          success: false,
          error: "Access denied to some order items",
          error_code: "ACCESS_DENIED",
        };
      }

      // Update all items
      const { data: updatedItems, error: updateError } = await supabase
        .from("order_items")
        .update({
          item_status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .in("id", orderItemIds)
        .select();

      if (updateError) {
        logger.error(
          "VendorOrderService.bulkUpdateOrderItemStatus - Update error",
          {
            error: updateError.message,
            itemIds: orderItemIds,
            newStatus,
          }
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Update main order statuses for affected orders
      const affectedOrderIds = [
        ...new Set(orderItems.map((item) => item.order_id)),
      ];
      for (const orderId of affectedOrderIds) {
        await this.checkAndUpdateMainOrderStatus(orderId);
      }

      logger.info(
        "VendorOrderService.bulkUpdateOrderItemStatus - Bulk update completed",
        {
          updatedCount: orderItemIds.length,
          affectedOrders: affectedOrderIds.length,
        }
      );

      return {
        success: true,
        data: updatedItems,
        message: `${orderItemIds.length} order items updated successfully`,
      };
    } catch (error) {
      logger.error(
        "VendorOrderService.bulkUpdateOrderItemStatus - Unexpected error",
        {
          error: error.message,
          itemIds: orderItemIds,
          newStatus,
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
   * Get vendor order analytics
   * @param {string} vendorId - Vendor/Shop ID
   * @param {Object} filters - Analytics filters
   * @returns {Object} Result with analytics data
   */
  async getVendorOrderAnalytics(vendorId, filters = {}) {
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

      // Verify shop ownership
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", vendorId)
        .eq("user_id", user.id)
        .single();

      if (shopError || !shop) {
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      const {
        date_from = new Date(
          Date.now() - 30 * 24 * 60 * 60 * 1000
        ).toISOString(), // 30 days ago
        date_to = new Date().toISOString(),
      } = filters;

      // Get order analytics
      const { data: analytics, error: analyticsError } = await supabase
        .from("order_items")
        .select(
          `
          id,
          quantity,
          unit_price,
          total_price,
          item_status,
          created_at,
          orders!inner (
            id,
            order_status,
            created_at,
            total_amount
          )
        `
        )
        .eq("vendor_id", vendorId)
        .gte("orders.created_at", date_from)
        .lte("orders.created_at", date_to);

      if (analyticsError) {
        logger.error(
          "VendorOrderService.getVendorOrderAnalytics - Database error",
          {
            error: analyticsError.message,
            vendorId,
            filters,
          }
        );
        return {
          success: false,
          error: analyticsError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Calculate analytics
      const totalOrders = new Set(analytics.map((item) => item.orders.id)).size;
      const totalRevenue = analytics.reduce(
        (sum, item) => sum + parseFloat(item.total_price),
        0
      );
      const totalItems = analytics.reduce(
        (sum, item) => sum + item.quantity,
        0
      );

      const statusDistribution = analytics.reduce((acc, item) => {
        const status = item.orders.order_status;
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {});

      const averageOrderValue =
        totalOrders > 0 ? totalRevenue / totalOrders : 0;

      return {
        success: true,
        data: {
          total_orders: totalOrders,
          total_revenue: totalRevenue,
          total_items: totalItems,
          average_order_value: averageOrderValue,
          status_distribution: statusDistribution,
          period: {
            from: date_from,
            to: date_to,
          },
        },
      };
    } catch (error) {
      console.error(
        "❌ VendorOrderService.getVendorOrderAnalytics - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Check if all items in order have same status and update main order accordingly
   * @param {string} orderId - Order ID
   * @returns {Object} Result with success/error status
   */
  async checkAndUpdateMainOrderStatus(orderId) {
    try {
      // Get all order items statuses
      const { data: orderItems, error } = await supabase
        .from("order_items")
        .select("item_status")
        .eq("order_id", orderId);

      if (error || !orderItems) {
        logger.error(
          "VendorOrderService.checkAndUpdateMainOrderStatus - Fetch error",
          {
            error: error.message,
            orderId,
          }
        );
        return { success: false, error: "Failed to fetch order items" };
      }

      // Check if all items have the same status
      const statuses = orderItems.map((item) => item.item_status);
      const uniqueStatuses = [...new Set(statuses)];

      if (uniqueStatuses.length === 1) {
        const commonStatus = uniqueStatuses[0];

        // Update main order status if all items have the same status
        const { error: updateError } = await supabase
          .from("orders")
          .update({
            order_status: commonStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId);

        if (updateError) {
          logger.error(
            "VendorOrderService.checkAndUpdateMainOrderStatus - Update error",
            {
              error: updateError.message,
              orderId,
              commonStatus,
            }
          );
        }
      }

      return { success: true };
    } catch (error) {
      logger.error(
        "VendorOrderService.checkAndUpdateMainOrderStatus - Unexpected error",
        {
          error: error.message,
          orderId,
          stack: error.stack,
        }
      );
      return { success: false, error: error.message };
    }
  },

  /**
   * Log order status change
   * @param {string} orderId - Order ID
   * @param {string} fromStatus - Previous status
   * @param {string} toStatus - New status
   * @param {string} changedBy - User who made the change
   * @param {string} note - Optional note
   * @returns {Object} Result with success/error status
   */
  async logOrderStatusChange(
    orderId,
    fromStatus,
    toStatus,
    changedBy,
    note = null
  ) {
    try {
      const logData = {
        order_id: orderId,
        from_status: fromStatus,
        to_status: toStatus,
        changed_by: changedBy,
        note: note,
        system_generated: false,
      };

      const { error } = await supabase
        .from("order_status_logs")
        .insert([logData]);

      if (error) {
        // Don't fail the main operation if logging fails
      }

      return { success: true };
    } catch (error) {
      console.error(
        "❌ VendorOrderService.logOrderStatusChange - Unexpected error:",
        error
      );
      return { success: false, error: error.message };
    }
  },

  /**
   * Get vendor order summary by date range
   * @param {string} vendorId - Vendor/Shop ID
   * @param {Object} options - Query options
   * @returns {Object} Result with order summary
   */
  async getVendorOrderSummary(vendorId, options = {}) {
    console.log(
      "📊 VendorOrderService.getVendorOrderSummary - Getting summary"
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

      // Verify shop ownership
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", vendorId)
        .eq("user_id", user.id)
        .single();

      if (shopError || !shop) {
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      const {
        date_from = new Date(
          Date.now() - 7 * 24 * 60 * 60 * 1000
        ).toISOString(), // 7 days ago
        date_to = new Date().toISOString(),
      } = options;

      // Get comprehensive order data
      const { data: orderItems, error } = await supabase
        .from("order_items")
        .select(
          `
          id,
          quantity,
          unit_price,
          total_price,
          item_status,
          created_at,
          orders!inner (
            id,
            order_number,
            order_status,
            total_amount,
            created_at,
            profiles!user_id (
              full_name,
              phone
            )
          ),
          listings (
            id,
            title,
            listing_type
          )
        `
        )
        .eq("vendor_id", vendorId)
        .gte("orders.created_at", date_from)
        .lte("orders.created_at", date_to)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(
          "❌ VendorOrderService.getVendorOrderSummary - Database error:",
          error
        );
        return {
          success: false,
          error: error.message,
          error_code: "DATABASE_ERROR",
        };
      }

      // Calculate summary metrics
      const totalOrders = new Set(orderItems.map((item) => item.orders.id))
        .size;
      const totalRevenue = orderItems.reduce(
        (sum, item) => sum + parseFloat(item.total_price),
        0
      );
      const totalItems = orderItems.reduce(
        (sum, item) => sum + item.quantity,
        0
      );

      // Status distribution
      const orderStatusDistribution = orderItems.reduce((acc, item) => {
        const status = item.orders.order_status;
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {});

      const itemStatusDistribution = orderItems.reduce((acc, item) => {
        const status = item.item_status;
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {});

      // Top products
      const productSales = orderItems.reduce((acc, item) => {
        const productId = item.listings.id;
        const productTitle = item.listings.title;
        if (!acc[productId]) {
          acc[productId] = {
            id: productId,
            title: productTitle,
            quantity_sold: 0,
            revenue: 0,
          };
        }
        acc[productId].quantity_sold += item.quantity;
        acc[productId].revenue += parseFloat(item.total_price);
        return acc;
      }, {});

      const topProducts = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      // Recent orders (last 10)
      const recentOrders = orderItems.slice(0, 10).map((item) => ({
        order_id: item.orders.id,
        order_number: item.orders.order_number,
        customer_name: item.orders.profiles.display_name,
        amount: item.total_price,
        status: item.orders.order_status,
        created_at: item.orders.created_at,
      }));

      return {
        success: true,
        data: {
          summary: {
            total_orders: totalOrders,
            total_revenue: totalRevenue,
            total_items: totalItems,
            average_order_value:
              totalOrders > 0 ? totalRevenue / totalOrders : 0,
          },
          status_distribution: {
            orders: orderStatusDistribution,
            items: itemStatusDistribution,
          },
          top_products: topProducts,
          recent_orders: recentOrders,
          period: {
            from: date_from,
            to: date_to,
          },
        },
      };
    } catch (error) {
      console.error(
        "❌ VendorOrderService.getVendorOrderSummary - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Search vendor orders by various criteria
   * @param {string} vendorId - Vendor/Shop ID
   * @param {Object} searchParams - Search parameters
   * @returns {Object} Result with search results
   */
  async searchVendorOrders(vendorId, searchParams = {}) {
    console.log("🔍 VendorOrderService.searchVendorOrders - Searching orders");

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

      // Verify shop ownership
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .eq("id", vendorId)
        .eq("user_id", user.id)
        .single();

      if (shopError || !shop) {
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      const {
        query,
        customer_email,
        order_number,
        product_name,
        status,
        date_from,
        date_to,
        min_amount,
        max_amount,
        page = 1,
        limit = 20,
      } = searchParams;

      let dbQuery = supabase
        .from("order_items")
        .select(
          `
          *,
          orders!inner (
            id,
            order_number,
            order_status,
            total_amount,
            created_at,
            profiles!user_id (
              display_name,
              email
            )
          ),
          listings (
            id,
            title,
            main_image_url
          )
        `,
          { count: "exact" }
        )
        .eq("vendor_id", vendorId);

      // Apply filters
      if (status) {
        dbQuery = dbQuery.eq("orders.order_status", status);
      }

      if (date_from) {
        dbQuery = dbQuery.gte("orders.created_at", date_from);
      }

      if (date_to) {
        dbQuery = dbQuery.lte("orders.created_at", date_to);
      }

      if (min_amount) {
        dbQuery = dbQuery.gte("total_price", min_amount);
      }

      if (max_amount) {
        dbQuery = dbQuery.lte("total_price", max_amount);
      }

      if (order_number) {
        dbQuery = dbQuery.ilike("orders.order_number", `%${order_number}%`);
      }

      if (customer_email) {
        dbQuery = dbQuery.ilike("orders.profiles.email", `%${customer_email}%`);
      }

      if (product_name) {
        dbQuery = dbQuery.ilike("product_title", `%${product_name}%`);
      }

      if (query) {
        // Generic search across multiple fields
        dbQuery = dbQuery.or(`
          product_title.ilike.%${query}%,
          orders.order_number.ilike.%${query}%,
          orders.profiles.display_name.ilike.%${query}%
        `);
      }

      // Apply pagination
      const offset = (page - 1) * limit;
      dbQuery = dbQuery
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      const { data: results, error, count } = await dbQuery;

      if (error) {
        console.error(
          "❌ VendorOrderService.searchVendorOrders - Database error:",
          error
        );
        return {
          success: false,
          error: error.message,
          error_code: "DATABASE_ERROR",
        };
      }

      return {
        success: true,
        data: results || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          total_pages: Math.ceil((count || 0) / limit),
        },
      };
    } catch (error) {
      console.error(
        "❌ VendorOrderService.searchVendorOrders - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update order item details (vendor-specific fields)
   * @param {string} orderItemId - Order item ID
   * @param {Object} updateData - Data to update
   * @returns {Object} Result with updated order item
   */
  async updateVendorOrderItem(orderItemId, updateData) {
    console.log(
      "🔄 VendorOrderService.updateVendorOrderItem - Updating vendor fields"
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

      // Get order item and verify ownership
      const { data: orderItem, error: itemError } = await supabase
        .from("order_items")
        .select(
          `
          *,
          shops!vendor_id (user_id),
          orders (order_status)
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

      // Verify vendor owns this order item
      if (orderItem.shops.user_id !== user.id) {
        return {
          success: false,
          error: "Access denied to this order item",
          error_code: "ACCESS_DENIED",
        };
      }

      // Define vendor-updatable fields
      const vendorFields = [
        "item_status",
        "digital_download_url",
        "download_expires_at",
        "vendor_notes",
      ];

      const filteredUpdateData = Object.keys(updateData)
        .filter((key) => vendorFields.includes(key))
        .reduce((obj, key) => {
          obj[key] = updateData[key];
          return obj;
        }, {});

      if (Object.keys(filteredUpdateData).length === 0) {
        return {
          success: false,
          error: "No valid vendor fields to update",
          error_code: "INVALID_UPDATE_DATA",
        };
      }

      filteredUpdateData.updated_at = new Date().toISOString();

      const { data: updatedItem, error: updateError } = await supabase
        .from("order_items")
        .update(filteredUpdateData)
        .eq("id", orderItemId)
        .select(
          `
          *,
          orders (
            id,
            order_number,
            order_status
          ),
          listings (
            id,
            title,
            main_image_url
          )
        `
        )
        .single();

      if (updateError) {
        console.error(
          "❌ VendorOrderService.updateVendorOrderItem - Update error:",
          updateError
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "✅ VendorOrderService.updateVendorOrderItem - Item updated successfully"
      );

      return {
        success: true,
        data: updatedItem,
        message: "Order item updated successfully",
      };
    } catch (error) {
      console.error(
        "❌ VendorOrderService.updateVendorOrderItem - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
};

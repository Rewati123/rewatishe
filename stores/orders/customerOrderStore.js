/**
 * Customer Order Store
 * Zustand store for customer-specific order management
 */

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { customerOrderService } from "@/lib/services/shared/orders/customer-order-service.js";
import {
  ORDER_STATUS,
  ANALYTICS_PERIOD,
  DEFAULT_VALUES,
} from "@/lib/utils/orders/constants.js";

export const useCustomerOrderStore = create(
  subscribeWithSelector((set, get) => ({
    // State
    customerOrders: [],
    currentOrder: null,
    orderHistory: [],
    orderSummary: null,
    analytics: null,
    searchResults: [],
    trackingData: null,
    reorderData: null,

    loading: {
      orders: false,
      currentOrder: false,
      creating: false,
      cancelling: false,
      cancellingItem: false,
      requesting_refund: false,
      tracking: false,
      reordering: false,
      summary: false,
      history: false,
      searching: false,
    },

    error: null,
    success_message: null,

    // Filters and pagination
    filters: {
      status: null,
      date_from: null,
      date_to: null,
      search_query: null,
    },

    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      total_pages: 0,
    },

    // UI State
    activeOrderId: null,
    expandedItems: new Set(),
    selectedItems: new Set(),

    // Actions
    setLoading: (key, value) =>
      set((state) => ({
        loading: { ...state.loading, [key]: value },
      })),

    setError: (error) => set({ error, success_message: null }),

    setSuccessMessage: (message) =>
      set({ success_message: message, error: null }),

    clearMessages: () => set({ error: null, success_message: null }),

    setFilters: (filters) =>
      set((state) => ({
        filters: { ...state.filters, ...filters },
      })),

    setPagination: (pagination) =>
      set((state) => ({
        pagination: { ...state.pagination, ...pagination },
      })),

    setActiveOrder: (orderId) => set({ activeOrderId: orderId }),

    toggleExpandedItem: (itemId) =>
      set((state) => {
        const newExpanded = new Set(state.expandedItems);
        if (newExpanded.has(itemId)) {
          newExpanded.delete(itemId);
        } else {
          newExpanded.add(itemId);
        }
        return { expandedItems: newExpanded };
      }),

    toggleSelectedItem: (itemId) =>
      set((state) => {
        const newSelected = new Set(state.selectedItems);
        if (newSelected.has(itemId)) {
          newSelected.delete(itemId);
        } else {
          newSelected.add(itemId);
        }
        return { selectedItems: newSelected };
      }),

    clearSelections: () => set({ selectedItems: new Set() }),

    /**
     * Fetch customer orders
     */
    fetchCustomerOrders: async (options = {}) => {
      set((state) => ({
        loading: { ...state.loading, orders: true },
        error: null,
      }));

      try {
        const { filters, pagination } = get();
        const queryOptions = {
          ...filters,
          ...pagination,
          ...options,
        };

        const result = await customerOrderService.getCustomerOrders(
          queryOptions
        );

        if (result.success) {
          set((state) => ({
            customerOrders: result.data,
            pagination: result.pagination,
            loading: { ...state.loading, orders: false },
          }));

          console.log(
            "✅ CustomerOrderStore.fetchCustomerOrders - Orders fetched successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, orders: false },
          }));
          console.error(
            "❌ CustomerOrderStore.fetchCustomerOrders - Failed:",
            result.error
          );
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, orders: false },
        }));
        console.error(
          "❌ CustomerOrderStore.fetchCustomerOrders - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch single order details
     */
    fetchOrder: async (orderId) => {
      set((state) => ({
        loading: { ...state.loading, currentOrder: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.getCustomerOrder(orderId);

        if (result.success) {
          set((state) => ({
            currentOrder: result.data,
            activeOrderId: orderId,
            loading: { ...state.loading, currentOrder: false },
          }));

          console.log(
            "✅ CustomerOrderStore.fetchOrder - Order fetched successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, currentOrder: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, currentOrder: false },
        }));
        return { success: false, error: error.message };
      }
    },

    /**
     * Create new order
     */
    createOrder: async (orderData) => {
      set((state) => ({
        loading: { ...state.loading, creating: true },
        error: null,
      }));

      // Debugging logs: show incoming payload and indicate store create flow started
      try {
        console.log(
          "🔔 CustomerOrderStore.createOrder - called with:",
          orderData
        );
      } catch (logErr) {
        console.warn(
          "CustomerOrderStore.createOrder - failed to stringify orderData",
          logErr
        );
      }

      try {
        const result = await customerOrderService.createOrder(orderData);

        // Log the service response for troubleshooting
        console.log(
          "🔔 CustomerOrderStore.createOrder - service response:",
          result
        );

        if (result && result.success) {
          set((state) => ({
            currentOrder: result.data,
            activeOrderId: result.data.order_id,
            loading: { ...state.loading, creating: false },
            success_message: result.message,
          }));

          // Refresh orders list
          get().fetchCustomerOrders();

          console.log(
            "✅ CustomerOrderStore.createOrder - Order created successfully"
          );
          return result;
        } else {
          // Log failure reason provided by service
          console.error(
            "❌ CustomerOrderStore.createOrder - service returned failure:",
            result?.error || result
          );

          set((state) => ({
            error: result?.error || "Unknown error",
            loading: { ...state.loading, creating: false },
          }));
          return result;
        }
      } catch (error) {
        // Log detailed error for debugging
        console.error(
          "❌ CustomerOrderStore.createOrder - Unexpected error:",
          error,
          {
            message: error?.message,
            stack: error?.stack,
          }
        );

        set((state) => ({
          error: error?.message || "Unexpected error",
          loading: { ...state.loading, creating: false },
        }));
        return { success: false, error: error?.message || "Unexpected error" };
      }
    },

    /**
     * Cancel order
     */
    cancelOrder: async (orderId, reason) => {
      set((state) => ({
        loading: { ...state.loading, cancelling: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.cancelOrder(orderId, reason);

        if (result.success) {
          const { customerOrders, currentOrder } = get();

          // Update orders list
          const updatedOrders = customerOrders.map((order) =>
            order.order_id === orderId
              ? {
                  ...order,
                  order_status: ORDER_STATUS.CANCELLED,
                  can_cancel: false,
                }
              : order
          );

          // Update current order if viewing details
          const updatedCurrentOrder =
            currentOrder?.order_id === orderId
              ? {
                  ...currentOrder,
                  order_status: ORDER_STATUS.CANCELLED,
                  can_cancel: false,
                }
              : currentOrder;

          set((state) => ({
            customerOrders: updatedOrders,
            currentOrder: updatedCurrentOrder,
            loading: { ...state.loading, cancelling: false },
            success_message: result.message,
          }));

          console.log(
            "✅ CustomerOrderStore.cancelOrder - Order cancelled successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, cancelling: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, cancelling: false },
        }));
        console.error(
          "❌ CustomerOrderStore.cancelOrder - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Cancel order item
     */
    cancelOrderItem: async (orderItemId, reason) => {
      set((state) => ({
        loading: { ...state.loading, cancellingItem: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.cancelOrderItem(
          orderItemId,
          reason
        );

        if (result.success) {
          const { currentOrder } = get();

          // Update current order items if viewing details
          if (currentOrder && currentOrder.order_items) {
            const updatedItems = currentOrder.order_items.map((item) =>
              item.order_item_id === orderItemId
                ? {
                    ...item,
                    item_status: ORDER_STATUS.CANCELLED,
                    can_cancel_item: false,
                  }
                : item
            );

            set((state) => ({
              currentOrder: { ...currentOrder, order_items: updatedItems },
              loading: { ...state.loading, cancellingItem: false },
              success_message: result.message,
            }));
          } else {
            set((state) => ({
              loading: { ...state.loading, cancellingItem: false },
              success_message: result.message,
            }));
          }

          // Refresh orders list
          get().fetchCustomerOrders();

          console.log(
            "✅ CustomerOrderStore.cancelOrderItem - Order item cancelled successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, cancellingItem: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, cancellingItem: false },
        }));
        console.error(
          "❌ CustomerOrderStore.cancelOrderItem - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Request refund
     */
    requestRefund: async (orderItemId, refundData) => {
      set((state) => ({
        loading: { ...state.loading, requesting_refund: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.requestRefund(
          orderItemId,
          refundData
        );

        if (result.success) {
          set((state) => ({
            loading: { ...state.loading, requesting_refund: false },
            success_message: result.message,
          }));

          // Refresh current order to show refund status
          const { activeOrderId } = get();
          if (activeOrderId) {
            get().fetchOrder(activeOrderId);
          }

          console.log(
            "✅ CustomerOrderStore.requestRefund - Refund requested successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, requesting_refund: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, requesting_refund: false },
        }));
        console.error(
          "❌ CustomerOrderStore.requestRefund - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Track order by order number
     */
    trackOrder: async (orderNumber) => {
      set((state) => ({
        loading: { ...state.loading, tracking: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.trackOrder(orderNumber);

        if (result.success) {
          set((state) => ({
            trackingData: result.data,
            currentOrder: result.data,
            loading: { ...state.loading, tracking: false },
          }));

          console.log(
            "✅ CustomerOrderStore.trackOrder - Order tracked successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, tracking: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, tracking: false },
        }));
        console.error(
          "❌ CustomerOrderStore.trackOrder - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Prepare reorder data
     */
    prepareReorder: async (orderId, itemIds = null) => {
      set((state) => ({
        loading: { ...state.loading, reordering: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.reorder(orderId, itemIds);

        if (result.success) {
          set((state) => ({
            reorderData: result.data,
            loading: { ...state.loading, reordering: false },
          }));

          console.log(
            "✅ CustomerOrderStore.prepareReorder - Reorder data prepared successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, reordering: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, reordering: false },
        }));
        console.error(
          "❌ CustomerOrderStore.prepareReorder - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch order history with analytics
     */
    fetchOrderHistory: async (options = {}) => {
      set((state) => ({
        loading: { ...state.loading, history: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.getCustomerOrderHistory(
          options
        );

        if (result.success) {
          set((state) => ({
            orderHistory: result.data.order_history,
            analytics: result.data.analytics,
            loading: { ...state.loading, history: false },
          }));

          console.log(
            "✅ CustomerOrderStore.fetchOrderHistory - History fetched successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, history: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, history: false },
        }));
        console.error(
          "❌ CustomerOrderStore.fetchOrderHistory - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch order summary
     */
    fetchOrderSummary: async () => {
      set((state) => ({
        loading: { ...state.loading, summary: true },
        error: null,
      }));

      try {
        const result = await customerOrderService.getCustomerOrderSummary();

        if (result.success) {
          set((state) => ({
            orderSummary: result.data,
            loading: { ...state.loading, summary: false },
          }));

          console.log(
            "✅ CustomerOrderStore.fetchOrderSummary - Summary fetched successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, summary: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, summary: false },
        }));
        console.error(
          "❌ CustomerOrderStore.fetchOrderSummary - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Clear tracking data
     */
    clearTrackingData: () => {
      set({ trackingData: null });
    },

    /**
     * Clear reorder data
     */
    clearReorderData: () => {
      set({ reorderData: null });
    },

    /**
     * Clear current order
     */
    clearCurrentOrder: () => {
      set({
        currentOrder: null,
        activeOrderId: null,
        expandedItems: new Set(),
        selectedItems: new Set(),
      });
    },

    /**
     * Clear all customer data
     */
    clearCustomerData: () => {
      set({
        customerOrders: [],
        currentOrder: null,
        orderHistory: [],
        orderSummary: null,
        analytics: null,
        searchResults: [],
        trackingData: null,
        reorderData: null,
        error: null,
        success_message: null,
        activeOrderId: null,
        expandedItems: new Set(),
        selectedItems: new Set(),
      });
    },

    /**
     * Computed getters
     */
    getOrdersByStatus: (status) => {
      const { customerOrders } = get();
      return customerOrders.filter((order) => order.order_status === status);
    },

    getPendingOrders: () => {
      const { customerOrders } = get();
      return customerOrders.filter((order) =>
        ["pending", "awaiting_payment", "confirmed", "processing"].includes(
          order.order_status
        )
      );
    },

    getActiveOrders: () => {
      const { customerOrders } = get();
      return customerOrders.filter(
        (order) =>
          !["delivered", "completed", "cancelled", "refunded"].includes(
            order.order_status
          )
      );
    },

    getCompletedOrders: () => {
      const { customerOrders } = get();
      return customerOrders.filter((order) =>
        ["delivered", "completed"].includes(order.order_status)
      );
    },

    getCancellableOrders: () => {
      const { customerOrders } = get();
      return customerOrders.filter((order) => order.can_cancel);
    },

    getTrackableOrders: () => {
      const { customerOrders } = get();
      return customerOrders.filter((order) =>
        [
          "confirmed",
          "processing",
          "shipped",
          "in_transit",
          "out_for_delivery",
        ].includes(order.order_status)
      );
    },

    getOrderStats: () => {
      const { customerOrders } = get();
      const stats = {
        total: customerOrders.length,
        pending: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
      };

      customerOrders.forEach((order) => {
        const status = order.order_status;
        if (status && stats.hasOwnProperty(status)) {
          stats[status]++;
        }
      });

      return stats;
    },

    getTotalSpent: () => {
      const { customerOrders } = get();
      return customerOrders
        .filter(
          (order) => !["cancelled", "refunded"].includes(order.order_status)
        )
        .reduce(
          (total, order) => total + parseFloat(order.total_amount || 0),
          0
        );
    },

    getRecentActivity: (limit = 5) => {
      const { customerOrders } = get();
      return customerOrders
        .sort(
          (a, b) => new Date(b.order_created_at) - new Date(a.order_created_at)
        )
        .slice(0, limit);
    },

    // Search and filter helpers
    searchOrders: (query) => {
      const { customerOrders } = get();
      if (!query) return customerOrders;

      return customerOrders.filter(
        (order) =>
          order.order_number.toLowerCase().includes(query.toLowerCase()) ||
          order.customer_notes?.toLowerCase().includes(query.toLowerCase()) ||
          order.special_instructions
            ?.toLowerCase()
            .includes(query.toLowerCase())
      );
    },

    filterOrdersByDateRange: (startDate, endDate) => {
      const { customerOrders } = get();
      return customerOrders.filter((order) => {
        const orderDate = new Date(order.order_created_at);
        return (
          orderDate >= new Date(startDate) && orderDate <= new Date(endDate)
        );
      });
    },

    // Quick actions
    hasActiveOrders: () => {
      const { getActiveOrders } = get();
      return getActiveOrders().length > 0;
    },

    hasPendingPayments: () => {
      const { customerOrders } = get();
      return customerOrders.some((order) =>
        ["pending", "awaiting_payment", "payment_failed"].includes(
          order.order_status
        )
      );
    },

    canReorderAny: () => {
      const { getCompletedOrders } = get();
      return getCompletedOrders().length > 0;
    },

    needsAttention: () => {
      const { customerOrders } = get();
      return customerOrders.filter((order) =>
        ["payment_failed", "disputed", "on_hold"].includes(order.order_status)
      );
    },
  }))
);

export default useCustomerOrderStore;

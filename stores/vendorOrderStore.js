/**
 * Vendor Order Store
 * Zustand store for vendor-specific order management
 */

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { vendorOrderService } from "@/lib/services/shared/orders/vendor-order-service.js";

export const useVendorOrderStore = create(
  subscribeWithSelector((set, get) => ({
    // State
    vendorOrders: [],
    currentVendorOrderItem: null,
    vendorOrderSummary: null,
    vendorAnalytics: null,
    searchResults: [],
    loading: {
      vendorOrders: false,
      currentOrderItem: false,
      updatingStatus: false,
      bulkUpdating: false,
      analytics: false,
      summary: false,
      searching: false,
      updating: false,
    },
    error: null,

    // Filters and pagination
    vendorFilters: {
      status: null,
      date_from: null,
      date_to: null,
      customer_email: null,
      order_number: null,
      product_name: null,
      tracking_number: null,
    },
    vendorPagination: {
      page: 1,
      limit: 20,
      total: 0,
      total_pages: 0,
    },
    searchPagination: {
      page: 1,
      limit: 20,
      total: 0,
      total_pages: 0,
    },

    // Actions
    setLoading: (key, value) =>
      set((state) => ({
        loading: { ...state.loading, [key]: value },
      })),

    setError: (error) => set({ error }),

    clearError: () => set({ error: null }),

    setVendorFilters: (filters) =>
      set((state) => ({
        vendorFilters: { ...state.vendorFilters, ...filters },
      })),

    setVendorPagination: (pagination) =>
      set((state) => ({
        vendorPagination: { ...state.vendorPagination, ...pagination },
      })),

    setSearchPagination: (pagination) =>
      set((state) => ({
        searchPagination: { ...state.searchPagination, ...pagination },
      })),

    /**
     * Fetch vendor orders
     */
    fetchVendorOrders: async (vendorId, options = {}) => {
      set((state) => ({
        loading: { ...state.loading, vendorOrders: true },
        error: null,
      }));

      try {
        const { vendorFilters, vendorPagination } = get();
        const queryOptions = {
          ...vendorFilters,
          ...vendorPagination,
          ...options,
        };

        const result = await vendorOrderService.getVendorOrders(
          vendorId,
          queryOptions
        );

        if (result.success) {
          set((state) => ({
            vendorOrders: result.data,
            vendorPagination: result.pagination,
            loading: { ...state.loading, vendorOrders: false },
          }));
          console.log(
            "✅ VendorOrderStore.fetchVendorOrders - Orders fetched successfully"
          );
          console.log('VendorOrderStore Vendor Orders:', result.data)
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, vendorOrders: false },
          }));
          console.error(
            "❌ VendorOrderStore.fetchVendorOrders - Failed:",
            result.error
          );
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, vendorOrders: false },
        }));
        console.error(
          "❌ VendorOrderStore.fetchVendorOrders - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch vendor order item details
     */
    fetchVendorOrderItem: async (orderItemId) => {
      set((state) => ({
        loading: { ...state.loading, currentOrderItem: true },
        error: null,
      }));

      try {
        const result = await vendorOrderService.getVendorOrderItem(orderItemId);

        if (result.success) {
          set((state) => ({
            currentVendorOrderItem: result.data,
            loading: { ...state.loading, currentOrderItem: false },
          }));
          console.log(
            "✅ VendorOrderStore.fetchVendorOrderItem - Order item fetched successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, currentOrderItem: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, currentOrderItem: false },
        }));
        return { success: false, error: error.message };
      }
    },

    /**
     * Update order item status
     */
    updateOrderItemStatus: async (orderItemId, newStatus, note) => {
      set((state) => ({
        loading: { ...state.loading, updatingStatus: true },
        error: null,
      }));

      try {
        const result = await vendorOrderService.updateOrderItemStatus(
          orderItemId,
          newStatus,
          note
        );

        if (result.success) {
          const { vendorOrders, currentVendorOrderItem } = get();

          // Update in orders list
          const updatedOrders = vendorOrders.map((order) =>
            order.id === orderItemId ? { ...order, ...result.data } : order
          );

          // Update current order item if viewing details
          const updatedCurrentItem =
            currentVendorOrderItem?.id === orderItemId
              ? { ...currentVendorOrderItem, ...result.data }
              : currentVendorOrderItem;

          set((state) => ({
            vendorOrders: updatedOrders,
            currentVendorOrderItem: updatedCurrentItem,
            loading: { ...state.loading, updatingStatus: false },
          }));

          console.log(
            "✅ VendorOrderStore.updateOrderItemStatus - Status updated successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, updatingStatus: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, updatingStatus: false },
        }));
        console.error(
          "❌ VendorOrderStore.updateOrderItemStatus - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Bulk update order items status
     */
    bulkUpdateOrderItemStatus: async (orderItemIds, newStatus, note) => {
      set((state) => ({
        loading: { ...state.loading, bulkUpdating: true },
        error: null,
      }));

      try {
        const result = await vendorOrderService.bulkUpdateOrderItemStatus(
          orderItemIds,
          newStatus,
          note
        );

        if (result.success) {
          const { vendorOrders } = get();

          // Update multiple items in orders list
          const updatedOrders = vendorOrders.map((order) => {
            if (orderItemIds.includes(order.id)) {
              return {
                ...order,
                item_status: newStatus,
                updated_at: new Date().toISOString(),
              };
            }
            return order;
          });

          set((state) => ({
            vendorOrders: updatedOrders,
            loading: { ...state.loading, bulkUpdating: false },
          }));

          console.log(
            "✅ VendorOrderStore.bulkUpdateOrderItemStatus - Bulk update completed"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, bulkUpdating: false },
          }));
          console.error(
            "❌ VendorOrderStore.bulkUpdateOrderItemStatus - Failed:",
            result.error
          );
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, bulkUpdating: false },
        }));
        console.error(
          "❌ VendorOrderStore.bulkUpdateOrderItemStatus - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Update vendor order item details
     */
    updateVendorOrderItem: async (orderItemId, updateData) => {
      set((state) => ({
        loading: { ...state.loading, updating: true },
        error: null,
      }));

      try {
        const result = await vendorOrderService.updateVendorOrderItem(
          orderItemId,
          updateData
        );

        if (result.success) {
          const { vendorOrders, currentVendorOrderItem } = get();

          // Update in orders list
          const updatedOrders = vendorOrders.map((order) =>
            order.id === orderItemId ? { ...order, ...result.data } : order
          );

          // Update current order item if viewing details
          const updatedCurrentItem =
            currentVendorOrderItem?.id === orderItemId
              ? { ...currentVendorOrderItem, ...result.data }
              : currentVendorOrderItem;

          set((state) => ({
            vendorOrders: updatedOrders,
            currentVendorOrderItem: updatedCurrentItem,
            loading: { ...state.loading, updating: false },
          }));

          console.log(
            "✅ VendorOrderStore.updateVendorOrderItem - Item updated successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, updating: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, updating: false },
        }));
        console.error(
          "❌ VendorOrderStore.updateVendorOrderItem - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch vendor analytics
     */
    fetchVendorAnalytics: async (vendorId, filters = {}) => {
      set((state) => ({
        loading: { ...state.loading, analytics: true },
        error: null,
      }));

      try {
        const result = await vendorOrderService.getVendorOrderAnalytics(
          vendorId,
          filters
        );

        if (result.success) {
          set((state) => ({
            vendorAnalytics: result.data,
            loading: { ...state.loading, analytics: false },
          }));
          console.log(
            "✅ VendorOrderStore.fetchVendorAnalytics - Analytics fetched successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, analytics: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, analytics: false },
        }));
        console.error(
          "❌ VendorOrderStore.fetchVendorAnalytics - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch vendor order summary
     */
    fetchVendorOrderSummary: async (vendorId, options = {}) => {
      set((state) => ({
        loading: { ...state.loading, summary: true },
        error: null,
      }));

      try {
        const result = await vendorOrderService.getVendorOrderSummary(
          vendorId,
          options
        );

        if (result.success) {
          set((state) => ({
            vendorOrderSummary: result.data,
            loading: { ...state.loading, summary: false },
          }));
          console.log(
            "✅ VendorOrderStore.fetchVendorOrderSummary - Summary fetched successfully"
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
          "❌ VendorOrderStore.fetchVendorOrderSummary - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Search vendor orders
     */
    searchVendorOrders: async (vendorId, searchParams = {}) => {
      set((state) => ({
        loading: { ...state.loading, searching: true },
        error: null,
      }));

      try {
        const { searchPagination } = get();
        const queryOptions = {
          ...searchPagination,
          ...searchParams,
        };

        const result = await vendorOrderService.searchVendorOrders(
          vendorId,
          queryOptions
        );

        if (result.success) {
          set((state) => ({
            searchResults: result.data,
            searchPagination: result.pagination,
            loading: { ...state.loading, searching: false },
          }));
          console.log(
            "✅ VendorOrderStore.searchVendorOrders - Search completed successfully"
          );
          return result;
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, searching: false },
          }));
          return result;
        }
      } catch (error) {
        set((state) => ({
          error: error.message,
          loading: { ...state.loading, searching: false },
        }));
        console.error(
          "❌ VendorOrderStore.searchVendorOrders - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Clear search results
     */
    clearSearchResults: () => {
      set({
        searchResults: [],
        searchPagination: {
          page: 1,
          limit: 20,
          total: 0,
          total_pages: 0,
        },
      });
    },

    /**
     * Clear vendor data
     */
    clearVendorData: () => {
      set({
        vendorOrders: [],
        currentVendorOrderItem: null,
        vendorOrderSummary: null,
        vendorAnalytics: null,
        searchResults: [],
        error: null,
      });
    },

    /**
     * Get computed values
     */
    getOrdersByStatus: (status) => {
      const { vendorOrders } = get();
      return vendorOrders.filter(
        (order) => order.orders?.order_status === status
      );
    },

    getPendingOrders: () => {
      const { vendorOrders } = get();
      return vendorOrders.filter((order) =>
        ["pending", "confirmed", "processing"].includes(
          order.orders?.order_status
        )
      );
    },

    getRecentOrders: (limit = 10) => {
      const { vendorOrders } = get();
      return vendorOrders
        .sort(
          (a, b) =>
            new Date(b.orders?.created_at) - new Date(a.orders?.created_at)
        )
        .slice(0, limit);
    },

    getTotalRevenue: () => {
      const { vendorOrders } = get();
      return vendorOrders.reduce(
        (total, order) => total + parseFloat(order.total_price || 0),
        0
      );
    },

    getOrderStats: () => {
      const { vendorOrders } = get();
      const stats = {
        total: vendorOrders.length,
        pending: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
      };

      vendorOrders.forEach((order) => {
        const status = order.orders?.order_status;
        if (status && stats.hasOwnProperty(status)) {
          stats[status]++;
        }
      });

      return stats;
    },
  }))
);

export default useVendorOrderStore;

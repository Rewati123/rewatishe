/**
 * Sales Analytics Store
 * Zustand store for vendor sales analytics management
 */

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { salesAnalyticsService } from "@/lib/services/shared/sales-analytics-service.js";
import { salesExportService } from "@/lib/services/client/sales-export-service.js";
import {
  SALES_DATE_RANGES,
  SALES_STATUS,
  PAYMENT_MODES,
  DELIVERY_STATUS,
  EXPORT_FORMATS,
} from "@/lib/utils/sales-analytics-utils.js";

export const useSalesAnalyticsStore = create(
  subscribeWithSelector((set, get) => ({
    // State
    salesAnalytics: [],
    detailedSalesRecords: [],
    topProducts: [],
    regionalSales: [],
    salesSummary: null,

    // Loading states
    loading: {
      analytics: false,
      detailedRecords: false,
      topProducts: false,
      regionalSales: false,
      summary: false,
      exporting: false,
    },

    // Error state
    error: null,

    // Filters and pagination
    filters: {
      dateRange: SALES_DATE_RANGES.LAST_30_DAYS,
      startDate: null,
      endDate: null,
      saleStatus: null,
      paymentMode: null,
      deliveryStatus: null,
      region: null,
      category: null,
      isReturned: null,
      isRefunded: null,
      searchTerm: "",
    },

    pagination: {
      page: 1,
      limit: 20,
      totalRecords: 0,
      hasMore: false,
    },

    sorting: {
      sortBy: "delivered_at", // Use actual column name from sales_analytics table
      sortOrder: "desc",
    },

    // Export state
    exportHistory: [],

    // Actions

    /**
     * Set error state
     */
    setError: (error) => {
      set({ error });
    },

    /**
     * Clear error state
     */
    clearError: () => {
      set({ error: null });
    },

    /**
     * Update filters
     */
    setFilters: (newFilters) => {
      set((state) => ({
        filters: { ...state.filters, ...newFilters },
        pagination: { ...state.pagination, page: 1 }, // Reset to first page
      }));
    },

    /**
     * Reset filters to default
     */
    resetFilters: () => {
      set({
        filters: {
          dateRange: SALES_DATE_RANGES.LAST_30_DAYS,
          startDate: null,
          endDate: null,
          saleStatus: null,
          paymentMode: null,
          deliveryStatus: null,
          region: null,
          category: null,
          isReturned: null,
          isRefunded: null,
          searchTerm: "",
        },
        pagination: {
          page: 1,
          limit: 20,
          totalRecords: 0,
          hasMore: false,
        },
      });
    },

    /**
     * Set pagination
     */
    setPagination: (paginationUpdate) => {
      set((state) => ({
        pagination: { ...state.pagination, ...paginationUpdate },
      }));
    },

    /**
     * Set sorting
     */
    setSorting: (sortBy, sortOrder = "desc") => {
      set({
        sorting: { sortBy, sortOrder },
        pagination: { ...get().pagination, page: 1 }, // Reset to first page
      });
    },

    /**
     * Fetch vendor sales analytics
     */
    fetchSalesAnalytics: async (shopId, customFilters = {}) => {
      const { filters, pagination, sorting } = get();

      set((state) => ({
        loading: { ...state.loading, analytics: true },
        error: null,
      }));

      try {
        const queryFilters = {
          ...filters,
          ...customFilters,
          page: pagination.page,
          limit: pagination.limit,
          sortBy: sorting.sortBy,
          sortOrder: sorting.sortOrder,
        };

        console.log(
          "📊 SalesAnalyticsStore.fetchSalesAnalytics - Fetching for shop:",
          shopId
        );

        const result = await salesAnalyticsService.getVendorSalesAnalytics(
          shopId,
          queryFilters
        );

        if (result.success) {
          set((state) => ({
            salesAnalytics: result.data,
            pagination: {
              ...state.pagination,
              totalRecords: result.metadata.totalRecords || 0,
              hasMore: result.metadata.hasMore || false,
            },
            loading: { ...state.loading, analytics: false },
          }));

          console.log(
            "✅ SalesAnalyticsStore.fetchSalesAnalytics - Success, records:",
            result.data.length
          );
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, analytics: false },
          }));

          console.error(
            "❌ SalesAnalyticsStore.fetchSalesAnalytics - Failed:",
            result.error
          );
        }

        return result;
      } catch (error) {
        console.error(
          "❌ SalesAnalyticsStore.fetchSalesAnalytics - Unexpected error:",
          error
        );

        set((state) => ({
          error: error.message || "Failed to fetch sales analytics",
          loading: { ...state.loading, analytics: false },
        }));

        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch detailed sales records
     */
    fetchDetailedSalesRecords: async (shopId, customFilters = {}) => {
      const { filters, pagination, sorting } = get();

      set((state) => ({
        loading: { ...state.loading, detailedRecords: true },
        error: null,
      }));

      try {
        const queryFilters = {
          ...filters,
          ...customFilters,
          page: pagination.page,
          limit: pagination.limit,
          sortBy: sorting.sortBy,
          sortOrder: sorting.sortOrder,
        };

        console.log(
          "📋 SalesAnalyticsStore.fetchDetailedSalesRecords - Fetching for shop:",
          shopId
        );

        const result = await salesAnalyticsService.getDetailedSalesRecords(
          shopId,
          queryFilters
        );

        if (result.success) {
          set((state) => ({
            detailedSalesRecords: result.data,
            pagination: {
              ...state.pagination,
              totalRecords: result.metadata.totalRecords || 0,
              hasMore: result.metadata.hasMore || false,
            },
            loading: { ...state.loading, detailedRecords: false },
          }));

          console.log(
            "✅ SalesAnalyticsStore.fetchDetailedSalesRecords - Success, records:",
            result.data.length
          );
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, detailedRecords: false },
          }));

          console.error(
            "❌ SalesAnalyticsStore.fetchDetailedSalesRecords - Failed:",
            result.error
          );
        }

        return result;
      } catch (error) {
        console.error(
          "❌ SalesAnalyticsStore.fetchDetailedSalesRecords - Unexpected error:",
          error
        );

        set((state) => ({
          error: error.message || "Failed to fetch detailed sales records",
          loading: { ...state.loading, detailedRecords: false },
        }));

        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch top products
     */
    fetchTopProducts: async (shopId, options = {}) => {
      set((state) => ({
        loading: { ...state.loading, topProducts: true },
        error: null,
      }));

      try {
        console.log(
          "🏆 SalesAnalyticsStore.fetchTopProducts - Fetching for shop:",
          shopId
        );

        const result = await salesAnalyticsService.getVendorTopProducts(
          shopId,
          options
        );

        if (result.success) {
          set((state) => ({
            topProducts: result.data,
            loading: { ...state.loading, topProducts: false },
          }));

          console.log(
            "✅ SalesAnalyticsStore.fetchTopProducts - Success, products:",
            result.data.length
          );
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, topProducts: false },
          }));

          console.error(
            "❌ SalesAnalyticsStore.fetchTopProducts - Failed:",
            result.error
          );
        }

        return result;
      } catch (error) {
        console.error(
          "❌ SalesAnalyticsStore.fetchTopProducts - Unexpected error:",
          error
        );

        set((state) => ({
          error: error.message || "Failed to fetch top products",
          loading: { ...state.loading, topProducts: false },
        }));

        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch regional sales
     */
    fetchRegionalSales: async (shopId, options = {}) => {
      set((state) => ({
        loading: { ...state.loading, regionalSales: true },
        error: null,
      }));

      try {
        console.log(
          "🗺️ SalesAnalyticsStore.fetchRegionalSales - Fetching for shop:",
          shopId
        );

        const result = await salesAnalyticsService.getVendorRegionalSales(
          shopId,
          options
        );

        if (result.success) {
          set((state) => ({
            regionalSales: result.data,
            loading: { ...state.loading, regionalSales: false },
          }));

          console.log(
            "✅ SalesAnalyticsStore.fetchRegionalSales - Success, regions:",
            result.data.length
          );
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, regionalSales: false },
          }));

          console.error(
            "❌ SalesAnalyticsStore.fetchRegionalSales - Failed:",
            result.error
          );
        }

        return result;
      } catch (error) {
        console.error(
          "❌ SalesAnalyticsStore.fetchRegionalSales - Unexpected error:",
          error
        );

        set((state) => ({
          error: error.message || "Failed to fetch regional sales",
          loading: { ...state.loading, regionalSales: false },
        }));

        return { success: false, error: error.message };
      }
    },

    /**
     * Fetch sales summary
     */
    fetchSalesSummary: async (shopId, customFilters = {}) => {
      const { filters } = get();

      set((state) => ({
        loading: { ...state.loading, summary: true },
        error: null,
      }));

      try {
        const queryFilters = { ...filters, ...customFilters };

        console.log(
          "📈 SalesAnalyticsStore.fetchSalesSummary - Fetching for shop:",
          shopId
        );

        const result = await salesAnalyticsService.getVendorSalesSummary(
          shopId,
          queryFilters
        );

        if (result.success) {
          set((state) => ({
            salesSummary: result.data,
            loading: { ...state.loading, summary: false },
          }));

          console.log("✅ SalesAnalyticsStore.fetchSalesSummary - Success");
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, summary: false },
          }));

          console.error(
            "❌ SalesAnalyticsStore.fetchSalesSummary - Failed:",
            result.error
          );
        }

        return result;
      } catch (error) {
        console.error(
          "❌ SalesAnalyticsStore.fetchSalesSummary - Unexpected error:",
          error
        );

        set((state) => ({
          error: error.message || "Failed to fetch sales summary",
          loading: { ...state.loading, summary: false },
        }));

        return { success: false, error: error.message };
      }
    },

    /**
     * Export sales data
     */
    exportSalesData: async (
      shopId,
      format = EXPORT_FORMATS.CSV,
      customFilters = {}
    ) => {
      const { filters } = get();

      set((state) => ({
        loading: { ...state.loading, exporting: true },
        error: null,
      }));

      try {
        const exportFilters = { ...filters, ...customFilters };

        console.log(
          "📤 SalesAnalyticsStore.exportSalesData - Exporting format:",
          format,
          "for shop:",
          shopId
        );

        let result;

        switch (format) {
          case EXPORT_FORMATS.CSV:
            result = await salesExportService.exportToCsv(
              shopId,
              exportFilters
            );
            break;
          case EXPORT_FORMATS.EXCEL:
            result = await salesExportService.exportToExcel(
              shopId,
              exportFilters
            );
            break;
          case EXPORT_FORMATS.PDF:
            result = await salesExportService.exportToPdf(
              shopId,
              exportFilters
            );
            break;
          default:
            throw new Error(`Unsupported export format: ${format}`);
        }

        if (result.success) {
          // Add to export history
          const exportRecord = {
            id: Date.now().toString(),
            shopId,
            format,
            filename: result.data.filename,
            filters: exportFilters,
            timestamp: new Date().toISOString(),
            status: "completed",
          };

          set((state) => ({
            exportHistory: [exportRecord, ...state.exportHistory.slice(0, 9)], // Keep last 10 exports
            loading: { ...state.loading, exporting: false },
          }));

          console.log(
            "✅ SalesAnalyticsStore.exportSalesData - Export completed:",
            result.data.filename
          );
        } else {
          set((state) => ({
            error: result.error,
            loading: { ...state.loading, exporting: false },
          }));

          console.error(
            "❌ SalesAnalyticsStore.exportSalesData - Failed:",
            result.error
          );
        }

        return result;
      } catch (error) {
        console.error(
          "❌ SalesAnalyticsStore.exportSalesData - Unexpected error:",
          error
        );

        set((state) => ({
          error: error.message || "Failed to export sales data",
          loading: { ...state.loading, exporting: false },
        }));

        return { success: false, error: error.message };
      }
    },

    /**
     * Load next page of data
     */
    loadNextPage: async (shopId) => {
      const { pagination, loading } = get();

      if (loading.analytics || !pagination.hasMore) {
        return;
      }

      const nextPage = pagination.page + 1;
      set((state) => ({
        pagination: { ...state.pagination, page: nextPage },
      }));

      return get().fetchSalesAnalytics(shopId);
    },

    /**
     * Refresh all data
     */
    refreshAllData: async (shopId) => {
      console.log(
        "🔄 SalesAnalyticsStore.refreshAllData - Refreshing all data for shop:",
        shopId
      );

      // Reset pagination
      set((state) => ({
        pagination: { ...state.pagination, page: 1 },
      }));

      // Fetch all data in parallel
      const promises = [
        get().fetchSalesAnalytics(shopId),
        get().fetchSalesSummary(shopId),
        get().fetchTopProducts(shopId),
        get().fetchRegionalSales(shopId),
      ];

      try {
        const results = await Promise.all(promises);
        const hasErrors = results.some((result) => !result.success);

        if (hasErrors) {
          const errors = results
            .filter((result) => !result.success)
            .map((result) => result.error);
          console.warn(
            "⚠️ SalesAnalyticsStore.refreshAllData - Some requests failed:",
            errors
          );
        } else {
          console.log(
            "✅ SalesAnalyticsStore.refreshAllData - All data refreshed successfully"
          );
        }

        return { success: !hasErrors, errors: hasErrors ? errors : null };
      } catch (error) {
        console.error(
          "❌ SalesAnalyticsStore.refreshAllData - Unexpected error:",
          error
        );
        return { success: false, error: error.message };
      }
    },

    /**
     * Clear all data
     */
    clearAllData: () => {
      set({
        salesAnalytics: [],
        detailedSalesRecords: [],
        topProducts: [],
        regionalSales: [],
        salesSummary: null,
        error: null,
        pagination: {
          page: 1,
          limit: 20,
          totalRecords: 0,
          hasMore: false,
        },
      });
    },

    /**
     * Get available filter options
     */
    getFilterOptions: () => ({
      dateRanges: Object.values(SALES_DATE_RANGES),
      saleStatuses: Object.values(SALES_STATUS),
      paymentModes: Object.values(PAYMENT_MODES),
      deliveryStatuses: Object.values(DELIVERY_STATUS),
      exportFormats: Object.values(EXPORT_FORMATS),
    }),

    /**
     * Get export history
     */
    getExportHistory: () => get().exportHistory,

    /**
     * Clear export history
     */
    clearExportHistory: () => {
      set({ exportHistory: [] });
    },
  }))
);

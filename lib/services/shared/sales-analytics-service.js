/**
 * Sales Analytics Service
 * Handles vendor sales analytics operations based on the sales_analytics table
 */

import { supabase } from "@/lib/supabase.js";
import {
  validateSalesFilters,
  buildSalesQuery,
  prepareExportData,
} from "@/lib/utils/sales-analytics-utils.js";

export const salesAnalyticsService = {
  /**
   * Get vendor sales analytics data
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @returns {Object} Result with sales analytics data
   */
  async getVendorSalesAnalytics(shopId, filters = {}) {
    console.log(
      "📊 SalesAnalyticsService.getVendorSalesAnalytics - Fetching analytics for shop:",
      shopId
    );

    try {
      // Validate filters
      const validation = validateSalesFilters(filters);
      if (!validation.isValid) {
        return {
          success: false,
          error: `Invalid filters: ${validation.errors.join(", ")}`,
          data: null,
          metadata: { timestamp: new Date().toISOString() },
        };
      }

      // Build query parameters
      const queryParams = buildSalesQuery(filters);
      console.log("Built query params:", queryParams);

      // Build the query for vendor sales analytics view
      let query = supabase
        .from("vendor_sales_analytics")
        .select(
          `
          shop_id,
          shop_name,
          sale_date,
          sale_week,
          sale_month,
          sale_year,
          total_orders,
          total_units_sold,
          total_revenue,
          total_item_revenue,
          total_shipping_revenue,
          total_tax_collected,
          total_discounts_given,
          average_order_value,
          total_returns,
          total_refunds,
          total_refund_amount,
          return_rate_percentage,
          refund_rate_percentage,
          top_selling_category,
          top_selling_listing_id,
          unique_customers,
          top_selling_region,
          regions_served,
          cod_orders,
          online_payment_orders,
          cod_percentage,
          express_deliveries,
          standard_deliveries
        `
        )
        .eq("shop_id", shopId);

      console.log("Supabase query before filters:", query);

      // Apply date filters only if they are provided and valid
      if (
        queryParams.start_date &&
        queryParams.start_date !== "null" &&
        queryParams.start_date !== "" &&
        queryParams.start_date !== undefined
      ) {
        const startDate = queryParams.start_date.split("T")[0];
        query = query.gte("sale_date", startDate);
        console.log("Applied start_date filter:", startDate);
      }

      if (
        queryParams.end_date &&
        queryParams.end_date !== "null" &&
        queryParams.end_date !== "" &&
        queryParams.end_date !== undefined
      ) {
        const endDate = queryParams.end_date.split("T")[0];
        query = query.lte("sale_date", endDate);
        console.log("Applied end_date filter:", endDate);
      }

      // Apply sorting (use sale_date for the view)
      query = query.order("sale_date", {
        ascending: queryParams.sort_order === "asc",
      });

      // Apply pagination
      const from = (queryParams.page - 1) * queryParams.limit;
      const to = from + queryParams.limit - 1;
      query = query.range(from, to);

      console.log("Final query before execution:", query);

      const { data, error, count } = await query;

      if (error) {
        console.error(
          "❌ SalesAnalyticsService.getVendorSalesAnalytics - Database error:",
          error
        );
        return {
          success: false,
          error: "Database query failed",
          data: null,
          metadata: {
            timestamp: new Date().toISOString(),
            query: queryParams,
            error: error.message,
          },
        };
      }

      console.log(
        "✅ SalesAnalyticsService.getVendorSalesAnalytics - Success, records:",
        data?.length || 0
      );

      return {
        success: true,
        data: data || [],
        error: null,
        metadata: {
          timestamp: new Date().toISOString(),
          totalRecords: count,
          page: queryParams.page,
          limit: queryParams.limit,
          hasMore: data && data.length === queryParams.limit,
          appliedFilters: {
            start_date: queryParams.start_date,
            end_date: queryParams.end_date,
            shop_id: shopId,
          },
        },
      };
    } catch (error) {
      console.error(
        "❌ SalesAnalyticsService.getVendorSalesAnalytics - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message || "Failed to fetch sales analytics",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Get detailed sales records for export
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @returns {Object} Result with detailed sales records
   */
  async getDetailedSalesRecords(shopId, filters = {}) {
    console.log(
      "📋 SalesAnalyticsService.getDetailedSalesRecords - Fetching detailed records for shop:",
      shopId
    );

    try {
      // Validate filters
      const validation = validateSalesFilters(filters);
      if (!validation.isValid) {
        return {
          success: false,
          error: `Invalid filters: ${validation.errors.join(", ")}`,
          data: null,
          metadata: { timestamp: new Date().toISOString() },
        };
      }

      // Build query parameters
      const queryParams = buildSalesQuery(filters);
      console.log("Built query params for detailed records:", queryParams);

      // Build the query for detailed records
      let query = supabase
        .from("sales_analytics")
        .select(
          `
          id,
          order_number,
          product_title,
          product_sku,
          product_category,
          variation_details,
          quantity,
          unit_price,
          order_subtotal_amount,
          order_shipping_amount,
          order_tax_amount,
          order_discount_amount,
          order_total_amount,
          total_item_price,
          item_discount_amount,
          total_revenue,
          payment_mode,
          payment_status,
          currency,
          delivery_status,
          delivery_region,
          delivery_country,
          delivery_mode,
          is_returned,
          return_reason,
          returned_at,
          is_refunded,
          refund_amount,
          refund_status,
          refunded_at,
          sale_status,
          ordered_at,
          delivered_at,
          customer_id
        `
        )
        .eq("shop_id", shopId);

      // Apply date filters only if they are provided and valid
      if (
        queryParams.start_date &&
        queryParams.start_date !== "null" &&
        queryParams.start_date !== "" &&
        queryParams.start_date !== undefined
      ) {
        const dateColumn =
          queryParams.date_type === "ordered_at"
            ? "ordered_at"
            : "delivered_at";
        query = query.gte(dateColumn, queryParams.start_date);
        console.log(
          "Applied start_date filter on",
          dateColumn,
          ":",
          queryParams.start_date
        );
      }

      if (
        queryParams.end_date &&
        queryParams.end_date !== "null" &&
        queryParams.end_date !== "" &&
        queryParams.end_date !== undefined
      ) {
        const dateColumn =
          queryParams.date_type === "ordered_at"
            ? "ordered_at"
            : "delivered_at";
        query = query.lte(dateColumn, queryParams.end_date);
        console.log(
          "Applied end_date filter on",
          dateColumn,
          ":",
          queryParams.end_date
        );
      }

      // Apply other filters
      if (
        queryParams.sale_status &&
        queryParams.sale_status !== "null" &&
        queryParams.sale_status !== ""
      ) {
        query = query.eq("sale_status", queryParams.sale_status);
      }
      if (
        queryParams.payment_mode &&
        queryParams.payment_mode !== "null" &&
        queryParams.payment_mode !== ""
      ) {
        query = query.eq("payment_mode", queryParams.payment_mode);
      }
      if (
        queryParams.delivery_status &&
        queryParams.delivery_status !== "null" &&
        queryParams.delivery_status !== ""
      ) {
        query = query.eq("delivery_status", queryParams.delivery_status);
      }
      if (
        queryParams.delivery_region &&
        queryParams.delivery_region !== "null" &&
        queryParams.delivery_region !== ""
      ) {
        query = query.eq("delivery_region", queryParams.delivery_region);
      }
      if (
        queryParams.product_category &&
        queryParams.product_category !== "null" &&
        queryParams.product_category !== ""
      ) {
        query = query.eq("product_category", queryParams.product_category);
      }
      if (typeof queryParams.is_returned === "boolean") {
        query = query.eq("is_returned", queryParams.is_returned);
      }
      if (typeof queryParams.is_refunded === "boolean") {
        query = query.eq("is_refunded", queryParams.is_refunded);
      }

      // Apply search
      if (
        queryParams.search_term &&
        queryParams.search_term !== "null" &&
        queryParams.search_term !== ""
      ) {
        query = query.or(
          `product_title.ilike.%${queryParams.search_term}%,order_number.ilike.%${queryParams.search_term}%,product_sku.ilike.%${queryParams.search_term}%`
        );
      }

      // Apply sorting (use actual table columns)
      const sortColumn =
        queryParams.sort_by ||
        (queryParams.date_type === "ordered_at"
          ? "ordered_at"
          : "delivered_at");
      query = query.order(sortColumn, {
        ascending: queryParams.sort_order === "asc",
      });

      // Apply pagination if not for export
      if (!filters.forExport) {
        const from = (queryParams.page - 1) * queryParams.limit;
        const to = from + queryParams.limit - 1;
        query = query.range(from, to);
      }

      const { data, error, count } = await query;

      if (error) {
        console.error(
          "❌ SalesAnalyticsService.getDetailedSalesRecords - Database error:",
          error
        );
        return {
          success: false,
          error: "Database query failed",
          data: null,
          metadata: {
            timestamp: new Date().toISOString(),
            query: queryParams,
            error: error.message,
          },
        };
      }

      console.log(
        "✅ SalesAnalyticsService.getDetailedSalesRecords - Success, records:",
        data?.length || 0
      );

      return {
        success: true,
        data: data || [],
        error: null,
        metadata: {
          timestamp: new Date().toISOString(),
          totalRecords: count,
          page: queryParams.page,
          limit: queryParams.limit,
          hasMore:
            data && data.length === queryParams.limit && !filters.forExport,
          appliedFilters: queryParams,
        },
      };
    } catch (error) {
      console.error(
        "❌ SalesAnalyticsService.getDetailedSalesRecords - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message || "Failed to fetch detailed sales records",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Get vendor top products analytics
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} options - Query options
   * @returns {Object} Result with top products data
   */
  async getVendorTopProducts(shopId, options = {}) {
    console.log(
      "🏆 SalesAnalyticsService.getVendorTopProducts - Fetching top products for shop:",
      shopId
    );

    try {
      const { limit = 10, timeframe = "all" } = options;

      let query = supabase
        .from("vendor_top_products")
        .select(
          `
          shop_id,
          listing_id,
          product_title,
          product_category,
          total_orders,
          total_units_sold,
          total_revenue,
          average_order_value,
          total_returns,
          total_refunds,
          return_rate_percentage
        `
        )
        .eq("shop_id", shopId)
        .order("total_revenue", { ascending: false })
        .limit(limit);

      const { data, error } = await query;

      if (error) {
        console.error(
          "❌ SalesAnalyticsService.getVendorTopProducts - Database error:",
          error
        );
        return {
          success: false,
          error: "Database query failed",
          data: null,
          metadata: {
            timestamp: new Date().toISOString(),
            error: error.message,
          },
        };
      }

      console.log(
        "✅ SalesAnalyticsService.getVendorTopProducts - Success, products:",
        data?.length || 0
      );

      return {
        success: true,
        data: data || [],
        error: null,
        metadata: {
          timestamp: new Date().toISOString(),
          limit,
          timeframe,
          shop_id: shopId,
        },
      };
    } catch (error) {
      console.error(
        "❌ SalesAnalyticsService.getVendorTopProducts - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message || "Failed to fetch top products",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Get vendor regional sales analytics
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} options - Query options
   * @returns {Object} Result with regional sales data
   */
  async getVendorRegionalSales(shopId, options = {}) {
    console.log(
      "🗺️ SalesAnalyticsService.getVendorRegionalSales - Fetching regional sales for shop:",
      shopId
    );

    try {
      const { limit = 20 } = options;

      let query = supabase
        .from("vendor_regional_sales")
        .select(
          `
          shop_id,
          delivery_region,
          delivery_country,
          total_orders,
          total_units_sold,
          total_revenue,
          average_order_value,
          unique_customers,
          cod_orders,
          cod_percentage
        `
        )
        .eq("shop_id", shopId)
        .order("total_revenue", { ascending: false })
        .limit(limit);

      const { data, error } = await query;

      if (error) {
        console.error(
          "❌ SalesAnalyticsService.getVendorRegionalSales - Database error:",
          error
        );
        return {
          success: false,
          error: "Database query failed",
          data: null,
          metadata: {
            timestamp: new Date().toISOString(),
            error: error.message,
          },
        };
      }

      console.log(
        "✅ SalesAnalyticsService.getVendorRegionalSales - Success, regions:",
        data?.length || 0
      );

      return {
        success: true,
        data: data || [],
        error: null,
        metadata: {
          timestamp: new Date().toISOString(),
          limit,
          shop_id: shopId,
        },
      };
    } catch (error) {
      console.error(
        "❌ SalesAnalyticsService.getVendorRegionalSales - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message || "Failed to fetch regional sales",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Get sales summary metrics for a vendor
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @returns {Object} Result with summary metrics
   */
  async getVendorSalesSummary(shopId, filters = {}) {
    console.log(
      "📈 SalesAnalyticsService.getVendorSalesSummary - Fetching summary for shop:",
      shopId
    );

    try {
      // Build query parameters
      const queryParams = buildSalesQuery(filters);
      console.log("Built query params for summary:", queryParams);

      // Build aggregation query
      let query = supabase
        .from("sales_analytics")
        .select(
          `
          quantity,
          total_revenue,
          total_item_price,
          order_shipping_amount,
          order_tax_amount,
          item_discount_amount,
          refund_amount,
          is_returned,
          is_refunded,
          payment_mode
        `
        )
        .eq("shop_id", shopId);

      // Apply date filters only if they are provided and valid
      if (
        queryParams.start_date &&
        queryParams.start_date !== "null" &&
        queryParams.start_date !== "" &&
        queryParams.start_date !== undefined
      ) {
        query = query.gte("delivered_at", queryParams.start_date);
        console.log(
          "Applied start_date filter for summary:",
          queryParams.start_date
        );
      }

      if (
        queryParams.end_date &&
        queryParams.end_date !== "null" &&
        queryParams.end_date !== "" &&
        queryParams.end_date !== undefined
      ) {
        query = query.lte("delivered_at", queryParams.end_date);
        console.log(
          "Applied end_date filter for summary:",
          queryParams.end_date
        );
      }

      // Apply other filters using actual column names
      if (
        queryParams.sale_status &&
        queryParams.sale_status !== "null" &&
        queryParams.sale_status !== ""
      ) {
        query = query.eq("sale_status", queryParams.sale_status);
      }

      const { data, error } = await query;

      if (error) {
        console.error(
          "❌ SalesAnalyticsService.getVendorSalesSummary - Database error:",
          error
        );
        return {
          success: false,
          error: "Database query failed",
          data: null,
          metadata: {
            timestamp: new Date().toISOString(),
            error: error.message,
          },
        };
      }

      console.log("Summary data length:", data?.length || 0);

      // Calculate summary metrics
      const summary = data.reduce(
        (acc, record) => {
          acc.totalOrders += 1;
          acc.totalUnits += Number(record.quantity || 0);
          acc.totalRevenue += Number(record.total_revenue || 0);
          acc.totalItemRevenue += Number(record.total_item_price || 0);
          acc.totalShipping += Number(record.order_shipping_amount || 0);
          acc.totalTax += Number(record.order_tax_amount || 0);
          acc.totalDiscounts += Number(record.item_discount_amount || 0);
          acc.totalRefunds += Number(record.refund_amount || 0);

          if (record.is_returned) acc.totalReturns += 1;
          if (record.is_refunded) acc.totalRefunded += 1;
          if (record.payment_mode === "cod") acc.codOrders += 1;

          return acc;
        },
        {
          totalOrders: 0,
          totalUnits: 0,
          totalRevenue: 0,
          totalItemRevenue: 0,
          totalShipping: 0,
          totalTax: 0,
          totalDiscounts: 0,
          totalRefunds: 0,
          totalReturns: 0,
          totalRefunded: 0,
          codOrders: 0,
        }
      );

      // Calculate derived metrics
      summary.averageOrderValue =
        summary.totalOrders > 0
          ? summary.totalRevenue / summary.totalOrders
          : 0;
      summary.returnRate =
        summary.totalOrders > 0
          ? (summary.totalReturns / summary.totalOrders) * 100
          : 0;
      summary.refundRate =
        summary.totalOrders > 0
          ? (summary.totalRefunded / summary.totalOrders) * 100
          : 0;
      summary.codPercentage =
        summary.totalOrders > 0
          ? (summary.codOrders / summary.totalOrders) * 100
          : 0;

      console.log("✅ SalesAnalyticsService.getVendorSalesSummary - Success");

      return {
        success: true,
        data: summary,
        error: null,
        metadata: {
          timestamp: new Date().toISOString(),
          recordsAnalyzed: data.length,
          appliedFilters: {
            start_date: queryParams.start_date,
            end_date: queryParams.end_date,
            shop_id: shopId,
          },
        },
      };
    } catch (error) {
      console.error(
        "❌ SalesAnalyticsService.getVendorSalesSummary - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message || "Failed to fetch sales summary",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Prepare sales data for export
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @param {string} format - Export format (csv, excel, pdf)
   * @returns {Object} Result with prepared export data
   */
  async prepareSalesExport(shopId, filters = {}, format = "csv") {
    console.log(
      "📤 SalesAnalyticsService.prepareSalesExport - Preparing export for shop:",
      shopId,
      "format:",
      format
    );

    try {
      // Fetch detailed records for export
      const result = await this.getDetailedSalesRecords(shopId, {
        ...filters,
        forExport: true,
        limit: 10000, // Max export limit
      });

      if (!result.success) {
        return result;
      }

      // Prepare export data
      const exportData = prepareExportData(result.data, format);

      console.log(
        "✅ SalesAnalyticsService.prepareSalesExport - Export prepared, records:",
        result.data.length
      );

      return {
        success: true,
        data: exportData,
        error: null,
        metadata: {
          timestamp: new Date().toISOString(),
          format,
          recordCount: result.data.length,
          appliedFilters: filters,
        },
      };
    } catch (error) {
      console.error(
        "❌ SalesAnalyticsService.prepareSalesExport - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message || "Failed to prepare export",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Test method to check if shop has any data (for debugging)
   * @param {string} shopId - Shop/vendor ID
   * @returns {Object} Result with basic shop data check
   */
  async testShopData(shopId) {
    console.log("🧪 Testing shop data for:", shopId);

    try {
      // Check vendor_sales_analytics
      const { data: analyticsData, error: analyticsError } = await supabase
        .from("vendor_sales_analytics")
        .select("*")
        .eq("shop_id", shopId)
        .limit(5);

      // Check sales_analytics
      const { data: salesData, error: salesError } = await supabase
        .from("sales_analytics")
        .select("*")
        .eq("shop_id", shopId)
        .limit(5);

      // Check vendor_top_products
      const { data: productsData, error: productsError } = await supabase
        .from("vendor_top_products")
        .select("*")
        .eq("shop_id", shopId)
        .limit(5);

      // Check vendor_regional_sales
      const { data: regionalData, error: regionalError } = await supabase
        .from("vendor_regional_sales")
        .select("*")
        .eq("shop_id", shopId)
        .limit(5);

      return {
        success: true,
        data: {
          vendor_sales_analytics: {
            count: analyticsData?.length || 0,
            data: analyticsData || [],
            error: analyticsError?.message || null,
          },
          sales_analytics: {
            count: salesData?.length || 0,
            data: salesData || [],
            error: salesError?.message || null,
          },
          vendor_top_products: {
            count: productsData?.length || 0,
            data: productsData || [],
            error: productsError?.message || null,
          },
          vendor_regional_sales: {
            count: regionalData?.length || 0,
            data: regionalData || [],
            error: regionalError?.message || null,
          },
        },
        metadata: {
          timestamp: new Date().toISOString(),
          shop_id: shopId,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: null,
        metadata: {
          timestamp: new Date().toISOString(),
          shop_id: shopId,
        },
      };
    }
  },
};

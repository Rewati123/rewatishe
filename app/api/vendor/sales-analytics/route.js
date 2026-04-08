/**
 * Sales Analytics API Route
 * GET /api/vendor/sales-analytics
 */

import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase.js";
import {
  validateSalesFilters,
  buildSalesQuery,
} from "@/lib/utils/sales-analytics-utils.js";

export async function GET(request) {
  console.log("📊 API: /api/vendor/sales-analytics - GET request received");

  try {
    const { searchParams } = new URL(request.url);

    // Extract query parameters
    const shopId = searchParams.get("shopId");
    const viewType = searchParams.get("viewType") || "analytics"; // analytics, detailed, top-products, regional

    if (!shopId) {
      return NextResponse.json(
        {
          success: false,
          error: "Shop ID is required",
          data: null,
          metadata: { timestamp: new Date().toISOString() },
        },
        { status: 400 }
      );
    }

    // Build filters from query parameters
    const filters = {
      dateRange: searchParams.get("dateRange"),
      startDate: searchParams.get("startDate"),
      endDate: searchParams.get("endDate"),
      saleStatus: searchParams.get("saleStatus"),
      paymentMode: searchParams.get("paymentMode"),
      deliveryStatus: searchParams.get("deliveryStatus"),
      region: searchParams.get("region"),
      category: searchParams.get("category"),
      isReturned:
        searchParams.get("isReturned") === "true"
          ? true
          : searchParams.get("isReturned") === "false"
          ? false
          : null,
      isRefunded:
        searchParams.get("isRefunded") === "true"
          ? true
          : searchParams.get("isRefunded") === "false"
          ? false
          : null,
      searchTerm: searchParams.get("searchTerm"),
      page: parseInt(searchParams.get("page")) || 1,
      limit: parseInt(searchParams.get("limit")) || 20,
      sortBy: searchParams.get("sortBy") || "delivered_at",
      sortOrder: searchParams.get("sortOrder") || "desc",
    };

    // Validate filters
    const validation = validateSalesFilters(filters);
    if (!validation.isValid) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid filters: ${validation.errors.join(", ")}`,
          data: null,
          metadata: { timestamp: new Date().toISOString() },
        },
        { status: 400 }
      );
    }

    let result;

    switch (viewType) {
      case "analytics":
        result = await getVendorSalesAnalytics(shopId, filters);
        break;
      case "detailed":
        result = await getDetailedSalesRecords(shopId, filters);
        break;
      case "top-products":
        result = await getVendorTopProducts(shopId, filters);
        break;
      case "regional":
        result = await getVendorRegionalSales(shopId, filters);
        break;
      case "summary":
        result = await getVendorSalesSummary(shopId, filters);
        break;
      default:
        return NextResponse.json(
          {
            success: false,
            error: "Invalid view type",
            data: null,
            metadata: { timestamp: new Date().toISOString() },
          },
          { status: 400 }
        );
    }

    console.log(
      `✅ API: /api/vendor/sales-analytics - ${viewType} data fetched successfully`
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error(
      "❌ API: /api/vendor/sales-analytics - Unexpected error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      },
      { status: 500 }
    );
  }
}

/**
 * Get vendor sales analytics from view
 */
async function getVendorSalesAnalytics(shopId, filters) {
  const queryParams = buildSalesQuery(filters);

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

  // Apply date filters
  if (queryParams.start_date) {
    query = query.gte("sale_date", queryParams.start_date.split("T")[0]);
  }
  if (queryParams.end_date) {
    query = query.lte("sale_date", queryParams.end_date.split("T")[0]);
  }

  // Apply sorting
  query = query.order(queryParams.sort_by || "sale_date", {
    ascending: queryParams.sort_order === "asc",
  });

  // Apply pagination
  const from = (queryParams.page - 1) * queryParams.limit;
  const to = from + queryParams.limit - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Database query failed: ${error.message}`);
  }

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
    },
  };
}

/**
 * Get detailed sales records
 */
async function getDetailedSalesRecords(shopId, filters) {
  const queryParams = buildSalesQuery(filters);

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

  // Apply filters
  if (queryParams.start_date) {
    query = query.gte("delivered_at", queryParams.start_date);
  }
  if (queryParams.end_date) {
    query = query.lte("delivered_at", queryParams.end_date);
  }
  if (queryParams.sale_status) {
    query = query.eq("sale_status", queryParams.sale_status);
  }
  if (queryParams.payment_mode) {
    query = query.eq("payment_mode", queryParams.payment_mode);
  }
  if (queryParams.delivery_status) {
    query = query.eq("delivery_status", queryParams.delivery_status);
  }
  if (queryParams.delivery_region) {
    query = query.eq("delivery_region", queryParams.delivery_region);
  }
  if (queryParams.product_category) {
    query = query.eq("product_category", queryParams.product_category);
  }
  if (queryParams.is_returned !== undefined) {
    query = query.eq("is_returned", queryParams.is_returned);
  }
  if (queryParams.is_refunded !== undefined) {
    query = query.eq("is_refunded", queryParams.is_refunded);
  }

  // Apply search
  if (queryParams.search_term) {
    query = query.or(
      `product_title.ilike.%${queryParams.search_term}%,order_number.ilike.%${queryParams.search_term}%,product_sku.ilike.%${queryParams.search_term}%`
    );
  }

  // Apply sorting
  query = query.order(queryParams.sort_by || "delivered_at", {
    ascending: queryParams.sort_order === "asc",
  });

  // Apply pagination
  const from = (queryParams.page - 1) * queryParams.limit;
  const to = from + queryParams.limit - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Database query failed: ${error.message}`);
  }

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
    },
  };
}

/**
 * Get vendor top products
 */
async function getVendorTopProducts(shopId, filters) {
  const { limit = 10 } = filters;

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
    throw new Error(`Database query failed: ${error.message}`);
  }

  return {
    success: true,
    data: data || [],
    error: null,
    metadata: {
      timestamp: new Date().toISOString(),
      limit,
    },
  };
}

/**
 * Get vendor regional sales
 */
async function getVendorRegionalSales(shopId, filters) {
  const { limit = 20 } = filters;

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
    throw new Error(`Database query failed: ${error.message}`);
  }

  return {
    success: true,
    data: data || [],
    error: null,
    metadata: {
      timestamp: new Date().toISOString(),
      limit,
    },
  };
}

/**
 * Get vendor sales summary
 */
async function getVendorSalesSummary(shopId, filters) {
  const queryParams = buildSalesQuery(filters);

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

  // Apply date filters
  if (queryParams.start_date) {
    query = query.gte("delivered_at", queryParams.start_date);
  }
  if (queryParams.end_date) {
    query = query.lte("delivered_at", queryParams.end_date);
  }

  // Apply status filter
  if (queryParams.sale_status) {
    query = query.eq("sale_status", queryParams.sale_status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Database query failed: ${error.message}`);
  }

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
    summary.totalOrders > 0 ? summary.totalRevenue / summary.totalOrders : 0;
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

  return {
    success: true,
    data: summary,
    error: null,
    metadata: {
      timestamp: new Date().toISOString(),
      recordsAnalyzed: data.length,
    },
  };
}

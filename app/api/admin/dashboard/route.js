import { NextResponse } from "next/server";
import { Pool } from "pg";

export const runtime = "nodejs";

let pool;

function getConnectionString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  const projectRef = supabaseUrl
    .replace("https://", "")
    .replace(".supabase.co", "");

  return `postgresql://postgres.${projectRef}:${serviceRoleKey}@aws-0-us-west-1.pooler.supabase.com:5432/postgres`;
}

function getPool() {
  if (pool) return pool;

  const connectionString = getConnectionString();
  if (!connectionString) {
    throw new Error(
      "Missing DATABASE_URL or Supabase credentials required for raw SQL dashboard"
    );
  }

  pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  return pool;
}

function asNumber(value) {
  return Number(value || 0);
}

async function queryWithFallback(client, primarySql, fallbackSql) {
  try {
    return await client.query(primarySql);
  } catch (error) {
    if (
      error?.code === "42P01" &&
      fallbackSql
    ) {
      return client.query(fallbackSql);
    }
    throw error;
  }
}

export async function GET() {
  const db = getPool();
  const client = await db.connect();

  try {
    const summaryRes = await queryWithFallback(
      client,
      `
        SELECT
          COALESCE(SUM(order_count), 0) AS total_orders,
          COALESCE(SUM(total_revenue), 0) AS total_revenue,
          COALESCE(AVG(average_order_value), 0) AS average_order_value,
          COALESCE(SUM(CASE WHEN order_status = 'pending' THEN order_count ELSE 0 END), 0) AS pending_orders,
          COALESCE(SUM(total_subtotal), 0) AS total_subtotal,
          COALESCE(SUM(total_shipping), 0) AS total_shipping,
          COALESCE(SUM(total_tax), 0) AS total_tax,
          COALESCE(SUM(total_discounts), 0) AS total_discounts
        FROM public.vendor_order_analytics
      `,
      `
        SELECT
          COUNT(DISTINCT order_number) AS total_orders,
          COALESCE(SUM(total_revenue), 0) AS total_revenue,
          COALESCE(AVG(total_revenue), 0) AS average_order_value,
          COALESCE(SUM(CASE WHEN sale_status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_orders,
          COALESCE(SUM(order_subtotal_amount), 0) AS total_subtotal,
          COALESCE(SUM(order_shipping_amount), 0) AS total_shipping,
          COALESCE(SUM(order_tax_amount), 0) AS total_tax,
          COALESCE(SUM(order_discount_amount), 0) AS total_discounts
        FROM public.sales_analytics
      `
    );

    const trendRes = await queryWithFallback(
      client,
      `
        SELECT
          order_date::date AS day,
          COALESCE(SUM(order_count), 0)::int AS orders,
          COALESCE(SUM(total_revenue), 0) AS revenue
        FROM public.vendor_order_analytics
        WHERE order_date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      `
        SELECT
          DATE(ordered_at) AS day,
          COUNT(DISTINCT order_number)::int AS orders,
          COALESCE(SUM(total_revenue), 0) AS revenue
        FROM public.sales_analytics
        WHERE ordered_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY 1
        ORDER BY 1 ASC
      `
    );

    const statusRes = await queryWithFallback(
      client,
      `
        SELECT
          COALESCE(order_status::text, 'unknown') AS status,
          COALESCE(SUM(order_count), 0)::int AS count
        FROM public.vendor_order_analytics
        GROUP BY 1
        ORDER BY count DESC
      `,
      `
        SELECT
          COALESCE(sale_status::text, 'unknown') AS status,
          COUNT(*)::int AS count
        FROM public.sales_analytics
        GROUP BY 1
        ORDER BY count DESC
      `
    );

    const categoryRes = await client.query(`
      SELECT
        COALESCE(product_category, 'Uncategorized') AS category,
        COUNT(*)::int AS items_sold,
        COALESCE(SUM(total_revenue), 0) AS revenue
      FROM public.sales_analytics
      GROUP BY 1
      ORDER BY revenue DESC
      LIMIT 8
    `);

    const regionRes = await client.query(`
      SELECT
        COALESCE(delivery_region, 'Unknown') AS region,
        COUNT(DISTINCT order_number)::int AS orders,
        COALESCE(SUM(total_revenue), 0) AS revenue
      FROM public.sales_analytics
      GROUP BY 1
      ORDER BY orders DESC
      LIMIT 8
    `);

    const recentSalesRes = await client.query(`
      SELECT
        order_number,
        product_title,
        quantity,
        total_revenue,
        payment_status,
        delivery_status,
        sale_status,
        delivered_at
      FROM public.sales_analytics
      ORDER BY delivered_at DESC NULLS LAST
      LIMIT 10
    `);

    const summary = summaryRes.rows[0] || {};

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalOrders: asNumber(summary.total_orders),
          totalRevenue: asNumber(summary.total_revenue),
          averageOrderValue: asNumber(summary.average_order_value),
          pendingOrders: asNumber(summary.pending_orders),
          totalSubtotal: asNumber(summary.total_subtotal),
          totalShipping: asNumber(summary.total_shipping),
          totalTax: asNumber(summary.total_tax),
          totalDiscounts: asNumber(summary.total_discounts),
        },
        trend: trendRes.rows.map((row) => ({
          day: row.day,
          orders: asNumber(row.orders),
          revenue: asNumber(row.revenue),
        })),
        statusDistribution: statusRes.rows.map((row) => ({
          status: row.status,
          count: asNumber(row.count),
        })),
        topCategories: categoryRes.rows.map((row) => ({
          category: row.category,
          itemsSold: asNumber(row.items_sold),
          revenue: asNumber(row.revenue),
        })),
        topRegions: regionRes.rows.map((row) => ({
          region: row.region,
          orders: asNumber(row.orders),
          revenue: asNumber(row.revenue),
        })),
        recentSales: recentSalesRes.rows.map((row) => ({
          orderNumber: row.order_number,
          productTitle: row.product_title,
          quantity: asNumber(row.quantity),
          totalRevenue: asNumber(row.total_revenue),
          paymentStatus: row.payment_status,
          deliveryStatus: row.delivery_status,
          saleStatus: row.sale_status,
          deliveredAt: row.delivered_at,
        })),
      },
      queriedAt: new Date().toISOString(),
      queryMode: "raw-sql",
    });
  } catch (error) {
    console.error("Admin dashboard raw SQL error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to load admin analytics from raw SQL",
        error: error.message,
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

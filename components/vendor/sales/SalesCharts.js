/**
 * Sales Charts Component
 * Displays visual charts for sales analytics
 */

"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { SALES_DATE_RANGES } from "@/lib/utils/sales-analytics-utils";
import useShopStore from "@/stores/shopStore";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";

export default function SalesCharts({ salesAnalytics, loading, dateRange }) {
  const { currentShop } = useShopStore();
  const shopUtils = getCurrentShopUtils(currentShop);

  console.log("Sales Analytics Data:", salesAnalytics);
  // Process data for charts
  const chartData = useMemo(() => {
    if (!salesAnalytics || salesAnalytics.length === 0) {
      return {
        dailyData: [],
        paymentModeData: [],
        regionData: [],
        categoryData: [],
      };
    }

    // Daily sales data for line/bar charts
    const dailyData = salesAnalytics
      .map((record) => ({
        date: new Date(record.sale_date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        revenue: record.total_revenue || 0,
        orders: record.total_orders || 0,
        units: record.total_units_sold || 0,
        returns: record.total_returns || 0,
      }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    // Payment mode distribution
    const paymentModeMap = new Map();
    salesAnalytics.forEach((record) => {
      const mode = record.payment_mode || "Unknown";
      const existing = paymentModeMap.get(mode) || {
        name: mode,
        value: 0,
        orders: 0,
      };
      existing.value += record.total_revenue || 0;
      existing.orders += record.total_orders || 0;
      paymentModeMap.set(mode, existing);
    });
    const paymentModeData = Array.from(paymentModeMap.values());

    // Regional sales data
    const regionMap = new Map();
    salesAnalytics.forEach((record) => {
      const region = record.delivery_region || "Unknown";
      const existing = regionMap.get(region) || {
        name: region,
        value: 0,
        orders: 0,
      };
      existing.value += record.total_revenue || 0;
      existing.orders += record.total_orders || 0;
      regionMap.set(region, existing);
    });
    const regionData = Array.from(regionMap.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 8); // Top 8 regions

    // Category distribution
    const categoryMap = new Map();
    salesAnalytics.forEach((record) => {
      const category = record.product_category || "Uncategorized";
      const existing = categoryMap.get(category) || {
        name: category,
        value: 0,
        orders: 0,
      };
      existing.value += record.total_revenue || 0;
      existing.orders += record.total_orders || 0;
      categoryMap.set(category, existing);
    });
    const categoryData = Array.from(categoryMap.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 6); // Top 6 categories

    return {
      dailyData,
      paymentModeData,
      regionData,
      categoryData,
    };
  }, [salesAnalytics]);

  // Colors for charts
  const colors = [
    "#3B82F6",
    "#10B981",
    "#F59E0B",
    "#EF4444",
    "#8B5CF6",
    "#06B6D4",
    "#84CC16",
    "#F97316",
  ];

  // Format currency for tooltips
  const formatCurrency = (value) => {
    return shopUtils.formatAmount(value, {
      minimumFractionDigits: 0,
    });
  };
  console.log("Chart Data:", chartData);
  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}:{" "}
              {entry.name.includes("Revenue")
                ? formatCurrency(entry.value)
                : entry.value.toLocaleString()}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(4)].map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!salesAnalytics || salesAnalytics.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-64">
          <p className="text-gray-500">No sales data available for charts</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Revenue and Orders Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Trend</CardTitle>
          <p className="text-sm text-gray-600">
            Revenue and order trends over time
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData.dailyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  name="Revenue"
                  dot={{ r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="orders"
                  stroke="#10B981"
                  strokeWidth={2}
                  name="Orders"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Mode Distribution */}
        {/*
        <Card>
          <CardHeader>
            <CardTitle>Payment Mode Distribution</CardTitle>
            <p className="text-sm text-gray-600">Revenue by payment method</p>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData.paymentModeData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {chartData.paymentModeData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={colors[index % colors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [formatCurrency(value), "Revenue"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        */}

        {/* Top Regions */}
        {/*
        <Card>
          <CardHeader>
            <CardTitle>Top Regions</CardTitle>
            <p className="text-sm text-gray-600">Revenue by delivery region</p>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.regionData} layout="horizontal">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={80} />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value), "Revenue"]}
                  />
                  <Bar dataKey="value" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        */}

        {/* Category Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Category Performance</CardTitle>
            <p className="text-sm text-gray-600">Revenue by product category</p>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.categoryData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" fill="#10B981" name="Revenue" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Orders vs Returns */}
        <Card>
          <CardHeader>
            <CardTitle>Orders vs Returns</CardTitle>
            <p className="text-sm text-gray-600">
              Order volume and return trends
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="orders" fill="#3B82F6" name="Orders" />
                  <Bar dataKey="returns" fill="#EF4444" name="Returns" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

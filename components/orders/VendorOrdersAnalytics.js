/**
 * Vendor Orders Analytics Component
 * Displays analytics and metrics for vendor orders
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import {
  Package2,
  DollarSign,
  Clock,
  Truck,
  TrendingUp,
  TrendingDown,
  Users,
  ShoppingCart,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  PieChart,
  RefreshCw,
  Calendar,
  ArrowUpIcon,
  ArrowDownIcon,
} from "lucide-react";

// Utils
import { ORDER_STATUS } from "@/lib/utils/orders";
import { orderAnalyticsService } from "@/lib/services/shared/orders";
import useShopStore from "@/stores/shopStore";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";

export function VendorOrdersAnalytics({
  analytics = null,
  summary = null,
  loading = false,
  shopId,
}) {
  const { currentShop } = useShopStore();
  const shopUtils = getCurrentShopUtils(currentShop);

  const [analyticsTab, setAnalyticsTab] = useState("overview");
  const [analyticsData, setAnalyticsData] = useState(analytics);
  const [summaryData, setSummaryData] = useState(summary);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    end_date: new Date().toISOString(),
  });

  // Fetch analytics data
  const fetchAnalytics = async () => {
    if (!shopId) return;

    setIsRefreshing(true);
    try {
      const [analyticsResult, statusResult, revenueResult] = await Promise.all([
        orderAnalyticsService.getVendorSalesAnalytics(shopId, {
          ...dateRange,
          limit: 1,
        }),
        orderAnalyticsService.getOrderStatusDistribution({
          ...dateRange,
          vendor_id: shopId,
        }),
        orderAnalyticsService.getRevenueTrends({
          ...dateRange,
          group_by: "day",
        }),
      ]);

      if (analyticsResult.success) {
        setAnalyticsData({
          vendor_analytics: analyticsResult.data,
          status_distribution: statusResult.success ? statusResult.data : {},
          revenue_trends: revenueResult.success ? revenueResult.data : [],
        });
      }
    } catch (error) {
      console.error("❌ Error fetching analytics:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (shopId && !analyticsData) {
      fetchAnalytics();
    }
  }, [shopId]);

  // Update analytics when props change
  useEffect(() => {
    if (analytics !== analyticsData) {
      setAnalyticsData(analytics);
    }
  }, [analytics]);

  useEffect(() => {
    if (summary !== summaryData) {
      setSummaryData(summary);
    }
  }, [summary]);

  // Calculate growth rates
  const calculateGrowthRate = (current, previous) => {
    if (!previous || previous === 0) return 0;
    return (((current - previous) / previous) * 100).toFixed(1);
  };

  const getGrowthIcon = (rate) => {
    if (rate > 0) return <ArrowUpIcon className="h-4 w-4 text-green-600" />;
    if (rate < 0) return <ArrowDownIcon className="h-4 w-4 text-red-600" />;
    return <div className="h-4 w-4" />;
  };

  const getGrowthColor = (rate) => {
    if (rate > 0) return "text-green-600";
    if (rate < 0) return "text-red-600";
    return "text-gray-600";
  };

  // Helper function to get status badge color
  const getStatusBadgeColor = (status) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800",
      processing: "bg-purple-100 text-purple-800",
      shipped: "bg-indigo-100 text-indigo-800",
      delivered: "bg-green-100 text-green-800",
      completed: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      refunded: "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  if (loading || isRefreshing) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-8 w-1/2 mb-2" />
                <Skeleton className="h-3 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const vendorAnalytics = analyticsData?.vendor_analytics?.[0];
  const statusDistribution = analyticsData?.status_distribution || {};
  const revenueTrends = analyticsData?.revenue_trends || [];

  return (
    <div className="space-y-6">
      {/* Header with refresh button */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Order Analytics</h2>
          <p className="text-muted-foreground">
            Performance insights for your shop
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchAnalytics}
          disabled={isRefreshing}
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      <Tabs value={analyticsTab} onValueChange={setAnalyticsTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="status">Order Status</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Total Orders
                    </p>
                    <p className="text-2xl font-bold">
                      {vendorAnalytics?.orders_count ||
                        summaryData?.total_orders ||
                        0}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Last 30 days
                    </p>
                  </div>
                  <Package2 className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Total Revenue
                    </p>
                    <p className="text-2xl font-bold">
                      {shopUtils.formatAmount(
                        vendorAnalytics?.total_revenue ||
                          summaryData?.total_revenue ||
                          0
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Last 30 days
                    </p>
                  </div>
                  <DollarSign className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Average Order Value
                    </p>
                    <p className="text-2xl font-bold">
                      {shopUtils.formatAmount(
                        vendorAnalytics?.average_order_value ||
                          summaryData?.average_order_value ||
                          0
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">Per order</p>
                  </div>
                  <ShoppingCart className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Total Items
                    </p>
                    <p className="text-2xl font-bold">
                      {vendorAnalytics?.total_items ||
                        summaryData?.total_items ||
                        0}
                    </p>
                    <p className="text-xs text-muted-foreground">Items sold</p>
                  </div>
                  <Package2 className="h-8 w-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Performance */}
          {summaryData && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Recent Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                      Orders Today
                    </p>
                    <p className="text-2xl font-bold text-blue-600">
                      {summaryData.orders_today || 0}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                      Orders This Week
                    </p>
                    <p className="text-2xl font-bold text-green-600">
                      {summaryData.orders_this_week || 0}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                      Orders This Month
                    </p>
                    <p className="text-2xl font-bold text-purple-600">
                      {summaryData.orders_this_month || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Fulfillment Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5" />
                  Fulfillment Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">On-time Delivery</span>
                    <span className="text-sm font-medium">
                      {summaryData?.on_time_delivery_rate || 95}%
                    </span>
                  </div>
                  <Progress
                    value={summaryData?.on_time_delivery_rate || 95}
                    className="h-2"
                  />

                  <div className="flex justify-between items-center">
                    <span className="text-sm">Processing Time</span>
                    <span className="text-sm font-medium">
                      {summaryData?.avg_processing_time || "2.5"} days
                    </span>
                  </div>
                  <Progress value={75} className="h-2" />
                </div>
              </CardContent>
            </Card>

            {/* Revenue Trends */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Revenue Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">
                      This Month vs Last Month
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-2xl font-bold">
                        {shopUtils.formatAmount(
                          summaryData?.revenue_this_month || 0
                        )}
                      </span>
                      {getGrowthIcon(summaryData?.revenue_growth_rate || 0)}
                      <span
                        className={`text-sm ${getGrowthColor(
                          summaryData?.revenue_growth_rate || 0
                        )}`}
                      >
                        {Math.abs(summaryData?.revenue_growth_rate || 0)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="status" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5" />
                Order Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(statusDistribution).map(([status, data]) => (
                  <div key={status} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge className={getStatusBadgeColor(status)}>
                        {status.replace("_", " ").toUpperCase()}
                      </Badge>
                      <span className="text-sm font-medium">{data.count}</span>
                    </div>
                    <Progress value={data.percentage} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{data.percentage?.toFixed(1)}%</span>
                      <span>{shopUtils.formatAmount(data.total_value)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

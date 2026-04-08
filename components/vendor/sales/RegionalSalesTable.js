/**
 * Regional Sales Table Component
 * Displays sales performance by geographical regions
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MapPin,
  ExternalLink,
  Users,
  DollarSign,
  ShoppingCart,
  CreditCard,
  TrendingUp,
  Globe,
} from "lucide-react";
import useShopStore from "@/stores/shopStore";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";

export default function RegionalSalesTable({
  regions,
  loading,
  showPagination = false,
  showViewAll = false,
  onViewAll,
  onLoadMore,
}) {
  const { currentShop } = useShopStore();
  const shopUtils = getCurrentShopUtils(currentShop);

  const formatCurrency = (amount) => {
    return shopUtils.formatAmount(amount, {
      minimumFractionDigits: 0,
    });
  };

  const formatNumber = (number) => {
    return new Intl.NumberFormat("en-IN").format(number);
  };

  const getPerformanceLevel = (revenue, totalRevenue) => {
    const percentage = (revenue / totalRevenue) * 100;
    if (percentage >= 20)
      return {
        level: "high",
        color: "bg-green-100 text-green-800",
        label: "High",
      };
    if (percentage >= 10)
      return {
        level: "medium",
        color: "bg-yellow-100 text-yellow-800",
        label: "Medium",
      };
    return { level: "low", color: "bg-gray-100 text-gray-800", label: "Low" };
  };

  const getCODPercentageColor = (percentage) => {
    if (percentage >= 70) return "text-red-600";
    if (percentage >= 40) return "text-yellow-600";
    return "text-green-600";
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="mr-2 h-5 w-5" />
            Regional Sales
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="flex items-center space-x-4">
                <Skeleton className="h-12 w-12 rounded" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <div className="text-right space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!regions || regions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="mr-2 h-5 w-5" />
            Regional Sales
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Globe className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No regional data found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              No sales data available by region.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalRevenue = regions.reduce(
    (sum, region) => sum + (region.total_revenue || 0),
    0
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <MapPin className="mr-2 h-5 w-5" />
            Regional Sales
            <Badge variant="secondary" className="ml-2">
              {regions.length} regions
            </Badge>
          </CardTitle>
          {showViewAll && onViewAll && (
            <Button variant="outline" size="sm" onClick={onViewAll}>
              View All
              <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Region</TableHead>
                <TableHead>Country</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Customers</TableHead>
                <TableHead className="text-right">AOV</TableHead>
                <TableHead className="text-right">COD %</TableHead>
                <TableHead className="text-right">Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regions.map((region, index) => {
                const averageOrderValue =
                  region.total_orders > 0
                    ? region.total_revenue / region.total_orders
                    : 0;
                const performance = getPerformanceLevel(
                  region.total_revenue,
                  totalRevenue
                );
                const codPercentage = region.cod_percentage || 0;

                return (
                  <TableRow
                    key={`${region.delivery_region}-${index}`}
                    className="hover:bg-gray-50"
                  >
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              #{index + 1}
                            </span>
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {region.delivery_region || "Unknown Region"}
                          </p>
                          <p className="text-xs text-gray-500">
                            {(
                              (region.total_revenue / totalRevenue) *
                              100
                            ).toFixed(1)}
                            % of total
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center">
                        <Globe className="mr-2 h-4 w-4 text-gray-400" />
                        <span className="text-sm">
                          {region.delivery_country || "India"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end">
                        <ShoppingCart className="mr-1 h-4 w-4 text-gray-400" />
                        <span className="font-medium">
                          {formatNumber(region.total_orders || 0)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end">
                        <DollarSign className="mr-1 h-4 w-4 text-green-500" />
                        <span className="font-medium text-green-600">
                          {formatCurrency(region.total_revenue || 0)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end">
                        <Users className="mr-1 h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-600">
                          {formatNumber(region.unique_customers || 0)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <span className="text-sm text-gray-600">
                        {formatCurrency(averageOrderValue)}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      <div
                        className={`flex items-center justify-end ${getCODPercentageColor(
                          codPercentage
                        )}`}
                      >
                        <CreditCard className="mr-1 h-4 w-4" />
                        <span className="font-medium">
                          {codPercentage.toFixed(1)}%
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex flex-col items-end space-y-1">
                        <Badge variant="outline" className={performance.color}>
                          {performance.label}
                        </Badge>

                        {/* Additional indicators */}
                        <div className="flex items-center space-x-1">
                          {index < 3 && (
                            <Badge
                              variant="default"
                              className="text-xs bg-blue-100 text-blue-800"
                            >
                              Top Region
                            </Badge>
                          )}
                          {codPercentage < 30 && (
                            <Badge
                              variant="outline"
                              className="text-xs text-green-600 border-green-200"
                            >
                              Low COD
                            </Badge>
                          )}
                        </div>

                        {/* Customer density indicator */}
                        <div className="text-xs text-gray-500">
                          {region.total_orders > 0 &&
                            region.unique_customers > 0 && (
                              <span>
                                {(
                                  region.total_orders / region.unique_customers
                                ).toFixed(1)}{" "}
                                orders/customer
                              </span>
                            )}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Load More Button */}
        {showPagination && onLoadMore && (
          <div className="mt-4 text-center">
            <Button variant="outline" onClick={onLoadMore} disabled={loading}>
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2" />
                  Loading...
                </>
              ) : (
                "Load More Regions"
              )}
            </Button>
          </div>
        )}

        {/* Summary */}
        {regions.length > 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {formatNumber(
                    regions.reduce((sum, r) => sum + (r.total_orders || 0), 0)
                  )}
                </p>
                <p className="text-gray-500">Total Orders</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {formatCurrency(totalRevenue)}
                </p>
                <p className="text-gray-500">Total Revenue</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {formatNumber(
                    regions.reduce(
                      (sum, r) => sum + (r.unique_customers || 0),
                      0
                    )
                  )}
                </p>
                <p className="text-gray-500">Total Customers</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {(
                    regions.reduce(
                      (sum, r) => sum + (r.cod_percentage || 0),
                      0
                    ) / regions.length
                  ).toFixed(1)}
                  %
                </p>
                <p className="text-gray-500">Avg COD %</p>
              </div>
            </div>

            {/* Top region highlight */}
            {regions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Top performing region:</span>
                  <div className="flex items-center">
                    <TrendingUp className="mr-1 h-4 w-4 text-green-600" />
                    <span className="font-medium text-gray-900">
                      {regions[0]?.delivery_region || "N/A"}
                    </span>
                    <span className="ml-2 text-gray-500">
                      ({formatCurrency(regions[0]?.total_revenue || 0)})
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

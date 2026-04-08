/**
 * Top Products Table Component
 * Displays top-selling products with performance metrics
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
  TrendingUp,
  TrendingDown,
  ExternalLink,
  Package,
  DollarSign,
  ShoppingCart,
  RotateCcw,
} from "lucide-react";
import useShopStore from "@/stores/shopStore";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";

export default function TopProductsTable({
  products,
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

  const getReturnRateColor = (rate) => {
    if (rate < 5) return "text-green-600";
    if (rate < 15) return "text-yellow-600";
    return "text-red-600";
  };

  const getReturnRateIcon = (rate) => {
    if (rate < 5) return TrendingUp;
    if (rate < 15) return null;
    return TrendingDown;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Package className="mr-2 h-5 w-5" />
            Top Products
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

  if (!products || products.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Package className="mr-2 h-5 w-5" />
            Top Products
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No products found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              No sales data available for products.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Package className="mr-2 h-5 w-5" />
            Top Products
            <Badge variant="secondary" className="ml-2">
              {products.length}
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
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Units</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">AOV</TableHead>
                <TableHead className="text-right">Return Rate</TableHead>
                <TableHead className="text-right">Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product, index) => {
                const returnRate = product.return_rate_percentage || 0;
                const ReturnIcon = getReturnRateIcon(returnRate);
                const averageOrderValue =
                  product.total_orders > 0
                    ? product.total_revenue / product.total_orders
                    : 0;

                return (
                  <TableRow
                    key={product.listing_id || index}
                    className="hover:bg-gray-50"
                  >
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-600">
                              #{index + 1}
                            </span>
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {product.product_title}
                          </p>
                          <p className="text-xs text-gray-500">
                            ID: {product.listing_id?.slice(-8) || "N/A"}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {product.product_category || "Uncategorized"}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end">
                        <ShoppingCart className="mr-1 h-4 w-4 text-gray-400" />
                        <span className="font-medium">
                          {formatNumber(product.total_orders || 0)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <span className="text-sm text-gray-600">
                        {formatNumber(product.total_units_sold || 0)}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end">
                        <DollarSign className="mr-1 h-4 w-4 text-green-500" />
                        <span className="font-medium text-green-600">
                          {formatCurrency(product.total_revenue || 0)}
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
                        className={`flex items-center justify-end ${getReturnRateColor(
                          returnRate
                        )}`}
                      >
                        {ReturnIcon && <ReturnIcon className="mr-1 h-4 w-4" />}
                        <span className="font-medium">
                          {returnRate.toFixed(1)}%
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex flex-col items-end space-y-1">
                        {/* Performance indicator based on revenue and orders */}
                        <div className="flex items-center space-x-1">
                          {index < 3 && (
                            <Badge
                              variant="default"
                              className="text-xs bg-green-100 text-green-800"
                            >
                              Top Seller
                            </Badge>
                          )}
                          {returnRate < 5 && (
                            <Badge
                              variant="outline"
                              className="text-xs text-green-600 border-green-200"
                            >
                              Low Returns
                            </Badge>
                          )}
                        </div>

                        {/* Return indicator */}
                        {product.total_returns > 0 && (
                          <div className="flex items-center text-xs text-gray-500">
                            <RotateCcw className="mr-1 h-3 w-3" />
                            {product.total_returns} returns
                          </div>
                        )}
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
                "Load More Products"
              )}
            </Button>
          </div>
        )}

        {/* Summary */}
        {products.length > 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {formatNumber(
                    products.reduce((sum, p) => sum + (p.total_orders || 0), 0)
                  )}
                </p>
                <p className="text-gray-500">Total Orders</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {formatCurrency(
                    products.reduce((sum, p) => sum + (p.total_revenue || 0), 0)
                  )}
                </p>
                <p className="text-gray-500">Total Revenue</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {formatNumber(
                    products.reduce(
                      (sum, p) => sum + (p.total_units_sold || 0),
                      0
                    )
                  )}
                </p>
                <p className="text-gray-500">Units Sold</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {(
                    products.reduce(
                      (sum, p) => sum + (p.return_rate_percentage || 0),
                      0
                    ) / products.length
                  ).toFixed(1)}
                  %
                </p>
                <p className="text-gray-500">Avg Return Rate</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

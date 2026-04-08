/**
 * Sales Data Table Component
 * Displays detailed sales records with comprehensive information
 */

"use client";

import React from "react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FileText,
  Search,
  Filter,
  DollarSign,
  Package,
  Calendar,
  MapPin,
  CreditCard,
  RotateCcw,
  RefreshCw,
  ExternalLink,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import useShopStore from "@/stores/shopStore";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";

export default function SalesDataTable({
  salesRecords,
  loading,
  pagination,
  onLoadMore,
  onSortChange,
  onSearch,
}) {
  const { currentShop } = useShopStore();
  const shopUtils = getCurrentShopUtils(currentShop);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [expandedRows, setExpandedRows] = useState(new Set());

  const formatCurrency = (amount) => {
    return shopUtils.formatAmount(amount, {
      minimumFractionDigits: 0,
    });
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "returned":
        return "bg-red-100 text-red-800";
      case "refunded":
        return "bg-yellow-100 text-yellow-800";
      case "disputed":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPaymentModeIcon = (mode) => {
    switch (mode?.toLowerCase()) {
      case "cod":
        return <Package className="h-4 w-4" />;
      case "online":
      case "upi":
      case "card":
        return <CreditCard className="h-4 w-4" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
    if (onSortChange) {
      onSortChange(key, direction);
    }
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    if (onSearch) {
      onSearch(value);
    }
  };

  const toggleRowExpansion = (recordId) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(recordId)) {
      newExpanded.delete(recordId);
    } else {
      newExpanded.add(recordId);
    }
    setExpandedRows(newExpanded);
  };

  const SortableHeader = ({ children, sortKey, className = "" }) => (
    <TableHead
      className={`cursor-pointer hover:bg-gray-50 ${className}`}
      onClick={() => handleSort(sortKey)}
    >
      <div className="flex items-center space-x-1">
        <span>{children}</span>
        {sortConfig.key === sortKey &&
          (sortConfig.direction === "asc" ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          ))}
      </div>
    </TableHead>
  );

  if (loading && (!salesRecords || salesRecords.length === 0)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="mr-2 h-5 w-5" />
            Detailed Sales Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(10)].map((_, index) => (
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

  if (!salesRecords || salesRecords.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="mr-2 h-5 w-5" />
            Detailed Sales Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No sales records found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              No detailed sales data available.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
          <CardTitle className="flex items-center">
            <FileText className="mr-2 h-5 w-5" />
            Detailed Sales Records
            <Badge variant="secondary" className="ml-2">
              {salesRecords.length} records
            </Badge>
          </CardTitle>

          {/* Search */}
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search orders, products..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <SortableHeader sortKey="order_number">Order</SortableHeader>
                <SortableHeader sortKey="product_title">Product</SortableHeader>
                <SortableHeader sortKey="delivered_at" className="text-right">
                  Date
                </SortableHeader>
                <SortableHeader sortKey="quantity" className="text-right">
                  Qty
                </SortableHeader>
                <SortableHeader sortKey="total_revenue" className="text-right">
                  Revenue
                </SortableHeader>
                <SortableHeader sortKey="payment_mode">Payment</SortableHeader>
                <SortableHeader sortKey="delivery_region">
                  Region
                </SortableHeader>
                <SortableHeader sortKey="sale_status">Status</SortableHeader>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {salesRecords.map((record, index) => {
                const isExpanded = expandedRows.has(record.id);

                return (
                  <React.Fragment key={record.id || index}>
                    <TableRow
                      key={record.id || index}
                      className="hover:bg-gray-50"
                    >
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleRowExpansion(record.id)}
                          className="h-6 w-6 p-0"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-blue-600">
                            #{record.order_number}
                          </span>
                          <span className="text-xs text-gray-500">
                            {record.customer_id?.slice(-8) || "Guest"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="max-w-48">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {record.product_title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {record.product_category || "Uncategorized"}
                          </p>
                          {record.product_sku && (
                            <p className="text-xs text-gray-400">
                              SKU: {record.product_sku}
                            </p>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex flex-col items-end">
                          <span className="text-sm font-medium">
                            {formatDate(record.delivered_at)}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatDateTime(record.ordered_at)}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <span className="text-sm font-medium">
                          {record.quantity}
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex flex-col items-end">
                          <span className="text-sm font-medium text-green-600">
                            {formatCurrency(record.total_revenue)}
                          </span>
                          {record.item_discount_amount > 0 && (
                            <span className="text-xs text-gray-500 line-through">
                              {formatCurrency(record.total_item_price)}
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center space-x-1">
                          {getPaymentModeIcon(record.payment_mode)}
                          <span className="text-sm capitalize">
                            {record.payment_mode?.toUpperCase() || "N/A"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span className="text-sm">
                            {record.delivery_region || "Unknown"}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col space-y-1">
                          <Badge
                            variant="outline"
                            className={getStatusColor(record.sale_status)}
                          >
                            {record.sale_status}
                          </Badge>

                          {record.is_returned && (
                            <div className="flex items-center text-xs text-red-600">
                              <RotateCcw className="mr-1 h-3 w-3" />
                              Returned
                            </div>
                          )}

                          {record.is_refunded && (
                            <div className="flex items-center text-xs text-yellow-600">
                              <RefreshCw className="mr-1 h-3 w-3" />
                              Refunded
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>

                    {/* Expanded Row Details */}
                    {isExpanded && (
                      <TableRow className="bg-gray-50">
                        <TableCell colSpan={10}>
                          <div className="p-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                              {/* Order Details */}
                              <div className="space-y-2">
                                <h4 className="font-medium text-gray-900">
                                  Order Details
                                </h4>
                                <div className="space-y-1">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">
                                      Subtotal:
                                    </span>
                                    <span>
                                      {formatCurrency(
                                        record.order_subtotal_amount
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">
                                      Shipping:
                                    </span>
                                    <span>
                                      {formatCurrency(
                                        record.order_shipping_amount
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Tax:</span>
                                    <span>
                                      {formatCurrency(record.order_tax_amount)}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">
                                      Discount:
                                    </span>
                                    <span className="text-red-600">
                                      -
                                      {formatCurrency(
                                        record.order_discount_amount
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex justify-between font-medium pt-1 border-t">
                                    <span>Total:</span>
                                    <span>
                                      {formatCurrency(
                                        record.order_total_amount
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Product Variations */}
                              {record.variation_details &&
                                Object.keys(record.variation_details).length >
                                  0 && (
                                  <div className="space-y-2">
                                    <h4 className="font-medium text-gray-900">
                                      Product Variations
                                    </h4>
                                    <div className="space-y-1">
                                      {Object.entries(
                                        record.variation_details
                                      ).map(([key, value]) => (
                                        <div
                                          key={key}
                                          className="flex justify-between"
                                        >
                                          <span className="text-gray-600 capitalize">
                                            {key}:
                                          </span>
                                          <span>{value}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                              {/* Delivery & Return Info */}
                              <div className="space-y-2">
                                <h4 className="font-medium text-gray-900">
                                  Delivery & Returns
                                </h4>
                                <div className="space-y-1">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">
                                      Delivery Status:
                                    </span>
                                    <Badge
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {record.delivery_status}
                                    </Badge>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">
                                      Delivery Mode:
                                    </span>
                                    <span>
                                      {record.delivery_mode || "Standard"}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">
                                      Country:
                                    </span>
                                    <span>{record.delivery_country}</span>
                                  </div>

                                  {record.is_returned && (
                                    <>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">
                                          Return Reason:
                                        </span>
                                        <span className="text-red-600">
                                          {record.return_reason ||
                                            "Not specified"}
                                        </span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">
                                          Returned At:
                                        </span>
                                        <span>
                                          {formatDateTime(record.returned_at)}
                                        </span>
                                      </div>
                                    </>
                                  )}

                                  {record.is_refunded && (
                                    <>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">
                                          Refund Amount:
                                        </span>
                                        <span className="text-yellow-600">
                                          {formatCurrency(record.refund_amount)}
                                        </span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">
                                          Refund Status:
                                        </span>
                                        <Badge
                                          variant="outline"
                                          className="text-xs"
                                        >
                                          {record.refund_status}
                                        </Badge>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">
                                          Refunded At:
                                        </span>
                                        <span>
                                          {formatDateTime(record.refunded_at)}
                                        </span>
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination && pagination.hasMore && (
          <div className="mt-6 flex items-center justify-center space-x-4">
            <div className="text-sm text-gray-600">
              Showing {salesRecords.length} of {pagination.totalRecords} records
            </div>
            <Button variant="outline" onClick={onLoadMore} disabled={loading}>
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2" />
                  Loading...
                </>
              ) : (
                "Load More Records"
              )}
            </Button>
          </div>
        )}

        {/* Summary */}
        {salesRecords.length > 0 && (
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {salesRecords.length}
                </p>
                <p className="text-gray-500">Records Shown</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {formatCurrency(
                    salesRecords.reduce(
                      (sum, r) => sum + (r.total_revenue || 0),
                      0
                    )
                  )}
                </p>
                <p className="text-gray-500">Total Revenue</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {salesRecords.reduce((sum, r) => sum + (r.quantity || 0), 0)}
                </p>
                <p className="text-gray-500">Units Sold</p>
              </div>

              <div className="text-center">
                <p className="font-medium text-gray-900">
                  {salesRecords.filter((r) => r.is_returned).length}
                </p>
                <p className="text-gray-500">Returns</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

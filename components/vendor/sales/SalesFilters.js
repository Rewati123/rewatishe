/**
 * Sales Filters Component
 * Provides filtering controls for sales analytics
 */

"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X, Filter, RotateCcw, Calendar } from "lucide-react";
import {
  SALES_DATE_RANGES,
  SALES_STATUS,
  PAYMENT_MODES,
  DELIVERY_STATUS,
} from "@/lib/utils/sales-analytics-utils";

export default function SalesFilters({
  filters,
  onFilterChange,
  onReset,
  loading,
}) {
  const [localFilters, setLocalFilters] = useState(filters);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Update local filters when props change
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  // Handle filter change
  const handleFilterChange = (key, value) => {
    const newFilters = {
      ...localFilters,
      [key]: value === "all" ? null : value,
    };

    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  // Handle date range change
  const handleDateRangeChange = (range) => {
    const newFilters = {
      ...localFilters,
      dateRange: range,
      startDate: null, // Clear custom dates when predefined range is selected
      endDate: null,
    };

    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  // Handle custom date change
  const handleCustomDateChange = (key, value) => {
    const newFilters = {
      ...localFilters,
      [key]: value,
      dateRange: null, // Clear predefined range when custom dates are set
    };

    setLocalFilters(newFilters);
    onFilterChange(newFilters);
  };

  // Reset all filters
  const handleReset = () => {
    const resetFilters = {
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
    };

    setLocalFilters(resetFilters);
    onReset();
  };

  // Get active filter count
  const getActiveFilterCount = () => {
    let count = 0;
    if (localFilters.saleStatus) count++;
    if (localFilters.paymentMode) count++;
    if (localFilters.deliveryStatus) count++;
    if (localFilters.region) count++;
    if (localFilters.category) count++;
    if (localFilters.isReturned !== null) count++;
    if (localFilters.isRefunded !== null) count++;
    if (localFilters.searchTerm) count++;
    if (localFilters.startDate || localFilters.endDate) count++;
    return count;
  };

  const activeFilterCount = getActiveFilterCount();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center">
            <Filter className="mr-2 h-5 w-5" />
            Filters
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFilterCount}
              </Badge>
            )}
          </CardTitle>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              {showAdvanced ? "Basic" : "Advanced"}
            </Button>
            {activeFilterCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={loading}
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Basic Filters - Always Visible */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 p-1">
          {/* Date Range */}
          <div className="space-y-2 ">
            <Label htmlFor="dateRange">Date Range</Label>
            <Select
              value={localFilters.dateRange || ""}
              onValueChange={handleDateRangeChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SALES_DATE_RANGES.LAST_7_DAYS}>
                  Last 7 Days
                </SelectItem>
                <SelectItem value={SALES_DATE_RANGES.LAST_30_DAYS}>
                  Last 30 Days
                </SelectItem>
                <SelectItem value={SALES_DATE_RANGES.LAST_90_DAYS}>
                  Last 90 Days
                </SelectItem>
                <SelectItem value={SALES_DATE_RANGES.THIS_MONTH}>
                  This Month
                </SelectItem>
                <SelectItem value={SALES_DATE_RANGES.LAST_MONTH}>
                  Last Month
                </SelectItem>
                <SelectItem value={SALES_DATE_RANGES.THIS_QUARTER}>
                  This Quarter
                </SelectItem>
                <SelectItem value={SALES_DATE_RANGES.LAST_QUARTER}>
                  Last Quarter
                </SelectItem>
                <SelectItem value={SALES_DATE_RANGES.THIS_YEAR}>
                  This Year
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Sale Status */}
          <div className="space-y-2">
            <Label htmlFor="saleStatus">Sale Status</Label>
            <Select
              value={localFilters.saleStatus || ""}
              onValueChange={(value) => handleFilterChange("saleStatus", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value={SALES_STATUS.COMPLETED}>
                  Completed
                </SelectItem>
                <SelectItem value={SALES_STATUS.RETURNED}>Returned</SelectItem>
                <SelectItem value={SALES_STATUS.REFUNDED}>Refunded</SelectItem>
                <SelectItem value={SALES_STATUS.DISPUTED}>Disputed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Payment Mode */}
          <div className="space-y-2">
            <Label htmlFor="paymentMode">Payment Mode</Label>
            <Select
              value={localFilters.paymentMode || ""}
              onValueChange={(value) =>
                handleFilterChange("paymentMode", value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All modes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modes</SelectItem>
                <SelectItem value={PAYMENT_MODES.COD}>
                  Cash on Delivery
                </SelectItem>
                <SelectItem value={PAYMENT_MODES.ONLINE}>
                  Online Payment
                </SelectItem>
                <SelectItem value={PAYMENT_MODES.UPI}>UPI</SelectItem>
                <SelectItem value={PAYMENT_MODES.CARD}>Card</SelectItem>
                <SelectItem value={PAYMENT_MODES.WALLET}>Wallet</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Search */}
          <div className="space-y-2">
            <Label htmlFor="search">Search</Label>
            <Input
              id="search"
              placeholder="Search orders, products..."
              value={localFilters.searchTerm || ""}
              onChange={(e) => handleFilterChange("searchTerm", e.target.value)}
            />
          </div>
        </div>

        {/* Custom Date Range */}
        {!localFilters.dateRange && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-blue-50 rounded-lg">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={localFilters.startDate || ""}
                onChange={(e) =>
                  handleCustomDateChange("startDate", e.target.value)
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={localFilters.endDate || ""}
                onChange={(e) =>
                  handleCustomDateChange("endDate", e.target.value)
                }
              />
            </div>
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">
              Advanced Filters
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-1">
              {/* Delivery Status */}
              <div className="space-y-2">
                <Label htmlFor="deliveryStatus">Delivery Status</Label>
                <Select
                  value={localFilters.deliveryStatus || ""}
                  onValueChange={(value) =>
                    handleFilterChange("deliveryStatus", value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value={DELIVERY_STATUS.DELIVERED}>
                      Delivered
                    </SelectItem>
                    <SelectItem value={DELIVERY_STATUS.IN_TRANSIT}>
                      In Transit
                    </SelectItem>
                    <SelectItem value={DELIVERY_STATUS.SHIPPED}>
                      Shipped
                    </SelectItem>
                    <SelectItem value={DELIVERY_STATUS.CANCELLED}>
                      Cancelled
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Region */}
              <div className="space-y-2">
                <Label htmlFor="region">Region</Label>
                <Input
                  id="region"
                  placeholder="State/Province"
                  value={localFilters.region || ""}
                  onChange={(e) => handleFilterChange("region", e.target.value)}
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  placeholder="Product category"
                  value={localFilters.category || ""}
                  onChange={(e) =>
                    handleFilterChange("category", e.target.value)
                  }
                />
              </div>

              {/* Returns Filter */}
              <div className="space-y-2">
                <Label htmlFor="returns">Returns</Label>
                <Select
                  value={localFilters.isReturned?.toString() || ""}
                  onValueChange={(value) =>
                    handleFilterChange(
                      "isReturned",
                      value === "" ? null : value === "true"
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All orders" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Orders</SelectItem>
                    <SelectItem value="true">Returned Only</SelectItem>
                    <SelectItem value="false">Not Returned</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Refunds Filter */}
              <div className="space-y-2">
                <Label htmlFor="refunds">Refunds</Label>
                <Select
                  value={localFilters.isRefunded?.toString() || ""}
                  onValueChange={(value) =>
                    handleFilterChange(
                      "isRefunded",
                      value === "" ? null : value === "true"
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All orders" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Orders</SelectItem>
                    <SelectItem value="true">Refunded Only</SelectItem>
                    <SelectItem value="false">Not Refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* Active Filters Display */}
        {activeFilterCount > 0 && (
          <div className="border-t pt-4">
            <div className="flex flex-wrap gap-2">
              <span className="text-sm font-medium text-gray-600">
                Active filters:
              </span>

              {localFilters.saleStatus && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Status: {localFilters.saleStatus}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("saleStatus", null)}
                  />
                </Badge>
              )}

              {localFilters.paymentMode && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Payment: {localFilters.paymentMode}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("paymentMode", null)}
                  />
                </Badge>
              )}

              {localFilters.deliveryStatus && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Delivery: {localFilters.deliveryStatus}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("deliveryStatus", null)}
                  />
                </Badge>
              )}

              {localFilters.region && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Region: {localFilters.region}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("region", null)}
                  />
                </Badge>
              )}

              {localFilters.category && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Category: {localFilters.category}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("category", null)}
                  />
                </Badge>
              )}

              {localFilters.isReturned !== null && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Returns: {localFilters.isReturned ? "Yes" : "No"}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("isReturned", null)}
                  />
                </Badge>
              )}

              {localFilters.isRefunded !== null && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Refunds: {localFilters.isRefunded ? "Yes" : "No"}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("isRefunded", null)}
                  />
                </Badge>
              )}

              {localFilters.searchTerm && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Search: "{localFilters.searchTerm}"
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleFilterChange("searchTerm", "")}
                  />
                </Badge>
              )}

              {(localFilters.startDate || localFilters.endDate) && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Custom Range
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => {
                      handleCustomDateChange("startDate", "");
                      handleCustomDateChange("endDate", "");
                    }}
                  />
                </Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// Icons
import { Search, Filter, X, Calendar, RefreshCw, Package } from "lucide-react";

// Utils
import { ORDER_STATUS } from "@/lib/utils/orders/constants";
import { getStatusDisplay } from "@/lib/utils/orders/formatters";

export function VendorOrdersFilters({
  filters = {},
  onFilterChange,
  loading = false,
  vendorOrders = [],
}) {
  const [localFilters, setLocalFilters] = useState({
    status: null,
    date_from: null,
    date_to: null,
    order_number: null,
    ...filters,
  });

  const handleFilterUpdate = (key, value) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    const apiFilters = {
      status: newFilters.status,
      date_from: newFilters.date_from,
      date_to: newFilters.date_to,
      order_number: newFilters.order_number,
    };
    onFilterChange(apiFilters);
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      status: null,
      date_from: null,
      date_to: null,
      order_number: null,
    };
    setLocalFilters(clearedFilters);
    onFilterChange(clearedFilters);
  };

  const getActiveFilterCount = () => {
    return Object.values(localFilters).filter(
      (value) => value !== null && value !== ""
    ).length;
  };

  const activeFilterCount = getActiveFilterCount();

  const getAvailableStatuses = () => {
    if (!vendorOrders || vendorOrders.length === 0) return [];

    const uniqueStatuses = new Set();

    vendorOrders.forEach((order) => {
      if (order.item_status) {
        uniqueStatuses.add(order.item_status);
      }
      if (order.order_items) {
        order.order_items.forEach((item) => {
          if (item.item_status) {
            uniqueStatuses.add(item.item_status);
          }
        });
      }
    });

    return Array.from(uniqueStatuses).filter((status) =>
      Object.values(ORDER_STATUS).includes(status)
    );
  };

  const availableStatuses = getAvailableStatuses();

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-lg">Filters</CardTitle>
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFilterCount} active
              </Badge>
            )}
          </div>
          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              className="text-muted-foreground hover:text-foreground"
              disabled={loading}
            >
              <X className="h-4 w-4 mr-1" />
              Clear All
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Order Number Search */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1">
              <Package className="h-4 w-4" />
              Order Number
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search orders..."
                value={localFilters.order_number || ""}
                onChange={(e) =>
                  handleFilterUpdate("order_number", e.target.value)
                }
                className="pl-10"
                disabled={loading}
              />
            </div>
          </div>

          {/* Order Item Status Filter */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Status</label>
            <Select
              value={localFilters.status || "all"}
              onValueChange={(value) =>
                handleFilterUpdate("status", value === "all" ? null : value)
              }
              disabled={loading}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {availableStatuses.map((status) => {
                  const statusDisplay = getStatusDisplay(status);
                  return (
                    <SelectItem key={status} value={status}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium">
                          {statusDisplay.label}
                        </span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Date Range From */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Date Range
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={localFilters.date_from || ""}
                onChange={(e) =>
                  handleFilterUpdate("date_from", e.target.value)
                }
                disabled={loading}
                placeholder="From"
              />
              <Input
                type="date"
                value={localFilters.date_to || ""}
                onChange={(e) => handleFilterUpdate("date_to", e.target.value)}
                min={localFilters.date_from || undefined}
                disabled={loading}
                placeholder="To"
              />
            </div>
          </div>
        </div>

        {/* Active Filters Display */}
        {activeFilterCount > 0 && (
          <>
            <Separator />
            <div className="space-y-2">
              <p className="text-sm font-medium">Active Filters:</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(localFilters).map(([key, value]) => {
                  if (!value) return null;

                  let displayValue = value;
                  let displayKey = key.replace("_", " ");

                  if (key === "status") {
                    displayValue = getStatusDisplay(value).label;
                    displayKey = "Status";
                  }

                  return (
                    <Badge
                      key={key}
                      variant="secondary"
                      className="flex items-center gap-1"
                    >
                      <span className="capitalize">
                        {displayKey}: {displayValue}
                      </span>
                      <button
                        onClick={() => handleFilterUpdate(key, null)}
                        className="ml-1 hover:bg-muted rounded-full p-0.5"
                        disabled={loading}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Quick Filter Buttons */}
        <Separator />
        <div className="space-y-2">
          <p className="text-sm font-medium">Quick Filters:</p>
          <div className="flex flex-wrap gap-2">
            {/* Quick status filters */}
            {availableStatuses.map((status) => {
              const statusDisplay = getStatusDisplay(status);
              return (
                <Button
                  key={status}
                  variant="outline"
                  size="sm"
                  onClick={() => handleFilterUpdate("status", status)}
                  className={`${
                    localFilters.status === status ? "bg-accent" : ""
                  } flex items-center gap-1`}
                  disabled={loading}
                >
                  {statusDisplay.label}
                </Button>
              );
            })}

            {/* Date range quick filters */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const today = new Date();
                const lastWeek = new Date(
                  today.getTime() - 7 * 24 * 60 * 60 * 1000
                );
                handleFilterUpdate(
                  "date_from",
                  lastWeek.toISOString().split("T")[0]
                );
                handleFilterUpdate(
                  "date_to",
                  today.toISOString().split("T")[0]
                );
              }}
              disabled={loading}
            >
              <Calendar className="h-4 w-4 mr-1" />
              Last 7 Days
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const today = new Date();
                const lastMonth = new Date(
                  today.getTime() - 30 * 24 * 60 * 60 * 1000
                );
                handleFilterUpdate(
                  "date_from",
                  lastMonth.toISOString().split("T")[0]
                );
                handleFilterUpdate(
                  "date_to",
                  today.toISOString().split("T")[0]
                );
              }}
              disabled={loading}
            >
              <Calendar className="h-4 w-4 mr-1" />
              Last 30 Days
            </Button>
          </div>
        </div>

        {/* Loading indicator */}
        {loading && (
          <div className="flex items-center justify-center py-2">
            <RefreshCw className="h-4 w-4 animate-spin mr-2" />
            <span className="text-sm text-muted-foreground">
              Applying filters...
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default VendorOrdersFilters;

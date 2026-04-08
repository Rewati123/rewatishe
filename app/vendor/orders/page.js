"use client";

import { useState, useEffect, useCallback } from "react";
import { useVendorOrderStore } from "@/stores/vendorOrderStore";
import useShopStore from "@/stores/shopStore";
import { useVendorProtection } from "@/hooks/useRouteProtection";

// Components
import VendorOrdersTable from "@/components/orders/VendorOrdersTable";
import { VendorOrderDetailsDialog } from "@/components/orders/VendorOrderDetailsDialog";
import { VendorOrdersFilters } from "@/components/orders/VendorOrdersFilters";
import { VendorOrdersLoading } from "@/components/orders/VendorOrdersLoading";
import { VendorOrdersEmpty } from "@/components/orders/VendorOrdersEmpty";
import { VendorOrdersError } from "@/components/orders/VendorOrdersError";

// UI Components
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function VendorOrdersPage() {
  const { isAuthorized, isChecking, user } = useVendorProtection({
    requireVerification: true,
  });

  // Stores
  const {
    vendorOrders,
    loading,
    error,
    vendorFilters,
    vendorPagination,
    fetchVendorOrders,
    updateOrderItemStatus,
    searchVendorOrders,
    setVendorFilters,
    setVendorPagination,
    clearVendorData,
  } = useVendorOrderStore();

  const { currentShop } = useShopStore();

  // Local State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [filterTimeout, setFilterTimeout] = useState(null);
  const [showContent, setShowContent] = useState(false);

  // Add 100ms delay before showing content
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Memoized fetch function
  const fetchOrdersWithFilters = useCallback(
    async (shopId, filters, pagination) => {
      try {
        await fetchVendorOrders(shopId, {
          ...filters,
          ...pagination,
        });
      } catch (error) {
        console.error("❌ Error fetching vendor orders:", error);
      }
    },
    [fetchVendorOrders]
  );

  // Initialize data on component mount
  useEffect(() => {
    const initializeVendorOrders = async () => {
      if (!user?.id || isInitialized || !currentShop?.id) return;

      try {
        // Shop data comes from vendor layout cache
        const shopId = currentShop.id;
        await fetchOrdersWithFilters(shopId, vendorFilters, vendorPagination);
        setIsInitialized(true);
      } catch (error) {
        console.error("❌ Error initializing vendor orders:", error);
        setIsInitialized(true); // Mark as initialized to prevent retry loops
      }
    };

    if (isAuthorized && user?.id && !isInitialized && currentShop?.id) {
      initializeVendorOrders();
    }

    return () => {
      if (filterTimeout) {
        clearTimeout(filterTimeout);
      }
    };
  }, [
    isAuthorized,
    user?.id,
    currentShop?.id,
    isInitialized,
    fetchOrdersWithFilters,
    vendorFilters,
    vendorPagination,
    filterTimeout,
  ]);

  // Handle filter changes with debouncing
  const handleFilterChange = useCallback(
    (newFilters) => {
      if (!currentShop?.id) return;

      if (filterTimeout) {
        clearTimeout(filterTimeout);
      }

      setVendorFilters(newFilters);

      const timeout = setTimeout(async () => {
        await fetchOrdersWithFilters(
          currentShop.id,
          newFilters,
          vendorPagination
        );
      }, 300);

      setFilterTimeout(timeout);
    },
    [currentShop?.id, vendorPagination, fetchOrdersWithFilters, filterTimeout]
  );

  // Handle pagination changes
  const handlePaginationChange = useCallback(
    async (newPagination) => {
      if (!currentShop?.id) return;

      setVendorPagination(newPagination);
      await fetchOrdersWithFilters(
        currentShop.id,
        vendorFilters,
        newPagination
      );
    },
    [currentShop?.id, vendorFilters, fetchOrdersWithFilters]
  );

  // Handle order status updates
  const handleStatusUpdate = useCallback(
    async (orderItemId, newStatus, note) => {
      try {
        await updateOrderItemStatus(orderItemId, newStatus, note);
        if (currentShop?.id) {
          await fetchOrdersWithFilters(
            currentShop.id,
            vendorFilters,
            vendorPagination
          );
        }
      } catch (error) {
        console.error("❌ Error updating order status:", error);
      }
    },
    [
      currentShop?.id,
      vendorFilters,
      vendorPagination,
      updateOrderItemStatus,
      fetchOrdersWithFilters,
    ]
  );

  // Handle search
  const handleSearch = useCallback(
    async (searchQuery) => {
      if (!currentShop?.id) return;

      await searchVendorOrders(currentShop.id, searchQuery, {
        page: 1,
        limit: 20,
      });
    },
    [currentShop?.id, searchVendorOrders]
  );

  // Handle manual refresh
  const handleRefresh = useCallback(async () => {
    if (!currentShop?.id) return;

    await fetchOrdersWithFilters(
      currentShop.id,
      vendorFilters,
      vendorPagination
    );
  }, [
    currentShop?.id,
    vendorFilters,
    vendorPagination,
    fetchOrdersWithFilters,
  ]);

  // Show loading state while checking authorization or waiting for content
  if (isChecking || !showContent) {
    return <VendorOrdersLoading />;
  }

  // Show error if no shop found
  if (!currentShop) {
    return (
      <div className="container mx-auto py-6">
        <Alert>
          <AlertDescription>
            No shop found. Please contact support if you believe this is an
            error.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Show error state
  if (error) {
    return <VendorOrdersError error={error} onRetry={handleRefresh} />;
  }

  return (
    <div className="w-full p-4 space-y-4 bg-gray-50 min-h-screen">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-800">
          Orders ({vendorOrders.length})
        </h1>
        <Button
          onClick={handleRefresh}
          disabled={loading.vendorOrders}
          variant="outline"
          size="sm"
          className="border-gray-300"
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${
              loading.vendorOrders ? "animate-spin" : ""
            }`}
          />
          Refresh
        </Button>
      </div>

      <div className="space-y-4">
        <Card className="border border-gray-200 shadow-sm rounded-lg">
          <VendorOrdersFilters
            filters={vendorFilters}
            onFilterChange={handleFilterChange}
            loading={loading.vendorOrders}
            vendorOrders={vendorOrders}
          />
        </Card>

        <Card className="border border-gray-200 shadow-sm rounded-lg p-0 overflow-hidden">
          {loading.vendorOrders ? (
            <VendorOrdersLoading />
          ) : vendorOrders.length === 0 ? (
            <VendorOrdersEmpty />
          ) : (
            <VendorOrdersTable
              orders={vendorOrders}
              onOrderSelect={setSelectedOrder}
              onStatusUpdate={handleStatusUpdate}
              pagination={vendorPagination}
              onPaginationChange={handlePaginationChange}
              loading={loading.updatingStatus}
            />
          )}
        </Card>
      </div>

      {/* Order Details Dialog */}
      {selectedOrder && (
        <VendorOrderDetailsDialog
          order={selectedOrder}
          open={!!selectedOrder}
          onOpenChange={(open) => !open && setSelectedOrder(null)}
          onStatusUpdate={handleStatusUpdate}
        />
      )}
    </div>
  );
}

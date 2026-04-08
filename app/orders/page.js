"use client";

import { useEffect, useState } from "react";
import useCustomerOrderStore from "@/stores/orders/customerOrderStore";
import { useUserProtection } from "@/hooks/useRouteProtection";
import OrdersList from "@/components/orders/OrdersList";
import OrdersFilter from "@/components/orders/OrdersFilter";
import { Package } from "lucide-react";

export default function OrdersPage() {
  const { isAuthorized, isChecking, user } = useUserProtection();

  const {
    customerOrders,
    loading,
    pagination,
    filters,
    fetchCustomerOrders,
    setFilters,
  } = useCustomerOrderStore();

  const [hasLoadedOrders, setHasLoadedOrders] = useState(false);

  // Fetch orders once authorized
  useEffect(() => {
    if (isAuthorized && user && !hasLoadedOrders) {
      fetchCustomerOrders();
      setHasLoadedOrders(true);
    }
  }, [isAuthorized, user, hasLoadedOrders, fetchCustomerOrders]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    fetchCustomerOrders();
  };

  const handlePageChange = (page) => {
    setFilters({ page });
    fetchCustomerOrders();
  };

  // Don't render anything while checking authorization
  if (isChecking) {
    return null;
  }

  // Don't render if not authorized (redirect will happen automatically)
  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Package className="w-8 h-8 text-brand" />
            <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
          </div>
          <p className="text-gray-600">Track and manage your orders</p>
        </div>

        {/* Filters */}
        <OrdersFilter
          filters={filters}
          onFilterChange={handleFilterChange}
          loading={loading.orders}
        />

        {/* Orders List */}
        <OrdersList
          orders={customerOrders}
          loading={loading.orders}
          pagination={pagination}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  );
}

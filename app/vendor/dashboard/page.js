"use client";

/**
 * Vendor Dashboard Page
 * Enhanced dashboard with categorized listings for physical, digital, and service products
 */

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useVendorProtection } from "@/hooks/useRouteProtection";
import useShopStore from "@/stores/shopStore";
import EnhancedVendorDashboard from "@/components/vendor/dashboard/EnhancedVendorDashboard";
import { toast } from "sonner";

function VendorDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthorized, isChecking, user, profile } = useVendorProtection({
    requireVerification: true,
  });
  const { currentShop, isLoadingShop, error: shopError } = useShopStore();

  // Load shop data once when authorized - removed redundant call since layout handles it
  // The vendor layout initializes shop data centrally

  // Handle success toasts
  useEffect(() => {
    const successParam = searchParams.get("success");
    if (successParam === "shop-created") {
      toast.success(
        "🎉 Congratulations! Your shop has been created successfully!"
      );
      router.replace("/vendor/dashboard", undefined, { shallow: true });
    } else if (successParam === "listing-published") {
      toast.success("Listing published successfully!");
      router.replace("/vendor/dashboard", undefined, { shallow: true });
    }
  }, [searchParams, router]);

  // Redirect to shop setup if no shop found (after loading completes)
  useEffect(() => {
    if (!isLoadingShop && !currentShop && !shopError && isAuthorized) {
      router.push("/curate-shop");
    }
  }, [currentShop, isLoadingShop, shopError, isAuthorized, router]);

  // Route protection handles unauthorized access
  if (isChecking || isLoadingShop) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-pink-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return null; // useVendorProtection handles unauthorized access
  }

  if (shopError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading shop: {shopError}</p>
          <button
            onClick={() => {
              window.location.reload(); // Reload page to retry
            }}
            className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!currentShop) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Shop Not Found</p>
          <p className="text-sm text-gray-500 mb-4">
            You need to set up your shop first before accessing the dashboard.
          </p>
          <button
            onClick={() => router.push("/curate-shop")}
            className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700"
          >
            Set Up Shop
          </button>
        </div>
      </div>
    );
  }

  return <EnhancedVendorDashboard />;
}

export default function VendorDashboard() {
  return (
    <Suspense fallback={<div className="p-8">Loading vendor dashboard...</div>}>
      <VendorDashboardContent />
    </Suspense>
  );
}

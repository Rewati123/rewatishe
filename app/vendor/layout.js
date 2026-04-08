"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import useShopStore from "@/stores/shopStore";
import VendorHeader from "@/components/layout/VendorHeader";
import VendorTopHeader from "@/components/layout/VendorTopHeader";
import VendorDeviceModal from "@/components/layout/VendorDeviceModal";

const VendorLayout = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hasInitializedShop, setHasInitializedShop] = useState(false);
  const { user } = useAuth();
  const { getMyShop, currentShop } = useShopStore();

  // Initialize shop data once at layout level to prevent per-page fetches
  useEffect(() => {
    if (user?.id && !hasInitializedShop && !currentShop) {
      setHasInitializedShop(true);
      console.log("🏪 [VendorLayout] Initializing shop data");
      getMyShop();
    }
  }, [user?.id, hasInitializedShop, currentShop, getMyShop]);

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar (desktop + mobile overlay) */}
      <VendorHeader
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col">
        {/* Top header (contains hamburger to open mobile sidebar) */}
        <VendorTopHeader
          onMenuClick={() => setIsSidebarOpen(true)}
          pageTitle={undefined}
        />

        {/* Device modal: shown on mobile/tablet to encourage desktop for vendor dashboard */}
        <VendorDeviceModal />

        {/* Page content */}
        <div className="flex-1 p-4">{children}</div>
      </div>
    </div>
  );
};

export default VendorLayout;

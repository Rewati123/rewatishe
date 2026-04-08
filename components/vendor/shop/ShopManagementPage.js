"use client";

/**
 * Shop Management Page
 * Main page for vendors to manage their shop
 */

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Store, Edit3, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Spinner } from "@/components/ui/spinner";

// Components
import ShopDetailsSection from "./ShopDetailsSection";
import ShopEditModal from "./ShopEditModal";
import ShopDeleteConfirmation from "./ShopDeleteConfirmation";

// Hooks and stores
import { useVendorProtection } from "@/hooks/useRouteProtection";
import useShopStore from "@/stores/shopStore";

// Basic loading component with spinner
const LoadingState = () => (
  <div className="container mx-auto px-4 py-6">
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <Spinner size="lg" />
        <p className="mt-4 text-gray-600">Loading shop...</p>
      </div>
    </div>
  </div>
);

// Error state component
const ErrorState = ({ error, onRetry }) => (
  <div className="container mx-auto px-4 py-6">
    <div className="text-center py-12">
      <div className="text-red-600 mb-2">Error loading shop</div>
      <p className="text-gray-600 mb-4">{error}</p>
      <Button onClick={onRetry} variant="outline">
        Try Again
      </Button>
    </div>
  </div>
);

// No shop state component
const NoShopState = ({ onCreateShop }) => (
  <div className="container mx-auto px-4 py-6">
    <div className="text-center py-12">
      <Store className="w-16 h-16 text-gray-400 mx-auto mb-4" />
      <h2 className="text-xl font-semibold mb-2">No Shop Found</h2>
      <p className="text-gray-600 mb-6">You haven't created a shop yet.</p>
      <Button onClick={onCreateShop}>
        <Plus className="w-4 h-4 mr-2" />
        Create Shop
      </Button>
    </div>
  </div>
);

// Header component
const ShopHeader = ({ shop, onEdit, onDelete }) => (
  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
    <div>
      <h1 className="text-xl sm:text-2xl font-bold flex items-center">
        <Store className="w-5 h-5 sm:w-6 sm:h-6 mr-2" />
        My Shop
      </h1>
      <p className="text-gray-600 text-sm sm:text-base">
        Manage your shop information
      </p>
    </div>
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
      <Button 
        variant="outline" 
        onClick={onEdit}
        className="w-full sm:w-auto justify-center"
      >
        <Edit3 className="w-4 h-4 mr-2" />
        Edit Shop
      </Button>
      <Button 
        variant="destructive" 
        onClick={onDelete}
        className="w-full sm:w-auto justify-center"
      >
        <Trash2 className="w-4 h-4 mr-2" />
        Delete Shop
      </Button>
    </div>
  </div>
);

// Main component
export default function ShopManagementPage() {
  const router = useRouter();
  const { toast } = useToast();

  // Protection hook
  const { isAuthorized, isChecking } = useVendorProtection({
    requireVerification: true,
  });

  // Store state
  const { currentShop, getMyShop, isLoadingShop, error } = useShopStore();

  // Local state
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Load shop data
  useEffect(() => {
    if (isAuthorized) {
      loadShopData();
    }
  }, [isAuthorized]);

  const loadShopData = async () => {
    try {
      await getMyShop();
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load shop information",
        variant: "destructive",
      });
    }
  };

  // Handlers
  const handleCreateShop = () => router.push("/basic-shop");
  const handleEditShop = () => setShowEditModal(true);
  const handleDeleteShop = () => setShowDeleteModal(true);

  // Loading state
  if (isChecking || isLoadingShop) {
    return <LoadingState />;
  }

  // Not authorized
  if (!isAuthorized) {
    return null;
  }

  // Error state
  if (error) {
    return <ErrorState error={error} onRetry={loadShopData} />;
  }

  // No shop state
  if (!currentShop) {
    return <NoShopState onCreateShop={handleCreateShop} />;
  }

  // Main render
  return (
    <div className="container mx-auto px-4 py-6">
      {/* Header */}
      <ShopHeader
        shop={currentShop}
        onEdit={handleEditShop}
        onDelete={handleDeleteShop}
      />

      {/* Shop Details */}
      <div className="space-y-6">
        <ShopDetailsSection shop={currentShop} />
      </div>

      {/* Modals */}
      {showEditModal && (
        <ShopEditModal
          shop={currentShop}
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {showDeleteModal && (
        <ShopDeleteConfirmation
          shop={currentShop}
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
        />
      )}
    </div>
  );
}

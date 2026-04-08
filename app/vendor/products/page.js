"use client";

import { useEffect, useState, useCallback } from "react";
import { useListingsStore } from "@/stores/listingsStore";
import useShopStore from "@/stores/shopStore";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import useDiscountStore from "@/stores/orders/discountStore";
import { useAuth } from "@/hooks/useAuth";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ListingFilters } from "@/components/listing/ProductFilters";
import { ProductList } from "@/components/listing/ProductList";
import { Spinner } from "@/components/ui/spinner";
import { X, Package, Grid3X3 } from "lucide-react";
import { getListingTypeInfo } from "@/lib/utils/listing-utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CreateListing from "@/components/listing/CreateListing";
import EditListing from "@/components/listing/EditListing";
import ShopSectionsManager from "@/components/vendor/shop/ShopSectionsManager";
import ListingProfileModal from "@/components/listing/ListingProfileModal";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";
import { toast } from "sonner";

export default function VendorProductPage() {
  const { user } = useAuth();
  const {
    listings,
    isLoading,
    error,
    fetchShopListings,
    fetchListingDetails,
    updateListing,
    deleteListing,
    updateListingStock,
    setFilters,
    clearFilters,
    resetPagination,
  } = useListingsStore();

  const { currentShop } = useShopStore();

  // Business Marketplace Store for return policies
  const {
    fetchReturnPolicies,
    fetchListingReturnPolicies,
    listingReturnPolicies: storeListingReturnPolicies, // Get the map directly from store
    fetchDeliveryProfiles,
    fetchListingDeliveryProfiles,
    listingDeliveryProfiles: storeListingDeliveryProfiles,
    clearError: clearMarketplaceError,
  } = useBusinessMarketplaceStore();

  // Discount Store for discount management
  const { getListingDiscounts } = useDiscountStore();

  // Component state
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [showEditListing, setShowEditListing] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [activeTab, setActiveTab] = useState("products");
  const [showContent, setShowContent] = useState(false);
  const [hasAttemptedShopLoad, setHasAttemptedShopLoad] = useState(false);

  // Profile modal state (return / delivery)
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [showProfileModalType, setShowProfileModalType] = useState("return");

  // Discounts data state for ProductList (kept as local state)
  const [listingDiscounts, setListingDiscounts] = useState({});

  // Get current shop utilities for currency formatting
  const shopUtils = getCurrentShopUtils(currentShop);

  // Add 100ms delay before showing content
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Shop data is loaded by vendor layout - removed redundant fetch

  // Fetch return policies for all listings
  const fetchAllListingReturnPolicies = useCallback(
    async (listingsArray) => {
      if (!listingsArray?.length) {
        return;
      }

      // Fetch policies for each listing - store will handle the map internally
      await Promise.all(
        listingsArray.map(async (listing) => {
          try {
            await fetchListingReturnPolicies(listing.id);
          } catch (error) {
            console.error(
              `Error fetching return policies for listing ${listing.id}:`,
              error,
            );
          }
        }),
      );
    },
    [fetchListingReturnPolicies],
  );

  // Fetch delivery profiles for all listings
  const fetchAllListingDeliveryProfiles = useCallback(
    async (listingsArray) => {
      if (!listingsArray?.length) return;

      await Promise.all(
        listingsArray.map(async (listing) => {
          try {
            await fetchListingDeliveryProfiles(listing.id);
          } catch (error) {
            console.error(
              `Error fetching delivery profiles for listing ${listing.id}:`,
              error,
            );
          }
        }),
      );
    },
    [fetchListingDeliveryProfiles],
  );

  // Fetch discounts for all listings
  const fetchAllListingDiscounts = useCallback(
    async (listingsArray) => {
      if (!listingsArray?.length) {
        setListingDiscounts({});
        return;
      }

      const discountsPromises = listingsArray.map(async (listing) => {
        try {
          const result = await getListingDiscounts(listing.id, true);
          // Get the first active discount if available
          const activeDiscount =
            result.success && result.data?.length > 0 ? result.data[0] : null;
          return {
            listingId: listing.id,
            discount: activeDiscount,
          };
        } catch (error) {
          console.error(
            `Error fetching discount for listing ${listing.id}:`,
            error,
          );
          return {
            listingId: listing.id,
            discount: null,
          };
        }
      });

      try {
        const discountsArray = await Promise.all(discountsPromises);
        const discountsMap = discountsArray.reduce((acc, data) => {
          if (data.discount) {
            acc[data.listingId] = data.discount;
          }
          return acc;
        }, {});

        setListingDiscounts(discountsMap);
      } catch (error) {
        console.error("Error loading listing discounts:", error);
        setListingDiscounts({});
      }
    },
    [getListingDiscounts],
  );

  // Fetch listings when shop is available and on products tab
  useEffect(() => {
    if (currentShop?.id && activeTab === "products") {
      fetchShopListings(currentShop.id);
    }
  }, [currentShop?.id, fetchShopListings, activeTab]);

  // Fetch return policies whenever listings change
  useEffect(() => {
    if (listings?.length > 0 && activeTab === "products") {
      fetchAllListingReturnPolicies(listings);
      fetchAllListingDeliveryProfiles(listings);
      fetchAllListingDiscounts(listings);
    } else {
      // Only clear discounts local state (return/delivery profiles are in store now)
      setListingDiscounts({});
    }
  }, [
    listings,
    activeTab,
    fetchAllListingReturnPolicies,
    fetchAllListingDeliveryProfiles,
    fetchAllListingDiscounts,
  ]);

  // Pre-load return policies when shop is available
  useEffect(() => {
    if (currentShop?.id) {
      fetchReturnPolicies(currentShop.id);
      // Pre-load delivery profiles as well
      fetchDeliveryProfiles(currentShop.id);
    }
  }, [currentShop?.id, fetchReturnPolicies, fetchDeliveryProfiles]);

  // Listing filter handlers
  const handleFilter = useCallback(
    (filters) => {
      resetPagination();
      setFilters(filters);
      const mappedFilters = {
        listingType: filters.listing_type,
        minPrice: filters.min_price,
        maxPrice: filters.max_price,
        listingStatus: filters.listing_status,
        isActive: filters.is_active,
        searchTerm: filters.search_term,
        limit: 50,
        offset: 0,
      };
      fetchShopListings(currentShop.id, mappedFilters);
    },
    [resetPagination, setFilters, fetchShopListings, currentShop?.id],
  );

  const handleClearFilters = useCallback(() => {
    clearFilters();
    fetchShopListings(currentShop.id);
  }, [clearFilters, fetchShopListings, currentShop?.id]);

  // Listing CRUD handlers
  const handleEditListing = useCallback(
    async (listing) => {
      console.log("🔍 Opening edit modal for listing:", listing);

      // If the listing doesn't have full details (images, variations, etc.), fetch them
      if (!listing.images || !listing.variations || !listing.attributes) {
        console.log("📡 Fetching full listing details...");
        toast.loading("Loading listing details...", { id: "fetch-listing" });

        try {
          const result = await fetchListingDetails(listing.id);
          if (result.success) {
            console.log("✅ Full listing details fetched:", result.listing);
            toast.success("Listing loaded", { id: "fetch-listing" });
            setEditingListing(result.listing);
          } else {
            console.error("❌ Failed to fetch listing details:", result.error);
            toast.error("Failed to load listing details", {
              id: "fetch-listing",
            });
            setEditingListing(listing); // Use partial data as fallback
          }
        } catch (error) {
          console.error("❌ Error fetching listing details:", error);
          toast.error("Error loading listing", { id: "fetch-listing" });
          setEditingListing(listing); // Use partial data as fallback
        }
      } else {
        console.log("✅ Using listing with full details");
        setEditingListing(listing);
      }

      setShowEditListing(true);
    },
    [fetchListingDetails],
  );

  const handleUpdateListing = useCallback(
    async (id, updateData) => {
      const result = await updateListing(id, updateData);
      if (result.success) {
        fetchShopListings(currentShop.id);
        toast.success("Listing updated successfully");
      } else {
        toast.error(result.error || "Failed to update listing");
      }
      return result;
    },
    [updateListing, fetchShopListings, currentShop?.id],
  );

  const handleStatusChange = useCallback(
    async (id, newStatus) => {
      const result = await updateListing(id, {
        listing_status: newStatus,
      });
      if (result.success) {
        fetchShopListings(currentShop.id);
        toast.success(`Status changed to "${newStatus.replace("_", " ")}"`);
      } else {
        toast.error(result.error || "Failed to update status");
      }
      return result;
    },
    [updateListing, fetchShopListings, currentShop?.id],
  );

  const handleListingUpdated = useCallback(() => {
    setShowEditListing(false);
    setEditingListing(null);
    fetchShopListings(currentShop.id);
  }, [fetchShopListings, currentShop?.id]);

  const handleDeleteListing = useCallback(
    async (id) => {
      try {
        const listing = listings.find((l) => l.id === id);
        const listingTitle = listing?.title || "this listing";

        if (
          !window.confirm(
            `Are you sure you want to delete "${listingTitle}"? This action cannot be undone.`,
          )
        ) {
          return { success: false, cancelled: true };
        }

        const result = await deleteListing(id);
        if (result.success) {
          fetchShopListings(currentShop.id);
          toast.success(`"${listingTitle}" has been deleted successfully`);
        } else {
          toast.error(result.error || "Failed to delete listing");
        }
        return result;
      } catch (error) {
        toast.error("An unexpected error occurred while deleting the listing");
        return { success: false, error: error.message };
      }
    },
    [deleteListing, fetchShopListings, currentShop?.id, listings],
  );

  const handleUpdateStock = useCallback(
    async (id, quantityChange) => {
      const result = await updateListingStock(id, quantityChange);
      if (result.success) {
        fetchShopListings(currentShop.id);
        toast.success("Stock updated successfully");
      } else {
        toast.error(result.error || "Failed to update stock");
      }
      return result;
    },
    [updateListingStock, fetchShopListings, currentShop?.id],
  );

  const handleListingCreated = useCallback(() => {
    setShowCreateListing(false);
    fetchShopListings(currentShop.id);
    toast.success("Listing created successfully!");
  }, [fetchShopListings, currentShop?.id]);

  // Return policy management modal handlers
  const handleManageProfiles = useCallback(
    (listing, type = "return") => {
      setSelectedListing(listing);
      setShowProfileModalType(type);
      setShowProfileModal(true);
      clearMarketplaceError();
    },
    [clearMarketplaceError],
  );

  const handleCloseProfileModal = useCallback(() => {
    setShowProfileModal(false);
    setSelectedListing(null);
    clearMarketplaceError();
  }, [clearMarketplaceError]);

  // Custom format price function using shop currency
  const formatPriceWithShopCurrency = useCallback(
    (price) => {
      return shopUtils.formatAmount(price, { decimals: 2 });
    },
    [shopUtils],
  );

  // Tab change handler
  const handleTabChange = useCallback(
    (value) => {
      setActiveTab(value);
      if (showCreateListing) setShowCreateListing(false);
      if (showEditListing) {
        setShowEditListing(false);
        setEditingListing(null);
      }
      if (showProfileModal) handleCloseProfileModal();
    },
    [
      showCreateListing,
      showEditListing,
      showProfileModal,
      handleCloseProfileModal,
    ],
  );

  // Show loading spinner while waiting
  if (!showContent) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <Spinner size="lg" />
          <p className="mt-4 text-sm text-muted-foreground">
            Loading products...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ">
      {/* Tabs Navigation */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        {/* Header: Tabs + Add Button */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
          {/* Tabs Triggers */}
          <TabsList className="flex flex-wrap sm:flex-nowrap gap-2">
            <TabsTrigger
              value="products"
              className="flex items-center gap-1 sm:gap-2 px-3 py-1 sm:px-4 sm:py-2 text-sm sm:text-base"
            >
              <Package className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="truncate">Products ({listings.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="sections"
              className="flex items-center gap-1 sm:gap-2 px-3 py-1 sm:px-4 sm:py-2 text-sm sm:text-base"
            >
              <Grid3X3 className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="truncate">Sections</span>
            </TabsTrigger>
          </TabsList>

          {/* Add Listing Button */}
          {activeTab === "products" && (
            <div className="flex-shrink-0">
              <Button
                variant="default"
                onClick={() => setShowCreateListing(true)}
                disabled={isLoading}
                className="flex items-center gap-1 px-2 sm:px-4 py-1 sm:py-2 text-sm sm:text-base"
              >
                <Package className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="truncate">Add Product</span>
              </Button>
            </div>
          )}
        </div>

        {/* Products Tab Content */}
        <TabsContent value="products" className="space-y-4 sm:space-y-6">
          {/* Listing Filters */}
          <ListingFilters
            onFilter={handleFilter}
            onClearFilters={handleClearFilters}
            isLoading={isLoading}
            currencySymbol={shopUtils.currencySymbol}
          />

          {/* Error Display */}
          {error && (
            <div className="bg-destructive/10 border-l-4 border-destructive p-4 rounded-r-md">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                <div className="flex-shrink-0">
                  <X className="h-5 w-5 text-destructive" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-destructive font-medium">
                    Error Loading Products
                  </p>
                  <p className="text-sm text-destructive mt-1">{error}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fetchShopListings(currentShop.id)}
                >
                  Retry
                </Button>
              </div>
            </div>
          )}

          {/* Product List */}
          <ProductList
            listings={listings}
            isLoading={isLoading}
            onEdit={handleEditListing}
            onDelete={handleDeleteListing}
            onUpdateStock={handleUpdateStock}
            onStatusChange={handleStatusChange}
            onManageReturns={(listing) =>
              handleManageProfiles(listing, "return")
            }
            onManageDelivery={(listing) =>
              handleManageProfiles(listing, "delivery")
            }
            formatPrice={formatPriceWithShopCurrency}
            getTypeInfo={getListingTypeInfo}
            currencyInfo={{
              symbol: shopUtils.currencySymbol,
              code: shopUtils.currency,
              formatAmount: shopUtils.formatAmount,
            }}
            listingReturnPolicies={storeListingReturnPolicies || {}}
            listingDeliveryProfiles={storeListingDeliveryProfiles || {}}
            listingDiscounts={listingDiscounts}
            vendorId={user?.id}
            shopId={currentShop?.id}
            isFiltered={
              Object.keys(useListingsStore.getState().filters || {}).length > 0
            }
          />
        </TabsContent>

        {/* Sections Tab Content */}
        <TabsContent value="sections">
          <ShopSectionsManager />
        </TabsContent>
      </Tabs>

      {/* Create Listing Modal */}
      {showCreateListing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 overflow-y-auto">
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
              <div className="flex-shrink-0 border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Create New Product</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCreateListing(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <ScrollArea className="flex-1 overflow-y-auto">
                <div className="p-6">
                  <CreateListing
                    shopId={currentShop?.id}
                    shopCurrency={shopUtils.currency}
                    currencySymbol={shopUtils.currencySymbol}
                    onSuccess={handleListingCreated}
                    onCancel={() => setShowCreateListing(false)}
                  />
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {showEditListing && editingListing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 overflow-y-auto">
          <div className="relative min-h-screen flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
              <div className="flex-shrink-0 border-b px-6 py-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Edit Product - {editingListing.title}
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowEditListing(false);
                    setEditingListing(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <ScrollArea className="flex-1 overflow-y-auto">
                <div className="p-6">
                  <EditListing
                    listingId={editingListing.id}
                    listing={editingListing}
                    shopId={currentShop?.id}
                    shopCurrency={shopUtils.currency}
                    currencySymbol={shopUtils.currencySymbol}
                    onSuccess={handleListingUpdated}
                    onCancel={() => {
                      setShowEditListing(false);
                      setEditingListing(null);
                    }}
                  />
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      )}

      {/* Return Policy Management Modal */}
      {showProfileModal && selectedListing && (
        <ListingProfileModal
          listing={selectedListing}
          type={showProfileModalType}
          onClose={handleCloseProfileModal}
        />
      )}
    </div>
  );
}

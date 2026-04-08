"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useListingsStore } from "@/stores/listingsStore";
import useShopStore from "@/stores/shopStore";
import { LISTING_TYPES, LISTING_TYPE_OPTIONS, getListingTypeInfo } from "@/lib/utils/listing-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Package,
  Download,
  Wrench,
  Plus,
  TrendingUp,
  ShoppingCart
} from "lucide-react";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ListingCard from "./ListingCard";

/**
 * Categorized Listings Panel Component
 * Displays vendor listings organized by type: Physical, Digital, Services
 */
export default function CategorizedListingsPanel() {
  const router = useRouter();
  const {
    listings,
    isLoading,
    error,
    fetchShopListings,
    updateListing,
    deleteListing,
  } = useListingsStore();

  const { currentShop } = useShopStore();
  const shopUtils = useMemo(() => getCurrentShopUtils(currentShop), [currentShop]);

  // Memoized categorized listings
  const categorizedListings = useMemo(() => ({
    [LISTING_TYPES.PHYSICAL]: listings.filter(listing => listing.listing_type === LISTING_TYPES.PHYSICAL),
    [LISTING_TYPES.DIGITAL]: listings.filter(listing => listing.listing_type === LISTING_TYPES.DIGITAL),
    [LISTING_TYPES.SERVICE]: listings.filter(listing => listing.listing_type === LISTING_TYPES.SERVICE),
  }), [listings]);

  // Memoized statistics for each category
  const categoryStats = useMemo(() => ({
    [LISTING_TYPES.PHYSICAL]: {
      total: categorizedListings[LISTING_TYPES.PHYSICAL].length,
      active: categorizedListings[LISTING_TYPES.PHYSICAL].filter(l => l.listing_status === 'active').length,
      totalRevenue: categorizedListings[LISTING_TYPES.PHYSICAL].reduce((sum, l) => sum + (l.price * (l.quantity || 0)), 0),
    },
    [LISTING_TYPES.DIGITAL]: {
      total: categorizedListings[LISTING_TYPES.DIGITAL].length,
      active: categorizedListings[LISTING_TYPES.DIGITAL].filter(l => l.listing_status === 'active').length,
      totalRevenue: categorizedListings[LISTING_TYPES.DIGITAL].reduce((sum, l) => sum + (l.price * (l.quantity || 0)), 0),
    },
    [LISTING_TYPES.SERVICE]: {
      total: categorizedListings[LISTING_TYPES.SERVICE].length,
      active: categorizedListings[LISTING_TYPES.SERVICE].filter(l => l.listing_status === 'active').length,
      totalRevenue: categorizedListings[LISTING_TYPES.SERVICE].reduce((sum, l) => sum + (l.price || 0), 0),
    },
  }), [categorizedListings]);

  // Fetch listings on component mount
  useEffect(() => {
    if (currentShop?.id) {
      fetchShopListings(currentShop.id);
    }
  }, [currentShop?.id, fetchShopListings]);

  // Handle edit listing
  const handleEditListing = useCallback((listing) => {
    router.push(`/vendor/products/${listing.id}`);
  }, [router]);

  // Handle delete listing
  const handleDeleteListing = useCallback(async (listing) => {
    if (window.confirm(`Are you sure you want to delete "${listing.title}"?`)) {
      const result = await deleteListing(listing.id);
      if (result.success) {
        toast.success("Listing deleted successfully");
        if (currentShop?.id) {
          fetchShopListings(currentShop.id);
        }
      } else {
        toast.error(result.error || "Failed to delete listing");
      }
    }
  }, [deleteListing, fetchShopListings, currentShop?.id]);

  // Handle toggle listing status
  const handleToggleStatus = useCallback(async (listing) => {
    const newStatus = listing.listing_status === 'active' ? 'paused' : 'active';
    const result = await updateListing(listing.id, { listing_status: newStatus });
    if (result.success) {
      toast.success(`Listing ${newStatus === 'active' ? 'activated' : 'paused'} successfully`);
      if (currentShop?.id) {
        fetchShopListings(currentShop.id);
      }
    } else {
      toast.error(result.error || "Failed to update listing");
    }
  }, [updateListing, fetchShopListings, currentShop?.id]);

  // Get type info for rendering
  const getTypeInfo = useCallback((type) => {
    return LISTING_TYPE_OPTIONS.find(option => option.value === type) || {};
  }, []);

  // Memoized render listing card
  const renderListingCard = useCallback((listing) => (
    <ListingCard
      key={listing.id}
      listing={listing}
      shopUtils={shopUtils}
      onEdit={handleEditListing}
      onDelete={handleDeleteListing}
      onToggleStatus={handleToggleStatus}
      onViewDetails={(listing) => router.push(`/product/${listing.id}`)}
    />
  ), [shopUtils, handleEditListing, handleDeleteListing, handleToggleStatus, router]);

  // Loading state component
  const LoadingState = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-20 sm:h-24 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
      <div className="h-48 sm:h-64 bg-gray-100 rounded-lg animate-pulse" />
    </div>
  );

  // Error state component
  const ErrorState = () => (
    <Card>
      <CardContent className="p-6 sm:p-8 text-center">
        <p className="text-red-600 mb-4 text-sm sm:text-base">Error loading listings: {error}</p>
        <Button onClick={() => currentShop?.id && fetchShopListings(currentShop.id)}>
          Try Again
        </Button>
      </CardContent>
    </Card>
  );

  // Stats card component
  const StatsCard = ({ icon: Icon, value, label, bgColor, textColor }) => (
    <Card className="h-full">
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-center space-x-2 sm:space-x-3">
          <div className={`p-2 rounded-lg ${bgColor} flex-shrink-0`}>
            <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${textColor}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg sm:text-xl font-bold text-gray-900">{value}</p>
            <p className="text-xs sm:text-sm text-gray-500 truncate">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  // Empty state component
  const EmptyState = ({ typeInfo, type }) => (
    <Card>
      <CardContent className="p-6 sm:p-8 text-center">
        <div className={`mx-auto w-12 h-12 sm:w-16 sm:h-16 ${typeInfo.bgColor} rounded-full flex items-center justify-center mb-3 sm:mb-4`}>
          <span className="text-xl sm:text-2xl">{typeInfo.icon}</span>
        </div>
        <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">
          No {typeInfo.label}s Yet
        </h3>
        <p className="text-gray-500 text-sm sm:text-base mb-4 max-w-sm mx-auto">
          {typeInfo.description}
        </p>
        <Button 
          onClick={() => router.push(`/vendor/products/create?type=${type}`)}
          size="sm"
          className="w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Your First {typeInfo.label}
        </Button>
      </CardContent>
    </Card>
  );

  // Render category overview
  const renderCategoryOverview = (type) => {
    const typeInfo = getTypeInfo(type);
    const stats = categoryStats[type];
    const listings = categorizedListings[type];

    return (
      <div className="space-y-4 sm:space-y-6">
        {/* Category Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <StatsCard
            icon={Package}
            value={stats.total}
            label={`Total ${typeInfo.label}s`}
            bgColor={typeInfo.bgColor}
            textColor={typeInfo.textColor}
          />
          <StatsCard
            icon={TrendingUp}
            value={stats.active}
            label="Active Listings"
            bgColor="bg-green-100"
            textColor="text-green-600"
          />
          <StatsCard
            icon={ShoppingCart}
            value={shopUtils.formatAmount(stats.totalRevenue)}
            label="Potential Revenue"
            bgColor="bg-blue-100"
            textColor="text-blue-600"
          />
        </div>

        {/* Listings Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="text-lg font-semibold text-gray-900">
              {typeInfo.label}s <span className="text-gray-500">({listings.length})</span>
            </h3>
            <Button 
              onClick={() => router.push(`/vendor/products/create?type=${type}`)}
              size="sm"
              className="w-full sm:w-auto"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add {typeInfo.label}
            </Button>
          </div>

          {listings.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {listings.map(renderListingCard)}
            </div>
          ) : (
            <EmptyState typeInfo={typeInfo} type={type} />
          )}
        </div>
      </div>
    );
  };

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState />;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Overview Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">My Listings</h2>
          <p className="text-gray-600 text-sm sm:text-base">Manage your products and services by category</p>
        </div>
        <Button 
          onClick={() => router.push('/vendor/products/create')}
          size="sm"
          className="w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New Listing
        </Button>
      </div>

      {/* Category Tabs */}
      <Tabs defaultValue={LISTING_TYPES.PHYSICAL} className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-auto p-1">
          {LISTING_TYPE_OPTIONS.map((option) => (
            <TabsTrigger 
              key={option.value} 
              value={option.value} 
              className="flex items-center space-x-1 sm:space-x-2 py-2 px-1 sm:px-3 text-xs sm:text-sm"
            >
              <span className="hidden xs:inline">{option.icon}</span>
              <span className="truncate">{option.label}</span>
              <Badge variant="secondary" className="ml-1 text-xs h-5 min-w-5 flex items-center justify-center">
                {categorizedListings[option.value].length}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        {LISTING_TYPE_OPTIONS.map((option) => (
          <TabsContent key={option.value} value={option.value} className="mt-4 sm:mt-6">
            {renderCategoryOverview(option.value)}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
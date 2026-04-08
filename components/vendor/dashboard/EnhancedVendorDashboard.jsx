"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useListingsStore } from "@/stores/listingsStore";
import useShopStore from "@/stores/shopStore";
import { LISTING_TYPES, LISTING_TYPE_OPTIONS } from "@/lib/utils/listing-utils";
import { getCurrentShopUtils } from "@/lib/utils/currentShopUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CategorizedListingsPanel from "./CategorizedListingsPanel";
import { 
  Store, 
  Package, 
  BarChart3, 
  Settings, 
  Plus,
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Users,
  Download,
  Wrench,
  Clock,
  Star,
  AlertCircle
} from "lucide-react";

// Memoized loading component
const LoadingState = () => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center">
    <div className="text-center">
      <div className="w-8 h-8 border-4 border-pink-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-gray-600">Loading your dashboard...</p>
    </div>
  </div>
);

// Memoized shop not found component
const ShopNotFound = ({ onSetupShop }) => (
  <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
    <Card>
      <CardContent className="p-8 text-center">
        <Store className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Shop Not Found</h2>
        <p className="text-gray-600 mb-6">
          You need to set up your shop first before accessing the dashboard.
        </p>
        <Button onClick={onSetupShop}>
          Set Up Your Shop
        </Button>
      </CardContent>
    </Card>
  </div>
);

// Memoized stat card component
const StatCard = ({ title, value, subtitle, icon: Icon, iconBgColor }) => (
  <Card>
    <CardContent className="p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-600 truncate">{title}</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 truncate">{value}</p>
          <p className="text-xs sm:text-sm text-gray-600 truncate">{subtitle}</p>
        </div>
        <div className={`p-2 sm:p-3 ${iconBgColor} rounded-full flex-shrink-0 ml-2`}>
          <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
        </div>
      </div>
    </CardContent>
  </Card>
);

// Memoized quick action card component
const QuickActionCard = ({ action }) => {
  const Icon = action.icon;
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600",
    purple: "bg-purple-100 text-purple-600",
    green: "bg-green-100 text-green-600",
    orange: "bg-orange-100 text-orange-600",
    gray: "bg-gray-100 text-gray-600",
    indigo: "bg-indigo-100 text-indigo-600",
  };

  return (
    <Card 
      className="hover:shadow-md transition-shadow cursor-pointer h-full"
      onClick={action.action}
    >
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-start space-x-3">
          <div className={`p-2 sm:p-3 rounded-full ${colorClasses[action.color]} flex-shrink-0`}>
            <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-gray-900 mb-1 text-sm sm:text-base truncate">
              {action.title}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">
              {action.description}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

/**
 * Enhanced Vendor Dashboard Component
 * Provides comprehensive overview of vendor business with categorized listings
 */
export default function EnhancedVendorDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [hasLoadedListings, setHasLoadedListings] = useState(false);
  
  const {
    listings,
    isLoading: listingsLoading,
    fetchShopListings,
  } = useListingsStore();

  const { currentShop, isLoadingShop } = useShopStore();
  const shopUtils = useMemo(() => getCurrentShopUtils(currentShop), [currentShop]);

  // Fetch listings once when shop is available
  useEffect(() => {
    if (currentShop?.id && !hasLoadedListings) {
      setHasLoadedListings(true);
      fetchShopListings(currentShop.id);
    }
  }, [currentShop?.id, hasLoadedListings, fetchShopListings]);

  // Calculate dashboard statistics with useMemo
  const dashboardStats = useMemo(() => {
    if (!listings || listings.length === 0) {
      return {
        totalListings: 0,
        activeListings: 0,
        totalRevenue: 0,
        averagePrice: 0,
        physicalCount: 0,
        digitalCount: 0,
        serviceCount: 0,
        recentListings: [],
        lowStockItems: [],
      };
    }

    const activeListings = listings.filter(l => l.listing_status === 'active');
    const physicalListings = listings.filter(l => l.listing_type === LISTING_TYPES.PHYSICAL);
    const digitalListings = listings.filter(l => l.listing_type === LISTING_TYPES.DIGITAL);
    const serviceListings = listings.filter(l => l.listing_type === LISTING_TYPES.SERVICE);

    const totalRevenue = listings.reduce((sum, listing) => {
      const revenue = listing.listing_type === LISTING_TYPES.SERVICE 
        ? listing.price || 0
        : (listing.price || 0) * (listing.quantity || 0);
      return sum + revenue;
    }, 0);

    const averagePrice = listings.length > 0 
      ? listings.reduce((sum, l) => sum + (l.price || 0), 0) / listings.length 
      : 0;

    // Get recent listings (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentListings = listings
      .filter(l => new Date(l.created_at) > sevenDaysAgo)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5);

    // Get low stock items (physical products with stock < 5)
    const lowStockItems = physicalListings
      .filter(l => (l.stock || l.quantity || 0) < 5 && l.listing_status === 'active')
      .sort((a, b) => (a.stock || a.quantity || 0) - (b.stock || b.quantity || 0))
      .slice(0, 5);

    return {
      totalListings: listings.length,
      activeListings: activeListings.length,
      totalRevenue,
      averagePrice,
      physicalCount: physicalListings.length,
      digitalCount: digitalListings.length,
      serviceCount: serviceListings.length,
      recentListings,
      lowStockItems,
    };
  }, [listings]);

  // Memoized quick actions
  const quickActions = useMemo(() => [
    {
      title: "Add Physical Product",
      description: "Create a new physical product listing",
      icon: Package,
      color: "blue",
      action: () => router.push(`/vendor/products/create?type=${LISTING_TYPES.PHYSICAL}`),
    },
    {
      title: "Add Digital Product",
      description: "Create a digital download or content",
      icon: Download,
      color: "purple",
      action: () => router.push(`/vendor/products/create?type=${LISTING_TYPES.DIGITAL}`),
    },
    {
      title: "Add Service",
      description: "Offer a service to customers",
      icon: Wrench,
      color: "green",
      action: () => router.push(`/vendor/products/create?type=${LISTING_TYPES.SERVICE}`),
    },
    {
      title: "View Orders",
      description: "Check pending and completed orders",
      icon: ShoppingCart,
      color: "orange",
      action: () => router.push("/vendor/orders"),
    },
    {
      title: "Shop Settings",
      description: "Customize your shop appearance",
      icon: Settings,
      color: "gray",
      action: () => router.push("/vendor/shop"),
    },
    {
      title: "Analytics",
      description: "View detailed performance metrics",
      icon: BarChart3,
      color: "indigo",
      action: () => router.push("/vendor/analytics"),
    },
  ], [router]);

  // Memoized setup shop handler
  const handleSetupShop = useCallback(() => {
    router.push("/curate-shop");
  }, [router]);

  // Memoized create listing handler
  const handleCreateListing = useCallback(() => {
    router.push("/vendor/products/create");
  }, [router]);

  // Show loading state
  if (isLoadingShop) {
    return <LoadingState />;
  }

  // Show shop not found - only render curate-shop redirect if no shop exists
  if (!currentShop?.id) {
    return <ShopNotFound onSetupShop={handleSetupShop} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Dashboard Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 truncate">
                {currentShop.shop_name} Dashboard
              </h1>
              <p className="text-gray-600 mt-1 text-sm sm:text-base">
                Manage your products, services, and business growth
              </p>
             <div className="mt-2">
  <Button
    asChild
    variant="outline"
    size="sm"
    className="w-full sm:w-auto hover:bg-pink-500 hover:text-white"
  >
    <Link href="/vendor/shop">Visit Your Shop</Link>
  </Button>
</div>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-2 sm:flex-col sm:space-y-2 sm:flex-nowrap">
              <Badge variant="secondary" className="px-2 py-1 text-xs sm:text-sm">
                Active Shop
              </Badge>
              <Button 
                onClick={handleCreateListing} 
                size="sm"
                className="flex-shrink-0"
              >
                <Plus className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">New Listing</span>
                <span className="sm:hidden">New</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 h-auto">
            <TabsTrigger value="overview" className="text-xs sm:text-sm py-2">
              Overview
            </TabsTrigger>
            <TabsTrigger value="listings" className="text-xs sm:text-sm py-2">
              My Listings
            </TabsTrigger>
            <TabsTrigger value="actions" className="text-xs sm:text-sm py-2">
              Quick Actions
            </TabsTrigger>
            <TabsTrigger value="insights" className="text-xs sm:text-sm py-2">
              Insights
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="mt-4 sm:mt-6 space-y-4 sm:space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
              <StatCard
                title="Total Listings"
                value={dashboardStats.totalListings}
                subtitle={`${dashboardStats.activeListings} active`}
                icon={Package}
                iconBgColor="bg-blue-100 text-blue-600"
              />
              <StatCard
                title="Potential Revenue"
                value={shopUtils.formatAmount(dashboardStats.totalRevenue)}
                subtitle={`Avg: ${shopUtils.formatAmount(dashboardStats.averagePrice)}`}
                icon={DollarSign}
                iconBgColor="bg-green-100 text-green-600"
              />
              <StatCard
                title="Product Types"
                value={Object.keys(LISTING_TYPES).length}
                subtitle="Physical, Digital, Services"
                icon={BarChart3}
                iconBgColor="bg-purple-100 text-purple-600"
              />
              <StatCard
                title="Shop Status"
                value="Active"
                subtitle="All systems operational"
                icon={Store}
                iconBgColor="bg-green-100 text-green-600"
              />
            </div>

            {/* Category Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
              {LISTING_TYPE_OPTIONS.map((type) => {
                const count = type.value === LISTING_TYPES.PHYSICAL ? dashboardStats.physicalCount
                  : type.value === LISTING_TYPES.DIGITAL ? dashboardStats.digitalCount
                  : dashboardStats.serviceCount;

                return (
                  <Card key={type.value}>
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex items-center space-x-2 sm:space-x-3">
                        <div className={`p-2 sm:p-3 rounded-full ${type.bgColor} flex-shrink-0`}>
                          <span className="text-lg sm:text-xl">{type.icon}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-gray-900 text-sm sm:text-base">
                            {type.label}s
                          </h3>
                          <p className="text-xl sm:text-2xl font-bold text-gray-900">{count}</p>
                          <p className="text-xs sm:text-sm text-gray-600 truncate">
                            {type.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Recent Activity & Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              {/* Recent Listings */}
              <Card>
                <CardHeader className="px-4 sm:px-6 py-4">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Recent Listings</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                  {dashboardStats.recentListings.length > 0 ? (
                    <div className="space-y-2 sm:space-y-3">
                      {dashboardStats.recentListings.map((listing) => (
                        <div key={listing.id} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg">
                          <div className="min-w-0 flex-1 mr-2">
                            <p className="font-medium text-gray-900 text-sm sm:text-base truncate">
                              {listing.title}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-600">
                              {shopUtils.formatAmount(listing.price)} • {new Date(listing.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <Badge 
                            variant="secondary"
                            className={`flex-shrink-0 text-xs ${
                              listing.listing_status === 'active' ? 'bg-green-100 text-green-800' : ''
                            }`}
                          >
                            {listing.listing_status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4 text-sm sm:text-base">
                      No recent listings
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Low Stock Alerts */}
              <Card>
                <CardHeader className="px-4 sm:px-6 py-4">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
                    <span>Stock Alerts</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                  {dashboardStats.lowStockItems.length > 0 ? (
                    <div className="space-y-2 sm:space-y-3">
                      {dashboardStats.lowStockItems.map((listing) => (
                        <div key={listing.id} className="flex items-center justify-between p-2 sm:p-3 bg-orange-50 rounded-lg border border-orange-200">
                          <div className="min-w-0 flex-1 mr-2">
                            <p className="font-medium text-gray-900 text-sm sm:text-base truncate">
                              {listing.title}
                            </p>
                            <p className="text-xs sm:text-sm text-orange-600">
                              Only {listing.stock || listing.quantity || 0} left in stock
                            </p>
                          </div>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => router.push(`/vendor/products/${listing.id}`)}
                            className="flex-shrink-0 text-xs"
                          >
                            Restock
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <div className="p-2 sm:p-3 bg-green-100 rounded-full w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-2 flex items-center justify-center">
                        <Package className="w-4 h-4 sm:w-6 sm:h-6 text-green-600" />
                      </div>
                      <p className="text-gray-500 text-sm sm:text-base">All items well stocked!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Listings Tab */}
          <TabsContent value="listings" className="mt-4 sm:mt-6">
            <CategorizedListingsPanel />
          </TabsContent>

          {/* Quick Actions Tab */}
          <TabsContent value="actions" className="mt-4 sm:mt-6 space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
              {quickActions.map((action, index) => (
                <QuickActionCard key={index} action={action} />
              ))}
            </div>
          </TabsContent>

          {/* Insights Tab */}
          <TabsContent value="insights" className="mt-4 sm:mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <Card>
                <CardHeader className="px-4 sm:px-6 py-4">
                  <CardTitle className="text-base sm:text-lg">Business Growth Tips</CardTitle>
                </CardHeader>
                <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-3 sm:space-y-4">
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <div className="p-1 sm:p-2 bg-blue-100 rounded-full flex-shrink-0 mt-0.5">
                      <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm sm:text-base">Diversify Your Offerings</h4>
                      <p className="text-xs sm:text-sm text-gray-600">
                        Consider adding {dashboardStats.physicalCount === 0 ? 'physical products' : 
                        dashboardStats.digitalCount === 0 ? 'digital products' : 'services'} to expand your market reach.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <div className="p-1 sm:p-2 bg-green-100 rounded-full flex-shrink-0 mt-0.5">
                      <Star className="w-3 h-3 sm:w-4 sm:h-4 text-green-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm sm:text-base">Optimize Pricing</h4>
                      <p className="text-xs sm:text-sm text-gray-600">
                        Your average price is {shopUtils.formatAmount(dashboardStats.averagePrice)}. 
                        Research competitor pricing for better positioning.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <div className="p-1 sm:p-2 bg-purple-100 rounded-full flex-shrink-0 mt-0.5">
                      <Users className="w-3 h-3 sm:w-4 sm:h-4 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm sm:text-base">Engage Your Audience</h4>
                      <p className="text-xs sm:text-sm text-gray-600">
                        Share updates about your products on social media and collect customer feedback.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="px-4 sm:px-6 py-4">
                  <CardTitle className="text-base sm:text-lg">Performance Insights</CardTitle>
                </CardHeader>
                <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium">Listing Completion Rate</span>
                      <span className="text-sm text-green-600 font-semibold">
                        {dashboardStats.totalListings > 0 ? Math.round((dashboardStats.activeListings / dashboardStats.totalListings) * 100) : 0}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium">Product Diversity</span>
                      <span className="text-sm text-blue-600 font-semibold">
                        {[dashboardStats.physicalCount > 0, dashboardStats.digitalCount > 0, dashboardStats.serviceCount > 0].filter(Boolean).length}/3 types
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-2 sm:p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium">Inventory Health</span>
                      <span className={`text-sm font-semibold ${dashboardStats.lowStockItems.length === 0 ? 'text-green-600' : 'text-orange-600'}`}>
                        {dashboardStats.lowStockItems.length === 0 ? 'Good' : `${dashboardStats.lowStockItems.length} Low Stock`}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
/**
 * Vendor Sales Analytics Page
 * Comprehensive sales analytics dashboard for vendors
 * Fully responsive with mobile-first design
 */

"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import useShopStore from "@/stores/shopStore";
import { useSalesAnalyticsStore } from "@/stores/salesAnalyticsStore";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Sales Components
import SalesOverviewCards from "@/components/vendor/sales/SalesOverviewCards";
import SalesFilters from "@/components/vendor/sales/SalesFilters";
import SalesCharts from "@/components/vendor/sales/SalesCharts";
import SalesDataTable from "@/components/vendor/sales/SalesDataTable";
import TopProductsTable from "@/components/vendor/sales/TopProductsTable";
import RegionalSalesTable from "@/components/vendor/sales/RegionalSalesTable";
import SalesExportPanel from "@/components/vendor/sales/SalesExportPanel";

import {
  TrendingUp,
  RefreshCw,
  AlertCircle,
  Package,
  MapPin,
  FileText,
  Filter,
  X,
  ChevronDown,
} from "lucide-react";

export default function VendorSalesPage() {
  const { user } = useAuth();
  const { currentShop } = useShopStore();
  const {
    // State
    salesAnalytics,
    detailedSalesRecords,
    topProducts,
    regionalSales,
    salesSummary,
    loading,
    error,
    filters,
    pagination,

    // Actions
    fetchSalesAnalytics,
    fetchDetailedSalesRecords,
    fetchTopProducts,
    fetchRegionalSales,
    fetchSalesSummary,
    setFilters,
    resetFilters,
    refreshAllData,
    clearError,
    loadNextPage,
  } = useSalesAnalyticsStore();

  const [activeTab, setActiveTab] = useState("overview");
  const [showFilters, setShowFilters] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [hasLoadedData, setHasLoadedData] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isVerySmall, setIsVerySmall] = useState(false);
  const [showMobileTabs, setShowMobileTabs] = useState(false);

  // Check screen sizes
  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 640);
      setIsVerySmall(width < 380);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Add delay before showing content
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Load initial sales data when shop is available (only once)
  useEffect(() => {
    if (currentShop?.id && !hasLoadedData) {
      console.log("🚀 Loading sales data for shop:", currentShop.id);
      setHasLoadedData(true);
      refreshAllData(currentShop.id);
      fetchDetailedSalesRecords(currentShop.id);
      fetchTopProducts(currentShop.id);
      fetchRegionalSales(currentShop.id);
    }
  }, [currentShop?.id, hasLoadedData]);

  // Handle filter changes
  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    if (currentShop?.id) {
      fetchSalesAnalytics(currentShop.id);
      fetchSalesSummary(currentShop.id);
      fetchDetailedSalesRecords(currentShop.id);
      fetchTopProducts(currentShop.id);
      fetchRegionalSales(currentShop.id);
    }
  };

  // Handle filter reset
  const handleFilterReset = () => {
    resetFilters();
    if (currentShop?.id) {
      refreshAllData(currentShop.id);
      fetchDetailedSalesRecords(currentShop.id);
      fetchTopProducts(currentShop.id);
      fetchRegionalSales(currentShop.id);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    if (currentShop?.id) {
      refreshAllData(currentShop.id);
    }
  };

  // Handle search in data table
  const handleSearch = (searchTerm) => {
    setFilters({ searchTerm });
    if (currentShop?.id) {
      fetchDetailedSalesRecords(currentShop.id);
    }
  };

  // Handle sorting in data table
  const handleSortChange = (sortBy, sortOrder) => {
    setFilters({ sortBy, sortOrder });
    if (currentShop?.id) {
      fetchDetailedSalesRecords(currentShop.id);
    }
  };

  // Handle load more for detailed records
  const handleLoadMore = () => {
    if (currentShop?.id && pagination.hasMore) {
      loadNextPage(currentShop.id);
    }
  };

  // Clear error when component unmounts
  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  // Get tab label based on screen size
  const getTabLabel = (tab) => {
    if (isVerySmall) {
      switch(tab) {
        case "overview": return "Overview";
        case "detailed": return "Records";
        case "products": return "Products";
        case "regional": return "Regional";
        default: return tab;
      }
    }
    return tab.charAt(0).toUpperCase() + tab.slice(1);
  };

  // Show loading state while waiting for content
  if (!showContent) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-3 xs:p-4 sm:p-6">
        <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-2">
              <Skeleton className="h-6 sm:h-8 w-32 sm:w-48" />
              <Skeleton className="h-3 sm:h-4 w-48 sm:w-96" />
            </div>
            <Skeleton className="h-9 sm:h-10 w-full sm:w-32" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-24 sm:h-32" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Show error if no shop
  if (!currentShop) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-3 xs:p-4 sm:p-6">
        <div className="max-w-7xl mx-auto">
          <Alert variant="destructive" className="p-3 sm:p-4">
            <AlertCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <AlertDescription className="text-xs sm:text-sm ml-2">
              No shop found. Please create a shop first to view sales analytics.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-16 sm:pb-6">
      <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6 py-3 xs:py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header - Responsive */}
        <div className="flex flex-col space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 truncate">
                Sales Analytics
              </h1>
              <p className="text-xs xs:text-sm text-gray-600 dark:text-gray-400 mt-0.5 sm:mt-1 truncate">
                {isVerySmall 
                  ? `${currentShop.shop_name}`
                  : `Insights for ${currentShop.shop_name}`
                }
              </p>
            </div>

            {/* Mobile Action Buttons - Compact */}
            {isMobile && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex-1 h-8 px-2 text-xs"
                >
                  <Filter className="h-3 w-3 mr-1" />
                  {showFilters ? "Hide" : "Filter"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={loading.analytics || loading.summary}
                  className="flex-1 h-8 px-2 text-xs"
                >
                  <RefreshCw className={`h-3 w-3 mr-1 ${loading.analytics || loading.summary ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
                <div className="flex-1">
                  <SalesExportPanel 
                    shopId={currentShop.id} 
                    isCompact={isVerySmall}
                  />
                </div>
              </div>
            )}

            {/* Desktop Action Buttons */}
            {!isMobile && (
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  onClick={() => setShowFilters(!showFilters)}
                  className="whitespace-nowrap"
                >
                  <Filter className="h-4 w-4 mr-2" />
                  {showFilters ? "Hide" : "Show"} Filters
                </Button>
                <Button
                  variant="outline"
                  onClick={handleRefresh}
                  disabled={loading.analytics || loading.summary}
                  className="whitespace-nowrap"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${loading.analytics || loading.summary ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
                <SalesExportPanel shopId={currentShop.id} />
              </div>
            )}
          </div>

          {/* Mobile Filters Toggle */}
          {isMobile && showFilters && (
            <div className="bg-white dark:bg-gray-900 rounded-lg p-3 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium">Filters</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFilters(false)}
                  className="h-7 w-7 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <SalesFilters
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleFilterReset}
                loading={loading.analytics}
                isCompact={isVerySmall}
              />
            </div>
          )}
        </div>

        {/* Desktop Filters */}
        {!isMobile && showFilters && (
          <SalesFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleFilterReset}
            loading={loading.analytics}
          />
        )}

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="p-3 sm:p-4">
            <AlertCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <AlertDescription className="text-xs sm:text-sm ml-2">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Overview Cards - Responsive Grid */}
        <SalesOverviewCards
          salesSummary={salesSummary}
          loading={loading.summary}
          isCompact={isVerySmall}
        />

        {/* Tabs Section */}
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm overflow-hidden">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            {/* Mobile Tab Dropdown */}
            {isMobile && (
              <div className="p-3 border-b border-gray-200 dark:border-gray-800">
                <button
                  onClick={() => setShowMobileTabs(!showMobileTabs)}
                  className="w-full flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-lg"
                >
                  <span className="text-sm font-medium flex items-center gap-2">
                    {activeTab === "overview" && <TrendingUp className="h-4 w-4" />}
                    {activeTab === "detailed" && <FileText className="h-4 w-4" />}
                    {activeTab === "products" && <Package className="h-4 w-4" />}
                    {activeTab === "regional" && <MapPin className="h-4 w-4" />}
                    {getTabLabel(activeTab)}
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${showMobileTabs ? 'rotate-180' : ''}`} />
                </button>
                
                {/* Dropdown Menu */}
                {showMobileTabs && (
                  <div className="absolute mt-1 w-[calc(100%-2rem)] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg z-10">
                    {["overview", "detailed", "products", "regional"].map((tab) => (
                      <button
                        key={tab}
                        onClick={() => {
                          setActiveTab(tab);
                          setShowMobileTabs(false);
                        }}
                        className={`w-full text-left px-4 py-3 text-sm flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800 ${
                          activeTab === tab ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-600' : ''
                        }`}
                      >
                        {tab === "overview" && <TrendingUp className="h-4 w-4" />}
                        {tab === "detailed" && <FileText className="h-4 w-4" />}
                        {tab === "products" && <Package className="h-4 w-4" />}
                        {tab === "regional" && <MapPin className="h-4 w-4" />}
                        <span>{getTabLabel(tab)}</span>
                        {tab === "detailed" && (
                          <span className="ml-auto text-xs text-gray-500">
                            ({detailedSalesRecords.length})
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Desktop Tabs - Scrollable on Tablet */}
            {!isMobile && (
              <TabsList className="w-full flex gap-2 overflow-x-auto scrollbar-hide sm:grid sm:grid-cols-4 p-1 bg-transparent border-b border-gray-200 dark:border-gray-800">
                <TabsTrigger
                  value="overview"
                  className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
                >
                  <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>Overview</span>
                </TabsTrigger>

                <TabsTrigger
                  value="detailed"
                  className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>Records</span>
                  <span className="text-[10px] sm:text-xs text-gray-500 ml-1">
                    ({detailedSalesRecords.length})
                  </span>
                </TabsTrigger>

                <TabsTrigger
                  value="products"
                  className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
                >
                  <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>Products</span>
                </TabsTrigger>

                <TabsTrigger
                  value="regional"
                  className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
                >
                  <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>Regional</span>
                </TabsTrigger>
              </TabsList>
            )}

            {/* Tab Content - Responsive Padding */}
            <div className="p-3 xs:p-4 sm:p-6">
              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-4 sm:space-y-6 mt-0">
                <SalesCharts
                  salesAnalytics={salesAnalytics}
                  loading={loading.analytics}
                  dateRange={filters.dateRange}
                  isCompact={isVerySmall}
                />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-2">
                    <h3 className="text-sm sm:text-base font-medium px-1">Top Products</h3>
                    <TopProductsTable
                      products={topProducts.slice(0, 5)}
                      loading={loading.topProducts}
                      showViewAll
                      onViewAll={() => setActiveTab("products")}
                      isCompact={isVerySmall}
                    />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm sm:text-base font-medium px-1">Top Regions</h3>
                    <RegionalSalesTable
                      regions={regionalSales.slice(0, 5)}
                      loading={loading.regionalSales}
                      showViewAll
                      onViewAll={() => setActiveTab("regional")}
                      isCompact={isVerySmall}
                    />
                  </div>
                </div>
              </TabsContent>

              {/* Detailed Records Tab */}
              <TabsContent value="detailed" className="space-y-4 mt-0">
                <SalesDataTable
                  salesRecords={detailedSalesRecords}
                  loading={loading.detailedRecords}
                  pagination={pagination}
                  onLoadMore={handleLoadMore}
                  onSortChange={handleSortChange}
                  onSearch={handleSearch}
                  isCompact={isVerySmall}
                />
              </TabsContent>

              {/* Products Tab */}
              <TabsContent value="products" className="mt-0">
                <TopProductsTable
                  products={topProducts}
                  loading={loading.topProducts}
                  showPagination
                  isCompact={isVerySmall}
                />
              </TabsContent>

              {/* Regional Tab */}
              <TabsContent value="regional" className="mt-0">
                <RegionalSalesTable
                  regions={regionalSales}
                  loading={loading.regionalSales}
                  showPagination
                  isCompact={isVerySmall}
                />
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Mobile Bottom Padding */}
        {isMobile && <div className="h-4" />}
      </div>
    </div>
  );
}
/**
 * Payment Settings Page Component
 * Main page for vendors to manage their payment provider connections
 * Now with tabs: Default Provider and Other Providers
 * Fully responsive with mobile-first design
 */

"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Plus,
  Settings,
  AlertTriangle,
  CheckCircle,
  Info,
  Loader2,
  DollarSign,
  Star,
  Shield,
  Users,
  ChevronRight,
  HelpCircle,
  Sparkles,
  X,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import usePaymentStore from "@/stores/paymentStore";
import useShopStore from "@/stores/shopStore";
import { useAuth } from "@/hooks/useAuth";

import {
  PAYMENT_PROVIDERS_CONFIG,
  PAYMENT_PROVIDERS,
  PAYMENT_ACCOUNT_STATUS,
  PAYMENT_REGIONS,
  CONNECTION_TYPES,
  getProviderDisplayInfo,
  getProvidersByRegion,
  getActiveRegions,
  getRegionDisplayName,
  isCredentialProvider,
  getProvidersGroupedByConnectionType,
  getFrontendVisibleProviders,
  isFrontendVisibleProvider,
} from "@/lib/utils/payment-utils";
import PaymentConnectionModal from "./PaymentConnectionModal";
import PaymentProviderCard from "./PaymentProviderCard";

function PaymentSettingsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("default");
  const [showMobileHelp, setShowMobileHelp] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const { user } = useAuth();
  const { currentShop, getMyShop, isLoadingShop } = useShopStore();
  const {
    paymentAccounts,
    paymentSettings,
    loadPaymentAccounts,
    loadPaymentSettings,
    connectPaymentAccount,
    disconnectPaymentAccount,
    isLoading,
  } = usePaymentStore();

  const shopId = currentShop?.id;

  // Check if mobile view
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Initialize shop data
  useEffect(() => {
    if (!currentShop && user?.id) {
      getMyShop();
    }
  }, [user?.id, currentShop, getMyShop]);

  // Load data when component mounts or shop changes
  useEffect(() => {
    if (shopId) {
      loadPaymentAccounts(shopId);
      loadPaymentSettings(shopId);
    }
  }, [shopId, loadPaymentAccounts, loadPaymentSettings]);

  // Check URL for successful OAuth connection
  useEffect(() => {
    const paymentConnected = searchParams.get("payment_connected");
    const success = searchParams.get("success");

    if (paymentConnected && success) {
      router.replace(window.location.pathname, undefined, { shallow: true });

      if (shopId) {
        loadPaymentAccounts(shopId);
      }
    }
  }, [shopId, loadPaymentAccounts, router, searchParams]);

  const handleConnect = async (providerId) => {
    setSelectedProvider(providerId);
    setShowConnectionModal(true);
  };

  const handleDisconnect = async (providerId) => {
    if (!shopId) return;

    const providerInfo = getProviderDisplayInfo(providerId);
    if (
      window.confirm(
        `Are you sure you want to disconnect ${providerInfo.name}? You will stop receiving payments through this provider.`,
      )
    ) {
      try {
        const result = await disconnectPaymentAccount(shopId, providerId);
        if (!result.success) {
          setError(result.error || "Failed to disconnect payment account");
        }
      } catch (err) {
        console.error("Disconnect error:", err);
        setError("An unexpected error occurred");
      }
    }
  };

  const handleConfigure = (providerId) => {
    setSelectedProvider(providerId);
    setShowConnectionModal(true);
  };

  const getConnectedCount = () => {
    const visibleProviderIds = new Set(
      getFrontendVisibleProviders().map((provider) => provider.id),
    );

    return paymentAccounts.filter(
      (account) =>
        (visibleProviderIds.has(account.provider) &&
          account.status === PAYMENT_ACCOUNT_STATUS.CONNECTED) ||
        (visibleProviderIds.has(account.provider) && account.is_active),
    ).length;
  };

  const getAccountForProvider = (providerId) => {
    return paymentAccounts.find((account) => account.provider === providerId);
  };

  const getProvidersSeparated = () => {
    const visibleProviders = getFrontendVisibleProviders();

    const defaultProviders = visibleProviders.filter(
      (p) => p.isDefault && p.isActive,
    );

    // Group non-default providers by region
    const otherProviders = visibleProviders
      .filter((p) => !p.isDefault && p.isActive)
      .sort((a, b) => {
        // First sort by OAuth vs credential (OAuth first)
        const aIsOAuth = a.connectionType === CONNECTION_TYPES.OAUTH;
        const bIsOAuth = b.connectionType === CONNECTION_TYPES.OAUTH;

        if (aIsOAuth && !bIsOAuth) return -1;
        if (!aIsOAuth && bIsOAuth) return 1;

        // Then sort by name
        return a.name.localeCompare(b.name);
      });

    // Get regional providers
    const regionalProviders = {};
    Object.values(PAYMENT_REGIONS).forEach((region) => {
      const providers = getProvidersByRegion(region).filter(
        (p) => !p.isDefault && p.isActive && isFrontendVisibleProvider(p),
      );
      if (providers.length > 0) {
        regionalProviders[region] = providers;
      }
    });

    return { defaultProviders, otherProviders, regionalProviders };
  };

  if (isLoadingShop) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-4">
        <div className="text-center w-full max-w-md mx-auto">
          <Loader2 className="w-12 h-12 sm:w-16 sm:h-16 animate-spin text-purple-600 mx-auto mb-4" />
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Loading your shop...
          </h3>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
            Please wait while we fetch your shop details.
          </p>
        </div>
      </div>
    );
  }

  if (!shopId) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] px-4">
        <div className="text-center w-full max-w-md mx-auto">
          <div className="bg-gray-100 dark:bg-gray-800 w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 sm:w-10 sm:h-10 text-gray-500" />
          </div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            No Shop Selected
          </h3>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-4">
            Please select a shop to manage payment settings.
          </p>
          <Button
            onClick={() => router.push("/dashboard/shops")}
            className="w-full sm:w-auto"
          >
            Go to Shops
          </Button>
        </div>
      </div>
    );
  }

  const { defaultProviders, otherProviders, regionalProviders } =
    getProvidersSeparated();
  const connectedCount = getConnectedCount();
  const activeRegions = Object.keys(regionalProviders || {});
  const availableProvidersCount = getFrontendVisibleProviders().length;
  const quickConnectProviderId =
    defaultProviders[0]?.id || otherProviders[0]?.id;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-6 sm:pb-8 md:pb-10">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header Section - Mobile Optimized */}
        <div className="flex flex-col space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 truncate">
                  Payment Settings
                </h1>
                {connectedCount > 0 && (
                  <Badge variant="success" className="hidden sm:inline-flex">
                    {connectedCount} Connected
                  </Badge>
                )}
              </div>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 line-clamp-2 sm:line-clamp-none">
                Connect payment providers to start receiving payments from
                customers
              </p>
            </div>

            {/* Mobile Action Buttons */}
            <div className="flex sm:hidden gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowMobileHelp(!showMobileHelp)}
                className="flex-1"
              >
                <HelpCircle className="w-4 h-4 mr-1" />
                Help
              </Button>
              <Button
                size="sm"
                onClick={() =>
                  quickConnectProviderId &&
                  handleConnect(quickConnectProviderId)
                }
                disabled={!quickConnectProviderId}
                className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600"
              >
                <Sparkles className="w-4 h-4 mr-1" />
                Quick
              </Button>
            </div>

            {/* Desktop Action Buttons */}
            <div className="hidden sm:flex sm:flex-row gap-3">
              <Button
                variant="outline"
                onClick={() => setShowConnectionModal(true)}
                className="whitespace-nowrap"
              >
                <Plus className="w-4 h-4 mr-2" />
                Connect New Provider
              </Button>
              <Button
                onClick={() =>
                  quickConnectProviderId &&
                  handleConnect(quickConnectProviderId)
                }
                disabled={!quickConnectProviderId}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white whitespace-nowrap"
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Quick Connect
              </Button>
            </div>
          </div>

          {/* Mobile Connected Badge */}
          {connectedCount > 0 && (
            <Badge variant="success" className="sm:hidden self-start">
              {connectedCount} Provider{connectedCount !== 1 ? "s" : ""}{" "}
              Connected
            </Badge>
          )}

          {/* Mobile Help Panel */}
          {showMobileHelp && (
            <Card className="sm:hidden bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
              <CardContent className="p-3">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                      Tap &ldquo;Quick Connect&rdquo; for instant setup or
                      browse all providers below.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowMobileHelp(false)}
                    className="text-blue-600 dark:text-blue-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Error Message - Responsive */}
        {error && (
          <div className="p-3 sm:p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg flex items-start sm:items-center gap-2 sm:gap-3">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 flex-shrink-0 mt-0.5 sm:mt-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-red-800 dark:text-red-300 mb-0.5 sm:mb-0">
                Error
              </p>
              <p className="text-xs sm:text-sm text-red-700 dark:text-red-400 break-words">
                {error}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setError("")}
              className="h-7 w-7 sm:h-8 sm:w-8 p-0 flex-shrink-0"
            >
              <X className="w-3 h-3 sm:w-4 sm:h-4" />
            </Button>
          </div>
        )}

        {/* Stats Summary - Responsive Grid */}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4">
          <Card className="overflow-hidden">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center flex-shrink-0">
                  <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 truncate">
                    Connected
                  </p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {connectedCount}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 truncate">
                    Status
                  </p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-100 truncate">
                    {connectedCount > 0 ? "Active" : "Setup"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden col-span-1 xs:col-span-2 sm:col-span-1">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 truncate">
                    Security
                  </p>
                  <p className="text-base sm:text-lg md:text-xl font-bold text-gray-900 dark:text-gray-100 truncate">
                    Encrypted
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs Section */}
        <Card className="overflow-hidden">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
              <CardTitle className="text-base sm:text-lg md:text-xl">
                Payment Providers
              </CardTitle>
              <div className="flex items-center space-x-2 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                <Users className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="whitespace-nowrap">
                  {connectedCount} of {availableProvidersCount} available
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              {/* Scrollable tabs for mobile */}
              <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 pb-2 scrollbar-hide">
                <TabsList className="flex w-max sm:grid sm:grid-cols-3 mb-4 sm:mb-6 gap-1">
                  <TabsTrigger
                    value="default"
                    className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
                  >
                    <Star className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    <span>Recommended</span>
                    {defaultProviders.length > 0 && (
                      <Badge
                        variant="secondary"
                        className="ml-0.5 sm:ml-1 px-1 min-w-[1.25rem] h-4 sm:h-5 text-xs"
                      >
                        {defaultProviders.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger
                    value="all"
                    className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
                  >
                    <CreditCard className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    <span>All Providers</span>
                    {otherProviders.length > 0 && (
                      <Badge
                        variant="secondary"
                        className="ml-0.5 sm:ml-1 px-1 min-w-[1.25rem] h-4 sm:h-5 text-xs"
                      >
                        {otherProviders.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger
                    value="regional"
                    className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap"
                  >
                    <Shield className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    <span>By Region</span>
                    <Badge
                      variant="secondary"
                      className="ml-0.5 sm:ml-1 px-1 min-w-[1.25rem] h-4 sm:h-5 text-xs"
                    >
                      {activeRegions.length}
                    </Badge>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Default Provider Tab */}
              <TabsContent value="default" className="space-y-4 sm:space-y-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900 dark:text-gray-100">
                        Best for Women Entrepreneurs
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                        Recommended provider with special benefits
                      </p>
                    </div>
                    <Badge className="self-start sm:self-auto bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 text-purple-700 dark:text-purple-300 border-0 text-xs sm:text-sm">
                      <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      Recommended
                    </Badge>
                  </div>

                  {isLoading ? (
                    <div className="flex items-center justify-center p-6 sm:p-12">
                      <div className="text-center">
                        <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-purple-600 mx-auto mb-2 sm:mb-3" />
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                          Loading recommended providers...
                        </p>
                      </div>
                    </div>
                  ) : defaultProviders.length > 0 ? (
                    <div className="space-y-3 sm:space-y-4">
                      {defaultProviders.map((provider) => (
                        <div key={provider.id} className="relative">
                          <PaymentProviderCard
                            provider={provider}
                            account={getAccountForProvider(provider.id)}
                            onConnect={handleConnect}
                            onDisconnect={handleDisconnect}
                            onConfigure={handleConfigure}
                            isLoading={isLoading}
                            isDefault={true}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Card className="border-dashed border-2">
                      <CardContent className="p-6 sm:p-8 text-center">
                        <Star className="w-8 h-8 sm:w-12 sm:h-12 text-gray-300 dark:text-gray-700 mx-auto mb-2 sm:mb-3" />
                        <h4 className="text-sm sm:text-base font-semibold text-gray-700 dark:text-gray-300 mb-1 sm:mb-2">
                          No Recommended Provider
                        </h4>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                          Check back later for our specially recommended payment
                          providers
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Benefits Section - Mobile Optimized */}
                  <Card className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border-purple-200 dark:border-purple-800">
                    <CardContent className="p-3 sm:p-6">
                      <h4 className="text-xs sm:text-sm font-semibold text-purple-800 dark:text-purple-300 mb-2 sm:mb-4 flex items-center gap-1 sm:gap-2">
                        <Info className="w-3 h-3 sm:w-4 sm:h-4" />
                        Why Choose Recommended Provider?
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                        <div className="space-y-1.5 sm:space-y-2">
                          <div className="flex items-start gap-1.5 sm:gap-2">
                            <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                              Lower fees for women entrepreneurs
                            </span>
                          </div>
                          <div className="flex items-start gap-1.5 sm:gap-2">
                            <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                              Faster payouts (24-48 hours)
                            </span>
                          </div>
                        </div>
                        <div className="space-y-1.5 sm:space-y-2">
                          <div className="flex items-start gap-1.5 sm:gap-2">
                            <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                              Dedicated support
                            </span>
                          </div>
                          <div className="flex items-start gap-1.5 sm:gap-2">
                            <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                              Fully integrated features
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* All Providers Tab */}
              <TabsContent value="all" className="space-y-4 sm:space-y-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900 dark:text-gray-100">
                        Additional Payment Options
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                        Connect multiple providers for more choices
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size={isMobile ? "sm" : "default"}
                      onClick={() => setShowConnectionModal(true)}
                      className="self-start sm:self-auto"
                    >
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                      Add Provider
                    </Button>
                  </div>

                  {isLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {[1, 2, 3].map((i) => (
                        <Card key={i} className="animate-pulse">
                          <CardContent className="p-4 sm:p-6">
                            <div className="h-4 sm:h-6 bg-gray-200 dark:bg-gray-700 rounded mb-3 sm:mb-4"></div>
                            <div className="h-3 sm:h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
                            <div className="h-3 sm:h-4 bg-gray-200 dark:bg-gray-700 rounded mb-3 sm:mb-4 w-3/4"></div>
                            <div className="h-8 sm:h-10 bg-gray-200 dark:bg-gray-700 rounded"></div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : otherProviders.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                      {otherProviders.map((provider) => (
                        <PaymentProviderCard
                          key={provider.id}
                          provider={provider}
                          account={getAccountForProvider(provider.id)}
                          onConnect={handleConnect}
                          onDisconnect={handleDisconnect}
                          onConfigure={handleConfigure}
                          isLoading={isLoading}
                          isDefault={false}
                        />
                      ))}
                    </div>
                  ) : (
                    <Card className="border-dashed border-2">
                      <CardContent className="p-6 sm:p-12 text-center">
                        <CreditCard className="w-8 h-8 sm:w-12 sm:h-12 text-gray-300 dark:text-gray-700 mx-auto mb-2 sm:mb-3" />
                        <h4 className="text-sm sm:text-base font-semibold text-gray-700 dark:text-gray-300 mb-1 sm:mb-2">
                          No Additional Providers
                        </h4>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-3 sm:mb-4">
                          All providers are in recommended section
                        </p>
                        <Button
                          variant="outline"
                          size={isMobile ? "sm" : "default"}
                          onClick={() => setActiveTab("default")}
                        >
                          View Recommended
                        </Button>
                      </CardContent>
                    </Card>
                  )}

                  {/* Note about multiple providers */}
                  {otherProviders.length > 0 && (
                    <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-start gap-2 sm:gap-3">
                          <Info className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <h4 className="text-xs sm:text-sm font-medium text-blue-800 dark:text-blue-300 mb-0.5 sm:mb-1">
                              Using Multiple Providers
                            </h4>
                            <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-400">
                              Connect multiple providers to increase conversion
                              rates by 15-30%.
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Regional Providers Tab */}
              <TabsContent value="regional" className="space-y-4 sm:space-y-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900 dark:text-gray-100">
                        Regional Payment Providers
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                        Payment gateways organized by region for local payment
                        methods
                      </p>
                    </div>
                  </div>

                  {isLoading ? (
                    <div className="flex items-center justify-center p-6 sm:p-12">
                      <div className="text-center">
                        <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-purple-600 mx-auto mb-2 sm:mb-3" />
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                          Loading regional providers...
                        </p>
                      </div>
                    </div>
                  ) : activeRegions.length > 0 ? (
                    <div className="space-y-6">
                      {activeRegions.map((region) => (
                        <div key={region} className="space-y-3">
                          <div className="flex items-center gap-2 border-b pb-2 dark:border-gray-700">
                            <h4 className="text-sm sm:text-base font-semibold text-gray-800 dark:text-gray-200">
                              {getRegionDisplayName(region)}
                            </h4>
                            <Badge variant="secondary" className="text-xs">
                              {regionalProviders[region]?.length || 0} providers
                            </Badge>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                            {regionalProviders[region]?.map((provider) => (
                              <PaymentProviderCard
                                key={provider.id}
                                provider={provider}
                                account={getAccountForProvider(provider.id)}
                                onConnect={handleConnect}
                                onDisconnect={handleDisconnect}
                                onConfigure={handleConfigure}
                                isLoading={isLoading}
                                isDefault={false}
                                showRegion={false}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Card className="border-dashed border-2">
                      <CardContent className="p-6 sm:p-12 text-center">
                        <Shield className="w-8 h-8 sm:w-12 sm:h-12 text-gray-300 dark:text-gray-700 mx-auto mb-2 sm:mb-3" />
                        <h4 className="text-sm sm:text-base font-semibold text-gray-700 dark:text-gray-300 mb-1 sm:mb-2">
                          No Regional Providers Available
                        </h4>
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                          Regional payment providers will be available soon.
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Note about regional providers */}
                  {activeRegions.length > 0 && (
                    <Card className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-start gap-2 sm:gap-3">
                          <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <h4 className="text-xs sm:text-sm font-medium text-green-800 dark:text-green-300 mb-0.5 sm:mb-1">
                              Regional Payment Advantage
                            </h4>
                            <p className="text-xs sm:text-sm text-green-700 dark:text-green-400">
                              Local payment methods can increase conversions by
                              up to 40% in specific regions.
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Help & Information Section - Responsive */}
        <Card className="overflow-hidden">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
            <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base md:text-lg">
              <Info className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
              <span>Need Help Getting Started?</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {/* FAQs - Mobile Optimized */}
              <div className="space-y-2 sm:space-y-4">
                <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                  Frequently Asked Questions
                </h3>
                <div className="space-y-2 sm:space-y-3">
                  <div className="border-l-4 border-purple-500 pl-2 sm:pl-4 py-0.5 sm:py-1">
                    <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100">
                      Can I connect multiple providers?
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5 sm:mt-1">
                      Yes! Connect as many as you want. Customers see all
                      options at checkout.
                    </p>
                  </div>
                  <div className="border-l-4 border-green-500 pl-2 sm:pl-4 py-0.5 sm:py-1">
                    <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100">
                      How long does setup take?
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5 sm:mt-1">
                      Usually 2-3 minutes with API credentials. No technical
                      knowledge required.
                    </p>
                  </div>
                  <div className="border-l-4 border-blue-500 pl-2 sm:pl-4 py-0.5 sm:py-1">
                    <p className="text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100">
                      Is my information secure?
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5 sm:mt-1">
                      Yes. Credentials are handled securely and stored in
                      protected format.
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Tips - Mobile Optimized */}
              <div className="space-y-2 sm:space-y-4">
                <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                  Quick Tips
                </h3>
                <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                  {[
                    "Start with recommended provider for best rates",
                    "Add regional providers to reach more customers",
                    "Test each provider with a small transaction first",
                    "Monitor payout schedules in dashboard",
                    "Contact support if you encounter issues",
                  ].map((tip, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-1.5 sm:gap-2"
                    >
                      <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 sm:pt-4 border-t border-gray-200 dark:border-gray-800">
                  <Button
                    variant="outline"
                    size={isMobile ? "sm" : "default"}
                    className="w-full text-xs sm:text-sm"
                    onClick={() =>
                      window.open(
                        "https://docs.sheconomy.in/payments",
                        "_blank",
                      )
                    }
                  >
                    <Settings className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                    View Documentation
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Mobile Fixed Bottom Action Button */}
        {isMobile && !showConnectionModal && (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 shadow-lg">
            <Button
              onClick={() => setShowConnectionModal(true)}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600"
              size="lg"
            >
              <Plus className="w-4 h-4 mr-2" />
              Connect Payment Provider
            </Button>
          </div>
        )}

        {/* Connection Modal */}
        <PaymentConnectionModal
          isOpen={showConnectionModal}
          onClose={() => {
            setShowConnectionModal(false);
            setSelectedProvider(null);
          }}
          shopId={shopId}
          selectedProvider={selectedProvider}
          onTabChange={(providerId) => {
            const isDefault = defaultProviders.some((p) => p.id === providerId);
            setActiveTab(isDefault ? "default" : "other");
            setSelectedProvider(providerId);
          }}
        />

        {/* Mobile Bottom Spacing */}
        {isMobile && <div className="h-20" />}
      </div>
    </div>
  );
}

export default function PaymentSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="text-center space-y-3 sm:space-y-4 w-full max-w-md mx-auto">
            <Loader2 className="w-8 h-8 sm:w-10 sm:h-10 animate-spin mx-auto text-purple-600" />
            <div className="space-y-1 sm:space-y-2">
              <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                Loading Payment Settings
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                Preparing your payment providers dashboard...
              </p>
            </div>
          </div>
        </div>
      }
    >
      <PaymentSettingsPageContent />
    </Suspense>
  );
}

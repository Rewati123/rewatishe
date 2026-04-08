// BusinessSettingsPage.jsx
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Package,
  RotateCcw,
  FolderOpen,
  AlertTriangle,
  Loader2,
  Settings,
  CheckCircle,
  Tag, // Added for discount icon
} from "lucide-react";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import useShopStore from "@/stores/shopStore";
import { useAuth } from "@/hooks/useAuth";

import DeliveryProfilesSection from "./DeliveryProfilesSection";
import ReturnPoliciesSection from "./ReturnPoliciesSection";
import ShopSectionsSection from "./ShopSectionsSection";
import DiscountManager from "@/components/offers/DiscountManager"; // Imported DiscountManager

export default function BusinessSettingsPage() {
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("delivery");
  const { user } = useAuth();
  const { currentShop, getMyShop, isLoadingShop } = useShopStore();
  const {
    deliveryProfiles,
    returnPolicies,
    shopSections,
    fetchDeliveryProfiles,
    fetchReturnPolicies,
    fetchShopSections,
    isLoading,
    error: storeError,
    clearError,
  } = useBusinessMarketplaceStore();

  const shopId = currentShop?.id;

  // Load shop, then fetch all data
  useEffect(() => {
    if (!currentShop && user?.id) {
      getMyShop();
    }
  }, [currentShop, user?.id, getMyShop]);

  useEffect(() => {
    if (shopId) {
      fetchDeliveryProfiles(shopId);
      fetchReturnPolicies(shopId);
      fetchShopSections(shopId);
    }
  }, [shopId, fetchDeliveryProfiles, fetchReturnPolicies, fetchShopSections]);

  useEffect(() => {
    if (storeError) setError(storeError);
  }, [storeError]);

  const handleClearError = () => {
    setError("");
    clearError();
  };

  // Configuration with colorful icons - Added discounts section
  const sectionsConfig = useMemo(
    () => [
      {
        key: "delivery",
        label: "Delivery Profiles",
        Icon: Package,
        count: deliveryProfiles.length,
        noDataText: "no profiles yet",
        dataText: "profiles configured",
        Component: DeliveryProfilesSection,
        iconBg: "bg-blue-100",
        iconColor: "text-blue-600",
      },
      {
        key: "returns",
        label: "Return Policies",
        Icon: RotateCcw,
        count: returnPolicies.length,
        noDataText: "no policies yet",
        dataText: "policies configured",
        Component: ReturnPoliciesSection,
        iconBg: "bg-green-100",
        iconColor: "text-green-600",
      },
      {
        key: "sections",
        label: "Shop Sections",
        Icon: FolderOpen,
        count: shopSections.length,
        noDataText: "no sections yet",
        dataText: "sections organized",
        Component: ShopSectionsSection,
        iconBg: "bg-purple-100",
        iconColor: "text-purple-600",
      },
      {
        key: "discounts",
        label: "Discounts",
        Icon: Tag,
        count: 0, // You can fetch discount count from your store if available
        noDataText: "no discounts yet",
        dataText: "active discounts",
        Component: DiscountsSection,
        iconBg: "bg-orange-100",
        iconColor: "text-orange-600",
      },
    ],
    [deliveryProfiles, returnPolicies, shopSections]
  );

  if (isLoadingShop) {
    return (
      <FullPageLoader
        text="Loading your shop..."
        subText="Please wait while we fetch your shop details."
      />
    );
  }

  return (
    <div className="mx-auto p-6 space-y-6">
      {error && <ErrorBanner message={error} onClear={handleClearError} />}

      {/* Overview Cards with colorful icons */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {" "}
        {/* Changed to 4 columns */}
        {sectionsConfig.map(
          ({
            key,
            label,
            Icon,
            count,
            noDataText,
            dataText,
            iconBg,
            iconColor,
          }) => (
            <OverviewCard
              key={key}
              label={label}
              Icon={Icon}
              count={count}
              text={count > 0 ? dataText : noDataText}
              iconBg={iconBg}
              iconColor={iconColor}
            />
          )
        )}
      </div>

      {/* Tabs */}
      <Card>
        <CardContent className="p-6">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid grid-cols-4 w-full">
              {" "}
              {/* Changed to 4 columns */}
              {sectionsConfig.map(({ key, label, Icon }) => (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="flex items-center space-x-2"
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {sectionsConfig.map(({ key, Component }) => (
              <TabsContent key={key} value={key} className="mt-6">
                <Component shopId={shopId} />
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Help Section - Updated with discounts */}
      <HelpSection />
    </div>
  );
}

// Discounts Section Component
function DiscountsSection({ shopId }) {
  return (
    <div>
      <DiscountManager shopId={shopId} />
    </div>
  );
}

// Fixed components with proper styling (unchanged)
function OverviewCard({ label, Icon, count, text, iconBg, iconColor }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">{label}</p>
            <p className="text-2xl font-bold">{count}</p>
            <p className="text-sm text-gray-500">{text}</p>
          </div>
          <div
            className={`w-12 h-12 ${iconBg} rounded-lg flex items-center justify-center`}
          >
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ErrorBanner({ message, onClear }) {
  return (
    <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <AlertTriangle className="w-5 h-5 text-red-500" />
        <div>
          <p className="text-red-800 font-medium">Error</p>
          <p className="text-red-700">{message}</p>
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={onClear}>
        ×
      </Button>
    </div>
  );
}

// Fixed loading component with proper layout
function FullPageLoader({ text, subText }) {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <Loader2 className="w-12 h-12 animate-spin text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{text}</h3>
        {subText && <p className="text-gray-600">{subText}</p>}
      </div>
    </div>
  );
}

function FullPageMessage({ icon: Icon, title, body }) {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <Icon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600">{body}</p>
      </div>
    </div>
  );
}

// Updated HelpSection with discounts
function HelpSection() {
  const helpData = [
    {
      label: "Delivery Profiles",
      icon: Package,
      iconColor: "text-blue-600",
      tips: [
        "Set processing times for orders",
        "Configure shipping rates",
        "Set free shipping thresholds",
      ],
    },
    {
      label: "Return Policies",
      icon: RotateCcw,
      iconColor: "text-green-600",
      tips: [
        "Define return windows and conditions",
        "Set who pays for return shipping",
        "Enable returns, exchanges, refunds",
      ],
    },
    {
      label: "Shop Sections",
      icon: FolderOpen,
      iconColor: "text-purple-600",
      tips: [
        "Organize products into categories",
        "Create custom shop navigation",
        "Improve customer browsing experience",
      ],
    },
    {
      label: "Discounts",
      icon: Tag,
      iconColor: "text-orange-600",
      tips: [
        "Create percentage or fixed amount discounts",
        "Set usage limits and expiration dates",
        "Target discounts to specific products or orders",
      ],
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Settings className="w-5 h-5" />
          <span>Business Settings Guide</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {" "}
          {/* Changed to 4 columns */}
          {helpData.map(({ label, icon: Icon, iconColor, tips }) => (
            <div key={label}>
              <h3 className="font-semibold mb-2 flex items-center space-x-2">
                <Icon className={`w-4 h-4 ${iconColor}`} />
                <span>{label}</span>
              </h3>
              <ul className="text-sm text-gray-600 space-y-1">
                {tips.map((tip, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

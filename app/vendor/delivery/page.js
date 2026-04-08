/**
 * Vendor Delivery Management Page
 * Main page for managing shipping providers and delivery settings
 * Fully responsive with mobile-first design
 */

"use client";

import { useState, useEffect } from "react";
import { useVendorProtection } from "@/hooks/useRouteProtection";
import useShopStore from "@/stores/shopStore";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Loader2, Package, AlertCircle, Truck, ChevronRight, HelpCircle, BookOpen } from "lucide-react";
import ShiprocketConnection from "@/components/vendor/delivery/ShiprocketConnection";
import CustomShippingPartner from "@/components/vendor/delivery/CustomShippingPartner";

export default function VendorDeliveryPage() {
  const { isAuthorized, isChecking } = useVendorProtection({
    requireVerification: true,
  });
  const { currentShop, isLoadingShop } = useShopStore();
  const [shiprocketStatus, setShiprocketStatus] = useState(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [isVerySmall, setIsVerySmall] = useState(false);

  // Check screen size
  useEffect(() => {
    const checkScreenSize = () => {
      setIsVerySmall(window.innerWidth < 380);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  useEffect(() => {
    if (currentShop?.id) {
      fetchShiprocketStatus();
    }
  }, [currentShop]);

  const fetchShiprocketStatus = async () => {
    try {
      setIsLoadingStatus(true);
      const response = await fetch("/api/vendor/shipping/shiprocket/status");
      const data = await response.json();

      if (response.ok) {
        setShiprocketStatus(data);
      }
    } catch (error) {
      console.error("Error fetching Shiprocket status:", error);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  // Show loading state - Responsive
  if (isChecking || isLoadingShop) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
        <div className="text-center space-y-3 sm:space-y-4 max-w-md mx-auto">
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border-4 border-gray-200 dark:border-gray-800 border-t-pink-600 animate-spin" />
              <Package className="w-5 h-5 sm:w-6 sm:h-6 text-pink-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
            </div>
          </div>
          <div className="space-y-1 sm:space-y-2">
            <h3 className="text-sm sm:text-base font-medium text-gray-900 dark:text-gray-100">
              Loading Delivery Settings
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              Please wait while we load your shipping providers...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Show unauthorized message - Responsive
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-3 sm:p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          <Alert variant="destructive" className="p-3 sm:p-4">
            <AlertCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0" />
            <AlertDescription className="text-xs sm:text-sm ml-2">
              You don't have permission to access this page.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  // Show no shop message - Responsive
  if (!currentShop) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-3 sm:p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          <Alert className="p-3 sm:p-4">
            <AlertCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0" />
            <AlertDescription className="text-xs sm:text-sm ml-2">
              Please create a shop first to manage delivery settings.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-16 sm:pb-6">
      <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6 py-4 sm:py-6 md:py-8 space-y-4 sm:space-y-6 md:space-y-8">
        {/* Header - Responsive */}
        <div className="space-y-2 sm:space-y-3">
          <div className="flex flex-col xs:flex-row xs:items-center gap-3 xs:gap-4">
            <div className="flex items-center gap-3">
              <div className="p-1.5 sm:p-2 bg-pink-100 dark:bg-pink-900/30 rounded-lg flex-shrink-0">
                <Package className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-pink-600 dark:text-pink-400" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg xs:text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 truncate">
                  Delivery Management
                </h1>
              </div>
            </div>
            
            {/* Mobile Quick Action */}
            {isVerySmall && (
              <Button 
                size="sm" 
                className="w-full xs:w-auto mt-2 xs:mt-0"
                onClick={() => document.getElementById('getting-started').scrollIntoView({ behavior: 'smooth' })}
              >
                <Truck className="w-3.5 h-3.5 mr-1.5" />
                Get Started
              </Button>
            )}
          </div>
          
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 max-w-3xl">
            {isVerySmall 
              ? "Manage shipping providers and delivery settings"
              : "Connect and manage shipping providers to be used while shipping your orders."
            }
          </p>
        </div>

        {/* Info Alert - Responsive */}
        <Alert className="border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20 p-3 sm:p-4">
          <AlertDescription className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 flex items-start gap-2">
            <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0 mt-0.5" />
            <span>
              {isVerySmall
                ? "Configure providers to calculate shipping rates and generate labels."
                : "Configure your shipping providers to automatically calculate shipping rates and generate shipping labels for your orders."
              }
            </span>
          </AlertDescription>
        </Alert>

        {/* Shipping Providers Section */}
        <div className="space-y-4 sm:space-y-6">
          <div className="space-y-1 sm:space-y-2">
            <h2 className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 dark:text-gray-100">
              Shipping Providers
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
              {isVerySmall
                ? "Choose integrated providers or add custom partners"
                : "Choose from integrated providers or add your own shipping partners."
              }
            </p>
          </div>

          {/* Shiprocket Integration */}
          {isLoadingStatus ? (
            <Card className="overflow-hidden">
              <CardContent className="flex items-center justify-center py-8 sm:py-12">
                <div className="text-center space-y-3">
                  <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-pink-600 mx-auto" />
                  <p className="text-xs sm:text-sm text-gray-500">Checking Shiprocket status...</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <ShiprocketConnection
              status={shiprocketStatus}
              onConnectionChange={fetchShiprocketStatus}
              isCompact={isVerySmall}
            />
          )}

          {/* Custom Shipping Partner */}
          <CustomShippingPartner isCompact={isVerySmall} />
        </div>

        {/* Getting Started Section - Responsive */}
        <Card id="getting-started" className="border-blue-200 dark:border-blue-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 overflow-hidden">
          <CardContent className="p-4 sm:p-5 md:p-6">
            <div className="flex items-start gap-2 sm:gap-3 mb-3 sm:mb-4">
              <div className="p-1.5 sm:p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg">
                <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Getting Started
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                  Follow these steps to set up your shipping
                </p>
              </div>
            </div>
            
            {/* Steps - Responsive Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {[
                {
                  num: "1",
                  title: "Connect Shiprocket",
                  desc: isVerySmall 
                    ? "Link your Shiprocket account for 17+ couriers"
                    : "If you have a Shiprocket account, connect it to access 17+ courier partners and automated shipping.",
                  color: "text-blue-600"
                },
                {
                  num: "2",
                  title: "Add Custom Partners",
                  desc: isVerySmall
                    ? "Add specific courier services"
                    : "If you work with specific courier services, add them as custom shipping partners.",
                  color: "text-indigo-600"
                },
                {
                  num: "3",
                  title: "Set Priority",
                  desc: isVerySmall
                    ? "Choose default shipping provider"
                    : "Configure which shipping provider should be used by default for your orders.",
                  color: "text-purple-600"
                },
                {
                  num: "4",
                  title: "Configure Rates",
                  desc: isVerySmall
                    ? "Set up shipping cost calculation"
                    : "Set up shipping rates based on weight, distance, and zones for accurate shipping cost calculation.",
                  color: "text-pink-600"
                }
              ].map((step) => (
                <div key={step.num} className="flex items-start gap-2 sm:gap-3 bg-white/50 dark:bg-gray-900/30 p-3 rounded-lg">
                  <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-${step.color.split('-')[1]}-100 dark:bg-${step.color.split('-')[1]}-900/30 flex items-center justify-center flex-shrink-0`}>
                    <span className={`text-xs sm:text-sm font-semibold ${step.color}`}>{step.num}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs sm:text-sm font-medium text-gray-900 dark:text-gray-100 mb-0.5">
                      {step.title}
                    </h4>
                    <p className="text-[10px] sm:text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Support Section - Responsive */}
        <Card className="overflow-hidden">
          <CardContent className="p-4 sm:p-5 md:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-2 sm:gap-3">
                <div className="p-1.5 sm:p-2 bg-gray-100 dark:bg-gray-800 rounded-lg">
                  <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-gray-600 dark:text-gray-400" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                    Need Help?
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                    {isVerySmall
                      ? "Get support or view documentation"
                      : "If you face any issues while setting up shipping providers or need guidance on configuring rates, our support team is here to help."
                    }
                  </p>
                </div>
              </div>
              
              {/* Action Buttons - Responsive */}
              <div className="flex flex-col xs:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                <a
                  href="/support"
                  className="inline-flex items-center justify-center px-3 sm:px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5" />
                  {isVerySmall ? "Support" : "Contact Support"}
                  <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 ml-1" />
                </a>
                <a
                  href="/docs/shipping"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-3 sm:px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5" />
                  {isVerySmall ? "Docs" : "Documentation"}
                  <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 ml-1" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Mobile Bottom Padding */}
        <div className="h-4 sm:h-0" />
      </div>
    </div>
  );
}
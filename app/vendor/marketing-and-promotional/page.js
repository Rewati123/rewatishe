"use client";
import React, { useEffect, useState } from "react";
import { Percent, Video } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DiscountManager from "@/components/offers/DiscountManager";
import PromotionalMediaManager from "@/components/offers/PromotionalMediaManager";
import PromotionalVideoDialog from "@/components/offers/PromotionalVideoDialog";
import useShopStore from "@/stores/shopStore";
import { useHasShop } from "@/hooks/useHasShop";
import LoadingSpinner from "@/components/ui/loading-spinner";

export default function MarketingPromotionalPage() {
  const { currentShop, getMyShop } = useShopStore();
  const { hasShop } = useHasShop();
  const [showContent, setShowContent] = useState(false);

  // Add 100ms delay before showing content
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // If the server/remote check says the user has a shop, but the local
  // shop store hasn't loaded it yet, request it.
  useEffect(() => {
    if (hasShop && !currentShop) {
      // getMyShop is expected to fetch and set currentShop in the store
      try {
        getMyShop?.();
      } catch (e) {
        // swallow - UI will show a helpful message below
        // (no-op)
      }
    }
  }, [hasShop, currentShop, getMyShop]);

  const shopId = currentShop?.id ?? null;

  // Show loading state while waiting for content
  if (!showContent) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[200px]">
          <div className="text-center">
            <LoadingSpinner size="lg" className="mx-auto mb-4" />
            <p className="text-sm text-muted-foreground">
              Loading marketing tools...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Promotional Video Dialog - Auto-shows on first visit */}
      <PromotionalVideoDialog
        shopId={shopId}
        onComplete={() => {
          console.log("Promotional video dialog completed");
        }}
      />

      {/* Tabs for Discounts and Promotional */}
      <Tabs defaultValue="discounts" className="w-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
          <TabsList className="flex flex-wrap sm:flex-nowrap gap-2">
            <TabsTrigger
              value="discounts"
              className="flex items-center gap-1 sm:gap-2 px-3 py-1 sm:px-4 sm:py-2 text-sm sm:text-base"
            >
              <Percent className="h-4 w-4 sm:h-5 sm:w-5" />
              Discounts
            </TabsTrigger>
            <TabsTrigger
              value="promotional"
              className="flex items-center gap-1 sm:gap-2 px-3 py-1 sm:px-4 sm:py-2 text-sm sm:text-base"
            >
              <Video className="h-4 w-4 sm:h-5 sm:w-5" />
              Promotional
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Discounts Tab */}
        <TabsContent value="discounts">
          <DiscountManager shopId={shopId} />
        </TabsContent>

        {/* Promotional Tab */}
        <TabsContent value="promotional">
          <PromotionalMediaManager shopId={shopId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

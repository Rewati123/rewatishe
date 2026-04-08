"use client";

// components/shop/ShopSectionsManager.jsx
import React, { useEffect } from 'react';
import { useListingsStore } from '@/stores/listingsStore';
import useShopStore from '@/stores/shopStore';
import { useToast } from '@/hooks/use-toast';
import { getCurrentShopUtils } from '@/lib/utils/currentShopUtils';
import ShopSectionsStats from './ShopSectionsStats';
import ShopSectionsTable from './ShopSectionsTable';

const ShopSectionsManager = () => {
  const { toast } = useToast();
  const { currentShop, getMyShop, isLoadingShop, error: shopError } = useShopStore();
  const {
    shopSections,
    fetchShopSectionsWithCounts,
    isLoading: sectionsLoading,
    error: sectionsError,
  } = useListingsStore();

  // Get current shop utilities for currency formatting
  const shopUtils = getCurrentShopUtils(currentShop);

  // Load shop data if not available
  useEffect(() => {
    if (!currentShop) {
      loadShopData();
    }
  }, [currentShop]);

  // Load sections when shop is available
  useEffect(() => {
    if (currentShop?.id) {
      loadSectionsData();
    }
  }, [currentShop?.id]);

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

  const loadSectionsData = async () => {
    if (!currentShop?.id) return;

    try {
      const result = await fetchShopSectionsWithCounts(currentShop.id);
      if (!result.success) {
        toast({
          title: "Error",
          description: result.error || "Failed to load sections data",
          variant: "destructive",
        });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to load sections data",
        variant: "destructive",
      });
    }
  };

  // Show error state
  if (shopError || sectionsError) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="text-red-600 text-lg font-medium mb-2">
            Error Loading Data
          </div>
          <div className="text-muted-foreground mb-4">
            {shopError || sectionsError}
          </div>
          <button
            onClick={() => {
              if (shopError) loadShopData();
              if (sectionsError) loadSectionsData();
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Show loading state for shop
  if (isLoadingShop) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="text-lg">Loading shop information...</div>
        </div>
      </div>
    );
  }

  // Show message if no shop
  if (!currentShop) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="text-lg font-medium mb-2">No Shop Found</div>
          <div className="text-muted-foreground">
            Please create a shop first to manage sections.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shop Sections</h1>
          <p className="text-muted-foreground">
            Organize your products into sections for better customer navigation
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <ShopSectionsStats 
        sections={shopSections} 
        isLoading={sectionsLoading}
        currencyInfo={{
          symbol: shopUtils.currencySymbol,
          code: shopUtils.currency,
          formatAmount: shopUtils.formatAmount
        }}
        shopUtils={shopUtils}
      />

      {/* Sections Table */}
      <ShopSectionsTable
        sections={shopSections}
        shopId={currentShop.id}
        isLoading={sectionsLoading}
        currencyInfo={{
          symbol: shopUtils.currencySymbol,
          code: shopUtils.currency,
          formatAmount: shopUtils.formatAmount
        }}
        shopUtils={shopUtils}
      />
    </div>
  );
};

export default ShopSectionsManager;

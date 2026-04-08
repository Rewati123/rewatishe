"use client";

import { memo, useMemo } from "react";
import { Users } from "lucide-react";
import ProductGrid from "@/components/home/ProductGrid";

/**
 * Shop Items Tab Component - Displays product grid with filters
 */
const ShopItemsTab = memo(({
  products,
  productsLoading,
  shopSummary,
  listingType,
  setListingType,
  sortBy,
  setSortBy,
  getListingTypeCount: externalGetListingTypeCount,
}) => {
  // Calculate listing counts from products if no shopSummary or getListingTypeCount
  const internalGetListingTypeCount = useMemo(() => {
    return (type) => {
      if (!type) return products.length;
      return products.filter(p => p.listing_type === type).length;
    };
  }, [products]);

  // Use external function if provided, otherwise use internal
  const getListingTypeCount = externalGetListingTypeCount || internalGetListingTypeCount;

  // Calculate shop summary from products if not provided
  const derivedSummary = useMemo(() => {
    if (shopSummary) return shopSummary;
    
    return {
      total_active_listings: products.length,
      physical_count: products.filter(p => p.listing_type === "physical").length,
      digital_count: products.filter(p => p.listing_type === "digital").length,
      service_count: products.filter(p => p.listing_type === "service").length,
    };
  }, [shopSummary, products]);

  return (
    <div>
      {/* Enhanced Filters and Sort */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div className="flex items-center gap-6">
          <span className="text-sm text-gray-600">
            {productsLoading ? "Loading..." : `${getListingTypeCount(listingType)} results`}
          </span>

          {/* Type Filter with View Data */}
          <TypeFilter
            listingType={listingType}
            shopSummary={derivedSummary}
            productsCount={products.length}
            onChange={setListingType}
          />
        </div>

        <SortFilter sortBy={sortBy} onChange={setSortBy} />
      </div>

      {/* Products Grid */}
      <ProductsDisplay
        products={products}
        productsLoading={productsLoading}
        listingType={listingType}
        onClearFilter={() => setListingType(null)}
      />
    </div>
  );
});

ShopItemsTab.displayName = "ShopItemsTab";

/**
 * Type Filter Component
 */
const TypeFilter = memo(({ listingType, shopSummary, productsCount, onChange }) => (
  <div className="flex items-center gap-2">
    <span className="text-sm text-gray-600">Type:</span>
    <select
      value={listingType || ""}
      onChange={(e) => onChange(e.target.value || null)}
      className="border-0 bg-transparent text-black font-medium focus:ring-0 cursor-pointer text-sm"
    >
      <option value="">
        All Items ({shopSummary?.total_active_listings || productsCount})
      </option>
      {shopSummary?.physical_count > 0 && (
        <option value="physical">
          Products ({shopSummary.physical_count})
        </option>
      )}
      {shopSummary?.digital_count > 0 && (
        <option value="digital">
          Digital Items ({shopSummary.digital_count})
        </option>
      )}
      {shopSummary?.service_count > 0 && (
        <option value="service">
          Services ({shopSummary.service_count})
        </option>
      )}
    </select>
  </div>
));

TypeFilter.displayName = "TypeFilter";

/**
 * Sort Filter Component
 */
const SortFilter = memo(({ sortBy, onChange }) => (
  <div className="flex items-center gap-4">
    <div className="flex items-center gap-2 text-sm">
      <span className="text-gray-600">Sort by:</span>
      <select
        value={sortBy}
        onChange={(e) => onChange(e.target.value)}
        className="border-0 bg-transparent text-black font-medium focus:ring-0 cursor-pointer"
      >
        <option value="newest">Newest</option>
        <option value="price-low">Price: Low to High</option>
        <option value="price-high">Price: High to Low</option>
        <option value="popular">Most Popular</option>
      </select>
    </div>
  </div>
));

SortFilter.displayName = "SortFilter";

/**
 * Products Display Component
 */
const ProductsDisplay = memo(({ products, productsLoading, listingType, onClearFilter }) => {
  if (productsLoading) {
    return (
      <div className="text-center py-16">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand mx-auto mb-4"></div>
        <p className="text-gray-600">Loading products...</p>
      </div>
    );
  }

  if (products.length > 0) {
    return (
      <ProductGrid
        products={products}
        showDiscount={true}
        columns="grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
      />
    );
  }

  return (
    <div className="text-center py-16">
      <div className="text-gray-400 mb-4">
        <Users className="w-16 h-16 mx-auto" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        {listingType
          ? `No ${
              listingType === "physical"
                ? "products"
                : listingType === "digital"
                ? "digital items"
                : "services"
            } yet`
          : "No items yet"}
      </h3>
      <p className="text-gray-500">
        {listingType
          ? `This shop doesn't have any ${
              listingType === "physical"
                ? "products"
                : listingType === "digital"
                ? "digital items"
                : "services"
            } available right now.`
          : "This shop is just getting started. Check back soon for new items!"}
      </p>
      {listingType && (
        <button
          onClick={onClearFilter}
          className="mt-4 text-brand hover:text-brand-600 font-medium"
        >
          View all items
        </button>
      )}
    </div>
  );
});

ProductsDisplay.displayName = "ProductsDisplay";

export default ShopItemsTab;

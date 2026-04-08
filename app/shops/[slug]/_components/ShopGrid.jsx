import { Store } from "lucide-react";
import ShopCard from "./ShopCard";
import { Button } from "@/components/ui/button";

export default function ShopGrid({
  shops,
  loading,
  hasActiveFilters,
  onClearFilters,
}) {
  if (loading) {
    return <ShopGridSkeleton />;
  }

  if (shops.length === 0) {
    return (
      <EmptyState
        hasActiveFilters={hasActiveFilters}
        onClearFilters={onClearFilters}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {shops.map((shop) => (
        <ShopCard key={shop.id} shop={shop} />
      ))}
    </div>
  );
}

function ShopGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <div
          key={i}
          className="bg-gray-200 rounded-xl h-80 animate-pulse"
        ></div>
      ))}
    </div>
  );
}

function EmptyState({
  hasActiveFilters,
  onClearFilters,
}) {
  return (
    <div className="text-center py-12">
      <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
        <Store className="w-12 h-12 text-gray-400" />
      </div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">
        No shops found
      </h3>
      <p className="text-gray-500 mb-4">
        {hasActiveFilters
          ? "Try adjusting your filters to see more results"
          : "There are no shops available at the moment"}
      </p>
      {hasActiveFilters && (
        <Button onClick={onClearFilters} variant="outline">
          Clear all filters
        </Button>
      )}
    </div>
  );
}
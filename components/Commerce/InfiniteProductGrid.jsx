'use client';

import { useState, useCallback, useEffect, memo } from 'react';
import { Search, Filter, SlidersHorizontal, X } from 'lucide-react';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import { useInfiniteProducts } from '@/hooks/useInfiniteProducts';
import ProductCard from '@/components/home/ProductCard';
import InfiniteScrollStatus from './InfiniteScrollStatus';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Custom hook for debouncing
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Filter Component
function ProductFilters({ filters, onFiltersChange, activeVariant, onClose }) {
  const [localFilters, setLocalFilters] = useState(filters);
  const [searchValue, setSearchValue] = useState(filters.search || '');
  const debouncedSearch = useDebounce(searchValue, 500);

  // Update filters when debounced search changes
  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      const newFilters = { ...localFilters, search: debouncedSearch };
      setLocalFilters(newFilters);
    }
  }, [debouncedSearch]);

  // Sync local filters with prop filters when they change externally
  useEffect(() => {
    setLocalFilters(filters);
    setSearchValue(filters.search || '');
  }, [filters]);

  const handleFilterChange = (key, value) => {
    if (key === 'search') {
      setSearchValue(value);
      return;
    }
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
  };

  const applyFilters = () => {
    onFiltersChange(localFilters);
    onClose?.();
  };

  const clearFilters = () => {
    const clearedFilters = { 
      search: '', 
      category: '', 
      priceMin: '', 
      priceMax: '', 
      featured: false,
      sortBy: 'created_at',
      sortOrder: 'desc'
    };
    setLocalFilters(clearedFilters);
    setSearchValue('');
    onFiltersChange(clearedFilters);
  };

  const hasActiveFilters = Object.entries(localFilters).some(([key, value]) => {
    if (key === 'sortBy' || key === 'sortOrder') return false;
    return value && value !== '' && value !== false;
  });

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Search</label>
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder={`Search ${activeVariant}...`}
            value={searchValue}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="pl-10"
          />
          {searchValue && (
            <button
              onClick={() => {
                setSearchValue('');
                handleFilterChange('search', '');
              }}
              className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Price Range</label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            placeholder="Min price"
            type="number"
            value={localFilters.priceMin || ''}
            onChange={(e) => handleFilterChange('priceMin', e.target.value)}
          />
          <Input
            placeholder="Max price"
            type="number"
            value={localFilters.priceMax || ''}
            onChange={(e) => handleFilterChange('priceMax', e.target.value)}
          />
        </div>
      </div>

      {/* Category Filter - Only for products */}
      {activeVariant === 'products' && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Category</label>
          <Select
            value={localFilters.category || 'all'}
            onValueChange={(value) => handleFilterChange('category', value === 'all' ? '' : value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="fashion">Fashion</SelectItem>
              <SelectItem value="electronics">Electronics</SelectItem>
              <SelectItem value="home">Home & Garden</SelectItem>
              <SelectItem value="beauty">Beauty & Personal Care</SelectItem>
              <SelectItem value="sports">Sports & Fitness</SelectItem>
              <SelectItem value="books">Books & Media</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Sort By */}
      <div className="space-y-2">
        <label className="text-sm font-medium">Sort By</label>
        <Select
          value={localFilters.sortBy || 'created_at'}
          onValueChange={(value) => handleFilterChange('sortBy', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="created_at">Newest First</SelectItem>
            <SelectItem value="price">Price</SelectItem>
            <SelectItem value="title">Name</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Featured Toggle */}
      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="featured"
          checked={localFilters.featured || false}
          onChange={(e) => handleFilterChange('featured', e.target.checked)}
          className="rounded border-gray-300"
        />
        <label htmlFor="featured" className="text-sm font-medium">
          Featured only
        </label>
      </div>

      {/* Action Buttons */}
      <div className="flex space-x-2 pt-4">
        <Button onClick={applyFilters} className="flex-1">
          Apply Filters
        </Button>
        {hasActiveFilters && (
          <Button variant="outline" onClick={clearFilters}>
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}

// Memoized ProductCard for performance optimization
const MemoizedProductCard = memo(ProductCard);

// Loading skeleton component
function ProductSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="bg-gray-200 rounded-lg h-48 mb-3"></div>
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/4"></div>
      </div>
    </div>
  );
}

// Main component
export default function InfiniteProductGrid({ activeVariant = 'products' }) {
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    priceMin: '',
    priceMax: '',
    featured: false,
    sortBy: 'created_at',
    sortOrder: 'desc',
  });
  const [isFiltering, setIsFiltering] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const {
    products,
    hasMore,
    fetchMore,
    loading: productsLoading,
    initialLoading,
    totalLoaded,
    error: productsError,
  } = useInfiniteProducts({
    activeVariant,
    pageSize: 20,
    filters,
  });

  const { loading: scrollLoading, error: scrollError, loadingRef } = useInfiniteScroll({
    fetchMore,
    hasMore,
    isLoading: productsLoading,
    threshold: 0.1,
    rootMargin: '200px',
  });

  const handleFiltersChange = useCallback((newFilters) => {
    setIsFiltering(true);
    setFilters(newFilters);

    // Reset filtering state after a delay
    setTimeout(() => {
      setIsFiltering(false);
    }, 500);
  }, []);

  const clearAllFilters = useCallback(() => {
    const clearedFilters = {
      search: '',
      category: '',
      priceMin: '',
      priceMax: '',
      featured: false,
      sortBy: 'created_at',
      sortOrder: 'desc',
    };
    handleFiltersChange(clearedFilters);
  }, [handleFiltersChange]);

  const hasActiveFilters = Object.entries(filters).some(([key, value]) => {
    if (key === 'sortBy' || key === 'sortOrder') return false;
    return value && value !== '' && value !== false;
  });

  // Active filter badges
  const getActiveFilters = () => {
    const active = [];
    if (filters.search) active.push({ key: 'search', label: `Search: ${filters.search}` });
    if (filters.category) active.push({ key: 'category', label: `Category: ${filters.category}` });
    if (filters.priceMin) active.push({ key: 'priceMin', label: `Min: $${filters.priceMin}` });
    if (filters.priceMax) active.push({ key: 'priceMax', label: `Max: $${filters.priceMax}` });
    if (filters.featured) active.push({ key: 'featured', label: 'Featured' });
    return active;
  };

  const removeFilter = (key) => {
    const newFilters = { ...filters, [key]: key === 'featured' ? false : '' };
    handleFiltersChange(newFilters);
  };

  const activeFilters = getActiveFilters();

  return (
    <div className="w-full">
      {/* Header with filters */}
      <div className="flex flex-col space-y-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-2xl font-bold text-gray-900">
              All {activeVariant === 'products' ? 'Products' : 'Services'}
            </h2>
            {isFiltering ? (
              <Badge variant="outline" className="animate-pulse">
                Filtering...
              </Badge>
            ) : totalLoaded > 0 && (
              <Badge variant="secondary">
                {totalLoaded} items loaded
              </Badge>
            )}
          </div>

          {/* Filter Button */}
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="flex items-center space-x-2">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters</span>
                {hasActiveFilters && (
                  <Badge variant="destructive" className="ml-1 px-1 py-0 text-xs">
                    {activeFilters.length}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Filter {activeVariant}</SheetTitle>
                <SheetDescription>
                  Narrow down your search to find exactly what you're looking for.
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6">
                <ProductFilters
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  activeVariant={activeVariant}
                  onClose={() => setIsSheetOpen(false)}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Active Filters */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gray-600">Active filters:</span>
            {activeFilters.map((filter) => (
              <Badge
                key={filter.key}
                variant="secondary"
                className="flex items-center gap-1 cursor-pointer hover:bg-gray-200"
              >
                {filter.label}
                <button
                  onClick={() => removeFilter(filter.key)}
                  className="ml-1 hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="h-6 px-2 text-xs"
            >
              Clear all
            </Button>
          </div>
        )}
      </div>

      {/* Initial Loading */}
      {initialLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {[...Array(20)].map((_, i) => (
            <ProductSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        /* Empty State */
        <div className="text-center py-12">
          <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No {activeVariant} found
          </h3>
          <p className="text-gray-500 mb-4">
            {hasActiveFilters 
              ? "Try adjusting your filters or search terms"
              : `No ${activeVariant} available at the moment`
            }
          </p>
          {hasActiveFilters && (
            <Button 
              variant="outline" 
              onClick={clearAllFilters}
            >
              Clear all filters
            </Button>
          )}
        </div>
      ) : (
        /* Product Grid */
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {products.map((product) => (
              <MemoizedProductCard
                key={`prod-${product.id}`}
                product={product}
                showDiscount={false}
              />
            ))}
          </div>

          {/* Loading Trigger Element */}
          <div ref={loadingRef}>
            {(scrollLoading || productsLoading) && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 py-4">
                {[...Array(10)].map((_, i) => (
                  <ProductSkeleton key={`loading-${i}`} />
                ))}
              </div>
            )}

            <InfiniteScrollStatus
              loading={scrollLoading || productsLoading}
              hasMore={hasMore}
              error={productsError || scrollError}
              totalLoaded={totalLoaded}
              itemType={activeVariant}
            />

            {(productsError || scrollError) && (
              <div className="text-center pb-4">
                <p className="text-red-600 mb-2">
                  {productsError || scrollError}
                </p>
                <Button onClick={fetchMore} variant="outline" size="sm">
                  Try Again
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
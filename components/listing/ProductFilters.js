"use client";

import { Search, X } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import {
  LISTING_TYPES,
  LISTING_STATUS,
  LISTING_TYPE_OPTIONS,
  LISTING_STATUS_OPTIONS,
} from "@/lib/utils/listing-utils";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

/**
 * Filter component for vendor product listings.
 * Filters apply automatically:
 *  – selects / radio  → fires immediately on change
 *  – search text      → debounced 400 ms
 */
export const ListingFilters = ({ onFilter, onClearFilters, isLoading }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    listingType: null,
    minPrice: null,
    maxPrice: null,
    status: null,
    isActive: null,
    isOnline: null,
  });

  // Track first render so we don't fire onFilter before the user touches anything
  const isMounted = useRef(false);
  // Keep a ref to the latest filters so the debounced search always reads fresh state
  const filtersRef = useRef(filters);
  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  // Build the formatted filter object from current state
  const buildFormatted = (f, s) => {
    const formatted = {
      listing_type: f.listingType,
      min_price: f.minPrice ? Number(f.minPrice) : null,
      max_price: f.maxPrice ? Number(f.maxPrice) : null,
      listing_status: f.status,
      is_active: f.isActive !== null ? Boolean(f.isActive) : null,
      search_term: s || null,
    };
    if (f.listingType === LISTING_TYPES.SERVICE) {
      formatted.is_online = f.isOnline !== null ? Boolean(f.isOnline) : null;
    }
    return formatted;
  };

  // Auto-apply for select / radio changes (immediate)
  const applyImmediate = (updatedFilters, currentSearch) => {
    onFilter(buildFormatted(updatedFilters, currentSearch));
  };

  // Auto-apply for search input (debounced)
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }
    const timer = setTimeout(() => {
      onFilter(buildFormatted(filtersRef.current, searchTerm));
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...filters, [name]: value || null };
    setFilters(updated);
    applyImmediate(updated, searchTerm);
  };

  const handleRadioChange = (value) => {
    const updated = {
      ...filters,
      isOnline: value === "all" ? null : value === "online",
    };
    setFilters(updated);
    applyImmediate(updated, searchTerm);
  };

  const clearAllFilters = () => {
    const empty = {
      listingType: null,
      minPrice: null,
      maxPrice: null,
      status: null,
      isActive: null,
      isOnline: null,
    };
    setSearchTerm("");
    setFilters(empty);
    onClearFilters();
  };

  const isServiceSelected = filters.listingType === LISTING_TYPES.SERVICE;

  return (
    <div className="bg-card p-4 rounded-lg shadow mb-6 border">
      <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
        {/* Search – debounced auto-apply */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-muted-foreground" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-input rounded-md bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {/* Clear button */}
        <button
          onClick={clearAllFilters}
          disabled={isLoading}
          className="inline-flex items-center px-4 py-2 border border-input text-sm font-medium rounded-md bg-background hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none"
        >
          <X className="mr-2 h-4 w-4" />
          Clear
        </button>
      </div>

      <div
        className={`grid grid-cols-1 ${
          isServiceSelected ? "md:grid-cols-6" : "md:grid-cols-4"
        } gap-4`}
      >
        {/* Product Type */}
        <div>
          <label
            htmlFor="listingType"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Product Type
          </label>
          <select
            id="listingType"
            name="listingType"
            value={filters.listingType || ""}
            onChange={handleInputChange}
            disabled={isLoading}
            className="block w-full pl-3 pr-10 py-2 text-sm border border-input rounded-md bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <option value="">All Types</option>
            {LISTING_TYPE_OPTIONS.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {/* Min Price */}
        <div>
          <label
            htmlFor="minPrice"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Min Price
          </label>
          <input
            type="number"
            id="minPrice"
            name="minPrice"
            value={filters.minPrice || ""}
            onChange={handleInputChange}
            disabled={isLoading}
            className="block w-full pl-3 pr-10 py-2 text-sm border border-input rounded-md bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
            placeholder="Min"
            min="0"
            step="0.01"
          />
        </div>

        {/* Max Price */}
        <div>
          <label
            htmlFor="maxPrice"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Max Price
          </label>
          <input
            type="number"
            id="maxPrice"
            name="maxPrice"
            value={filters.maxPrice || ""}
            onChange={handleInputChange}
            disabled={isLoading}
            className="block w-full pl-3 pr-10 py-2 text-sm border border-input rounded-md bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
            placeholder="Max"
            min="0"
            step="0.01"
          />
        </div>

        {/* Status */}
        <div>
          <label
            htmlFor="status"
            className="block text-sm font-medium text-foreground mb-1"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            value={filters.status || ""}
            onChange={handleInputChange}
            disabled={isLoading}
            className="block w-full pl-3 pr-10 py-2 text-sm border border-input rounded-md bg-background ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <option value="">All Statuses</option>
            {LISTING_STATUS_OPTIONS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        {/* Online Status (service only) */}
        {isServiceSelected && (
          <div>
            <Label className="block text-sm font-medium text-foreground mb-1">
              Online Status
            </Label>
            <RadioGroup
              className="flex gap-4 mt-2"
              onValueChange={handleRadioChange}
              value={
                filters.isOnline === null
                  ? "all"
                  : filters.isOnline
                    ? "online"
                    : "offline"
              }
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="all" id="online-all" />
                <Label htmlFor="online-all">All</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="online" id="online-true" />
                <Label htmlFor="online-true">Online</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="offline" id="online-false" />
                <Label htmlFor="online-false">Offline</Label>
              </div>
            </RadioGroup>
          </div>
        )}
      </div>
    </div>
  );
};

ListingFilters.propTypes = {
  onFilter: PropTypes.func.isRequired,
  onClearFilters: PropTypes.func.isRequired,
  isLoading: PropTypes.bool.isRequired,
};

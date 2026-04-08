"use client";

import React, { useState } from "react";

/**
 * ProductActions Component
 * Provides filter, clear, and pagination controls for vendor listings
 * @param {Object} props
 * @param {Function} props.onFilter - Set filters handler
 * @param {Function} props.onClearFilters - Clear filters handler
 * @param {Function} props.onResetPagination - Reset pagination handler
 * @param {boolean} props.isLoading - Loading state
 */
export function ProductActions({
  onFilter,
  onClearFilters,
  onResetPagination,
  isLoading,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [listingType, setListingType] = useState("");

  const handleFilter = () => {
    onFilter({ search_term: searchTerm, listing_type: listingType });
    onResetPagination();
  };

  return (
    <div className="flex flex-wrap gap-4 mb-6 items-center">
      <input
        type="text"
        className="input input-bordered"
        placeholder="Search products..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        disabled={isLoading}
      />
      <select
        className="select select-bordered"
        value={listingType}
        onChange={(e) => setListingType(e.target.value)}
        disabled={isLoading}
      >
        <option value="">All Types</option>
        <option value="physical">Physical</option>
        <option value="digital">Digital</option>
        <option value="service">Service</option>
      </select>
      <button
        className="btn btn-primary"
        onClick={handleFilter}
        disabled={isLoading}
      >
        Filter
      </button>
      <button
        className="btn btn-outline"
        onClick={onClearFilters}
        disabled={isLoading}
      >
        Clear Filters
      </button>
    </div>
  );
}

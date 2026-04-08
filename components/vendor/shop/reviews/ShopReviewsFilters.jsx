/**
 * Reviews Filters Component - Filter controls for reviews
 * Provides comprehensive filtering options with validation
 */

"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

// Utils and Constants
import {FILTER_PRESETS } from "@/lib/utils/reviews/shop-reviews";
import { validateReviewFilters } from "@/lib/schemas/reviews/shop-review";

// Icons
import { Filter, X, RotateCcw } from "lucide-react";

export default function ReviewsFilters({
  filters = {},
  onFilterChange,
  onReset,
  loading = false,
}) {
  const [localFilters, setLocalFilters] = useState(filters);
  const [validationError, setValidationError] = useState(null);

  // Handle filter change
  const handleFilterChange = (key, value) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    
    // Validate filters
    const validation = validateReviewFilters(newFilters);
    if (validation.success) {
      setValidationError(null);
      onFilterChange(validation.data);
    } else {
      setValidationError(validation.error.message);
    }
  };

  // Handle preset filter
  const applyPreset = (preset) => {
    const presetFilters = FILTER_PRESETS[preset].filters;
    setLocalFilters(presetFilters);
    onFilterChange(presetFilters);
  };

  // Handle reset
  const handleReset = () => {
    setLocalFilters({});
    setValidationError(null);
    onReset();
  };

  // Count active filters
  const activeFiltersCount = Object.values(localFilters).filter(Boolean).length;

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <h3 className="font-medium">Filters</h3>
              {activeFiltersCount > 0 && (
                <Badge variant="secondary">{activeFiltersCount}</Badge>
              )}
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              disabled={loading}
              className="flex items-center gap-1"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>

          {/* Filter Presets */}
          <div className="flex flex-wrap gap-2">
            {Object.entries(FILTER_PRESETS).map(([key, preset]) => (
              <Button
                key={key}
                variant="outline"
                size="sm"
                onClick={() => applyPreset(key)}
                disabled={loading}
                className="text-xs"
              >
                {preset.label}
              </Button>
            ))}
          </div>

          {/* Filter Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Status Filter */}
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={localFilters.status || ''}
                onValueChange={(value) => handleFilterChange('status', value)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Statuses</SelectItem>
                  {Object.entries(REVIEW_STATUS).map(([key, value]) => (
                    <SelectItem key={key} value={value}>
                      {key.charAt(0) + key.slice(1).toLowerCase().replace('_', ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Rating Filter */}
            <div className="space-y-2">
              <Label>Minimum Rating</Label>
              <Select
                value={localFilters.minRating?.toString() || ''}
                onValueChange={(value) => handleFilterChange('minRating', value ? Number(value) : null)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any rating" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any Rating</SelectItem>
                  {[1, 2, 3, 4, 5].map(rating => (
                    <SelectItem key={rating} value={rating.toString()}>
                      {rating}+ Stars
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sort By */}
            <div className="space-y-2">
              <Label>Sort By</Label>
              <Select
                value={localFilters.sortBy || 'created_at'}
                onValueChange={(value) => handleFilterChange('sortBy', value)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at">Date Created</SelectItem>
                  <SelectItem value="rating">Rating</SelectItem>
                  <SelectItem value="helpfulness">Helpfulness</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sort Order */}
            <div className="space-y-2">
              <Label>Order</Label>
              <Select
                value={localFilters.sortOrder || 'desc'}
                onValueChange={(value) => handleFilterChange('sortOrder', value)}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">Newest First</SelectItem>
                  <SelectItem value="asc">Oldest First</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Validation Error */}
          {validationError && (
            <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
              {validationError}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

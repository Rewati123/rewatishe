"use client";

import { memo } from "react";

/**
 * Shop Stats Bar Component - Displays shop statistics
 * Props:
 * - totalItems: number
 * - featuredCount: number
 * - totalReviews: number
 * - averageRating: number
 * - yearsSinceCreation: number
 */
const ShopStatsBar = memo(({
  totalItems = 0,
  featuredCount = 0,
  totalReviews = 0,
  averageRating = 0,
  yearsSinceCreation = 1,
}) => {
  // Ensure years is at least 1
  const yearsActive = Math.max(1, yearsSinceCreation || 1);
  
  // Format rating to show 1 decimal place
  const formattedRating = typeof averageRating === 'number' 
    ? averageRating.toFixed(1) 
    : '0.0';

  return (
    <div className="py-6 border-b border-gray-200">
      <div className="flex flex-wrap gap-8 text-center">
        <StatItem value={totalItems} label="Items" />
        {featuredCount > 0 && (
          <StatItem value={featuredCount} label="Featured" />
        )}
        <StatItem value={totalReviews} label="Reviews" />
        <StatItem value={formattedRating} label="Rating" />
        <StatItem value={yearsActive} label="Years" />
      </div>
    </div>
  );
});

ShopStatsBar.displayName = "ShopStatsBar";

/**
 * Individual Stat Item
 */
const StatItem = memo(({ value, label }) => (
  <div>
    <div className="text-2xl font-bold text-gray-900">{value}</div>
    <div className="text-sm text-gray-500">{label}</div>
  </div>
));

StatItem.displayName = "StatItem";

export default ShopStatsBar;

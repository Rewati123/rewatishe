"use client";

import { cn } from "@/lib/utils";

/**
 * Category filter pills for the blog listing.
 * Shows all categories with an "All" option.
 */
export default function BlogCategoryFilter({
  categories = [],
  activeCategory = "",
  onSelect,
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {/* All categories */}
      <button
        onClick={() => onSelect("")}
        className={cn(
          "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border",
          !activeCategory
            ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white border-transparent shadow-md"
            : "bg-white text-gray-600 border-gray-200 hover:border-purple-300 hover:text-purple-600"
        )}
      >
        All
      </button>

      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onSelect(cat.id)}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border",
            activeCategory === cat.id
              ? "bg-gradient-to-r from-pink-500 to-purple-600 text-white border-transparent shadow-md"
              : "bg-white text-gray-600 border-gray-200 hover:border-purple-300 hover:text-purple-600"
          )}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function CategoryTags({ categories, activeCategory, mediaType }) {
  const router = useRouter();
  const [showAll, setShowAll] = useState(false);

  const handleCategoryClick = (category) => {
    if (category === activeCategory) {
      // If clicking the active category, remove the filter
      router.push(`/classes?type=${mediaType}`);
    } else {
      // Navigate to filtered view
      router.push(`/classes?type=${mediaType}&category=${encodeURIComponent(category)}`);
    }
  };

  const clearFilter = () => {
    router.push(`/classes?type=${mediaType}`);
  };

  const visibleCategories = showAll ? categories : categories.slice(0, 12);

  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold text-gray-900">Browse Categories</h2>
        </div>
        
        {categories.length > 12 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAll(!showAll)}
            className="text-pink-600 hover:text-pink-700"
          >
            {showAll ? "Show Less" : `Show All (${categories.length})`}
          </Button>
        )}
      </div>

      {/* Active Filter Badge */}
      {activeCategory && (
        <div className="flex items-center gap-2 mb-4">
          <Badge variant="outline" className="text-sm px-3 py-1 bg-pink-50 text-pink-700 border-pink-200">
            {activeCategory}
            <button
              onClick={clearFilter}
              className="ml-2 hover:bg-pink-100 rounded-full p-0.5"
              aria-label="Clear filter"
            >
              <X className="w-3 h-3" />
            </button>
          </Badge>
          <span className="text-sm text-gray-600">Active filter • Click to remove</span>
        </div>
      )}

      {/* Categories Grid */}
      <div className="flex flex-wrap gap-2">
        {visibleCategories.map((category) => {
          const isActive = activeCategory === category;
          return (
            <button
              key={category}
              onClick={() => handleCategoryClick(category)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-pink-600 text-white hover:bg-pink-700 shadow-sm"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Count Info
      <div className="mt-4 text-sm text-gray-500">
        <p>
          {activeCategory
            ? `Showing content in "${activeCategory}" category`
            : `Browse ${categories.length} categories`}
        </p>
      </div> */}
    </section>
  );
}
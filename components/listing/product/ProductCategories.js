"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Tag, Star } from "lucide-react";
import CategoriesService from "@/lib/services/client/categories-service";

export function ProductCategories({ listingId }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCategories() {
      if (!listingId) {
        setLoading(false);
        return;
      }

      try {
        const result = await CategoriesService.getListingCategories(listingId);

        if (result.success) {
          setCategories(result.data || []);
        } else {
          console.error("Error fetching categories:", result.error);
          setCategories([]);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, [listingId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!categories || categories.length === 0) {
    return (
      <div className="text-center py-8">
        <Tag className="mx-auto h-12 w-12 text-gray-400" />
        <p className="mt-2 text-sm text-gray-500">No categories assigned</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <Tag className="h-5 w-5" />
        Assigned Categories
      </h3>

      <div className="flex flex-wrap gap-2">
        {categories.map((assignment) => {
          const category = assignment.categories;
          if (!category) return null;

          return (
            <Badge
              key={category.category_id}
              variant={assignment.is_primary ? "default" : "secondary"}
              className="text-sm py-1.5 px-3 flex items-center gap-1.5"
            >
              {assignment.is_primary && (
                <Star className="h-3.5 w-3.5 fill-current" />
              )}
              {category.category}
            </Badge>
          );
        })}
      </div>

      {categories.some((a) => a.is_primary) && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
          <Star className="h-3 w-3 inline mr-1" />
          Primary category
        </p>
      )}
    </div>
  );
}

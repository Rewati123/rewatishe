"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  formatHeading,
  formatButtonText,
  formatCategoryName,
} from "@/lib/utils/case-converter";
import { getImageUrl, handleImageError } from "@/lib/utils/image-url-utils";
import { batchAPIClient } from "@/lib/performance/batch-api-client";

export default function CategoryCards() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const result = await batchAPIClient.getCategories();

      if (result.error) {
        console.warn("Categories API error:", result.error);
        setCategories([]);
      } else {
        setCategories(result.data || []);
      }
    } catch (error) {
      console.warn("Categories fetch error:", error);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="flex items-center justify-between mb-6">
          <div className="h-6 bg-gray-200 rounded w-48 animate-pulse"></div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border overflow-hidden">
              <div className="aspect-square bg-gray-200 animate-pulse" />
              <div className="p-3">
                <div className="h-4 bg-gray-200 rounded mb-3 animate-pulse"></div>
                <div className="h-9 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Don't render if no categories available
  if (!categories || categories.length === 0) {
    return (
      <div className="p-4">
        <h2 className="text-xl font-bold text-gray-900 mb-6">
          {formatHeading("Shop by Category")}
        </h2>
        <div className="text-center py-12">
          <p className="text-gray-500">
            No categories available at the moment.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          {formatHeading("Shop by Category")}
        </h2>
      </div>

      {/* Categories Grid - All categories displayed without carousel */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {categories.map((category) => {
          const seoUrl = `/category/${category.seo_name}`;
          return (
            <Link href={seoUrl} key={category.category_id}>
              <div className="bg-white rounded-lg border hover:shadow-lg transition-all duration-300 overflow-hidden">
                <div className="aspect-square relative overflow-hidden">
                  <Image
                    src={getImageUrl(category.sampleImage)}
                    alt={category.category}
                    fill
                    className="object-cover hover:scale-105 transition-transform duration-300"
                    onError={(e) => handleImageError(e, category.sampleImage)}
                  />
                </div>

                <div className="p-3">
                  <h3 className="font-semibold text-sm mb-3 line-clamp-2 text-center">
                    {formatCategoryName(category.category || "")}
                  </h3>
                  <button className="w-full bg-brand hover:bg-brand-600 text-white font-medium py-2 px-3 rounded-md transition-colors text-sm">
                    {formatButtonText("Shop now")}
                  </button>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

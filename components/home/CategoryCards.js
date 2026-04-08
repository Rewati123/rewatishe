"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import {
  formatHeading,
  formatButtonText,
  formatCategoryName,
} from "@/lib/utils/case-converter";
import { getImageUrl, handleImageError } from "@/lib/utils/image-url-utils";
import { batchAPIClient } from "@/lib/performance/batch-api-client";
import { useWindowSize } from "@/hooks/useWindowSize";

export default function CategoryCards() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { width } = useWindowSize();

  // Responsive items per view
  const itemsPerView = width < 640 ? 2 : width < 1024 ? 4 : 6;
  const maxIndex = Math.max(0, categories.length - itemsPerView);

  const nextSlide = () =>
    setCurrentIndex((prev) => Math.min(prev + 1, maxIndex));
  const prevSlide = () => setCurrentIndex((prev) => Math.max(prev - 1, 0));

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      // Use getCategoriesWithFreshImages for random images on each refresh
      const result = await batchAPIClient.getCategoriesWithFreshImages();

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
          <div className="flex gap-2">
            <div className="w-9 h-9 bg-gray-200 rounded-full animate-pulse"></div>
            <div className="w-9 h-9 bg-gray-200 rounded-full animate-pulse"></div>
          </div>
        </div>
        <div className="overflow-hidden">
          <div className="flex gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex-shrink-0 w-1/6">
                <div className="bg-gray-200 rounded-lg h-48 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Don't render if no categories available
  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <div className="p-4">
      {/* Section Header with Navigation */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          {formatHeading("Shop by Category")}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={prevSlide}
            disabled={currentIndex === 0}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            disabled={currentIndex >= maxIndex}
            className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Categories Carousel */}
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-300 ease-in-out"
          style={{
            transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)`,
          }}
        >
          {categories.map((category) => {
            const seoUrl = `/category/${category.seo_name}`;
            const imageUrl = getImageUrl(category.sampleImage);
            // console.log(`🖼️ CategoryCard for ${category.category}:`, {
            //   sampleImage: category.sampleImage,
            //   processedUrl: imageUrl,
            //   category: category
            // });
            return (
              <div
                key={category.category_id}
                className="flex-shrink-0 px-2"
                style={{ width: `${100 / itemsPerView}%` }}
              >
                <Link href={seoUrl} className="block h-full">
                  <div className="bg-white rounded-lg border hover:shadow-lg transition-all duration-300 overflow-hidden h-full cursor-pointer flex flex-col">
                    <div className="aspect-square relative overflow-hidden">
                      <Image
                        src={imageUrl}
                        alt={category.category}
                        fill
                        className="object-cover"
                        onError={(e) =>
                          handleImageError(e, category.sampleImage)
                        }
                      />
                    </div>
                    <div className="p-3 flex flex-col flex-1">
                      <h3 className="font-semibold text-sm mb-3 line-clamp-2">
                        {formatCategoryName(category.category || "")}
                      </h3>
                      <button
                        type="button"
                        className="w-full bg-brand hover:bg-brand-600 text-white font-medium py-2 px-3 rounded-md transition-colors text-sm mt-auto"
                      >
                        {formatButtonText("Shop now")}
                      </button>
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use client";

import { Clock, Eye, Music, PlayCircle, LayoutGrid, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export default function CategoriesSection({ categories, classes, mediaType }) {
  if (!categories || categories.length === 0) return null;

  const formatDuration = (duration) => {
    if (!duration) return "N/A";
    return duration;
  };

  const formatViews = (count) => {
    if (!count || count === 0) return "No views";
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M views`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K views`;
    return `${count} views`;
  };

  // Get classes for a specific category
  const getClassesByCategory = (categoryName) => {
    return classes
      .filter((cls) => cls.category === categoryName)
      .slice(0, 4); // Show max 4 per category
  };

  return (
    <section className="space-y-12">
      <h2 className="text-2xl font-bold text-gray-900">Browse by Category</h2>

      {categories.map((category) => {
        const categoryClasses = getClassesByCategory(category.name);
        
        if (categoryClasses.length === 0) return null;

        return (
          <div key={category.id} className="space-y-4">
            {/* Category Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {category.thumbnail_url && (
                  <div className="w-16 h-16 rounded-lg overflow-hidden">
                    <img
                      src={category.thumbnail_url}
                      alt={category.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="text-sm text-gray-600 mt-1">
                      {category.description}
                    </p>
                  )}
                </div>
              </div>
              <Link
                href={`/classes?category=${category.name}&type=${mediaType}`}
                className="flex items-center gap-1 text-sm text-pink-600 hover:text-pink-700 font-medium"
              >
                View All
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Category Classes Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {categoryClasses.map((cls) => (
                <Link
                  key={`category-${category.id}-${cls.id}`}
                  href={`/classes/${cls.seo_slug || cls.id}`}
                  className="group"
                >
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
                    {/* Thumbnail */}
                    <div className="relative aspect-video bg-gray-200 overflow-hidden">
                      {cls.image_url ? (
                        <img
                          src={cls.image_url}
                          alt={cls.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100">
                          <LayoutGrid className="w-12 h-12 text-pink-600" />
                        </div>
                      )}
                      
                      {/* Duration Badge */}
                      <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(cls.duration)}
                      </div>
                      
                      {/* Media Type Badge */}
                      <div className="absolute top-2 left-2 bg-pink-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                        {mediaType === "video" ? (
                          <>
                            <PlayCircle className="w-3 h-3" />
                            Video
                          </>
                        ) : (
                          <>
                            <Music className="w-3 h-3" />
                            Audio
                          </>
                        )}
                      </div>
                    </div>

                    {/* Content */}
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-pink-600 transition-colors">
                        {cls.title}
                      </h3>

                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {formatViews(cls.view_count)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
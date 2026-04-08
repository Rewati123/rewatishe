"use client";

import { Clock, Eye, Heart, Music, PlayCircle, LayoutGrid, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export default function TrendingContent({ classes, mediaType }) {
  if (!classes || classes.length === 0) return null;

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

  return (
    <section>
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="w-6 h-6 text-orange-500" />
        <h2 className="text-2xl font-bold text-gray-900">Trending Now</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {classes.map((cls, index) => (
          <Link
            key={`trending-${cls.id}`}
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
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-100 to-pink-100">
                    <LayoutGrid className="w-12 h-12 text-orange-600" />
                  </div>
                )}
                
                {/* Trending Rank Badge */}
                <div className="absolute top-2 left-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white text-xs px-2 py-1 rounded flex items-center gap-1 font-bold">
                  <TrendingUp className="w-3 h-3" />
                  #{index + 1}
                </div>
                
                {/* Duration Badge */}
                <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDuration(cls.duration)}
                </div>
                
                {/* Media Type Badge */}
                <div className="absolute top-2 right-2 bg-pink-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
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
                {/* Title */}
                <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-pink-600 transition-colors">
                  {cls.title}
                </h3>

                {/* Category */}
                {cls.category && (
                  <p className="text-sm text-gray-600 mb-2">{cls.category}</p>
                )}

                {/* Stats */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {formatViews(cls.view_count)}
                  </span>
                  {cls.like_count > 0 && (
                    <span className="flex items-center gap-1">
                      <Heart className="w-3 h-3 fill-pink-500 text-pink-500" />
                      {cls.like_count}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
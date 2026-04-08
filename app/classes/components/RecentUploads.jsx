"use client";

import { Clock, Eye, Heart, Music, PlayCircle, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export default function RecentUploads({ classes, mediaType }) {
  if (!classes || classes.length === 0) {
    return (
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Uploads</h2>
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <LayoutGrid className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No recent {mediaType} content</p>
        </div>
      </section>
    );
  }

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

  const formatTimeAgo = (date) => {
    if (!date) return "Recently";
    const now = new Date();
    const published = new Date(date);
    const diffMs = now - published;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Recent Uploads</h2>
        <Link 
          href={`/classes?type=${mediaType}`}
          className="text-sm text-pink-600 hover:text-pink-700 font-medium"
        >
          View All
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {classes.map((cls) => (
          <Link
            key={`recent-${cls.id}`}
            href={`/classes/${cls.seo_slug || cls.id}`}
            className="group block h-full"
          >
            <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200 h-full flex flex-col">
              {/* Thumbnail */}
              <div className="relative aspect-video bg-gray-200 overflow-hidden flex-shrink-0">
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
              <CardContent className="p-4 flex-1 flex flex-col">
                {/* Title with fixed height */}
                <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-pink-600 transition-colors min-h-[44px]">
                  {cls.title}
                </h3>

                {/* Category */}
                {cls.category && (
                  <p className="text-sm text-gray-600 mb-2 line-clamp-1">
                    {cls.category}
                  </p>
                )}

                {/* Stats - positioned at bottom */}
                <div className="mt-auto space-y-2">
                  {/* Views and Time */}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {formatViews(cls.view_count)}
                    </span>
                    <span>{formatTimeAgo(cls.published_at)}</span>
                  </div>

                  {/* Likes */}
                  {cls.like_count > 0 && (
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      <Heart className="w-3 h-3 fill-pink-500 text-pink-500" />
                      {cls.like_count}
                    </div>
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
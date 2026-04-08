"use client";

import Link from "next/link";
import Image from "next/image";
import { Calendar, Clock, Eye, Heart, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { autoExcerpt } from "@/lib/utils/cms-utils";

/**
 * A single blog card for the listing grid.
 * Renders cover image, category, title, excerpt, date, read time, and stats.
 */
export default function BlogCard({ post }) {
  if (!post) return null;

  const {
    title,
    slug,
    excerpt,
    body,
    body_format,
    cover_media,
    cms_categories,
    published_at,
    view_count = 0,
    like_count = 0,
    comment_count = 0,
    metadata,
  } = post;

  const displayExcerpt = excerpt || autoExcerpt(body, body_format, 150);
  const categoryName = cms_categories?.name;
  const categorySlug = cms_categories?.slug;
  const coverUrl = cover_media?.public_url;
  const coverAlt = cover_media?.alt_text || title;
  const readTime = metadata?.read_time || estimateReadTime(body);

  const formattedDate = published_at
    ? new Date(published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <Link href={`/blogs/${slug}`} className="group block">
      <article className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-purple-100/50 h-full flex flex-col">
        {/* Cover Image */}
        <div className="relative h-48 sm:h-56 overflow-hidden bg-gray-100">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={coverAlt}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-100 to-pink-100">
              <span className="text-4xl">📝</span>
            </div>
          )}
          {categoryName && (
            <Badge
              variant="secondary"
              className="absolute bottom-3 left-3 bg-white/95 text-purple-700 shadow-md hover:bg-white"
            >
              {categoryName}
            </Badge>
          )}
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col flex-1">
          {/* Meta */}
          <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
            {formattedDate && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {formattedDate}
              </span>
            )}
            {readTime && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {readTime} min read
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2 group-hover:text-purple-700 transition-colors">
            {title}
          </h3>

          {/* Excerpt */}
          <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-1">
            {displayExcerpt}
          </p>

          {/* Stats Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs text-gray-400">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" />
                {formatCount(view_count)}
              </span>
              <span className="flex items-center gap-1">
                <Heart className="h-3.5 w-3.5" />
                {formatCount(like_count)}
              </span>
              <span className="flex items-center gap-1">
                <MessageCircle className="h-3.5 w-3.5" />
                {formatCount(comment_count)}
              </span>
            </div>
            <span className="text-purple-600 font-medium group-hover:text-purple-700 transition-colors">
              Read more →
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

/** Estimate read time from body text (words / 200 wpm) */
function estimateReadTime(body = "") {
  const wordCount = body.replace(/<[^>]*>/g, "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

/** Format large counts: 1200 → 1.2K */
function formatCount(count = 0) {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}

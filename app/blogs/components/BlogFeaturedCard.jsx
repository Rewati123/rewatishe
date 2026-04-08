"use client";

import Link from "next/link";
import { Calendar, Clock, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { autoExcerpt } from "@/lib/utils/cms-utils";

/**
 * A large featured blog card for the hero section.
 */
export default function BlogFeaturedCard({ post }) {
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
    metadata,
  } = post;

  const displayExcerpt = excerpt || autoExcerpt(body, body_format, 250);
  const categoryName = cms_categories?.name;
  const coverUrl = cover_media?.public_url;
  const coverAlt = cover_media?.alt_text || title;
  const readTime = metadata?.read_time || estimateReadTime(body);
  const authorName = metadata?.author_name || "Sheconomy Team";

  const formattedDate = published_at
    ? new Date(published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <Link href={`/blogs/${slug}`} className="group block">
      <article className="grid grid-cols-1 lg:grid-cols-2 gap-0 bg-white rounded-2xl lg:rounded-3xl overflow-hidden shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-200/50">
        {/* Image */}
        <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] overflow-hidden bg-gray-100">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={coverAlt}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-200 to-pink-200">
              <span className="text-6xl">✍️</span>
            </div>
          )}
          {/* Gradient overlay for readability on mobile */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent lg:hidden" />
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <Badge className="bg-gradient-to-r from-pink-500 to-purple-600 text-white border-0">
              🌟 Featured
            </Badge>
            {categoryName && (
              <Badge variant="outline" className="text-purple-600 border-purple-200">
                {categoryName}
              </Badge>
            )}
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-4 group-hover:text-purple-700 transition-colors leading-tight">
            {title}
          </h2>

          <p className="text-gray-600 text-base sm:text-lg mb-6 leading-relaxed line-clamp-3">
            {displayExcerpt}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-gray-500 text-sm mb-6">
            {formattedDate && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {formattedDate}
              </span>
            )}
            {readTime && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {readTime} min read
              </span>
            )}
            <span className="flex items-center gap-1.5">
              👩‍💼 By {authorName}
            </span>
          </div>

          <Button
            className="w-fit bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white rounded-full px-6 gap-2 transition-all duration-300 group-hover:scale-105"
            size="lg"
          >
            Read Full Story
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </div>
      </article>
    </Link>
  );
}

function estimateReadTime(body = "") {
  const wordCount = body.replace(/<[^>]*>/g, "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import useCmsStore from "@/stores/cms-store";
import useAuthStore from "@/stores/authStore";
import { CmsContentService } from "@/lib/services/cms-service";
import BlogPostContent from "../components/BlogPostContent";
import BlogLikeButton from "../components/BlogLikeButton";
import BlogShareButton from "../components/BlogShareButton";
import BlogCommentSection from "../components/BlogCommentSection";
import { BlogPostSkeleton } from "../components/BlogSkeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Calendar,
  Clock,
  Eye,
  ArrowLeft,
  ChevronRight,
  Bookmark,
} from "lucide-react";

export default function BlogPostPageClient() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;

  const {
    currentContent,
    isFetching,
    fetchContentBySlug,
    checkLike,
    clearCurrentContent,
  } = useCmsStore();
  const { isAuthenticated } = useAuthStore();

  const [relatedPosts, setRelatedPosts] = useState([]);
  const [viewTracked, setViewTracked] = useState(false);
  // Track whether the initial fetch has completed (prevents premature "Not Found")
  const [initialized, setInitialized] = useState(false);

  // Fetch post on mount
  useEffect(() => {
    if (slug) {
      setInitialized(false);
      fetchContentBySlug(slug).finally(() => setInitialized(true));
    }
    return () => {
      clearCurrentContent();
      setInitialized(false);
    };
  }, [slug, fetchContentBySlug, clearCurrentContent]);

  // Track view count once
  useEffect(() => {
    if (currentContent?.id && !viewTracked) {
      CmsContentService.incrementViewCount(currentContent.id);
      setViewTracked(true);
    }
  }, [currentContent?.id, viewTracked]);

  // Check like status for authenticated users
  useEffect(() => {
    if (currentContent?.id && isAuthenticated) {
      checkLike(currentContent.id);
    }
  }, [currentContent?.id, isAuthenticated, checkLike]);

  // Fetch related posts (same category)
  useEffect(() => {
    async function loadRelated() {
      if (!currentContent?.category_id) return;
      const result = await CmsContentService.list({
        type: "post",
        status: "published",
        category_id: currentContent.category_id,
        limit: 4,
        order_by: "published_at",
        ascending: false,
      });
      if (result.success) {
        setRelatedPosts(result.data.filter((p) => p.id !== currentContent.id).slice(0, 3));
      }
    }
    loadRelated();
  }, [currentContent?.id, currentContent?.category_id]);

  // Show skeleton until the first fetch completes
  if (!initialized || (isFetching && !currentContent)) {
    return <BlogPostSkeleton />;
  }

  // Not found — only shown after fetch is fully done
  if (!currentContent) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-6xl mb-4">📄</p>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Post Not Found</h1>
        <p className="text-gray-500 mb-6">The article you're looking for doesn't exist or has been removed.</p>
        <Button onClick={() => router.push("/blogs")} variant="outline" className="rounded-full gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Button>
      </div>
    );
  }

  const post = currentContent;
  const {
    title,
    body,
    body_format = "html",
    excerpt,
    cover_media,
    cms_categories,
    cms_content_tag_map = [],
    published_at,
    view_count = 0,
    like_count = 0,
    comment_count = 0,
    allow_comments = true,
    metadata,
  } = post;

  const categoryName = cms_categories?.name;
  const categorySlug = cms_categories?.slug;
  const coverUrl = cover_media?.public_url;
  const coverAlt = cover_media?.alt_text || title;
  const tags = cms_content_tag_map
    .map((m) => m.cms_tags)
    .filter(Boolean);
  const readTime = metadata?.read_time || estimateReadTime(body);
  const authorName = metadata?.author_name || "Sheconomy Team";
  const authorAvatar = metadata?.author_avatar;

  const formattedDate = published_at
    ? new Date(published_at).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  // JSON-LD structured data for the article
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: excerpt,
    image: coverUrl,
    datePublished: published_at,
    dateModified: post.updated_at,
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: "Sheconomy",
      logo: {
        "@type": "ImageObject",
        url: `${typeof window !== "undefined" ? window.location.origin : ""}/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": typeof window !== "undefined" ? window.location.href : "",
    },
  };

  return (
    <div className="min-h-screen bg-white">
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <div className="border-b bg-gray-50/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-purple-600 transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/blogs" className="hover:text-purple-600 transition-colors">
              Blog
            </Link>
            {categoryName && (
              <>
                <ChevronRight className="h-3.5 w-3.5" />
                <Link
                  href={`/blogs?category=${categorySlug}`}
                  className="hover:text-purple-600 transition-colors"
                >
                  {categoryName}
                </Link>
              </>
            )}
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-gray-800 font-medium truncate max-w-[200px]">{title}</span>
          </nav>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Header */}
        <header className="mb-8">
          {/* Category Badge */}
          {categoryName && (
            <Link href={`/blogs?category=${categorySlug}`}>
              <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-200 mb-4">
                {categoryName}
              </Badge>
            </Link>
          )}

          {/* Title */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight mb-4">
            {title}
          </h1>

          {/* Excerpt */}
          {excerpt && (
            <p className="text-lg sm:text-xl text-gray-600 leading-relaxed mb-6">
              {excerpt}
            </p>
          )}

          {/* Author & Meta */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                {authorAvatar && <AvatarImage src={authorAvatar} />}
                <AvatarFallback className="bg-purple-100 text-purple-700">
                  {getInitials(authorName)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold text-gray-800">{authorName}</p>
                <p className="text-xs text-gray-500">{formattedDate}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {readTime} min read
              </span>
              <span className="flex items-center gap-1.5">
                <Eye className="h-4 w-4" />
                {formatCount(view_count)} views
              </span>
            </div>
          </div>
        </header>

        {/* Cover Image */}
        {coverUrl && (
          <div className="mb-8 rounded-xl overflow-hidden shadow-md">
            <img
              src={coverUrl}
              alt={coverAlt}
              className="w-full h-auto max-h-[500px] object-cover"
            />
          </div>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            {tags.map((tag) => (
              <Link key={tag.id} href={`/blogs?tag=${tag.slug}`}>
                <Badge
                  variant="outline"
                  className="text-purple-600 border-purple-200 hover:bg-purple-50 cursor-pointer"
                >
                  #{tag.name}
                </Badge>
              </Link>
            ))}
          </div>
        )}

        {/* Post Body */}
        <BlogPostContent body={body} format={body_format} className="mb-10" />

        {/* Tags (bottom) */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {tags.map((tag) => (
              <Link key={tag.id} href={`/blogs?tag=${tag.slug}`}>
                <Badge
                  variant="outline"
                  className="text-gray-500 border-gray-200 hover:bg-gray-50"
                >
                  #{tag.name}
                </Badge>
              </Link>
            ))}
          </div>
        )}

        <Separator className="my-8" />

        {/* Action Bar */}
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-2">
            <BlogLikeButton
              contentId={post.id}
              initialLiked={false}
              initialCount={like_count}
            />
            <BlogShareButton title={title} slug={slug} />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/blogs")}
            className="gap-2 text-gray-500 rounded-full"
          >
            <ArrowLeft className="h-4 w-4" />
            All Articles
          </Button>
        </div>

        {/* Comments */}
        {allow_comments && (
          <>
            <Separator className="my-8" />
            <BlogCommentSection contentId={post.id} commentCount={comment_count} />
          </>
        )}

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <>
            <Separator className="my-10" />
            <section>
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Related Articles</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {relatedPosts.map((rp) => (
                  <Link key={rp.id} href={`/blogs/${rp.slug}`} className="group block">
                    <div className="bg-gray-50 rounded-xl overflow-hidden border border-gray-100 transition-all hover:-translate-y-1 hover:shadow-md">
                      {rp.cover_media?.public_url ? (
                        <img
                          src={rp.cover_media.public_url}
                          alt={rp.cover_media.alt_text || rp.title}
                          className="w-full h-36 object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-36 flex items-center justify-center bg-gradient-to-br from-purple-100 to-pink-100">
                          <span className="text-3xl">📝</span>
                        </div>
                      )}
                      <div className="p-4">
                        <h4 className="font-semibold text-gray-800 line-clamp-2 group-hover:text-purple-700 transition-colors text-sm">
                          {rp.title}
                        </h4>
                        <p className="text-xs text-gray-500 mt-2">
                          {rp.published_at &&
                            new Date(rp.published_at).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </article>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function estimateReadTime(body = "") {
  const wordCount = body.replace(/<[^>]*>/g, "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

function formatCount(count = 0) {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}

function getInitials(name = "") {
  return name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "S";
}

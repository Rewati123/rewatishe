"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  Eye,
  Calendar,
  Tag,
  Share2,
  Clock,
  ArrowLeft,
  Hash,
  User,
  Bell,
  BellOff,
    ChevronDown,
    ChevronUp  
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import MediaPlayer from "../components/MediaPlayer";
import LikeButton from "../components/LikeButton";
import CommentsSection from "../components/CommentsSection";
import RelatedClasses from "../components/RelatedClasses";

// Skeleton Components
const PlayerSkeleton = () => (
  <div className="aspect-video bg-gray-200 rounded-lg animate-pulse" />
);

const DetailsSkeleton = () => (
  <div className="space-y-6">
    <div className="space-y-3">
      <div className="h-8 bg-gray-200 rounded animate-pulse w-3/4" />
      <div className="h-6 bg-gray-200 rounded animate-pulse w-1/2" />
      <div className="flex gap-3">
        <div className="h-10 bg-gray-200 rounded animate-pulse w-24" />
        <div className="h-10 bg-gray-200 rounded animate-pulse w-24" />
      </div>
    </div>
    <div className="h-48 bg-gray-200 rounded-lg animate-pulse" />
  </div>
);

export default function ClassDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;

  const [classData, setClassData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewIncremented, setViewIncremented] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [showReadMore, setShowReadMore] = useState(false);
  const [channelData, setChannelData] = useState(null);
  const [userId, setUserId] = useState(null);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    if (slug) {
      loadClass();
      checkAuth();
    }
  }, [slug]);

  const loadClass = async () => {
    try {
      setLoading(true);

      // Try to fetch by seo_slug first, fallback to id
      let query = supabase
        .from("programs_seo_view")
        .select("*")
        .eq("seo_slug", slug);

      let { data, error } = await query.maybeSingle();

      // If not found by slug, try by ID
      if (!data) {
        const { data: dataById, error: errorById } = await supabase
          .from("programs_seo_view")
          .select("*")
          .eq("id", slug)
          .maybeSingle();

        data = dataById;
        error = errorById;
      }

      if (error && error.code !== "PGRST116") throw error;

      if (!data) {
        toast.error("Class not found");
        router.push("/classes");
        return;
      }

      setClassData(data);

      // Load channel data if external_author_id exists
      if (data.external_author_id) {
        await loadChannelData(data.external_author_id);
      }

      // Increment view count (only once per session)
      if (!viewIncremented) {
        await incrementViewCount(data.id);
        setViewIncremented(true);
      }
    } catch (error) {
      console.error("Error loading class:", error);
      toast.error("Failed to load class");
    } finally {
      setLoading(false);
    }
  };

  const checkAuth = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        // Check if already subscribed
        if (classData?.external_author_id) {
          await checkSubscriptionStatus(session.user.id, classData.external_author_id);
        }
      }
    } catch (error) {
      console.error("Error checking auth:", error);
    }
  };

  const loadChannelData = async (authorId) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, bio, headline")
        .eq("id", authorId)
        .single();

      if (error) throw error;
      setChannelData(data);
    } catch (error) {
      console.error("Error loading channel data:", error);
    }
  };

  const checkSubscriptionStatus = async (followerId, followingId) => {
    try {
      const { data, error } = await supabase
        .from("follows")
        .select("status")
        .eq("follower_id", followerId)
        .eq("following_id", followingId)
        .eq("status", "active")
        .maybeSingle();

      if (error && error.code !== "PGRST116") throw error;
      setIsSubscribed(!!data);
    } catch (error) {
      console.error("Error checking subscription:", error);
    }
  };

  const toggleSubscribe = async () => {
    if (!userId) {
      toast.error("Please sign in to subscribe");
      return;
    }

    if (!classData?.external_author_id) return;

    try {
      setSubscribing(true);

      if (isSubscribed) {
        // Unsubscribe - update status to inactive
        const { error } = await supabase
          .from("follows")
          .update({ status: "inactive" })
          .eq("follower_id", userId)
          .eq("following_id", classData.external_author_id);

        if (error) throw error;
        setIsSubscribed(false);
        toast.success("Unsubscribed");
      } else {
        // Subscribe - insert or update
        const { error } = await supabase.from("follows").upsert(
          {
            follower_id: userId,
            following_id: classData.external_author_id,
            status: "active",
          },
          {
            onConflict: "follower_id,following_id",
          }
        );

        if (error) throw error;
        setIsSubscribed(true);
        toast.success("Subscribed!");
      }
    } catch (error) {
      console.error("Error toggling subscription:", error);
      toast.error("Failed to update subscription");
    } finally {
      setSubscribing(false);
    }
  };

  const incrementViewCount = async (classId) => {
    try {
      const { error } = await supabase.rpc("increment_program_views", {
        program_id: classId,
      });

      if (error) {
        console.error("Error incrementing views:", error);
      }
    } catch (error) {
      console.error("Error incrementing views:", error);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: classData.title,
          text: classData.description,
          url: url,
        });
        toast.success("Shared successfully!");
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Error sharing:", error);
      }
    }
  };


  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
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

    if (diffDays === 0) return "today";
    if (diffDays === 1) return "yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Back Button Skeleton */}
          {/* <div className="mb-6">
            <div className="h-10 bg-gray-200 rounded animate-pulse w-32" />
          </div> */}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content Skeleton */}
            <div className="lg:col-span-2 space-y-6">
              <PlayerSkeleton />
              <DetailsSkeleton />
            </div>

            {/* Sidebar Skeleton */}
            <div className="lg:col-span-1">
              <div className="space-y-3">
                <div className="h-6 bg-gray-200 rounded animate-pulse w-32" />
                {[...Array(3)].map((_, i) => (
                  <div key={`related-skeleton-${i}`} className="flex gap-3">
                    <div className="w-40 h-24 bg-gray-200 rounded-lg animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded animate-pulse" />
                      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Class not found
            </h2>
            <Button onClick={() => router.push("/classes")} variant="default">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Classes
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const mediaUrl =
    classData.media_type === "video"
      ? classData.video_url
      : classData.audio_url;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6">

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-4">
            {/* Media Player */}
            <MediaPlayer
              type={classData.media_type}
              url={mediaUrl}
              thumbnail={classData.image_url}
            />

            {/* Title and Primary Info */}
            <div className="space-y-3">
              <h1 className="text-xl md:text-2xl font-bold text-gray-900 leading-tight">
                {classData.title}
              </h1>

              {/* Stats Row */}
              <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {formatViews(classData.view_count)}
                </span>
                <span>•</span>
                <span>{formatTimeAgo(classData.published_at)}</span>
                {classData.duration && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {classData.duration}
                    </span>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2 pb-4 border-b border-gray-200">
                <LikeButton
                  programId={classData.id}
                  initialLikes={classData.like_count || 0}
                />
                <Button
                  variant="outline"
                  onClick={handleShare}
                  className="rounded-full hover:bg-gray-100"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>

            {/* Channel/Creator Section */}
            {classData.external_author_id && (
              <Card className="border-gray-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <Link
                      href={`/creators/${classData.external_author_id}`}
                      className="flex-shrink-0"
                    >
                      {channelData?.avatar_url ? (
                        <img
                          src={channelData.avatar_url}
                          alt={channelData.full_name}
                          className="w-10 h-10 rounded-full object-cover hover:ring-2 hover:ring-pink-600 transition-all"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-600 to-purple-600 flex items-center justify-center hover:ring-2 hover:ring-pink-600 transition-all">
                          <User className="w-5 h-5 text-white" />
                        </div>
                      )}
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/creators/${classData.external_author_id}`}
                        className="hover:text-pink-600 transition-colors"
                      >
                        <h4 className="font-semibold text-sm">
                          {channelData?.full_name || "Channel Name"}
                        </h4>
                      </Link>
                      <p className="text-xs text-gray-600">
                        {channelData?.headline || channelData?.bio || "Educational content creator"}
                      </p>
                    </div>
                    <Button
                      onClick={toggleSubscribe}
                      disabled={subscribing || !userId}
                      variant={isSubscribed ? "outline" : "default"}
                      className={
                        isSubscribed
                          ? "rounded-full"
                          : "rounded-full bg-pink-600 hover:bg-pink-700"
                      }
                    >
                      {subscribing ? (
                        <>
                          <span className="animate-spin mr-2">⏳</span>
                          Loading...
                        </>
                      ) : isSubscribed ? (
                        <>
                          <BellOff className="w-4 h-4 mr-2" />
                          Subscribed
                        </>
                      ) : (
                        <>
                          <Bell className="w-4 h-4 mr-2" />
                          Subscribe
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

           {/* Description */}
<Card className="border-gray-200">
  <CardContent className="p-4">
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="flex items-center gap-4 text-xs text-gray-600 mb-3">
        <span className="flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          {formatDate(classData.published_at)}
        </span>
        {classData.category && (
          <Badge
            variant="secondary"
            className="bg-pink-100 text-pink-700 hover:bg-pink-200"
          >
            <Tag className="w-3 h-3 mr-1" />
            {classData.category}
          </Badge>
        )}
      </div>

      <div className="relative">
        <p
          className={`text-sm text-gray-700 whitespace-pre-wrap leading-relaxed ${
            !classData.isDescriptionExpanded ? "line-clamp-3" : ""
          }`}
          ref={(el) => {
            if (el) {
              // Store whether content exceeds 3 lines
              if (el.scrollHeight > el.clientHeight) {
                setShowReadMore(true);
              }
            }
          }}
        >
          {classData.description}
        </p>
        
        {/* Read More/Less Button */}
        {showReadMore && (
          <button
            onClick={() => setClassData(prev => ({
              ...prev,
              isDescriptionExpanded: !prev.isDescriptionExpanded
            }))}
            className="mt-1 text-pink-600 hover:text-pink-700 text-sm font-medium flex items-center gap-1"
          >
            {classData.isDescriptionExpanded ? (
              <>
                <span>Show Less</span>
                <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Read More</span>
                <ChevronDown className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Tags */}
      {classData.tags && classData.tags.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200 flex flex-wrap gap-2">
          {classData.tags.map((tag, index) => (
            <Badge
              key={index}
              variant="outline"
              className="text-xs hover:bg-gray-100"
            >
              <Hash className="w-3 h-3 mr-0.5" />
              {tag}
            </Badge>
          ))}
        </div>
      )}

      {/* SEO Keywords */}
      {classData.seo_keywords && classData.seo_keywords.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {classData.seo_keywords.map((keyword, index) => (
            <Badge
              key={index}
              variant="secondary"
              className="text-xs bg-pink-50 text-pink-700 hover:bg-pink-100"
            >
              {keyword}
            </Badge>
          ))}
        </div>
      )}
    </div>
  </CardContent>
</Card>
            {/* Comments Section */}
            <Card className="border-gray-200">
              <CardContent className="p-6">
                <CommentsSection programId={classData.id} />
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="lg:sticky ">
              {/* In the RelatedClasses component call, add authorId and tags props */}
<RelatedClasses
  currentClassId={classData.id}
  category={classData.category}
  authorId={classData.external_author_id}
  tags={classData.tags}
  limit={15}
/>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
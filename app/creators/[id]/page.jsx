"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  User,
  Bell,
  BellOff,
  PlayCircle,
  Music,
  Eye,
  Heart,
  Clock,
  Share2,
  ArrowLeft,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

// Skeleton Components
const ProfileSkeleton = () => (
  <div className="space-y-6">
    <div className="flex items-start gap-6">
      <div className="w-32 h-32 bg-gray-200 rounded-full animate-pulse" />
      <div className="flex-1 space-y-3">
        <div className="h-8 bg-gray-200 rounded animate-pulse w-64" />
        <div className="h-4 bg-gray-200 rounded animate-pulse w-48" />
        <div className="h-4 bg-gray-200 rounded animate-pulse w-96" />
        <div className="flex gap-3">
          <div className="h-10 bg-gray-200 rounded animate-pulse w-32" />
          <div className="h-10 bg-gray-200 rounded animate-pulse w-32" />
        </div>
      </div>
    </div>
  </div>
);

const ContentSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
    {[...Array(8)].map((_, i) => (
      <Card key={`skeleton-${i}`} className="overflow-hidden">
        <div className="aspect-video bg-gray-200 animate-pulse" />
        <CardContent className="p-4 space-y-2">
          <div className="h-4 bg-gray-200 rounded animate-pulse" />
          <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
          <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2" />
        </CardContent>
      </Card>
    ))}
  </div>
);

export default function CreatorChannelPage() {
  const params = useParams();
  const router = useRouter();
  const creatorId = params?.id;

  const [creatorData, setCreatorData] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [userId, setUserId] = useState(null);
  const [subscribing, setSubscribing] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    if (creatorId) {
      loadCreatorData();
      checkAuth();
    }
  }, [creatorId]);

  const checkAuth = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        // Check if already subscribed
        if (creatorId) {
          await checkSubscriptionStatus(session.user.id, creatorId);
        }
      }
    } catch (error) {
      console.error("Error checking auth:", error);
    }
  };

  const loadCreatorData = async () => {
    try {
      setLoading(true);

      // Load creator profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", creatorId)
        .single();

      if (profileError) throw profileError;

      if (!profileData) {
        toast.error("Creator not found");
        router.push("/classes");
        return;
      }

      setCreatorData(profileData);

      // Load all programs by this creator
      const { data: programsData, error: programsError } = await supabase
        .from("programs_seo_view")
        .select("*")
        .eq("external_author_id", creatorId)
        .order("published_at", { ascending: false });

      if (programsError) throw programsError;
      setPrograms(programsData || []);
    } catch (error) {
      console.error("Error loading creator data:", error);
      toast.error("Failed to load creator profile");
    } finally {
      setLoading(false);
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

    try {
      setSubscribing(true);

      if (isSubscribed) {
        // Unsubscribe
        const { error } = await supabase
          .from("follows")
          .update({ status: "inactive" })
          .eq("follower_id", userId)
          .eq("following_id", creatorId);

        if (error) throw error;
        setIsSubscribed(false);
        toast.success("Unsubscribed");
      } else {
        // Subscribe
        const { error } = await supabase.from("follows").upsert(
          {
            follower_id: userId,
            following_id: creatorId,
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

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: creatorData.full_name,
          text: `Check out ${creatorData.full_name}'s channel`,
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

  const getFilteredPrograms = () => {
    switch (activeTab) {
      case "videos":
        return programs.filter((p) => p.media_type === "video");
      case "audio":
        return programs.filter((p) => p.media_type === "audio");
      default:
        return programs;
    }
  };

  const getTotalStats = () => {
    const totalViews = programs.reduce((sum, p) => sum + (p.view_count || 0), 0);
    const totalLikes = programs.reduce((sum, p) => sum + (p.like_count || 0), 0);
    return { totalViews, totalLikes };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="mb-6">
            <div className="h-10 bg-gray-200 rounded animate-pulse w-32" />
          </div>
          <ProfileSkeleton />
          <div className="mt-8">
            <ContentSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (!creatorData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center py-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Creator not found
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

  const stats = getTotalStats();
  const filteredPrograms = getFilteredPrograms();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* Creator Profile Section */}
        <Card className="border-gray-200 mb-8">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-start gap-6">
              {/* Avatar */}
              <Avatar className="w-32 h-32 ring-4 ring-pink-100">
                <AvatarImage
                  src={creatorData.avatar_url}
                  alt={creatorData.full_name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-gradient-to-br from-pink-600 to-purple-600 text-white text-3xl">
                  <User className="w-16 h-16" />
                </AvatarFallback>
              </Avatar>

              {/* Creator Info */}
              <div className="flex-1 min-w-0">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {creatorData.full_name || creatorData.username}
                </h1>

                {/* Username and Stats */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                  {creatorData.username && (
                    <span>@{creatorData.username}</span>
                  )}
                  {creatorData.follower_count > 0 && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {creatorData.follower_count >= 1000000
                          ? `${(creatorData.follower_count / 1000000).toFixed(1)}M`
                          : creatorData.follower_count >= 1000
                          ? `${(creatorData.follower_count / 1000).toFixed(1)}K`
                          : creatorData.follower_count}{" "}
                        subscribers
                      </span>
                    </>
                  )}
                  <span>•</span>
                  <span>{programs.length} classes</span>
                  {stats.totalViews > 0 && (
                    <>
                      <span>•</span>
                      <span>{formatViews(stats.totalViews)}</span>
                    </>
                  )}
                </div>

                {/* Headline */}
                {creatorData.headline && (
                  <p className="text-gray-700 font-medium mb-2">
                    {creatorData.headline}
                  </p>
                )}

                {/* Bio */}
                {creatorData.bio && (
                  <p className="text-gray-600 mb-4 leading-relaxed">
                    {creatorData.bio}
                  </p>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3">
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

                  <Button
                    variant="outline"
                    onClick={handleShare}
                    className="rounded-full"
                  >
                    <Share2 className="w-4 h-4 mr-2" />
                    Share
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3 mb-8">
            <TabsTrigger value="all">
              All ({programs.length})
            </TabsTrigger>
            <TabsTrigger value="videos" className="flex items-center gap-2">
              <PlayCircle className="w-4 h-4" />
              Videos ({programs.filter((p) => p.media_type === "video").length})
            </TabsTrigger>
            <TabsTrigger value="audio" className="flex items-center gap-2">
              <Music className="w-4 h-4" />
              Audio ({programs.filter((p) => p.media_type === "audio").length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            <ContentGrid programs={filteredPrograms} />
          </TabsContent>

          <TabsContent value="videos">
            <ContentGrid programs={filteredPrograms} />
          </TabsContent>

          <TabsContent value="audio">
            <ContentGrid programs={filteredPrograms} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Content Grid Component
function ContentGrid({ programs }) {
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

  if (!programs || programs.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-lg border border-gray-200">
        <PlayCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No content yet
        </h3>
        <p className="text-gray-600">This creator hasn't published any classes</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {programs.map((program) => (
        <Link
          key={`creator-program-${program.id}`}
          href={`/classes/${program.seo_slug || program.id}`}
          className="group"
        >
          <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
            {/* Thumbnail */}
            <div className="relative aspect-video bg-gray-200 overflow-hidden">
              {program.image_url ? (
                <img
                  src={program.image_url}
                  alt={program.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100">
                  {program.media_type === "video" ? (
                    <PlayCircle className="w-12 h-12 text-pink-600" />
                  ) : (
                    <Music className="w-12 h-12 text-pink-600" />
                  )}
                </div>
              )}

              {/* Duration Badge */}
              {program.duration && (
                <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {program.duration}
                </div>
              )}

              {/* Media Type Badge */}
              <div className="absolute top-2 left-2 bg-pink-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                {program.media_type === "video" ? (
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
                {program.title}
              </h3>

              {/* Category */}
              {program.category && (
                <Badge variant="secondary" className="mb-2 text-xs">
                  {program.category}
                </Badge>
              )}

              {/* Stats */}
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  {formatViews(program.view_count)}
                </span>
                <span>{formatTimeAgo(program.published_at)}</span>
              </div>

              {/* Likes */}
              {program.like_count > 0 && (
                <div className="mt-2 text-xs text-gray-500 flex items-center gap-1">
                  <Heart className="w-3 h-3 fill-pink-500 text-pink-500" />
                  {program.like_count}
                </div>
              )}
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

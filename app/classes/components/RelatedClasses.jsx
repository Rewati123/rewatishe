"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Clock, Eye, PlayCircle, Music, LayoutGrid, User } from "lucide-react";

// Skeleton Component
const RelatedClassSkeleton = () => (
  <div className="flex gap-3">
    <div className="relative w-40 h-24 flex-shrink-0 bg-gray-200 rounded-lg animate-pulse" />
    <div className="flex-1 py-1 space-y-2">
      <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />
      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
      <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2" />
      <div className="h-3 bg-gray-200 rounded animate-pulse w-1/3" />
    </div>
  </div>
);

export default function RelatedClasses({ currentClassId, category, authorId, tags, limit = 10 }) {
  const [relatedClasses, setRelatedClasses] = useState([]);
  const [creators, setCreators] = useState({}); // Store creator info by ID
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadRelatedClasses();
  }, [currentClassId, category, authorId, tags]);

  const loadRelatedClasses = async () => {
    try {
      setLoading(true);
      
      // First, get the current class details if we need more info
      const { data: currentClass } = await supabase
        .from("programs_seo_view")
        .select("*")
        .eq("id", currentClassId)
        .single();

      if (!currentClass) return;

      // Build query to find related classes
      let query = supabase
        .from("programs_seo_view")
        .select("*")
        .neq("id", currentClassId)
        .order("view_count", { ascending: false });

      // Create an array of OR conditions for different matching criteria
      const orConditions = [];

      // 1. Same category
      if (currentClass.category) {
        orConditions.push(`category.eq.${currentClass.category}`);
      }

      // 2. Same author
      if (currentClass.external_author_id) {
        orConditions.push(`external_author_id.eq.${currentClass.external_author_id}`);
      }

      // 3. Same tags (check if tags array contains any of current class tags)
      if (currentClass.tags && currentClass.tags.length > 0) {
        // For each tag, add a condition
        currentClass.tags.forEach(tag => {
          orConditions.push(`tags.cs.{${JSON.stringify(tag)}}`);
        });
      }

      // Apply OR conditions if we have any
      if (orConditions.length > 0) {
        // Convert array to Supabase OR format: or=(condition1,condition2)
        query = query.or(orConditions.join(','));
      }

      // Get the related classes
      const { data, error } = await query.limit(limit);

      if (error) throw error;

      let finalResults = data || [];

      // If we don't have enough results, fall back to just category
      if (data && data.length < limit && currentClass.category) {
        const { data: fallbackData } = await supabase
          .from("programs_seo_view")
          .select("*")
          .neq("id", currentClassId)
          .eq("category", currentClass.category)
          .order("view_count", { ascending: false })
          .limit(limit);
        
        // Merge results, removing duplicates
        const combined = [...(data || []), ...(fallbackData || [])];
        const uniqueIds = new Set();
        const uniqueResults = [];
        
        combined.forEach(item => {
          if (!uniqueIds.has(item.id) && uniqueResults.length < limit) {
            uniqueIds.add(item.id);
            uniqueResults.push(item);
          }
        });
        
        finalResults = uniqueResults;
      }

      setRelatedClasses(finalResults);

      // Load creator information for related classes
      if (finalResults.length > 0) {
        await loadCreatorsInfo(finalResults);
      }

    } catch (error) {
      console.error("Error loading related classes:", error);
      // Fallback to category-only query
      try {
        const { data } = await supabase
          .from("programs_seo_view")
          .select("*")
          .neq("id", currentClassId)
          .eq("category", category)
          .order("view_count", { ascending: false })
          .limit(limit);
        
        setRelatedClasses(data || []);
        
        if (data && data.length > 0) {
          await loadCreatorsInfo(data);
        }
      } catch (fallbackError) {
        console.error("Fallback query failed:", fallbackError);
        setRelatedClasses([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadCreatorsInfo = async (classes) => {
    try {
      // Extract unique creator IDs from related classes
      const creatorIds = classes
        .map(cls => cls.external_author_id)
        .filter((id, index, self) => id && self.indexOf(id) === index);

      if (creatorIds.length === 0) return;

      // Fetch creator information
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, headline")
        .in("id", creatorIds);

      if (error) throw error;

      // Create a map of creator ID to creator info
      const creatorsMap = {};
      data.forEach(creator => {
        creatorsMap[creator.id] = creator;
      });

      setCreators(creatorsMap);
    } catch (error) {
      console.error("Error loading creators info:", error);
    }
  };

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

  if (loading) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-gray-900">Related Classes</h3>
        <div className="space-y-3">
          {[...Array(Math.min(limit, 6))].map((_, i) => (
            <RelatedClassSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (relatedClasses.length === 0) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-gray-900">Related Classes</h3>
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <LayoutGrid className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No related classes found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-gray-900">Related Classes</h3>
      <div className="space-y-3">
        {relatedClasses.map((cls) => {
          const creator = cls.external_author_id ? creators[cls.external_author_id] : null;
          const isSameCreator = authorId && cls.external_author_id === authorId;

          return (
            <Link
              key={cls.id}
              href={`/classes/${cls.seo_slug || cls.id}`}
              className="block group"
            >
              <div className="flex gap-3 hover:bg-gray-50 rounded-lg transition-colors p-1 -m-1">
                {/* Thumbnail */}
                <div className="relative w-40 h-24 flex-shrink-0 bg-gray-200 rounded-lg overflow-hidden">
                  {cls.image_url ? (
                    <img
                      src={cls.image_url}
                      alt={cls.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100">
                      <LayoutGrid className="w-8 h-8 text-pink-600" />
                    </div>
                  )}
                  
                  {/* Duration Badge */}
                  <div className="absolute bottom-1.5 right-1.5 bg-black/90 backdrop-blur-sm text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {formatDuration(cls.duration)}
                  </div>

                  {/* Media Type Badge */}
                  <div className="absolute top-1.5 left-1.5 bg-pink-600/90 backdrop-blur-sm text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-0.5">
                    {cls.media_type === "video" ? (
                      <PlayCircle className="w-2.5 h-2.5" />
                    ) : (
                      <Music className="w-2.5 h-2.5" />
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 py-1 min-w-0 flex flex-col justify-between">
                  {/* Title */}
                  <h4 className="font-semibold text-sm line-clamp-2 group-hover:text-pink-600 transition-colors mb-1 leading-tight">
                    {cls.title}
                  </h4>

                  <div className="space-y-1">
                    {/* Creator name with link */}
                    {cls.external_author_id && creator && (
                      <div className="flex items-center gap-1 text-xs">
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/creators/${cls.external_author_id}`);
                          }}
                          className="flex items-center gap-1 hover:text-pink-600 transition-colors cursor-pointer"
                        >
                          <User className={`w-3 h-3 ${isSameCreator ? 'text-pink-600' : 'text-gray-500'}`} />
                          <span className={isSameCreator ? 'text-pink-600 font-medium' : 'text-gray-600'}>
                            {creator.full_name || "Unknown Creator"}
                          </span>
                        </span>
                      </div>
                    )}

                    {/* Category */}
                    {cls.category && (
                      <p className="text-xs text-gray-600">
                        {cls.category}
                      </p>
                    )}

                    {/* Views & Time */}
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {formatViews(cls.view_count)}
                      </span>
                      <span>•</span>
                      <span>{formatTimeAgo(cls.published_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
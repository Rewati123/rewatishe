"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Music, PlayCircle, ArrowLeft, Eye, Clock } from "lucide-react";
import Link from "next/link";

// Import sub-components
import CategoryTags from "./components/CategoryTags";
import TopCreators from "./components/TopCreators";
import RecentUploads from "./components/RecentUploads";
import CategoriesSection from "./components/CategoriesSection";
import FeaturedContent from "./components/FeaturedContent";
import TrendingContent from "./components/TrendingContent";
import AllContent from "./components/AllContent";

export default function ClassesPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const typeParam = searchParams.get("type"); // Get ?type=video or ?type=audio
  const categoryParam = searchParams.get("category"); // Get ?category=...
  
  const [activeTab, setActiveTab] = useState(typeParam || "audio");
  const [classes, setClasses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);

  // Determine if we're in filtered view mode (from URL params)
  const isFilteredView = typeParam !== null || categoryParam !== null;

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    // Update active tab when URL params change
    if (typeParam) {
      setActiveTab(typeParam);
    }
  }, [typeParam]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load all classes
      const { data: classesData, error: classesError } = await supabase
        .from("programs_seo_view")
        .select("*")
        .order("published_at", { ascending: false });

      if (classesError) throw classesError;
      setClasses(classesData || []);

      // Load categories
      const { data: categoriesData, error: categoriesError } = await supabase
        .from("program_categories")
        .select("*")
        .order("name");

      if (categoriesError) throw categoriesError;
      setCategories(categoriesData || []);

      // Load top creators - only those who have programs
      // First, get unique external_author_ids from programs
      const { data: programAuthors, error: authorsError } = await supabase
        .from("programs")
        .select("external_author_id")
        .not("external_author_id", "is", null);

      if (authorsError) throw authorsError;

      // Extract unique author IDs
      const authorIds = [...new Set(
        (programAuthors || []).map(p => p.external_author_id).filter(Boolean)
      )];

      if (authorIds.length > 0) {
        // Fetch profiles for these authors
        const { data: creatorsData, error: creatorsError } = await supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url, follower_count, bio")
          .in("id", authorIds)
          .eq("is_active", true)
          .order("follower_count", { ascending: false })
          .limit(10);

        if (creatorsError) throw creatorsError;
        setCreators(creatorsData || []);
      } else {
        setCreators([]);
      }

    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Failed to load content");
    } finally {
      setLoading(false);
    }
  };

  // Filter classes by media type
  const getFilteredClasses = (mediaType) => {
    let filtered = classes.filter((cls) => cls.media_type === mediaType);
    
    // Apply category filter if present
    if (categoryParam) {
      filtered = filtered.filter((cls) => cls.category === categoryParam);
    }
    
    return filtered;
  };

  // Get all classes for filtered view
  const getAllClasses = () => {
    let allClasses = [...classes];
    
    // Apply category filter if present
    if (categoryParam) {
      allClasses = allClasses.filter((cls) => cls.category === categoryParam);
    }
    
    return allClasses;
  };

  // Get unique categories for each media type
  const getCategoriesForMediaType = (mediaType) => {
    const filteredClasses = getFilteredClasses(mediaType);
    const categoryNames = filteredClasses
      .map(cls => cls.category)
      .filter(Boolean);
    return [...new Set(categoryNames)].sort();
  };

  // Shuffle array for random content
  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // Use useMemo for shuffled arrays to prevent duplicate key errors
  const audioClasses = useMemo(() => 
    shuffleArray(getFilteredClasses("audio")), 
    [classes, categoryParam]
  );

  const videoClasses = useMemo(() => 
    shuffleArray(getFilteredClasses("video")), 
    [classes, categoryParam]
  );

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-10 bg-gray-200 rounded animate-pulse w-48 mb-8" />
        <div className="space-y-8">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-64 bg-gray-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // If URL params exist, show filtered view
  if (isFilteredView) {
    const filteredData = typeParam 
      ? getFilteredClasses(typeParam)
      : getAllClasses();

    const pageTitle = categoryParam 
      ? `${categoryParam}${typeParam ? ` - ${typeParam === 'video' ? 'Videos' : 'Audio'}` : ''}`
      : typeParam === 'video' ? 'All Videos' : 'All Audio';

    return (
      <div className="max-w-7xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">{pageTitle}</h1>
          <p className="text-gray-600">
            {filteredData.length} {filteredData.length === 1 ? 'item' : 'items'} found
          </p>
        </div>

        {/* All Content WITHOUT Infinite Scroll for filtered view - Equal height cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredData.map((cls) => (
            <Link
              key={cls.id}
              href={`/classes/${cls.seo_slug || cls.id}`}
              className="group block h-full"
            >
              <div className="overflow-hidden hover:shadow-lg transition-shadow duration-200 h-full flex flex-col bg-white rounded-lg border border-gray-200">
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
                      <div className="w-12 h-12 text-pink-600">
                        {typeParam === 'video' ? <PlayCircle className="w-12 h-12" /> : <Music className="w-12 h-12" />}
                      </div>
                    </div>
                  )}
                  
                  {/* Duration Badge */}
                  {cls.duration && (
                    <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {cls.duration}
                    </div>
                  )}
                  
                  {/* Media Type Badge */}
                  <div className="absolute top-2 left-2 bg-pink-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                    {typeParam === "video" ? (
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

                {/* Content - Equal height container */}
                <div className="p-4 flex-1 flex flex-col min-h-[120px]">
                  <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-pink-600 transition-colors flex-grow">
                    {cls.title}
                  </h3>

                  {cls.category && (
                    <p className="text-sm text-gray-600 mb-2 line-clamp-1">
                      {cls.category}
                    </p>
                  )}

                  <div className="flex items-center justify-between text-xs text-gray-500 mt-auto pt-2 border-t border-gray-100">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {cls.view_count >= 1000000
                        ? `${(cls.view_count / 1000000).toFixed(1)}M views`
                        : cls.view_count >= 1000
                        ? `${(cls.view_count / 1000).toFixed(1)}K views`
                        : `${cls.view_count || 0} views`}
                    </span>
                    <span>{cls.published_at ? 'Recent' : ''}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  // Default tabbed view
  return (
    <div className="max-w-7xl mx-auto p-4">
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2 mb-8">
          <TabsTrigger value="audio" className="flex items-center gap-2">
            <Music className="w-4 h-4" />
            Audio Classes
          </TabsTrigger>
          <TabsTrigger value="video" className="flex items-center gap-2">
            <PlayCircle className="w-4 h-4" />
            Video Classes
          </TabsTrigger>
        </TabsList>

        {/* Audio Tab Content */}
        <TabsContent value="audio" className="space-y-8">
          {/* Category Tags at Top */}
          <CategoryTags 
            categories={getCategoriesForMediaType("audio")}
            activeCategory={categoryParam}
            mediaType="audio"
          />

          {/* Top Creators */}
          <TopCreators creators={creators} mediaType="audio" />

          {/* Featured Content */}
          <FeaturedContent 
            classes={getFilteredClasses("audio").filter(cls => cls.featured)} 
            mediaType="audio"
          />

          {/* Recent Uploads */}
          <RecentUploads 
            classes={getFilteredClasses("audio").slice(0, 8)} 
            mediaType="audio"
          />

          {/* Trending Content */}
          <TrendingContent 
            classes={getFilteredClasses("audio")
              .sort((a, b) => (b.view_count || 0) - (a.view_count || 0))
              .slice(0, 8)} 
            mediaType="audio"
          />

          {/* Categories Section (detailed) */}
          <CategoriesSection 
            categories={categories} 
            classes={getFilteredClasses("audio")}
            mediaType="audio"
          />

          {/* Random/All Audio Content with Infinite Scroll */}
          <AllContent 
            classes={audioClasses} 
            title="Explore More Audio"
            mediaType="audio"
          />
        </TabsContent>

        {/* Video Tab Content */}
        <TabsContent value="video" className="space-y-8">
          {/* Category Tags at Top */}
          <CategoryTags 
            categories={getCategoriesForMediaType("video")}
            activeCategory={categoryParam}
            mediaType="video"
          />

          {/* Top Creators */}
          <TopCreators creators={creators} mediaType="video" />

          {/* Featured Content */}
          <FeaturedContent 
            classes={getFilteredClasses("video").filter(cls => cls.featured)} 
            mediaType="video"
          />

          {/* Recent Uploads */}
          <RecentUploads 
            classes={getFilteredClasses("video").slice(0, 8)} 
            mediaType="video"
          />

          {/* Trending Content */}
          <TrendingContent 
            classes={getFilteredClasses("video")
              .sort((a, b) => (b.view_count || 0) - (a.view_count || 0))
              .slice(0, 8)} 
            mediaType="video"
          />

          {/* Categories Section (detailed) */}
          <CategoriesSection 
            categories={categories} 
            classes={getFilteredClasses("video")}
            mediaType="video"
          />

          {/* Random/All Video Content with Infinite Scroll */}
          <AllContent 
            classes={videoClasses} 
            title="Explore More Video"
            mediaType="video"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
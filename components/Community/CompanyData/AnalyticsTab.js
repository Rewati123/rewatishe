"use client";
import React, { useState, useEffect } from "react";
import { 
  BarChart3, 
  Users, 
  TrendingUp, 
  Eye, 
  Heart, 
  MessageCircle, 
  Share2,
  ChevronDown,
  Filter,
  RefreshCw
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const AnalyticsTab = ({ companyId }) => {
  const [activeMetric, setActiveMetric] = useState("impressions");
  const [dateRange, setDateRange] = useState("Oct 15, 2025 - Nov 13, 2025");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [followerCount, setFollowerCount] = useState(0);

  const metrics = [
    { id: "impressions", label: "Impressions", icon: Eye, color: "blue" },
    { id: "reactions", label: "Reactions", icon: Heart, color: "green" },
    { id: "comments", label: "Comments", icon: MessageCircle, color: "purple" },
    { id: "reposts", label: "Reposts", icon: Share2, color: "orange" }
  ];

  // Fetch follower count from company_followers table
  const fetchFollowerCount = async () => {
    try {
      const { data, error, count } = await supabase
        .from("company_followers")
        .select("id", { count: "exact" })
        .eq("company_id", companyId);

      if (error) {
        console.error("Error fetching follower count:", error);
        return 0;
      }

      return count || 0;
    } catch (error) {
      console.error("Error in fetchFollowerCount:", error);
      return 0;
    }
  };

  // Mock data fallback
  const getMockAnalyticsData = () => ({
    visitors: 4,
    followers: followerCount,
    leads: 0,
    competitors: 0,
    highlights: {
      impressions: 4,
      reactions: 0,
      comments: 0,
      reposts: 0,
      changes: {
        impressions: 0,
        reactions: 0,
        comments: 0,
        reposts: 0
      }
    },
    metrics: getMockTimeSeriesData(["Oct 15", "Oct 20", "Oct 25", "Oct 30", "Nov 4", "Nov 9", "Nov 13"])
  });

  // Mock time series data
  const getMockTimeSeriesData = (dates) => ({
    impressions: {
      data: [2, 3, 1, 4, 2, 3, 4],
      organic: 19,
      sponsored: 0,
      dates: dates
    },
    reactions: {
      data: [0, 0, 0, 0, 0, 0, 0],
      organic: 0,
      sponsored: 0,
      dates: dates
    },
    comments: {
      data: [0, 0, 0, 0, 0, 0, 0],
      organic: 0,
      sponsored: 0,
      dates: dates
    },
    reposts: {
      data: [0, 0, 0, 0, 0, 0, 0],
      organic: 0,
      sponsored: 0,
      dates: dates
    }
  });

  // Calculate percentage change
  const calculateChange = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  };

  // Calculate fallback visitors based on post engagement
  const calculateFallbackVisitors = (posts) => {
    if (!posts || posts.length === 0) return 4;
    
    let uniqueEngagers = new Set();
    
    posts.forEach(post => {
      // Add post author
      if (post.user_id) uniqueEngagers.add(post.user_id);
      
      // Add commenters (if you have comments table)
      if (post.post_comments) {
        post.post_comments.forEach(comment => {
          if (comment.user_id) uniqueEngagers.add(comment.user_id);
        });
      }
      
      // Add likers (if you have likes table)
      if (post.post_likes) {
        post.post_likes.forEach(like => {
          if (like.user_id) uniqueEngagers.add(like.user_id);
        });
      }
    });
    
    return Math.max(uniqueEngagers.size, 4);
  };

  // Calculate leads based on high engagement
  const calculateLeads = (posts) => {
    if (!posts) return 0;
    
    let leadScore = 0;
    posts.forEach(post => {
      const engagement = (post.likes_count || 0) + (post.comments_count || 0) * 2 + (post.shares_count || 0) * 3;
      if (engagement > 10) leadScore += 1;
    });
    
    return leadScore;
  };

  // Generate time series data for charts
  const generateTimeSeriesData = (posts) => {
    const dates = ["Oct 15", "Oct 20", "Oct 25", "Oct 30", "Nov 4", "Nov 9", "Nov 13"];
    
    // If we have posts with dates, use real data
    if (posts && posts.length > 0) {
      return generateRealTimeSeriesData(posts, dates);
    }
    
    // Fallback to mock data
    return getMockTimeSeriesData(dates);
  };

  // Generate real time series data from posts
  const generateRealTimeSeriesData = (posts, dates) => {
    const impressionsData = new Array(dates.length).fill(0);
    const reactionsData = new Array(dates.length).fill(0);
    const commentsData = new Array(dates.length).fill(0);
    const repostsData = new Array(dates.length).fill(0);

    posts.forEach(post => {
      const postDate = new Date(post.created_at);
      const dateIndex = dates.findIndex(date => {
        // Simple date matching logic
        const dateStr = postDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return date === dateStr;
      });
      
      if (dateIndex !== -1) {
        impressionsData[dateIndex] += post.post_analytics?.[0]?.impressions || 1;
        reactionsData[dateIndex] += post.post_analytics?.[0]?.reactions || post.likes_count || 0;
        commentsData[dateIndex] += post.post_analytics?.[0]?.comments || post.comments_count || 0;
        repostsData[dateIndex] += post.post_analytics?.[0]?.reposts || post.shares_count || 0;
      }
    });

    // Calculate organic vs sponsored (for now, all organic)
    const totalOrganicImpressions = impressionsData.reduce((a, b) => a + b, 0);
    const totalOrganicReactions = reactionsData.reduce((a, b) => a + b, 0);
    const totalOrganicComments = commentsData.reduce((a, b) => a + b, 0);
    const totalOrganicReposts = repostsData.reduce((a, b) => a + b, 0);

    return {
      impressions: {
        data: impressionsData,
        organic: totalOrganicImpressions,
        sponsored: 0,
        dates: dates
      },
      reactions: {
        data: reactionsData,
        organic: totalOrganicReactions,
        sponsored: 0,
        dates: dates
      },
      comments: {
        data: commentsData,
        organic: totalOrganicComments,
        sponsored: 0,
        dates: dates
      },
      reposts: {
        data: repostsData,
        organic: totalOrganicReposts,
        sponsored: 0,
        dates: dates
      }
    };
  };

  // Calculate analytics from posts data
  const calculateAnalyticsFromPosts = (posts, totalFollowers, uniqueVisitors) => {
    if (!posts || posts.length === 0) {
      return getMockAnalyticsData();
    }

    let totalImpressions = 0;
    let totalReactions = 0;
    let totalComments = 0;
    let totalReposts = 0;

    // Calculate totals from posts and their analytics
    posts.forEach(post => {
      // Use post_analytics if available, otherwise use direct counts
      totalImpressions += post.post_analytics?.[0]?.impressions || post.views_count || 1;
      totalReactions += post.post_analytics?.[0]?.reactions || post.likes_count || post.post_likes?.length || 0;
      totalComments += post.post_analytics?.[0]?.comments || post.comments_count || post.post_comments?.length || 0;
      totalReposts += post.post_analytics?.[0]?.reposts || post.shares_count || post.post_shares?.length || 0;
    });

    // Generate time series data for charts
    const timeSeriesData = generateTimeSeriesData(posts);

    return {
      visitors: uniqueVisitors,
      followers: totalFollowers,
      leads: calculateLeads(posts),
      competitors: 0,
      highlights: {
        impressions: totalImpressions,
        reactions: totalReactions,
        comments: totalComments,
        reposts: totalReposts,
        changes: {
          impressions: calculateChange(totalImpressions, 0),
          reactions: calculateChange(totalReactions, 0),
          comments: calculateChange(totalComments, 0),
          reposts: calculateChange(totalReposts, 0)
        }
      },
      metrics: timeSeriesData
    };
  };

  // Fetch analytics data from Supabase
  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // Fetch follower count first
      const followersCount = await fetchFollowerCount();
      setFollowerCount(followersCount);
      
      // Fetch company posts for analytics
      const { data: posts, error: postsError } = await supabase
        .from("posts")
        .select(`
          *,
          post_analytics (*),
          post_likes (id),
          post_comments (id),
          post_shares (id)
        `)
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });

      if (postsError) throw postsError;

      // Fetch page views/visitors
      const { data: visitorsData, error: visitorsError } = await supabase
        .from("page_views")
        .select("id, user_id")
        .eq("company_id", companyId)
        .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      if (visitorsError) {
        console.log("Page views table not available, using fallback");
      }

      // Calculate unique visitors
      const uniqueVisitors = visitorsData ? 
        new Set(visitorsData.map(view => view.user_id)).size : 
        calculateFallbackVisitors(posts);

      // Calculate analytics from posts data
      const calculatedData = calculateAnalyticsFromPosts(posts, followersCount, uniqueVisitors);
      
      setAnalyticsData(calculatedData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Error fetching analytics data:", error);
      // Fallback to mock data if there's an error
      setAnalyticsData(getMockAnalyticsData());
    } finally {
      setLoading(false);
    }
  };

  // Initialize data
  useEffect(() => {
    if (companyId) {
      fetchAnalyticsData();
    }
  }, [companyId]);

  const getChangeColor = (change) => {
    if (change > 0) return "text-green-600";
    if (change < 0) return "text-red-600";
    return "text-gray-600";
  };

  const getChangeIcon = (change) => {
    if (change > 0) return "↗";
    if (change < 0) return "↘";
    return "●";
  };

  // Get current metric with fallback
  const getCurrentMetric = () => {
    if (!analyticsData?.metrics?.[activeMetric]) {
      return getMockAnalyticsData().metrics.impressions;
    }
    return analyticsData.metrics[activeMetric];
  };



  const currentMetric = getCurrentMetric();

  return (
    <div className="space-y-6">
      {/* Header with Refresh Button */}


      {/* Header Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Analytics</h1>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">Visitors</span>
                <span className="font-semibold">{analyticsData?.visitors || 0}</span>
              </div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">Followers</span>
                <span className="font-semibold">{analyticsData?.followers || 0}</span>
              </div>
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">Leads</span>
                <span className="font-semibold">{analyticsData?.leads || 0}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">Competitors</span>
                <span className="font-semibold">{analyticsData?.competitors || 0}</span>
              </div>
            </div>
          </div>

          {/* Date Range Selector */}
          <div className="mt-4 lg:mt-0 relative">
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md bg-white hover:bg-gray-50 transition-colors"
            >
              <span className="text-sm text-gray-700">{dateRange}</span>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </button>
            
            {showDatePicker && (
              <div className="absolute top-full right-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-10 p-3">
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      setDateRange("Oct 15, 2025 - Nov 13, 2025");
                      setShowDatePicker(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 rounded-md"
                  >
                    Oct 15, 2025 - Nov 13, 2025
                  </button>
                  <button
                    onClick={() => {
                      setDateRange("Sep 15, 2025 - Oct 14, 2025");
                      setShowDatePicker(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 rounded-md"
                  >
                    Sep 15, 2025 - Oct 14, 2025
                  </button>
                  <button
                    onClick={() => {
                      setDateRange("Aug 15, 2025 - Sep 14, 2025");
                      setShowDatePicker(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 rounded-md"
                  >
                    Aug 15, 2025 - Sep 14, 2025
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Highlights Section */}
        <div className="border-t border-gray-200 pt-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Highlights</h2>
          <p className="text-sm text-gray-600 mb-4">
            Data for 10/15/2025 - 11/13/2025
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {analyticsData?.highlights?.impressions || 0}
              </div>
              <div className="text-sm text-gray-600 mb-1">Impressions</div>
              <div className={`text-xs ${getChangeColor(analyticsData?.highlights?.changes?.impressions || 0)}`}>
                {getChangeIcon(analyticsData?.highlights?.changes?.impressions || 0)}
                {analyticsData?.highlights?.changes?.impressions || 0}%
              </div>
            </div>

            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {analyticsData?.highlights?.reactions || 0}
              </div>
              <div className="text-sm text-gray-600 mb-1">Reactions</div>
              <div className={`text-xs ${getChangeColor(analyticsData?.highlights?.changes?.reactions || 0)}`}>
                {getChangeIcon(analyticsData?.highlights?.changes?.reactions || 0)}
                {analyticsData?.highlights?.changes?.reactions || 0}%
              </div>
            </div>

            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {analyticsData?.highlights?.comments || 0}
              </div>
              <div className="text-sm text-gray-600 mb-1">Comments</div>
              <div className={`text-xs ${getChangeColor(analyticsData?.highlights?.changes?.comments || 0)}`}>
                {getChangeIcon(analyticsData?.highlights?.changes?.comments || 0)}
                {analyticsData?.highlights?.changes?.comments || 0}%
              </div>
            </div>

            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900 mb-1">
                {analyticsData?.highlights?.reposts || 0}
              </div>
              <div className="text-sm text-gray-600 mb-1">Reposts</div>
              <div className={`text-xs ${getChangeColor(analyticsData?.highlights?.changes?.reposts || 0)}`}>
                {getChangeIcon(analyticsData?.highlights?.changes?.reposts || 0)}
                {analyticsData?.highlights?.changes?.reposts || 0}%
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 lg:mb-0">Metrics</h2>
          
          {/* Metric Type Selector */}
          <div className="flex flex-wrap gap-2">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <button
                  key={metric.id}
                  onClick={() => setActiveMetric(metric.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeMetric === metric.id
                      ? "bg-blue-100 text-blue-700 border border-blue-200"
                      : "text-gray-600 hover:bg-gray-100 border border-gray-200"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{metric.label}</span>
                  <ChevronDown className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart Container */}
        <div className="border border-gray-200 rounded-lg p-6">
          {/* Chart Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 capitalize">
                {activeMetric}
              </h3>
              <p className="text-sm text-gray-600">Performance over time</p>
            </div>
            
            <div className="flex items-center space-x-4 mt-2 sm:mt-0">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Organic</span>
                <span className="text-sm font-semibold">{currentMetric.organic}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Sponsored</span>
                <span className="text-sm font-semibold">{currentMetric.sponsored}</span>
              </div>
            </div>
          </div>

          {/* Simple Bar Chart */}
          <div className="relative">
            {/* Y-axis labels */}
            <div className="absolute left-0 top-0 bottom-0 w-8 flex flex-col justify-between text-xs text-gray-500">
              <span>5</span>
              <span>4</span>
              <span>3</span>
              <span>2</span>
              <span>1</span>
              <span>0</span>
            </div>

            {/* Chart area */}
            <div className="ml-8">
              {/* Grid lines */}
              <div className="relative h-48">
                {/* Horizontal grid lines */}
                {[0, 1, 2, 3, 4, 5].map((line) => (
                  <div
                    key={line}
                    className="absolute left-0 right-0 border-t border-gray-100"
                    style={{ top: `${(5 - line) * 20}%` }}
                  />
                ))}

                {/* Bars */}
                <div className="flex items-end justify-between h-full space-x-2">
                  {currentMetric.data.map((value, index) => (
                    <div key={index} className="flex flex-col items-center flex-1">
                      <div
                        className="w-full bg-blue-500 rounded-t transition-all duration-300 hover:bg-blue-600"
                        style={{ height: `${(value / 5) * 100}%` }}
                      />
                      <div className="text-xs text-gray-500 mt-2">
                        {currentMetric.dates[index]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-6 pt-6 border-t border-gray-200">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                defaultChecked
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Organic</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
              />
              <span className="text-sm text-gray-700">Sponsored</span>
            </label>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Total {activeMetric}</div>
            <div className="text-2xl font-bold text-gray-900">
              {currentMetric.organic + currentMetric.sponsored}
            </div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Organic</div>
            <div className="text-2xl font-bold text-gray-900">{currentMetric.organic}</div>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Sponsored</div>
            <div className="text-2xl font-bold text-gray-900">{currentMetric.sponsored}</div>
          </div>
        </div>
      </div>

      {/* Additional Analytics Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Visitors Overview */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Visitors Overview</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Visitors</span>
              <span className="font-semibold">{analyticsData?.visitors || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">New Visitors</span>
              <span className="font-semibold">0</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Returning Visitors</span>
              <span className="font-semibold">0</span>
            </div>
          </div>
        </div>

        {/* Engagement Rate */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Engagement Rate</h3>
          <div className="text-center py-8">
            <div className="text-3xl font-bold text-gray-900 mb-2">0%</div>
            <p className="text-sm text-gray-600">No engagement data available</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsTab;
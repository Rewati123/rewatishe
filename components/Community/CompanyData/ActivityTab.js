"use client";
import React, { useState, useEffect } from "react";
import { 
  MessageCircle, 
  Heart, 
  Share2, 
  Eye, 
  Users,
  BarChart3,
  Calendar,
  TrendingUp
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import SheconomyPostCard from "@/components/Community/feed/sheconomy-post-card";

const ActivityTab = ({ companyId, company }) => {
  const [activeFilter, setActiveFilter] = useState("all");
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [highlights, setHighlights] = useState(null);
  const [stats, setStats] = useState({
    visitors: 0,
    followers: 0,
    engagement: 0
  });

  const filters = [
    { id: "all", label: "All", icon: BarChart3 },
    { id: "posts", label: "Posts", icon: BarChart3 },
    { id: "comments", label: "Comments", icon: MessageCircle },
    { id: "reactions", label: "Reactions", icon: Heart },
    { id: "reposts", label: "Reposts", icon: Share2 },
    { id: "analytics", label: "Analytics", icon: TrendingUp }
  ];

  // Fetch company posts for SheconomyPostCard
  const fetchCompanyPosts = async () => {
    try {
      setPostsLoading(true);
      const { data: postsData, error: postsError } = await supabase
        .from("posts")
        .select(`
          *,
          profiles!posts_user_id_fkey_profile (
            id,
            username,
            avatar_url,
            full_name
          )
        `)
        .eq("company_id", companyId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(20);

      if (postsError) throw postsError;
      
      setPosts(postsData || []);
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setPostsLoading(false);
    }
  };

  // Fetch all dynamic data from actual tables
  const fetchCompanyActivities = async () => {
    try {
      setLoading(true);

      // 1. Fetch actual followers count
      const { count: followersCount, error: followersError } = await supabase
        .from("company_followers")
        .select("*", { count: "exact", head: true })
        .eq("company_id", companyId);

      if (followersError) {
        console.error("Followers count error:", followersError);
      }

      // 2. Fetch company posts for activities
      const { data: posts, error: postsError } = await supabase
        .from("posts")
        .select(`
          *,
          profiles!posts_user_id_fkey_profile (
            id,
            username,
            avatar_url,
            full_name
          )
        `)
        .eq("company_id", companyId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(50);

      if (postsError) throw postsError;

      // 3. Fetch recent followers
      const { data: recentFollowers, error: followersDataError } = await supabase
        .from("company_followers")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (followersDataError) {
        console.error("Followers data error:", followersDataError);
      }

      // Fetch follower profiles separately
      let followerProfiles = [];
      if (recentFollowers && recentFollowers.length > 0) {
        const followerIds = recentFollowers.map(f => f.follower_id);
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id, username, avatar_url, full_name")
          .in("id", followerIds);

        if (!profilesError) {
          followerProfiles = profiles || [];
        }
      }

      // 4. Fetch comments and their profiles separately
      let comments = [];
      let commentProfiles = [];
      if (posts && posts.length > 0) {
        const postIds = posts.map(p => p.id);
        
        // Fetch comments
        const { data: commentsData, error: commentsError } = await supabase
          .from("comments")
          .select("*")
          .in("post_id", postIds)
          .eq("is_deleted", false)
          .order("created_at", { ascending: false })
          .limit(100);

        if (commentsError) {
          console.error("Comments fetch error:", commentsError);
        } else {
          comments = commentsData || [];
        }

        // Fetch comment user profiles
        if (comments.length > 0) {
          const commentUserIds = [...new Set(comments.map(c => c.user_id))];
          const { data: profilesData, error: profilesError } = await supabase
            .from("profiles")
            .select("id, username, avatar_url, full_name")
            .in("id", commentUserIds);

          if (!profilesError) {
            commentProfiles = profilesData || [];
          }
        }
      }

      // 5. Fetch reposts and their profiles separately
      let reposts = [];
      let repostProfiles = [];
      if (posts && posts.length > 0) {
        const postIds = posts.map(p => p.id);
        
        const { data: repostsData, error: repostsError } = await supabase
          .from("reposts")
          .select("*")
          .in("post_id", postIds)
          .order("created_at", { ascending: false })
          .limit(100);

        if (repostsError) {
          console.error("Reposts fetch error:", repostsError);
        } else {
          reposts = repostsData || [];
        }

        // Fetch repost user profiles
        if (reposts.length > 0) {
          const repostUserIds = [...new Set(reposts.map(r => r.user_id))];
          const { data: profilesData, error: profilesError } = await supabase
            .from("profiles")
            .select("id, username, avatar_url, full_name")
            .in("id", repostUserIds);

          if (!profilesError) {
            repostProfiles = profilesData || [];
          }
        }
      }

      // 6. Fetch comment likes and their profiles separately
      let commentLikes = [];
      let commentLikeProfiles = [];
      let commentsForLikes = [];
      
      const { data: commentLikesData, error: commentLikesError } = await supabase
        .from("comment_likes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);

      if (commentLikesError) {
        console.error("Comment likes fetch error:", commentLikesError);
      } else {
        commentLikes = commentLikesData || [];
      }

      // Fetch comment like user profiles
      if (commentLikes.length > 0) {
        const commentLikeUserIds = [...new Set(commentLikes.map(cl => cl.user_id))];
        const { data: profilesData, error: profilesError } = await supabase
          .from("profiles")
          .select("id, username, avatar_url, full_name")
          .in("id", commentLikeUserIds);

        if (!profilesError) {
          commentLikeProfiles = profilesData || [];
        }

        // Fetch comments for comment likes
        const commentIds = commentLikes.map(cl => cl.comment_id);
        const { data: commentsData, error: commentsDataError } = await supabase
          .from("comments")
          .select("id, content, post_id")
          .in("id", commentIds);

        if (!commentsDataError) {
          commentsForLikes = commentsData || [];
        }
      }

      // Calculate unique visitors
      const uniqueVisitors = new Set();
      posts?.forEach(post => post.user_id && uniqueVisitors.add(post.user_id));
      comments?.forEach(comment => comment.user_id && uniqueVisitors.add(comment.user_id));
      reposts?.forEach(repost => repost.user_id && uniqueVisitors.add(repost.user_id));
      recentFollowers?.forEach(follower => follower.follower_id && uniqueVisitors.add(follower.follower_id));
      commentLikes?.forEach(commentLike => commentLike.user_id && uniqueVisitors.add(commentLike.user_id));

      // Calculate engagement rate based on actual data
      const totalEngagement = posts?.reduce((sum, post) => {
        const postEngagement = (post.engagement_score || 0) + 
                             (post.repost_count || 0) * 2 +
                             (comments?.filter(c => c.post_id === post.id).length || 0) * 1.5;
        return sum + postEngagement;
      }, 0) || 0;

      const avgEngagement = posts?.length > 0 ? totalEngagement / posts.length : 0;
      const engagementRate = Math.min(Math.round(avgEngagement), 100);

      // Update stats
      setStats({
        visitors: uniqueVisitors.size,
        followers: followersCount || 0,
        engagement: engagementRate
      });

      // Process activities
      const processedActivities = processAllActivities(
        posts, 
        recentFollowers,
        followerProfiles,
        comments,
        commentProfiles,
        reposts,
        repostProfiles,
        commentLikes,
        commentLikeProfiles,
        commentsForLikes
      );
      setActivities(processedActivities);

      // Calculate highlights
      const calculatedHighlights = calculateHighlightsFromData(
        posts, 
        processedActivities,
        uniqueVisitors.size
      );
      setHighlights(calculatedHighlights);

    } catch (error) {
      console.error("Error fetching activities:", error);
    } finally {
      setLoading(false);
    }
  };

  // Process all activities from actual data
  const processAllActivities = (posts, followers, followerProfiles, comments, commentProfiles, reposts, repostProfiles, commentLikes, commentLikeProfiles, commentsForLikes) => {
    const activities = [];

    // Add post activities
    posts?.forEach(post => {
      const postComments = comments?.filter(c => c.post_id === post.id) || [];
      const postReposts = reposts?.filter(r => r.post_id === post.id) || [];
      
      activities.push({
        id: `post-${post.id}`,
        type: "post",
        post,
        user: post.profiles,
        timestamp: post.created_at,
        content: post.content,
        engagement: {
          comments: postComments.length,
          likes: Math.floor((post.engagement_score || 0) * 0.5),
          shares: postReposts.length
        }
      });
    });

    // Add comment activities
    comments?.forEach(comment => {
      const post = posts?.find(p => p.id === comment.post_id);
      const commentUser = commentProfiles?.find(p => p.id === comment.user_id);
      
      activities.push({
        id: `comment-${comment.id}`,
        type: "comment",
        post,
        user: commentUser || { id: comment.user_id, full_name: "User", username: "user", avatar_url: null },
        timestamp: comment.created_at,
        content: comment.content,
        engagement: null
      });
    });

    // Add repost activities
    reposts?.forEach(repost => {
      const post = posts?.find(p => p.id === repost.post_id);
      const repostUser = repostProfiles?.find(p => p.id === repost.user_id);
      
      activities.push({
        id: `repost-${repost.id}`,
        type: "repost",
        post,
        user: repostUser || { id: repost.user_id, full_name: "User", username: "user", avatar_url: null },
        timestamp: repost.created_at,
        content: repost.comment,
        engagement: null
      });
    });

    // Add follower activities
    followers?.forEach(follower => {
      const followerProfile = followerProfiles?.find(p => p.id === follower.follower_id);
      if (followerProfile) {
        activities.push({
          id: `follower-${follower.id}`,
          type: "follower",
          user: followerProfile,
          timestamp: follower.created_at,
          content: "started following your company",
          engagement: null
        });
      }
    });

    // Add comment like activities
    commentLikes?.forEach(commentLike => {
      const comment = commentsForLikes?.find(c => c.id === commentLike.comment_id);
      const post = posts?.find(p => p.id === comment?.post_id);
      const commentLikeUser = commentLikeProfiles?.find(p => p.id === commentLike.user_id);
      
      activities.push({
        id: `comment-like-${commentLike.id}`,
        type: "reaction",
        post,
        user: commentLikeUser || { id: commentLike.user_id, full_name: "User", username: "user", avatar_url: null },
        timestamp: commentLike.created_at,
        content: "liked a comment",
        engagement: null
      });
    });

    // Add estimated like activities from engagement_score
    posts?.forEach(post => {
      const estimatedLikes = Math.floor((post.engagement_score || 0) * 0.3);
      for (let i = 0; i < Math.min(estimatedLikes, 10); i++) {
        activities.push({
          id: `estimated-like-${post.id}-${i}`,
          type: "reaction",
          post,
          user: post.profiles,
          timestamp: new Date(post.created_at).getTime() + (i * 600000),
          content: null,
          engagement: null
        });
      }
    });

    return activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  };

  // Calculate highlights from actual data
  const calculateHighlightsFromData = (posts, activities, visitorCount) => {
    if (!posts || posts.length === 0) return null;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentPosts = posts.filter(post => 
      new Date(post.created_at) >= thirtyDaysAgo
    );

    if (recentPosts.length === 0) return null;

    // Find top post by engagement score
    const topPost = recentPosts.reduce((top, post) => {
      return (post.engagement_score || 0) > (top.engagement_score || 0) ? post : top;
    }, recentPosts[0]);

    return {
      visitorCount,
      topPost,
      engagement: topPost.engagement_score || 0,
      postCount: recentPosts.length
    };
  };

  // Format timestamp
  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInHours = (now - time) / (1000 * 60 * 60);
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  // Get activity icon
  const getActivityIcon = (type) => {
    switch (type) {
      case "post": return <BarChart3 className="w-4 h-4" />;
      case "comment": return <MessageCircle className="w-4 h-4" />;
      case "reaction": return <Heart className="w-4 h-4" />;
      case "repost": return <Share2 className="w-4 h-4" />;
      case "follower": return <Users className="w-4 h-4" />;
      default: return <BarChart3 className="w-4 h-4" />;
    }
  };

  // Get activity color
  const getActivityColor = (type) => {
    switch (type) {
      case "post": return "text-blue-600 bg-blue-100";
      case "comment": return "text-green-600 bg-green-100";
      case "reaction": return "text-red-600 bg-red-100";
      case "repost": return "text-purple-600 bg-purple-100";
      case "follower": return "text-orange-600 bg-orange-100";
      default: return "text-gray-600 bg-gray-100";
    }
  };

  // Get activity message
  const getActivityMessage = (activity) => {
    switch (activity.type) {
      case "post": return "shared a post";
      case "comment": return "commented on a post";
      case "reaction": return activity.content === "liked a comment" ? "liked a comment" : "liked a post";
      case "repost": return "shared a post";
      case "follower": return "started following your company";
      default: return "performed an action";
    }
  };

  // Initialize
  useEffect(() => {
    if (companyId) {
      fetchCompanyActivities();
      fetchCompanyPosts();
    }
  }, [companyId]);

  // Filter activities based on active filter
  const getFilteredContent = () => {
    switch (activeFilter) {
      case "posts":
        return renderPostsContent();
      case "comments":
        return renderCommentsContent();
      case "reactions":
        return renderReactionsContent();
      case "reposts":
        return renderRepostsContent();
      case "analytics":
        return renderAnalyticsContent();
      case "all":
      default:
        return renderAllContent();
    }
  };

  // Render Posts Content - Only SheconomyPostCard
  const renderPostsContent = () => {
    return (
      <div className="space-y-4">
        {postsLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600 text-sm">Loading posts...</p>
          </div>
        ) : posts.length > 0 ? (
          <div className="space-y-4">
            {posts.map((post, index) => (
              <SheconomyPostCard 
                key={post.id || index}   
                post={post}
                company={company}
                compact={true}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6 sm:p-8 text-center">
            <BarChart3 className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No Posts Yet</h3>
            <p className="text-gray-600 text-sm sm:text-base">Your company hasn't posted anything yet.</p>
          </div>
        )}
      </div>
    );
  };

  // Render Comments Content
  const renderCommentsContent = () => {
    const commentActivities = activities.filter(a => a.type === "comment");
    
    return (
      <div className="space-y-3 sm:space-y-4">
        <h2 className="text-lg font-semibold text-gray-900 px-2 sm:px-0">Comments</h2>
        
        {commentActivities.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6 sm:p-8 text-center">
            <MessageCircle className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No Comments Yet</h3>
            <p className="text-gray-600 text-sm sm:text-base">No comments on your company posts yet.</p>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {commentActivities.map((activity) => (
              <div key={activity.id} className="bg-white rounded-lg shadow-sm border border-gray-300 p-3 sm:p-4">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <div className={`p-1.5 sm:p-2 rounded-full ${getActivityColor(activity.type)} flex-shrink-0`}>
                    {getActivityIcon(activity.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                        {activity.user?.avatar_url ? (
                          <img 
                            src={activity.user.avatar_url} 
                            alt={activity.user.username}
                            className="w-6 h-6 sm:w-8 sm:h-8 rounded-full"
                          />
                        ) : (
                          <Users className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {activity.user?.full_name || 'User'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatTimeAgo(activity.timestamp)}
                        </p>
                      </div>
                    </div>

                    <div className="mb-2 sm:mb-3">
                      <p className="text-sm text-gray-700">
                        {getActivityMessage(activity)}
                      </p>
                      
                      {activity.content && (
                        <p className="text-sm text-gray-600 mt-2 bg-gray-50 p-2 sm:p-3 rounded-md line-clamp-3">
                          {activity.content}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Render Reactions Content
  const renderReactionsContent = () => {
    const reactionActivities = activities.filter(a => a.type === "reaction");
    
    return (
      <div className="space-y-3 sm:space-y-4">
        <h2 className="text-lg font-semibold text-gray-900 px-2 sm:px-0">Reactions</h2>
        
        {reactionActivities.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6 sm:p-8 text-center">
            <Heart className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No Reactions Yet</h3>
            <p className="text-gray-600 text-sm sm:text-base">No reactions on your company content yet.</p>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {reactionActivities.map((activity) => (
              <div key={activity.id} className="bg-white rounded-lg shadow-sm border border-gray-300 p-3 sm:p-4">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <div className={`p-1.5 sm:p-2 rounded-full ${getActivityColor(activity.type)} flex-shrink-0`}>
                    {getActivityIcon(activity.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                        {activity.user?.avatar_url ? (
                          <img 
                            src={activity.user.avatar_url} 
                            alt={activity.user.username}
                            className="w-6 h-6 sm:w-8 sm:h-8 rounded-full"
                          />
                        ) : (
                          <Users className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {activity.user?.full_name || 'User'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatTimeAgo(activity.timestamp)}
                        </p>
                      </div>
                    </div>

                    <div className="mb-2 sm:mb-3">
                      <p className="text-sm text-gray-700">
                        {getActivityMessage(activity)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Render Reposts Content
  const renderRepostsContent = () => {
    const repostActivities = activities.filter(a => a.type === "repost");
    
    return (
      <div className="space-y-3 sm:space-y-4">
        <h2 className="text-lg font-semibold text-gray-900 px-2 sm:px-0">Reposts</h2>
        
        {repostActivities.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6 sm:p-8 text-center">
            <Share2 className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">No Reposts Yet</h3>
            <p className="text-gray-600 text-sm sm:text-base">No one has reposted your content yet.</p>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {repostActivities.map((activity) => (
              <div key={activity.id} className="bg-white rounded-lg shadow-sm border border-gray-300 p-3 sm:p-4">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <div className={`p-1.5 sm:p-2 rounded-full ${getActivityColor(activity.type)} flex-shrink-0`}>
                    {getActivityIcon(activity.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                        {activity.user?.avatar_url ? (
                          <img 
                            src={activity.user.avatar_url} 
                            alt={activity.user.username}
                            className="w-6 h-6 sm:w-8 sm:h-8 rounded-full"
                          />
                        ) : (
                          <Users className="w-3 h-3 sm:w-4 sm:h-4 text-gray-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {activity.user?.full_name || 'User'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatTimeAgo(activity.timestamp)}
                        </p>
                      </div>
                    </div>

                    <div className="mb-2 sm:mb-3">
                      <p className="text-sm text-gray-700">
                        {getActivityMessage(activity)}
                      </p>
                      
                      {activity.content && (
                        <p className="text-sm text-gray-600 mt-2 bg-gray-50 p-2 sm:p-3 rounded-md line-clamp-3">
                          {activity.content}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Render Analytics Content
  const renderAnalyticsContent = () => {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900 px-2 sm:px-0">Analytics Overview</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Eye className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Reach</p>
                <p className="text-xl font-bold text-gray-900">{stats.visitors}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Engagement Rate</p>
                <p className="text-xl font-bold text-gray-900">{stats.engagement}%</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Posts</p>
                <p className="text-xl font-bold text-gray-900">{posts.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <BarChart3 className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Activities</p>
                <p className="text-xl font-bold text-gray-900">{activities.length}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Activity Distribution</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Posts</span>
              <span className="font-semibold">{activities.filter(a => a.type === "post").length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Comments</span>
              <span className="font-semibold">{activities.filter(a => a.type === "comment").length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Reactions</span>
              <span className="font-semibold">{activities.filter(a => a.type === "reaction").length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Reposts</span>
              <span className="font-semibold">{activities.filter(a => a.type === "repost").length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">New Followers</span>
              <span className="font-semibold">{activities.filter(a => a.type === "follower").length}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render All Content - Posts + Activities
  const renderAllContent = () => {
    return (
      <div className="space-y-6">
        {/* Posts Section */}
        <div className="space-y-4">
      
          {renderPostsContent()}
        </div>

        {/* Recent Activities Section */}
     
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading activity...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-4 sm:px-6">
      {/* Header Stats */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4 sm:p-6">
        <div className="flex flex-wrap gap-4 sm:gap-6">
          <div className="flex items-center space-x-3 flex-1 min-w-[140px]">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Visitors</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.visitors}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3 flex-1 min-w-[140px]">
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Followers</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.followers}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3 flex-1 min-w-[140px]">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Engagement</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.engagement}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs - Responsive */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-3 sm:p-4">
        <div className="flex flex-wrap gap-1 sm:gap-2">
          {filters.map((filter) => {
            const Icon = filter.icon;
            return (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`flex items-center space-x-1 sm:space-x-2 px-3 py-2 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-none min-w-0 ${
                  activeFilter === filter.id
                    ? "bg-blue-100 text-blue-700 border border-blue-200"
                    : "text-gray-600 hover:bg-gray-100 border border-gray-200"
                }`}
              >
                <Icon className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="truncate">{filter.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          {getFilteredContent()}
        </div>

        {/* Highlights Sidebar */}
        <div className="space-y-4 sm:space-y-6">
          {/* Company Highlights */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Company Highlights</h3>
            <p className="text-sm text-gray-600 mb-3 sm:mb-4">In the last 30 days</p>
            
            {highlights ? (
              <div className="space-y-3 sm:space-y-4">
                <div className="p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-semibold text-blue-700">
                      {highlights.visitorCount} visitors
                    </span>
                  </div>
                  <p className="text-xs text-blue-600">
                    Your content reached {highlights.visitorCount} people
                  </p>
                </div>

                {highlights.topPost && (
                  <div className="p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-xs text-gray-500 mb-2">
                      {formatTimeAgo(highlights.topPost.created_at)}
                    </p>
                    <p className="text-sm text-gray-700 mb-2 line-clamp-2">
                      {highlights.topPost.content || "No content"}
                    </p>
                    <div className="flex items-center space-x-3 text-xs text-gray-500">
                      <span>{highlights.engagement} engagement</span>
                    </div>
                  </div>
                )}

                <div className="p-3 sm:p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <BarChart3 className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-semibold text-green-700">
                      {highlights.postCount} posts
                    </span>
                  </div>
                  <p className="text-xs text-green-600">
                    Published in last 30 days
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 sm:py-8">
                <BarChart3 className="w-8 h-8 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <h4 className="text-sm font-semibold text-gray-900 mb-2">No highlights</h4>
                <p className="text-xs text-gray-600">No recent activity to highlight</p>
              </div>
            )}
          </div>

          {/* Activity Summary */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Activity Summary</h3>
            <div className="space-y-2 sm:space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total Posts</span>
                <span className="font-semibold text-sm sm:text-base">
                  {activities.filter(a => a.type === "post").length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Comments</span>
                <span className="font-semibold text-sm sm:text-base">
                  {activities.filter(a => a.type === "comment").length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Reactions</span>
                <span className="font-semibold text-sm sm:text-base">
                  {activities.filter(a => a.type === "reaction").length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Shares</span>
                <span className="font-semibold text-sm sm:text-base">
                  {activities.filter(a => a.type === "repost").length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">New Followers</span>
                <span className="font-semibold text-sm sm:text-base">
                  {activities.filter(a => a.type === "follower").length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivityTab;
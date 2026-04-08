"use client"

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { Hash, ArrowLeft, Users, TrendingUp, Check } from 'lucide-react'
import Link from 'next/link'
import SHEconomyPostCard from '@/components/Community/feed/sheconomy-post-card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import SHEconomySidebar from "@/components/Community/layout/sheconomy-sidebar"
import SHEconomySuggestionsSidebar from "@/components/Community/layout/sheconomy-suggestions-sidebar"
import EnhancedSHEconomyPostModal from "@/components/Community/post-composer/enhanced-sheconomy-post-modal"
import { useToast } from '@/hooks/use-toast'
import { supabase } from "@/lib/supabase"

export default function HashtagPage() {
  const params = useParams()
  const tag = params?.tag
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [followersCount, setFollowersCount] = useState(0)
  const [showCreatePostModal, setShowCreatePostModal] = useState(false)
  const { toast } = useToast()
  
  const [hashtagStats, setHashtagStats] = useState({
    totalPosts: 0,
    trending: false,
    description: '',
    followers: 0
  })

  // Get current user
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setCurrentUser(user)
    }
    
    getCurrentUser()
    
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setCurrentUser(session?.user || null)
      }
    )
    
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!tag) {
      setLoading(false)
      return
    }

    const fetchHashtagData = async () => {
      try {
        setLoading(true)
        console.log(`🔄 Fetching hashtag posts directly: #${tag}`)
        
        const hashtagWithoutHash = tag.startsWith('#') ? tag.slice(1).toLowerCase() : tag.toLowerCase()
        const hashtagWithHash = `#${hashtagWithoutHash}`
        
        // Method 1: Search in content with hashtag
        const { data: postsByContent, error: contentError } = await supabase
          .from('posts')
          .select('*, profiles:user_id(*)')
          .or(`content.ilike.%${hashtagWithHash}%,content.ilike.% #${hashtagWithoutHash} %`)
          .eq('is_deleted', false)
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(20)
        
        // Method 2: Search in tags array
        const { data: postsByTags, error: tagsError } = await supabase
          .from('posts')
          .select('*, profiles:user_id(*)')
          .contains('tags', [hashtagWithHash])
          .eq('is_deleted', false)
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(20)
        
        // Method 3: Search in tags array without hash
        const { data: postsByTagsWithoutHash, error: tagsWithoutHashError } = await supabase
          .from('posts')
          .select('*, profiles:user_id(*)')
          .contains('tags', [hashtagWithoutHash])
          .eq('is_deleted', false)
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(20)
        
        if (contentError || tagsError || tagsWithoutHashError) {
          console.error('❌ Error fetching posts:', contentError || tagsError || tagsWithoutHashError)
          throw contentError || tagsError || tagsWithoutHashError
        }
        
        // Combine all results and remove duplicates
        const allPosts = [...(postsByContent || []), ...(postsByTags || []), ...(postsByTagsWithoutHash || [])]
        const uniquePosts = Array.from(new Map(allPosts.map(post => [post.id, post])).values())
        
        console.log(`✅ Found ${uniquePosts.length} unique posts with hashtag #${tag}`)
        
        // Format posts with user profiles only if we have posts
        let formattedPosts = []
        if (uniquePosts.length > 0) {
          formattedPosts = uniquePosts.map(post => ({
            id: post.id,
            content: post.content || '',
            user_id: post.user_id || 'unknown',
            created_at: post.created_at || new Date().toISOString(),
            updated_at: post.updated_at || new Date().toISOString(),
            media_urls: post.media_urls || post.image_urls || [],
            tags: post.tags || [],
            likes_count: post.likes_count || 0,
            comments_count: post.comments_count || 0,
            shares_count: post.shares_count || 0,
            post_type: post.post_type || 'text',
            visibility: post.visibility || 'public',
            user: post.profiles ? {
              id: post.profiles.id,
              full_name: post.profiles.full_name || 'User',
              username: post.profiles.username || `user_${post.user_id?.slice(0, 6)}`,
              avatar_url: post.profiles.avatar_url || '/placeholder.svg',
              occupation: post.profiles.occupation || '',
              location: post.profiles.location || '',
              headline: post.profiles.headline || '',
              is_online: post.profiles.is_online || false
            } : {
              id: post.user_id || 'unknown',
              full_name: 'Anonymous User',
              username: `user_${(post.user_id || 'unknown').slice(0, 6)}`,
              avatar_url: '/placeholder.svg',
              occupation: '',
              location: ''
            }
          }))
        }
        
        // Get total count with a separate query
        let totalPostsCount = 0
        try {
          // Get unique count by fetching IDs and deduplicating
          const { data: allPostIds } = await supabase
            .from('posts')
            .select('id')
            .or(`
              content.ilike.%${hashtagWithHash}%,
              content.ilike.% #${hashtagWithoutHash} %,
              tags.cs.{${hashtagWithHash}},
              tags.cs.{${hashtagWithoutHash}}
            `)
            .eq('is_deleted', false)
            .eq('visibility', 'public')
          
          totalPostsCount = new Set(allPostIds?.map(p => p.id)).size || 0
          
        } catch (countError) {
          console.log('⚠️ Could not get exact count:', countError)
          totalPostsCount = formattedPosts.length
        }
        
        // Calculate trending status (more than 10 posts in last 7 days is trending)
        let isTrending = false
        try {
          const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
          
          const { data: recentPostIds } = await supabase
            .from('posts')
            .select('id')
            .or(`
              content.ilike.%${hashtagWithHash}%,
              content.ilike.% #${hashtagWithoutHash} %,
              tags.cs.{${hashtagWithHash}},
              tags.cs.{${hashtagWithoutHash}}
            `)
            .eq('is_deleted', false)
            .eq('visibility', 'public')
            .gte('created_at', oneWeekAgo)
          
          const recentPostsCount = new Set(recentPostIds?.map(p => p.id)).size || 0
          isTrending = recentPostsCount > 10
        } catch (trendingError) {
          console.log('⚠️ Could not calculate trending status:', trendingError)
          isTrending = formattedPosts.length > 10
        }
        
        setPosts(formattedPosts)
        setHashtagStats({
          totalPosts: totalPostsCount,
          trending: isTrending,
          description: `Posts tagged with #${hashtagWithoutHash}`,
          followers: followersCount // Will be updated by the followers effect
        })
        
        // Check if user is following this hashtag
        if (currentUser) {
          await checkIfFollowing()
        }
        
      } catch (err) {
        console.error('❌ Fetch error:', err)
        // Use fallback data
        setPosts([])
        setHashtagStats({
          totalPosts: 0,
          trending: false,
          description: `Posts tagged with ${tag}`,
          followers: 0
        })
      } finally {
        setLoading(false)
      }
    }

    const checkIfFollowing = async () => {
      if (!currentUser || !tag) return
      
      try {
        const hashtagWithoutHash = tag.startsWith('#') ? tag.slice(1).toLowerCase() : tag.toLowerCase()
        
        const { data, error } = await supabase
          .from('hashtag_follows')
          .select('id')
          .eq('user_id', currentUser.id)
          .eq('hashtag', hashtagWithoutHash)
          .maybeSingle()
        
        if (error) {
          console.error('Error checking follow status:', error)
          return
        }
        
        setIsFollowing(!!data)
      } catch (error) {
        console.error('Error checking follow status:', error)
      }
    }

    fetchHashtagData()
  }, [tag, currentUser])

  // Get followers count from database and set up real-time subscription
  useEffect(() => {
    let subscription = null
    
    const getFollowersCount = async () => {
      if (!tag) return
      
      try {
        const hashtagWithoutHash = tag.startsWith('#') ? tag.slice(1).toLowerCase() : tag.toLowerCase()
        
        // Get initial count
        const { count, error } = await supabase
          .from('hashtag_follows')
          .select('*', { count: 'exact', head: true })
          .eq('hashtag', hashtagWithoutHash)
        
        if (!error && count !== null) {
          setFollowersCount(count)
          setHashtagStats(prev => ({
            ...prev,
            followers: count
          }))
        }
        
        // Set up real-time subscription
        subscription = supabase
          .channel(`hashtag-follows-${hashtagWithoutHash}`)
          .on(
            'postgres_changes',
            {
              event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
              schema: 'public',
              table: 'hashtag_follows',
              filter: `hashtag=eq.${hashtagWithoutHash}`
            },
            async (payload) => {
              console.log('Realtime change:', payload)
              // Re-fetch count when any change occurs
              const { count: newCount } = await supabase
                .from('hashtag_follows')
                .select('*', { count: 'exact', head: true })
                .eq('hashtag', hashtagWithoutHash)
              
              if (newCount !== null) {
                setFollowersCount(newCount)
                setHashtagStats(prev => ({
                  ...prev,
                  followers: newCount
                }))
              }
            }
          )
          .subscribe()
          
      } catch (error) {
        console.error('Error getting followers count:', error)
      }
    }
    
    getFollowersCount()
    
    // Cleanup subscription
    return () => {
      if (subscription) {
        subscription.unsubscribe()
      }
    }
  }, [tag])

  const handleFollowToggle = async () => {
    if (!tag || !currentUser) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to follow hashtags",
        variant: "destructive",
      });
      return;
    }
    
    setFollowLoading(true);
    
    try {
      const hashtagWithoutHash = tag.startsWith('#') ? tag.slice(1).toLowerCase() : tag.toLowerCase();
      
      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from('hashtag_follows')
          .delete()
          .eq('user_id', currentUser.id)
          .eq('hashtag', hashtagWithoutHash);
        
        if (error) throw error;
        
        setIsFollowing(false);
        
        toast({
          title: "Success",
          description: `Unfollowed #${tag}`,
        });
      } else {
        // Follow
        const { data, error } = await supabase
          .from('hashtag_follows')
          .insert({
            user_id: currentUser.id,
            hashtag: hashtagWithoutHash
          })
          .select()
          .single();
        
        if (error) {
          if (error.code === '23505') {
            // Already following
            setIsFollowing(true);
            toast({
              title: "Already Following",
              description: `You're already following #${tag}`,
            });
            return;
          }
          throw error;
        }
        
        setIsFollowing(true);
        
        toast({
          title: "Success",
          description: `Now following #${tag}`,
        });
      }
    } catch (error) {
      console.error('Follow error:', error);
      toast({
        title: "Error",
        description: error.message || "Something went wrong",
        variant: "destructive"
      });
    } finally {
      setFollowLoading(false);
    }
  };

  const handleCreatePostClick = () => {
    if (!currentUser) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to create a post",
        variant: "destructive",
      });
      return;
    }
    setShowCreatePostModal(true);
  };

  const handlePostCreated = async (newPost) => {
    try {
      // Refresh the page data after creating a new post
      if (tag) {
        const hashtagWithoutHash = tag.startsWith('#') ? tag.slice(1).toLowerCase() : tag.toLowerCase()
        const hashtagWithHash = `#${hashtagWithoutHash}`
        
        // Fetch updated posts
        const { data: postsByContent } = await supabase
          .from('posts')
          .select('*, profiles:user_id(*)')
          .or(`content.ilike.%${hashtagWithHash}%,content.ilike.% #${hashtagWithoutHash} %`)
          .eq('is_deleted', false)
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(20)
        
        const { data: postsByTags } = await supabase
          .from('posts')
          .select('*, profiles:user_id(*)')
          .contains('tags', [hashtagWithHash])
          .eq('is_deleted', false)
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(20)
        
        const { data: postsByTagsWithoutHash } = await supabase
          .from('posts')
          .select('*, profiles:user_id(*)')
          .contains('tags', [hashtagWithoutHash])
          .eq('is_deleted', false)
          .eq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(20)
        
        // Combine all results and remove duplicates
        const allPosts = [...(postsByContent || []), ...(postsByTags || []), ...(postsByTagsWithoutHash || [])]
        const uniquePosts = Array.from(new Map(allPosts.map(post => [post.id, post])).values())
        
        // Format posts only if we have posts
        let formattedPosts = []
        if (uniquePosts.length > 0) {
          formattedPosts = uniquePosts.map(post => ({
            id: post.id,
            content: post.content || '',
            user_id: post.user_id || 'unknown',
            created_at: post.created_at || new Date().toISOString(),
            updated_at: post.updated_at || new Date().toISOString(),
            media_urls: post.media_urls || post.image_urls || [],
            tags: post.tags || [],
            likes_count: post.likes_count || 0,
            comments_count: post.comments_count || 0,
            shares_count: post.shares_count || 0,
            post_type: post.post_type || 'text',
            visibility: post.visibility || 'public',
            user: post.profiles ? {
              id: post.profiles.id,
              full_name: post.profiles.full_name || 'User',
              username: post.profiles.username || `user_${post.user_id?.slice(0, 6)}`,
              avatar_url: post.profiles.avatar_url || '/placeholder.svg',
              occupation: post.profiles.occupation || '',
              location: post.profiles.location || '',
              headline: post.profiles.headline || '',
              is_online: post.profiles.is_online || false
            } : {
              id: post.user_id || 'unknown',
              full_name: 'Anonymous User',
              username: `user_${(post.user_id || 'unknown').slice(0, 6)}`,
              avatar_url: '/placeholder.svg',
              occupation: '',
              location: ''
            }
          }))
        }
        
        setPosts(formattedPosts)
        
        // Update post count
        const { data: allPostIds } = await supabase
          .from('posts')
          .select('id')
          .or(`
            content.ilike.%${hashtagWithHash}%,
            content.ilike.% #${hashtagWithoutHash} %,
            tags.cs.{${hashtagWithHash}},
            tags.cs.{${hashtagWithoutHash}}
          `)
          .eq('is_deleted', false)
          .eq('visibility', 'public')
        
        const totalPostsCount = new Set(allPostIds?.map(p => p.id)).size || 0
        
        setHashtagStats(prev => ({
          ...prev,
          totalPosts: totalPostsCount
        }))
      }
      
    } catch (error) {
      console.error('Error refreshing posts:', error)
    } finally {
      // Close the modal
      setShowCreatePostModal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-20 lg:pb-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
              {/* Left Sidebar - Hidden on mobile */}
              <div className="hidden lg:block lg:w-72 flex-shrink-0">
                <div className="sticky top-16 space-y-4">
                  <SHEconomySidebar />
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1">
                <div className="animate-pulse">
                  <div className="flex items-center gap-4 mb-8">
                    <div className="w-8 h-8 bg-gray-300 rounded"></div>
                    <div className="w-48 h-8 bg-gray-300 rounded"></div>
                  </div>
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="bg-white rounded-lg p-6 shadow-sm">
                        <div className="w-full h-32 bg-gray-300 rounded"></div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Sidebar - Hidden on mobile */}
              <div className="hidden lg:block lg:w-72 flex-shrink-0">
                <div className="sticky top-16 space-y-6">
                  <SHEconomySuggestionsSidebar />

                  {/* Community Guidelines Card */}
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">
                      Community Guidelines
                    </h3>
                    <ul className="text-sm text-gray-600 space-y-2">
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Be respectful and kind to others</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Share authentic experiences</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Maintain a supportive environment</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Keep discussions relevant and helpful</span>
                      </li>
                    </ul>
                  </div>

                  {/* Footer */}
                  <div className="text-center text-xs text-gray-500 pt-4">
                    <p>© 2024 SHEconomy Community</p>
                    <p className="mt-1">Empowering women together</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-20 lg:pb-8">
        <div className="max-w-7xl mx-auto">
          {/* When no posts, show full width centered content without sidebars */}
          {posts.length === 0 ? (
            <div className="flex justify-center items-center min-h-[70vh]">
              <div className="bg-white rounded-lg shadow-sm p-12 text-center max-w-2xl w-full">
                <Hash className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-2xl font-medium text-gray-900 mb-2">
                  No posts yet with #{tag}
                </h3>
                <p className="text-gray-600 mb-8 text-lg">
                  Be the first to share your thoughts using #{tag}
                </p>
                <div className="space-y-4">
                  <Button 
                    size="lg" 
                    onClick={handleCreatePostClick}
                    className="px-8 py-3 text-lg"
                  >
                    Create Post with #{tag}
                  </Button>
                  <div>
                    <Link href="/community">
                      <Button variant="outline" size="lg" className="px-8 py-3 text-lg">
                        <ArrowLeft className="w-5 h-5 mr-2" />
                        Back to Community
                      </Button>
                    </Link>
                  </div>
                </div>
                <div className="mt-10 pt-8 border-t border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-3">About this hashtag</h4>
                  <p className="text-gray-600 mb-4">
                    Hashtags help organize content and connect people with similar interests.
                  </p>
                  <div className="flex justify-center items-center gap-6 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      <span>{followersCount || 0} followers</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Hash className="w-4 h-4" />
                      <span>#{tag.toLowerCase()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // When there are posts, show the normal layout with sidebars
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
              {/* Left Sidebar - Fixed width */}
              <div className="hidden lg:block lg:w-72 flex-shrink-0">
                <div className="sticky top-16 space-y-4">
                  <SHEconomySidebar />
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1">
                {/* Header - Always shown */}
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Link href="/community">
                        <Button variant="ghost" size="sm">
                          <ArrowLeft className="w-4 h-4" />
                        </Button>
                      </Link>
                      
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <Hash className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h1 className="text-2xl font-bold text-gray-900">#{tag}</h1>
                          <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <TrendingUp className="w-4 h-4" />
                              <span>{hashtagStats.totalPosts || 0} posts</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              <span>{followersCount || 0} followers</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      variant={isFollowing ? "outline" : "default"} 
                      className="px-6"
                      onClick={handleFollowToggle}
                      disabled={followLoading}
                    >
                      {followLoading ? (
                        <span className="flex items-center gap-2">
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Loading...
                        </span>
                      ) : isFollowing ? (
                        <span className="flex items-center gap-2">
                          <Check className="w-4 h-4" />
                          Following
                        </span>
                      ) : (
                        "Follow"
                      )}
                    </Button>
                  </div>
                  
                  {hashtagStats.description && (
                    <>
                      <Separator className="my-4" />
                      <p className="text-gray-700">{hashtagStats.description}</p>
                    </>
                  )}
                  
                  {hashtagStats.trending && (
                    <div className="mt-4">
                      <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Trending
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Posts */}
                <div className="space-y-6">
                  {posts.map((post) => (
                    <SHEconomyPostCard 
                      key={post.id} 
                      post={post} 
                      showActions={true}
                      isModal={false}
                      className="shadow-sm"
                    />
                  ))}
                </div>

                <div className="mt-8 text-center">
                  <Button variant="outline" className="px-8">
                    Load More Posts
                  </Button>
                </div>
              </div>

              {/* Right Sidebar - Fixed width */}
              <div className="hidden lg:block lg:w-72 flex-shrink-0">
                <div className="sticky top-16 space-y-6">
                  <SHEconomySuggestionsSidebar />

                  {/* Community Guidelines Card */}
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">
                      Community Guidelines
                    </h3>
                    <ul className="text-sm text-gray-600 space-y-2">
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Be respectful and kind to others</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Share authentic experiences</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Maintain a supportive environment</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-pink-600 mt-0.5">•</span>
                        <span>Keep discussions relevant and helpful</span>
                      </li>
                    </ul>
                  </div>

                  {/* Footer */}
                  <div className="text-center text-xs text-gray-500 pt-4">
                    <p>© 2024 SHEconomy Community</p>
                    <p className="mt-1">Empowering women together</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Post Modal */}
      {showCreatePostModal && (
        <EnhancedSHEconomyPostModal
          isOpen={showCreatePostModal}
          onClose={() => setShowCreatePostModal(false)}
          onPostCreated={handlePostCreated}
          initialHashtag={tag}
        />
      )}
    </div>
  )
}
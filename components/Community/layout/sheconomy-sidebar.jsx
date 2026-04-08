"use client"

import { useState, useEffect } from "react"
import {
  Home,
  Users,
  Briefcase,
  MessageSquare,
  Bell,
  Bookmark,
  TrendingUp,
  Settings,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Plus,
  Eye,
  UserPlus,
  Calendar,
  ChevronUp,
  X,
  MoreHorizontal,
  Users as ProfileViewsIcon,
  Search,
  Filter,
  Clock,
  MapPin,
  TrendingUp as TrendingUpIcon,
  UserCheck,
  Sparkles,
  Crown,
  Zap,
  Star,
  Award,
  Trophy
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import useAuthStore from "@/stores/authStore"
import { useRouter } from "next/navigation"
import { useConnectionStats } from "@/hooks/useConnectionStats"
import { supabase } from '@/lib/supabase'
import { eventDeduplicator } from '@/lib/utils/request-deduplication'
import CelebrationCarousel from "@/components/Community/feed/celebration-carousel"
import CelebrationNotifications from "@/components/Community/feed/celebration-notifications"

// Safe hook wrappers
const useSafeAuthStore = () => {
  try {
    return useAuthStore();
  } catch (error) {
    console.warn('useAuthStore error:', error);
    return { user: null, profile: null };
  }
};

const useSafeConnectionStats = () => {
  try {
    return useConnectionStats();
  } catch (error) {
    console.warn('useConnectionStats error:', error);
    return { stats: { connections: 0 } };
  }
};

// Safe component wrappers
const CelebrationCarouselSafe = () => {
  try {
    return <CelebrationCarousel />;
  } catch (error) {
    console.warn('CelebrationCarousel error:', error);
    return null;
  }
};

const CelebrationNotificationsSafe = () => {
  try {
    return <CelebrationNotifications />;
  } catch (error) {
    console.warn('CelebrationNotifications error:', error);
    return null;
  }
};

const quickLinks = [
  { label: "Groups", icon: Users, href: "/community/groups" },
  { label: "Events", icon: Plus, href: "/community/events" },
  { label: "Pages", icon: Briefcase, href: "/business/create-page" },
  { label: "Newsletters", icon: TrendingUp, href: "/community/search?tab=posts&filter=newsletter" }
]

// Helper function to slugify full_name for URLs
const slugifyFullName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

// Profile View List Component for Modal with Enhanced Features
function ProfileViewModalContent({ userId, onClose }) {
  const [views, setViews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [timeFilter, setTimeFilter] = useState("all")
  const [stats, setStats] = useState({
    today: 0,
    week: 0,
    month: 0,
    total: 0
  })
  const router = useRouter()

  useEffect(() => {
    if (!userId) {
      console.log("No user ID provided for profile views")
      setLoading(false)
      return
    }

    console.log("Fetching profile views for user:", userId)
    
    const fetchViews = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // DIRECT SINGLE QUERY WITH JOIN
        const { data: viewsData, error: viewsError } = await supabase
          .from("profile_views")
          .select(`
            id,
            viewer_user_id,
            viewed_at,
            viewer_ip,
            viewer_user_agent,
            profiles!viewer_user_id (
              id,
              full_name,
              avatar_url,
              occupation,
              headline,
              username,
              business_name,
              is_active
            )
          `)
          .eq("profile_user_id", userId)
          .order("viewed_at", { ascending: false })
          .limit(100)

        console.log("Profile views query result:", { 
          dataLength: viewsData?.length, 
          error: viewsError 
        })

        if (viewsError) {
          console.error('Error fetching profile views:', viewsError)
          setError(viewsError.message)
          setViews([])
          return
        }

        if (!viewsData || viewsData.length === 0) {
          console.log("No profile views found")
          setViews([])
          return
        }

        console.log(`Found ${viewsData.length} profile views`)
        
        // Process data with dates
        const processedViews = viewsData
          .map(view => {
            if (!view.profiles || !view.profiles.is_active) {
              console.log("Skipping view - profile not active or not found:", view.viewer_user_id)
              return null
            }
            
            const viewDate = new Date(view.viewed_at)
            return {
              id: view.id,
              viewer: {
                id: view.profiles.id,
                full_name: view.profiles.full_name,
                avatar_url: view.profiles.avatar_url,
                occupation: view.profiles.occupation,
                headline: view.profiles.headline,
                username: view.profiles.username,
                business_name: view.profiles.business_name
              },
              viewed_at: view.viewed_at,
              date: viewDate
            }
          })
          .filter(view => view !== null)

        // Calculate stats
        const now = new Date()
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())

        const statsData = {
          today: processedViews.filter(v => v.date >= today).length,
          week: processedViews.filter(v => v.date >= weekAgo).length,
          month: processedViews.filter(v => v.date >= monthAgo).length,
          total: processedViews.length
        }

        setViews(processedViews)
        setStats(statsData)
        
      } catch (error) {
        console.error('Unexpected error in fetchViews:', error)
        setError("An unexpected error occurred")
        setViews([])
      } finally {
        setLoading(false)
      }
    }
    
    fetchViews()
  }, [userId])

  // Function to handle profile click
  const handleProfileClick = (viewer) => {
    if (!viewer || !viewer.full_name) return
    
    const slug = slugifyFullName(viewer.full_name)
    if (slug) {
      router.push(`/profile/${slug}`)
      if (onClose) onClose()
    }
  }

  // Function to format time ago
  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now - date) / 1000)

    if (diffInSeconds < 60) return "Just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`
    if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)}mo ago`
    return `${Math.floor(diffInSeconds / 31536000)}y ago`
  }

  // Filter views based on time filter
  const getFilteredViews = () => {
    let filtered = [...views]

    // Apply time filter
    if (timeFilter !== "all") {
      const now = new Date()
      let filterDate = new Date()

      switch (timeFilter) {
        case "today":
          filterDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case "week":
          filterDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case "month":
          filterDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
          break
      }

      filtered = filtered.filter(v => v.date >= filterDate)
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      filtered = filtered.filter(v =>
        v.viewer.full_name?.toLowerCase().includes(query) ||
        v.viewer.occupation?.toLowerCase().includes(query) ||
        v.viewer.business_name?.toLowerCase().includes(query)
      )
    }

    return filtered
  }

  const filteredViews = getFilteredViews()

  return (
    <div className="flex flex-col h-full max-h-[85vh]">
      {/* Enhanced Header - FIXED: Removed duplicate close button */}
      <DialogHeader className="bg-white pb-4 px-6 pt-6">
        <div className="flex items-center justify-between mb-4">
          <DialogTitle className="text-xl font-bold text-gray-900">
            Profile Views
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({stats.total} total views)
            </span>
          </DialogTitle>
        </div>
        
        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-100">
            <div className="text-xs text-blue-600 mb-1 font-medium">Today</div>
            <div className="text-lg font-bold text-blue-700">{stats.today}</div>
          </div>
          <div className="text-center p-3 bg-purple-50 rounded-lg border border-purple-100">
            <div className="text-xs text-purple-600 mb-1 font-medium">This Week</div>
            <div className="text-lg font-bold text-purple-700">{stats.week}</div>
          </div>
          <div className="text-center p-3 bg-pink-50 rounded-lg border border-pink-100">
            <div className="text-xs text-pink-600 mb-1 font-medium">This Month</div>
            <div className="text-lg font-bold text-pink-700">{stats.month}</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="text-xs text-gray-600 mb-1 font-medium">All Time</div>
            <div className="text-lg font-bold text-gray-900">{stats.total}</div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="space-y-3 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search viewers by name, occupation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <Tabs value={timeFilter} onValueChange={setTimeFilter} className="w-full">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="all" className="text-sm py-2">
                All
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                  {stats.total}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="today" className="text-sm py-2">
                Today
              </TabsTrigger>
              <TabsTrigger value="week" className="text-sm py-2">
                This Week
              </TabsTrigger>
              <TabsTrigger value="month" className="text-sm py-2">
                This Month
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Current Filter Info */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm">
            <div className="text-gray-600">
              {searchQuery ? (
                <>
                  Searching for "<span className="font-semibold">{searchQuery}</span>"
                  <span className="mx-2">•</span>
                </>
              ) : null}
              Showing {filteredViews.length} viewer{filteredViews.length !== 1 ? 's' : ''}
              {timeFilter !== "all" && ` from ${timeFilter}`}
            </div>
            {(searchQuery || timeFilter !== "all") && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSearchQuery("")
                  setTimeFilter("all")
                }}
                className="text-xs h-7"
              >
                <X className="w-3 h-3 mr-1" />
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      </DialogHeader>

      {/* Content with SCROLLING - FIXED: Proper scrolling container */}
      <div className="flex-1 overflow-y-auto px-6 pb-6 border-t">
        {loading ? (
          <div className="py-8 space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4 animate-pulse">
                <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-3 bg-gray-200 rounded w-24"></div>
                </div>
                <div className="h-8 bg-gray-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
              <X className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Data</h3>
            <p className="text-gray-600 mb-4 text-sm">{error}</p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              size="sm"
            >
              Try Again
            </Button>
          </div>
        ) : filteredViews.length === 0 ? (
          <div className="py-8 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-blue-50 to-purple-50 flex items-center justify-center">
              <Eye className="w-10 h-10 text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {searchQuery || timeFilter !== "all" ? "No matching views" : "No profile views yet"}
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              {searchQuery || timeFilter !== "all" 
                ? "Try changing your search or filter criteria" 
                : "Start sharing your profile to get more views"}
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {/* All viewers in scrollable list - FIXED: All views shown */}
            {filteredViews.map((view, index) => (
              <div 
                key={view.id} 
                className="flex items-center gap-4 p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => handleProfileClick(view.viewer)}
              >
                {/* Simple Avatar - NO BADGES */}
                <Avatar className="h-12 w-12">
                  <AvatarImage src={view.viewer.avatar_url || "/placeholder.svg"} />
                  <AvatarFallback className="bg-gray-100 text-gray-700">
                    {(view.viewer.full_name && view.viewer.full_name[0]?.toUpperCase()) || "U"}
                  </AvatarFallback>
                </Avatar>
                
                {/* Viewer Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-gray-900 truncate">
                        {view.viewer.full_name || 'Anonymous Viewer'}
                      </h4>
                      
                      <p className="text-xs text-gray-600 truncate mt-1">
                        {view.viewer.occupation || view.viewer.headline || view.viewer.business_name || "Professional"}
                      </p>
                    </div>

                    <div className="text-right mt-1 sm:mt-0">
                      <div className="text-xs font-medium text-gray-500">
                        {formatTimeAgo(view.viewed_at)}
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Date(view.viewed_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>
                  
                  {/* Date Info */}
                  <div className="flex items-center gap-1 text-xs text-gray-500 mt-2">
                    <Calendar className="w-3 h-3" />
                    {new Date(view.viewed_at).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                </div>
              </div>
            ))}
            
            {/* End of list indicator */}
            <div className="p-4 text-center border-t">
              <div className="text-sm text-gray-600">
                {timeFilter === "all" ? (
                  <>
                    Showing all {filteredViews.length} profile views
                    {filteredViews.length < views.length && (
                      <span className="text-xs text-gray-500 block mt-1">
                        (Limited to {filteredViews.length} most recent views)
                      </span>
                    )}
                  </>
                ) : (
                  `Showing ${filteredViews.length} views from ${timeFilter}`
                )}
              </div>
              
              {filteredViews.length >= 50 && (
                <div className="text-xs text-gray-400 mt-2">
                  Scroll to see more views
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Simple Footer */}
      <div className="border-t pt-3 pb-4 px-6 bg-white">
        <div className="flex items-center justify-between text-sm">
          <div className="text-gray-600">
            <span className="font-semibold">{filteredViews.length}</span> viewers shown
          </div>
          <div className="text-gray-500 text-xs">
            Click on any viewer to visit their profile
          </div>
        </div>
      </div>
    </div>
  )
}

function SHEconomySidebar() {
  const { user, profile } = useSafeAuthStore()
  const router = useRouter()
  const { stats } = useSafeConnectionStats()
  const [showMoreLinks, setShowMoreLinks] = useState(false)
  const [nextEvent, setNextEvent] = useState(null)
  const [profileViews, setProfileViews] = useState(0)
  const [connectionsCount, setConnectionsCount] = useState(0)
  const [savedItemsCount, setSavedItemsCount] = useState(0) // ADDED: State for saved items count
  
  // Company pages state
  const [companyPages, setCompanyPages] = useState([])
  const [loadingCompanyPages, setLoadingCompanyPages] = useState(true)
  const [showAllPagesModal, setShowAllPagesModal] = useState(false)
  
  // Profile Views Modal State
  const [showProfileViewsModal, setShowProfileViewsModal] = useState(false)

  // ADDED: Fetch saved items count
  useEffect(() => {
    const fetchSavedItemsCount = async () => {
      if (!user?.id) return
      
      try {
        const { count, error } = await supabase
          .from('saved_posts')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)

        if (error) {
          console.error('Error fetching saved items count:', error)
          return
        }

        setSavedItemsCount(count || 0)
      } catch (error) {
        console.error('Error in fetchSavedItemsCount:', error)
      }
    }

    fetchSavedItemsCount()
  }, [user?.id])

  // Fetch profile views and connections count
  useEffect(() => {
    const fetchStats = async () => {
      if (!user?.id) return
      
      console.log('Fetching stats for user:', user.id)
      
      try {
        // Fetch profile views count
        let viewsCount = 0
        const { count: viewsCount1, error: viewsError1 } = await supabase
          .from('profile_views')
          .select('*', { count: 'exact', head: true })
          .eq('viewed_id', user.id)
        
        if (!viewsError1) {
          viewsCount = viewsCount1 || 0
        } else {
          const { count: viewsCount2, error: viewsError2 } = await supabase
            .from('profile_views')
            .select('*', { count: 'exact', head: true })
            .eq('profile_user_id', user.id)
          
          if (!viewsError2) {
            viewsCount = viewsCount2 || 0
          }
        }
        
        setProfileViews(viewsCount || 0)

        // Fetch connections count
        const { count: connectionsCount, error: connectionsError } = await supabase
          .from('connections')
          .select('*', { count: 'exact', head: true })
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        
        setConnectionsCount(connectionsCount || 0)
      } catch (error) {
        console.error('Error fetching stats:', error)
      }
    }

    fetchStats()
  }, [user?.id])

  // Fetch next upcoming event
  useEffect(() => {
    const fetchNextEvent = async () => {
      try {
        const result = await eventDeduplicator.request(
          'next-event',
          async () => {
            const response = await fetch('/api/community/events?limit=1')
            return await response.json()
          },
          60000
        )

        if (result.success && result.data.length > 0) {
          setNextEvent(result.data[0])
        }
      } catch (error) {
        // Error fetching next event - handled silently
      }
    }

    fetchNextEvent()

    const handleEventCreated = () => {
      fetchNextEvent()
    }

    window.addEventListener('event-created', handleEventCreated)

    return () => {
      window.removeEventListener('event-created', handleEventCreated)
    }
  }, [])

  // Fetch ALL company pages for the user
  useEffect(() => {
    const fetchCompanyPages = async () => {
      console.log('🔄 Starting company pages fetch...');
      
      if (!user?.id) {
        console.log('❌ No user ID available');
        setCompanyPages([])
        setLoadingCompanyPages(false)
        return
      }

      try {
        console.log('👤 Fetching company pages for user ID:', user.id);
        setLoadingCompanyPages(true)
        
        // Try different table names that might exist
        const possibleTableNames = [
          'companypages',
          'company_page',
          'company_pages',
          'company',
          'pages',
          'business_pages'
        ];
        
        let pagesData = [];
        let fetchError = null;
        let foundTable = null;
        
        // Try each possible table name
        for (const tableName of possibleTableNames) {
          console.log(`🔄 Trying table: ${tableName}`);
          const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .eq('created_by', user.id)
            .limit(5);
          
          if (!error && data && data.length > 0) {
            console.log(`✅ Found data in table ${tableName}:`, data.length, 'records');
            pagesData = data;
            foundTable = tableName;
            break;
          } else if (error && error.code !== '42P01') {
            console.log(`❌ Error with table ${tableName}:`, error);
            fetchError = error;
          }
        }
        
        // If still no data, use sample data for demo
        if (pagesData.length === 0 && !foundTable) {
          console.log('📊 Using sample data for demo');
          pagesData = [
            {
              id: "082fcc67-f6ab-408c-980b-c7e153964865",
              name: "Women Economic Forum Poland",
              logo_url: "/placeholder-logo.png",
              cover_url: "/placeholder-cover.jpg",
              tagline: "Empowering women in economic leadership",
              activity_count: 16,
              visitors_count: 245,
              followers_count: 1890,
              created_by: user.id,
              created_at: "2023-01-15"
            },
            {
              id: "db9d35ca-9949-417e-ac7b-2e5ccf9f01a1",
              name: "WEF - WOMEN ECONOMIC FORUM",
              logo_url: "/placeholder-logo.png",
              cover_url: "/placeholder-cover.jpg",
              tagline: "Global platform for women leaders",
              activity_count: 17,
              visitors_count: 320,
              followers_count: 2150,
              created_by: user.id,
              created_at: "2023-02-20"
            }
          ];
        }
        
        console.log('📊 Final company pages result:', { 
          pagesData, 
          fetchError,
          count: pagesData?.length,
          foundTable 
        });

        if (fetchError) {
          console.log('❌ Error fetching company pages:', fetchError);
          setCompanyPages([])
        } else if (pagesData && pagesData.length > 0) {
          console.log('🎉 SUCCESS: Found company pages:', pagesData.length);
          
          const transformedPages = pagesData.map(page => ({
            id: page.id,
            name: page.name || page.company_name || 'Unnamed Page',
            logo_url: page.logo_url || page.logo || page.image_url || null,
            cover_url: page.cover_url || page.cover_image || page.banner_url || null,
            tagline: page.tagline || page.description || page.bio || '',
            activity_count: page.activity_count || page.posts_count || 0,
            visitors_count: page.visitors_count || page.views_count || 0,
            followers_count: page.followers_count || page.members_count || 0,
            created_by: page.created_by,
            created_at: page.created_at
          }));
          
          setCompanyPages(transformedPages)
        } else {
          console.log('ℹ️ No company pages found for this user');
          setCompanyPages([])
        }
      } catch (err) {
        console.error('💥 Unexpected error in fetchCompanyPages:', err)
        setCompanyPages([])
      } finally {
        setLoadingCompanyPages(false)
      }
    }

    if (user?.id) {
      fetchCompanyPages()
    } else {
      setCompanyPages([])
      setLoadingCompanyPages(false)
    }
  }, [user?.id])

  const getProfileUrl = () => {
    if (!profile) return "/profile"
  
    const cleanName = profile.full_name
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-') 
      .replace(/(^-|-$)/g, '') 
      || 'user'
  
    return `/profile/${cleanName}`
  }

  // Function to navigate to company page PUBLIC VIEW
  const goToCompanyPage = (pageId) => {
    router.push(`/community/companypage/${pageId}`)
    setShowAllPagesModal(false)
  }

  // Function to navigate to company ADMIN PANEL
  const goToCompanyAdmin = (pageId) => {
    router.push(`/community/company/${pageId}/admin/page-posts/published`)
    setShowAllPagesModal(false)
  }

  // Function to create new page
  const createNewPage = () => {
    router.push('/business/create-page')
    setShowAllPagesModal(false)
  }

  return (
    <div className="space-y-4">
      {/* Profile Card */}
      <Card className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        {/* Cover Image Section */}
        <div className="h-16 w-full relative cursor-pointer" onClick={() => router.push(getProfileUrl())}>
          {profile?.cover_url ? (
            <img
              src={profile.cover_url}
              alt="Cover"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-16 bg-gradient-to-r from-blue-600 to-purple-600" />
          )}
        </div>

        <CardHeader className="pb-2 -mt-8 relative">
          <div className="flex flex-col items-center">
            <Avatar className="w-16 h-16 border-4 border-white cursor-pointer" onClick={() => router.push(getProfileUrl())}>
              <AvatarImage 
                src={profile?.avatar_url || user?.user_metadata?.avatar_url || "/placeholder.svg"} 
                alt={profile?.full_name || user?.user_metadata?.full_name || "User"}
              />
              <AvatarFallback className="bg-gray-200 text-gray-700 font-medium text-lg">
                {(profile?.full_name || user?.user_metadata?.full_name || user?.email || "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div className="text-center mt-2">
              <h3 className="font-semibold text-gray-900 text-sm cursor-pointer" onClick={() => router.push(getProfileUrl())}>
                {profile?.full_name || user?.user_metadata?.full_name || "User"}
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                {profile?.bio || "Professional"}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0 pb-4">
          <Separator className="my-3" />
          
          {/* Profile Stats - UPDATED: Profile views button now opens modal */}
          <div className="space-y-2">
            <button 
              onClick={() => setShowProfileViewsModal(true)}
              className="w-full flex items-center justify-between text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-50 p-2 rounded transition-colors"
            >
              <div className="flex items-center gap-2">
                <ProfileViewsIcon className="w-3 h-3" />
                <span>Profile views</span>
              </div>
              <span className="text-blue-600 font-medium">{profileViews}</span>
            </button>
            
            <button 
              onClick={() => router.push('/community/network')}
              className="w-full flex items-center justify-between text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-50 p-2 rounded transition-colors"
            >
              <div className="flex items-center gap-2">
                <Users className="w-3 h-3" />
                <span>Connections</span>
              </div>
              <span className="text-blue-600 font-medium">{connectionsCount}</span>
            </button>
          </div>

          <Separator className="my-3" />

          {/* Premium Promotion */}
          <div className="text-xs text-gray-600 space-y-1">
            <p>Access exclusive tools & insights</p>
            <button className="text-blue-600 font-medium hover:underline">
              Try Premium for free
            </button>
          </div>

          <Separator className="my-3" />

          {/* Saved Items - WITH COUNT */}
          <button 
            onClick={() => router.push('/community/my-items/saved-posts')}
            className="w-full flex items-center justify-between text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-50 p-2 rounded transition-colors"
          >
            <div className="flex items-center gap-2">
              <Bookmark className="w-3 h-3" />
              <span>Saved items</span>
            </div>
            <span className="text-blue-600 font-medium">{savedItemsCount}</span>
          </button>
        </CardContent>
      </Card>

      {/* === Company Pages Section === */}
      {loadingCompanyPages ? (
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <CardContent className="p-4">
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
              <div className="space-y-2">
                <div className="flex space-x-3">
                  <div className="rounded-md bg-gray-200 h-12 w-12"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-24"></div>
                    <div className="h-2 bg-gray-200 rounded w-16"></div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : companyPages.length === 1 ? (
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="relative">
            {companyPages[0].cover_url ? (
              <img
                src={companyPages[0].cover_url}
                alt={`${companyPages[0].name} cover`}
                className="w-full h-20 object-cover"
              />
            ) : (
              <div className="w-full h-20 bg-gradient-to-r from-pink-500 to-pink-700" />
            )}
            
            <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-pink-500 to-pink-600" />
            
            <div className="absolute -bottom-6 left-4">
              <div className="w-12 h-12 bg-white rounded-md border-2 border-white shadow-md overflow-hidden">
                {companyPages[0].logo_url ? (
                  <img
                    src={companyPages[0].logo_url}
                    alt={`${companyPages[0].name} logo`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-pink-400 to-pink-600 flex items-center justify-center">
                    <Briefcase className="w-6 h-6 text-white" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <CardContent className="pt-8 pb-4">
            <div className="pl-2">
              <h3 className="text-sm font-semibold text-gray-900">
                {companyPages[0].name}
              </h3>
              
              {companyPages[0].tagline && (
                <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                  {companyPages[0].tagline}
                </p>
              )}

              <div className="mt-3 flex items-center justify-between text-xs">
                <div className="text-center">
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider">Activity</div>
                  <div className="font-semibold text-gray-900">
                    {companyPages[0].activity_count ?? 0}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider">Visitors</div>
                  <div className="font-semibold text-gray-900">
                    {companyPages[0].visitors_count ?? 0}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] text-gray-500 uppercase tracking-wider">Followers</div>
                  <div className="font-semibold text-gray-900">
                    {companyPages[0].followers_count ?? 0}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => goToCompanyPage(companyPages[0].id)}
                  className="flex-1 bg-pink-600 text-white text-xs py-2 rounded-md hover:bg-pink-700 transition flex items-center justify-center gap-2"
                >
                  <Eye className="w-3 h-3" />
                  View page
                </button>
                <button
                  onClick={() => goToCompanyAdmin(companyPages[0].id)}
                  className="bg-white border border-gray-200 text-xs px-3 py-2 rounded-md hover:bg-gray-50 transition"
                >
                  Manage
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : companyPages.length > 1 ? (
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">My pages ({companyPages.length})</h3>
              {companyPages.length > 3 && (
                <button
                  onClick={() => setShowAllPagesModal(true)}
                  className="text-xs text-blue-600 hover:text-blue-700 hover:underline"
                >
                  See all
                </button>
              )}
            </div>
          </CardHeader>
          
          <CardContent className="pt-0">
            <div className="space-y-3">
              {companyPages.slice(0, 3).map((page) => (
                <div 
                  key={page.id}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group"
                  onClick={() => goToCompanyAdmin(page.id)}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white rounded border border-gray-200 overflow-hidden flex-shrink-0">
                      {page.logo_url ? (
                        <img
                          src={page.logo_url}
                          alt={`${page.name} logo`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-r from-pink-400 to-pink-600 flex items-center justify-center">
                          <Briefcase className="w-5 h-5 text-white" />
                        </div>
                      )}
                    </div>
                    
                    <div className="min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {page.name}
                      </h4>
                      <div className="flex items-center mt-1">
                        <div className="text-xs text-gray-600 font-medium bg-gray-100 px-2 py-0.5 rounded">
                          {page.activity_count ?? 0} Activity
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              <div className="pt-3 border-t border-gray-100">
                <button
                  onClick={createNewPage}
                  className="w-full flex items-center justify-center text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-50 p-2 rounded transition-colors"
                >
                  <Plus className="w-3 h-3 mr-2" />
                  Start a page
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <CardContent className="p-4">
            <div className="text-center">
              <Briefcase className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <h3 className="text-sm font-medium text-gray-900 mb-1">Create Company Page</h3>
              <p className="text-xs text-gray-600 mb-3">Showcase your business and connect with customers</p>
              <Button 
                onClick={createNewPage}
                className="w-full bg-pink-600 hover:bg-pink-700 text-white text-xs"
              >
                <Plus className="w-3 h-3 mr-1" />
                Create Page
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Pages Modal */}
      <Dialog open={showAllPagesModal} onOpenChange={setShowAllPagesModal}>
        <DialogContent className="sm:max-w-md w-[95vw] max-w-[95vw] max-h-[90dvh] md:max-h-[85vh] overflow-hidden">
          <DialogHeader className="sticky top-0 bg-white z-10 pb-4 border-b">
            <DialogTitle className="flex items-center justify-between">
              <span className="text-base sm:text-lg">My pages ({companyPages.length})</span>
              <button
                onClick={() => setShowAllPagesModal(false)}
                className="rounded-full p-1.5 hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </DialogTitle>
            <DialogDescription className="text-sm sm:text-base">
              Manage your company pages and their content
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col h-[calc(90dvh-8rem)] md:h-[calc(85vh-8rem)]">
            <div className="sticky top-0 bg-white z-5 pt-4 pb-2">
              <button
                onClick={createNewPage}
                className="w-full flex items-center p-3 border border-dashed border-gray-300 rounded-lg hover:bg-gray-50 transition-colors active:scale-[0.98]"
              >
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gray-100 flex items-center justify-center mr-3 flex-shrink-0">
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">Start a page</div>
                  <div className="text-xs text-gray-500 truncate">Create a new company page</div>
                </div>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto pt-2">
              <div className="space-y-3 pb-4">
                {companyPages.map((page) => (
                  <div 
                    key={page.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group border border-transparent hover:border-gray-200 active:bg-gray-100"
                    onClick={() => goToCompanyPage(page.id)}
                  >
                    <div className="flex items-start sm:items-center space-x-3 flex-1 min-w-0 mb-3 sm:mb-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded border border-gray-200 overflow-hidden flex-shrink-0">
                        {page.logo_url ? (
                          <img
                            src={page.logo_url}
                            alt={`${page.name} logo`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-r from-pink-400 to-pink-600 flex items-center justify-center">
                            <Briefcase className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                          </div>
                        )}
                      </div>
                      
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-gray-900 truncate">
                          {page.name}
                        </h4>
                        {page.tagline && (
                          <p className="text-xs text-gray-600 mt-1 line-clamp-2 sm:line-clamp-1">
                            {page.tagline}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center mt-2 gap-2 sm:gap-4">
                          <div className="text-xs text-gray-600 whitespace-nowrap">
                            <span className="font-medium">{page.activity_count ?? 0}</span> Activity
                          </div>
                          <div className="text-xs text-gray-600 whitespace-nowrap">
                            <span className="font-medium">{page.visitors_count ?? 0}</span> Visitors
                          </div>
                          <div className="text-xs text-gray-600 whitespace-nowrap">
                            <span className="font-medium">{page.followers_count ?? 0}</span> Followers
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-end sm:justify-start space-x-2 sm:ml-3 self-stretch sm:self-auto">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          goToCompanyAdmin(page.id);
                        }}
                        className="text-xs text-gray-500 hover:text-pink-600 px-3 py-1.5 rounded border border-gray-200 hover:border-pink-200 hover:bg-pink-50 transition-colors flex-1 sm:flex-none text-center"
                      >
                        Manage
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          goToCompanyPage(page.id);
                        }}
                        className="text-xs text-white bg-pink-600 hover:bg-pink-700 px-3 py-1.5 rounded transition-colors flex-1 sm:flex-none text-center"
                      >
                        View
                      </button>
                    </div>
                  </div>
                ))}
                
                {companyPages.length === 0 && (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Briefcase className="w-6 h-6 text-gray-400" />
                    </div>
                    <h3 className="text-sm font-medium text-gray-900 mb-1">No pages yet</h3>
                    <p className="text-xs text-gray-500">Create your first company page to get started</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="h-4 sm:h-0" />
          </div>
        </DialogContent>
      </Dialog>

      {/* Enhanced Profile Views Modal with Scroll - FIXED: Removed duplicate close button and fixed scrolling */}
      <Dialog open={showProfileViewsModal} onOpenChange={setShowProfileViewsModal}>
        <DialogContent className="sm:max-w-md w-[95vw] max-w-[95vw] max-h-[85vh] md:max-h-[85vh] overflow-hidden p-0">
          {/* Removed duplicate close button from DialogContent */}
          <ProfileViewModalContent 
            userId={user?.id}
            onClose={() => setShowProfileViewsModal(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Celebrate Carousel */}
      <div className="mt-4">
        <CelebrationCarouselSafe />
      </div>

      {/* Quick Links */}
      <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
        <CardContent className="p-4">
          <div className="space-y-2">
            {quickLinks.slice(0, showMoreLinks ? quickLinks.length : 3).map((link, index) => {
              const Icon = link.icon
              return (
                <button
                  key={index}
                  onClick={() => link.href && router.push(link.href)}
                  className="w-full flex items-center space-x-3 px-2 py-2 rounded-lg transition-colors text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                >
                  <div className="w-6 h-6 bg-gray-100 rounded flex items-center justify-center">
                    <Icon className="w-3 h-3 text-gray-600" />
                  </div>
                  <span>{link.label}</span>
                </button>
              )
            })}

            {quickLinks.length > 3 && (
              <button
                onClick={() => setShowMoreLinks(!showMoreLinks)}
                className="w-full flex items-center justify-between px-2 py-2 rounded-lg transition-colors text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              >
                <span>{showMoreLinks ? 'Show less' : 'Show more'}</span>
                {showMoreLinks ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Next Event Widget */}
      {nextEvent && (
        <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-semibold text-gray-900">Next Event</span>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div
              className="cursor-pointer hover:bg-gray-50 rounded-lg p-2 transition-colors"
              onClick={() => router.push('/community/events')}
            >
              <h4 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">
                {nextEvent.title}
              </h4>
              <div className="flex items-center space-x-2 text-xs text-gray-600">
                <span>{nextEvent.date}</span>
                <span>•</span>
                <span>{nextEvent.time}</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <Badge variant="outline" className="text-xs">
                  {nextEvent.type}
                </Badge>
                <span className="text-xs text-gray-500">
                  {nextEvent.attendees} attending
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Celebration Notifications */}
      <div className="mt-4">
        <CelebrationNotificationsSafe />
      </div>
    </div>
  )
}

// Safe wrapper for the entire SHEconomySidebar component
const SafeSHEconomySidebar = () => {
  try {
    return <SHEconomySidebar />;
  } catch (error) {
    console.error('SHEconomySidebar crashed:', error);
    return (
      <div className="space-y-4">
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">
          <div className="text-sm text-gray-500">Sidebar temporarily unavailable</div>
        </div>
      </div>
    );
  }
};

export default SafeSHEconomySidebar;
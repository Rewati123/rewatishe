"use client"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import { 
  Home, 
  Users, 
  Briefcase, 
  MessageCircle, 
  Bell, 
  TrendingUp,
  Calendar,
  Bookmark,
  Settings,
  Help
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuthStore } from "@/stores/authStore"
import { supabase } from "@/lib/supabase"

export default function EnhancedCommunityLayout({ children }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user } = useAuthStore()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [analytics, setAnalytics] = useState({
    profileViews: 0,
    postImpressions: 0,
    loading: true
  })

  // Fetch real analytics data
  const fetchAnalytics = async () => {
    if (!user?.id) return

    try {
      setAnalytics(prev => ({ ...prev, loading: true }))

      // Fetch profile views
      const { count: profileViewsCount } = await supabase
        .from('profile_views')
        .select('*', { count: 'exact', head: true })
        .eq('profile_user_id', user.id)

      // Fetch post impressions (total views on user's posts)
      const { count: postImpressionsCount } = await supabase
        .from('post_views')
        .select('*', { count: 'exact', head: true })
        .in('post_id', 
          supabase.from('posts').select('id').eq('user_id', user.id)
        )

      setAnalytics({
        profileViews: profileViewsCount || 0,
        postImpressions: postImpressionsCount || 0,
        loading: false
      })
    } catch (error) {
      console.error('Error fetching analytics:', error)
      setAnalytics(prev => ({ ...prev, loading: false }))
    }
  }

  useEffect(() => {
    if (user?.id) {
      fetchAnalytics()
    }
  }, [user?.id])

  const navigationItems = [
    {
      name: "Feed",
      href: "/community",
      icon: Home,
      description: "Your personalized feed"
    },
    {
      name: "My Network",
      href: "/community/network",
      icon: Users,
      description: "Manage your connections"
    },
    {
      name: "Jobs",
      href: "/community/jobs",
      icon: Briefcase,
      description: "Find opportunities"
    },
    {
      name: "Messages",
      href: "/community/messages",
      icon: MessageCircle,
      description: "Private conversations"
    },
    {
      name: "Notifications",
      href: "/community/notifications",
      icon: Bell,
      description: "Stay updated"
    },
    {
      name: "Events",
      href: "/community/events",
      icon: Calendar,
      description: "Discover events"
    },
    {
      name: "Insights",
      href: "/community/insights",
      icon: TrendingUp,
      description: "Analytics & trends"
    }
  ]

  const quickActions = [
    {
      name: "Saved Posts",
      href: "/community/saved",
      icon: Bookmark
    },
    {
      name: "Settings",
      href: "/community/settings",
      icon: Settings
    },
    {
      name: "Help Center",
      href: "/help",
      icon: Help
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Enhanced Header */}
      <header className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Brand */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">S</span>
                </div>
                <span className="text-xl font-bold text-gray-900">SHEconomy Community</span>
              </div>
            </div>

            {/* Search Bar */}
            <div className="hidden md:flex flex-1 max-w-2xl mx-8">
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="Search for people, posts, companies..."
                  className="w-full pl-4 pr-12 py-2 border border-gray-300 rounded-full bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-colors"
                />
                <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* User Profile */}
            <div className="flex items-center space-x-3">
              <Button variant="ghost" size="sm" className="relative">
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
              </Button>
              
              <Avatar className="w-8 h-8 cursor-pointer" onClick={() => {
                const cleanName = (user?.name || 'user').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                if (user?.id) {
                  router.push(`/profile/${cleanName}-${user.id}`)
                } else {
                  router.push('/profile')
                }
              }}>
                <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
                <AvatarFallback>{user?.name?.charAt(0) || "U"}</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </div>
      </header>

      <div className="flex pt-16">
        {/* Enhanced Sidebar */}
        <aside className={cn(
          "fixed left-0 top-16 h-[calc(100vh-4rem)] bg-white border-r border-gray-200 transition-all duration-300 z-40",
          sidebarCollapsed ? "w-16" : "w-64"
        )}>
          <div className="flex flex-col h-full">
            {/* Profile Card */}
            {!sidebarCollapsed && (
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center space-x-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
                    <AvatarFallback>{user?.name?.charAt(0) || "U"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {user?.name || "Welcome!"}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user?.title || "Professional"}
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Profile views</span>
                    <span className="text-pink-600 font-medium">
                      {analytics.loading ? '...' : analytics.profileViews.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Post impressions</span>
                    <span className="text-pink-600 font-medium">
                      {analytics.loading ? '...' : analytics.postImpressions.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto">
              <div className="p-2">
                {navigationItems.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href
                  
                  return (
                    <button
                      key={item.name}
                      onClick={() => router.push(item.href)}
                      className={cn(
                        "w-full flex items-center p-3 rounded-lg transition-colors group",
                        isActive 
                          ? "bg-pink-50 text-pink-700 border-r-2 border-pink-500" 
                          : "text-gray-700 hover:bg-gray-50"
                      )}
                    >
                      <Icon className={cn(
                        "w-5 h-5 flex-shrink-0",
                        isActive ? "text-pink-600" : "text-gray-500 group-hover:text-gray-700"
                      )} />
                      {!sidebarCollapsed && (
                        <div className="ml-3 text-left">
                          <p className="text-sm font-medium">{item.name}</p>
                          <p className="text-xs text-gray-500">{item.description}</p>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Quick Actions */}
              {!sidebarCollapsed && (
                <div className="px-2 pb-4">
                  <div className="border-t border-gray-100 pt-4">
                    <p className="px-3 text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                      Quick Actions
                    </p>
                    {quickActions.map((action) => {
                      const Icon = action.icon
                      return (
                        <button
                          key={action.name}
                          onClick={() => router.push(action.href)}
                          className="w-full flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                        >
                          <Icon className="w-4 h-4 mr-3" />
                          {action.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </nav>

            {/* Collapse Toggle */}
            <div className="p-2 border-t border-gray-100">
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="w-full flex items-center justify-center p-2 text-gray-500 hover:text-gray-700 rounded-lg transition-colors"
              >
                <svg 
                  className={cn("w-5 h-5 transition-transform", sidebarCollapsed ? "rotate-180" : "")}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 15l-3-3m0 0l3-3m-3 3h8M3 12a9 9 0 1118 0 9 9 0 01-18 0z" />
                </svg>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className={cn(
          "flex-1 transition-all duration-300",
          sidebarCollapsed ? "ml-16" : "ml-64"
        )}>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

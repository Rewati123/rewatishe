"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { Camera, MapPin, Users, Edit3, X, Heart, Wrench, Search, Eye, Check, Save, Calendar, UserPlus, ChevronDown, ChevronUp, Clock, TrendingUp, Filter, Award, Crown, Zap, Sparkles, Bookmark, Briefcase, MessageSquare, Bell, HelpCircle, Home, TrendingUp as TrendingUpIcon, UserCheck, Trophy, Star } from "lucide-react"
import { useProfileStore } from "@/stores/community/profile-store"
import useAuthStore from "@/stores/authStore"
import { AvatarUploader } from "@/components/Community/profile/avatar-uploader"
import { generateInitials, formatNumber, calculateProfileCompletion } from "@/lib/utils/community/profile-utils"
import { cn } from "@/lib/utils"
import AnalyticsCard from "@/components/Community/profile/AnalyticsCard"
import VolunteerModal from "@/components/Community/profile/VolunteerModal"
import AddProfileSectionModal from "@/components/Community/profile/AddProfileSectionModal";
import ResourceModal from "@/components/Community/profile/ResourceModal";
import ContactInfoModal from "@/components/Community/profile/ContactInfoModal";
import SuggestedCard from "@/components/Community/profile/SuggestedCard"
import JobPreferencesModal from "@/components/Community/profile/JobPreferencesModal"
import JobPreferencesEditModal from "@/components/Community/profile/JobPreferencesEditModal"
import { supabase } from "@/lib/supabase"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { useRouter } from "next/navigation"

// Helper function to slugify full_name for URLs
const slugifyFullName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

// Profile View Modal Component
function ProfileViewModal({ userId, open, onClose }) {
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
    if (!userId || !open) {
      console.log("No user ID provided or modal closed for profile views")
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
  }, [userId, open])

  // Function to handle profile click
  const handleProfileClick = (viewer) => {
    if (!viewer || !viewer.full_name) return
    
    const slug = slugifyFullName(viewer.full_name)
    if (slug) {
      router.push(`/profile/${slug}`)
      onClose()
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
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md w-[95vw] max-w-[95vw] max-h-[85vh] md:max-h-[85vh] overflow-hidden p-0">
        <div className="flex flex-col h-full max-h-[85vh]">
          {/* Enhanced Header */}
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

          {/* Content with SCROLLING */}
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
                {/* All viewers in scrollable list */}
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
      </DialogContent>
    </Dialog>
  )
}

export function ProfileHeader({ profile, isOwner = false, connections }) {
  const { user } = useAuthStore()
  const { experiences, education, skills, openEditModal } = useProfileStore()
  const [showAvatarUploader, setShowAvatarUploader] = useState(false)
  const [showCoverUploader, setShowCoverUploader] = useState(false)
  const [showNonProfitModal, setShowNonProfitModal] = useState(false)
  const [showVolunteerModal, setShowVolunteerModal] = useState(false)
  const [showEnhanceModal, setShowEnhanceModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  const [isResourceOpen, setIsResourceOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showOpenTo, setShowOpenTo] = useState(false);
  const [showJobPrefModal, setShowJobPrefModal] = useState(false)
  const [showJobPrefEditModal, setShowJobPrefEditModal] = useState(false)
  
  // Profile Views Modal State
  const [showProfileViewsModal, setShowProfileViewsModal] = useState(false)
  const [profileViewsCount, setProfileViewsCount] = useState(0)
  
  // Editing states
  const [isEditingName, setIsEditingName] = useState(false)
  const [editedName, setEditedName] = useState("")
  const [isSavingName, setIsSavingName] = useState(false)
  const [fullName, setFullName] = useState(profile?.full_name || "")

  const [isEditingLocation, setIsEditingLocation] = useState(false)
  const [editedLocation, setEditedLocation] = useState("")
  const [isSavingLocation, setIsSavingLocation] = useState(false)
  const [location, setLocation] = useState(profile?.location || "")

  const [isEditingBio, setIsEditingBio] = useState(false)
  const [editedBio, setEditedBio] = useState("")
  const [isSavingBio, setIsSavingBio] = useState(false)
  const [bio, setBio] = useState(profile?.bio || "")
  
  const pdfRef = useRef();
  
  // Initialize from profile
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "")
      setEditedName(profile.full_name || "")
      setLocation(profile.location || "")
      setEditedLocation(profile.location || "")
      setBio(profile.bio || "")
      setEditedBio(profile.bio || "")
    }
  }, [profile])

  // Fetch profile views count
  useEffect(() => {
    const fetchProfileViewsCount = async () => {
      if (!profile?.id) return
      
      try {
        // Try with viewed_id column first
        let { count, error } = await supabase
          .from('profile_views')
          .select('*', { count: 'exact', head: true })
          .eq('viewed_id', profile.id)
        
        if (error) {
          // Fallback to profile_user_id column
          const { count: count2, error: error2 } = await supabase
            .from('profile_views')
            .select('*', { count: 'exact', head: true })
            .eq('profile_user_id', profile.id)
          
          if (!error2) {
            setProfileViewsCount(count2 || 0)
          }
        } else {
          setProfileViewsCount(count || 0)
        }
      } catch (error) {
        console.error('Error fetching profile views count:', error)
      }
    }

    fetchProfileViewsCount()
  }, [profile?.id])

  const completionPercentage = calculateProfileCompletion(
    profile,
    experiences || [],
    education || [],
    skills || [],
  )

  const handleEditProfile = () => {
    openEditModal("profile", profile)
  }
  
  const handleContinueFromNonProfit = () => {
    setShowNonProfitModal(false)
    setShowVolunteerModal(true)
  }

  // Name editing functions
  const handleEditName = () => {
    setIsEditingName(true)
    setEditedName(fullName)
  }

  const handleSaveName = async () => {
    if (!editedName.trim() || editedName === fullName) {
      setIsEditingName(false)
      return
    }

    try {
      setIsSavingName(true)
      
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: editedName.trim() })
        .eq('id', profile.id)

      if (error) throw error
      
      setFullName(editedName.trim())
      setIsEditingName(false)
      
    } catch (error) {
      console.error("Error updating name:", error)
    } finally {
      setIsSavingName(false)
    }
  }

  const handleCancelEditName = () => {
    setIsEditingName(false)
    setEditedName(fullName)
  }

  // Location editing functions
  const handleEditLocation = () => {
    setIsEditingLocation(true)
    setEditedLocation(location)
  }

  const handleSaveLocation = async () => {
    if (editedLocation === location) {
      setIsEditingLocation(false)
      return
    }

    try {
      setIsSavingLocation(true)
      
      const { error } = await supabase
        .from('profiles')
        .update({ location: editedLocation.trim() })
        .eq('id', profile.id)

      if (error) throw error
      
      setLocation(editedLocation.trim())
      setIsEditingLocation(false)
      
    } catch (error) {
      console.error("Error updating location:", error)
    } finally {
      setIsSavingLocation(false)
    }
  }

  const handleCancelEditLocation = () => {
    setIsEditingLocation(false)
    setEditedLocation(location)
  }

  // Bio editing functions
  const handleEditBio = () => {
    setIsEditingBio(true)
    setEditedBio(bio)
  }

  const handleSaveBio = async () => {
    if (editedBio === bio) {
      setIsEditingBio(false)
      return
    }

    try {
      setIsSavingBio(true)
      
      const { error } = await supabase
        .from('profiles')
        .update({ bio: editedBio.trim() })
        .eq('id', profile.id)

      if (error) throw error
      
      setBio(editedBio.trim())
      setIsEditingBio(false)
      
    } catch (error) {
      console.error("Error updating bio:", error)
    } finally {
      setIsSavingBio(false)
    }
  }

  const handleCancelEditBio = () => {
    setIsEditingBio(false)
    setEditedBio(bio)
  }

  // Handle Enter key press
  const handleKeyPress = (e, type) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      switch(type) {
        case 'name':
          handleSaveName()
          break
        case 'location':
          handleSaveLocation()
          break
        case 'bio':
          if (e.ctrlKey || e.metaKey) {
            handleSaveBio()
          }
          break
      }
    } else if (e.key === 'Escape') {
      switch(type) {
        case 'name':
          handleCancelEditName()
          break
        case 'location':
          handleCancelEditLocation()
          break
        case 'bio':
          handleCancelEditBio()
          break
      }
    }
  }

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-10">
        {/* Cover Photo Section */}
        <div className="h-60 sm:h-80 bg-gradient-to-r from-blue-600 to-blue-700 relative">
          {profile?.cover_url ? (
            <img 
              src={profile.cover_url} 
              alt="Cover" 
              className="w-full h-full object-cover rounded-t-lg" 
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-blue-600 to-blue-700 rounded-t-lg" />
          )}

          {isOwner && (
            <button
              onClick={() => setShowCoverUploader(true)}
              className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors backdrop-blur-sm"
            >
              <Camera className="h-4 w-4 text-white" />
            </button>
          )}
        </div>

        {/* Profile Info Section */}
        <div className="relative">
          {/* Avatar Container */}
          <div className="absolute left-6 -top-16 sm:-top-20">
            <div className="relative">
              <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full border-4 border-white bg-gray-100 overflow-hidden">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url || "/placeholder.svg"}
                    alt={fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-blue-600 flex items-center justify-center text-white text-2xl sm:text-3xl font-bold">
                    {generateInitials(fullName)}
                  </div>
                )}
              </div>

              {isOwner && (
                <button
                  onClick={() => setShowAvatarUploader(true)}
                  className="absolute bottom-2 right-2 p-2 bg-white rounded-full shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <Camera className="h-4 w-4 text-gray-600" />
                </button>
              )}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="pt-20 sm:pt-24 px-6 pb-6">
            {/* Name and Title Section */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between">
              <div className="flex-1 min-w-0">
                {/* Name Edit Section */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    {isEditingName ? (
                      <div className="flex items-center gap-2 max-w-full bg-white p-2 rounded-lg shadow-sm border border-gray-200">
                        <Input
                          value={editedName}
                          onChange={(e) => setEditedName(e.target.value)}
                          onKeyDown={(e) => handleKeyPress(e, 'name')}
                          className="text-2xl sm:text-3xl font-bold h-10 min-w-0 flex-1"
                          autoFocus
                        />
                        <div className="flex gap-1 shrink-0">
                          <Button
                            size="sm"
                            onClick={handleSaveName}
                            disabled={isSavingName}
                            className="h-8 w-8 p-0"
                          >
                            {isSavingName ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCancelEditName}
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 break-words">
                          {fullName || "Your Name"}
                        </h1>
                        {isOwner && (
                          <button
                            onClick={handleEditName}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors shrink-0"
                          >
                            <Edit3 className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bio and Location */}
                <div className="mt-4 space-y-3">
                  {/* Bio Edit Section */}
                  {isEditingBio ? (
                    <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-200">
                      <Textarea
                        value={editedBio}
                        onChange={(e) => setEditedBio(e.target.value)}
                        onKeyDown={(e) => handleKeyPress(e, 'bio')}
                        className="min-h-[100px] w-full text-gray-700"
                        placeholder="Tell us about yourself..."
                        autoFocus
                      />
                      <div className="flex justify-end gap-2 mt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancelEditBio}
                          disabled={isSavingBio}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleSaveBio}
                          disabled={isSavingBio}
                        >
                          {isSavingBio ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          ) : (
                            "Save"
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    bio && (
                      <div className="flex items-start justify-between group">
                        <p className="text-lg text-gray-600 line-clamp-3 break-words">
                          {bio}
                        </p>
                        {isOwner && (
                          <button
                            onClick={handleEditBio}
                            className="ml-3 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors shrink-0 opacity-0 group-hover:opacity-100"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )
                  )}

                  {/* Location Edit Section */}
                  <div className="flex items-center gap-2">
                    {isEditingLocation ? (
                      <div className="flex items-center gap-2 bg-white p-2 rounded-lg shadow-sm border border-gray-200">
                        <MapPin className="h-4 w-4 text-gray-500 shrink-0" />
                        <Input
                          value={editedLocation}
                          onChange={(e) => setEditedLocation(e.target.value)}
                          onKeyDown={(e) => handleKeyPress(e, 'location')}
                          className="text-gray-600 flex-1 min-w-0"
                          placeholder="Add your location..."
                          autoFocus
                        />
                        <div className="flex gap-1 shrink-0">
                          <Button
                            size="sm"
                            onClick={handleSaveLocation}
                            disabled={isSavingLocation}
                            className="h-8 w-8 p-0"
                          >
                            {isSavingLocation ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCancelEditLocation}
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      location && (
                        <div className="flex items-center group">
                          <MapPin className="h-4 w-4 text-gray-500 mr-2 shrink-0" />
                          <span className="text-sm text-gray-600">
                            {location}
                          </span>
                          {isOwner && (
                            <button
                              onClick={handleEditLocation}
                              className="ml-2 p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors shrink-0 opacity-0 group-hover:opacity-100"
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      )
                    )}
                    
                    {/* Add location button if no location */}
                    {!location && !isEditingLocation && isOwner && (
                      <button
                        onClick={handleEditLocation}
                        className="flex items-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 p-2 rounded-lg transition-colors"
                      >
                        <MapPin className="h-4 w-4 mr-2" />
                        <span className="text-sm">Add location</span>
                      </button>
                    )}
                    
                    {/* Add bio button if no bio */}
                    {!bio && !isEditingBio && isOwner && (
                      <button
                        onClick={handleEditBio}
                        className="flex items-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 p-2 rounded-lg transition-colors"
                      >
                        <Edit3 className="h-4 w-4 mr-2" />
                        <span className="text-sm">Add bio</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Section - UPDATED: Profile views button now opens modal */}
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <button 
                  onClick={() => isOwner && setShowProfileViewsModal(true)}
                  className={cn(
                    "flex items-center gap-1",
                    isOwner ? "hover:text-blue-600 cursor-pointer" : "cursor-default"
                  )}
                  disabled={!isOwner}
                >
                  <Eye className="h-4 w-4" />
                  <span>{formatNumber(profileViewsCount)} profile views</span>
                </button>
                <Link href="/community/invite-connect" className="flex items-center gap-1 cursor-pointer">
                  <Users className="h-4 w-4" />
                  <span>{formatNumber(connections || 0)} connections</span>
                </Link>
              </div>

              {isOwner && completionPercentage < 100 && (
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Profile strength</span>
                      <span className="font-medium text-gray-900">{completionPercentage}%</span>
                    </div>
                    <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={cn(
                          "h-2 rounded-full transition-all duration-300",
                          completionPercentage < 50
                            ? "bg-red-500"
                            : completionPercentage < 80
                            ? "bg-yellow-500"
                            : "bg-green-500"
                        )}
                        style={{ width: `${completionPercentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top Buttons Bar */}
        <div className="flex flex-wrap items-center gap-3 px-6 py-3 border-t border-gray-200 bg-white">
          <button className="bg-pink-600 hover:bg-pink-700 text-white text-sm font-medium px-3 py-1 rounded-full">
            Open to
          </button>
          <button className="bg-pink-100 hover:bg-pink-200 text-pink-800 text-sm font-medium px-3 py-1 rounded-full" onClick={() => setIsModalOpen(true)}>
            Add profile section
          </button>
          {/* <button
            className="bg-purple-100 hover:bg-purple-200 text-purple-800 text-sm font-medium px-3 py-1 rounded-full flex items-center gap-1"
            onClick={() => setShowEnhanceModal(true)}
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 2L13 8l6 1-4.5 4.5L16 20l-6-3-6 3 1.5-6.5L1 9l6-1 3-6z" />
            </svg>
            AI Enhance
          </button> */}

          <button className="border border-pink-300 hover:bg-pink-50 text-pink-800 text-sm font-medium px-3 py-1 rounded-full" onClick={() => setIsResourceOpen(true)}>
            Resources
          </button>
          <button className="border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-medium px-3 py-1 rounded-full" onClick={() => setShowContactModal(true)}>
            Contact info
          </button>
        </div>

        {/* Open to Work & Non-profits Section */}
        <div className="px-6 pb-6 flex flex-col sm:flex-row gap-4 mt-4">
          <div className="flex-1 bg-blue-50 border border-blue-100 rounded-lg p-4 flex justify-between items-start">
            <div>
              <button
                className="text-sm text-blue-600 hover:underline mt-1"
                onClick={() => setShowJobPrefModal(true)}
              >
                Show details
              </button>
              <p className="text-sm text-gray-600">Software Engineer roles</p>
              <button className="text-sm text-gray-600 hover:underline mt-1" onClick={() => setShowJobPrefModal(true)}>
                Open To Work
              </button>
            </div>
            <button
              className="text-gray-400 hover:text-gray-600"
              onClick={() => setShowJobPrefEditModal(true)}
            >
              ✏️
            </button>
          </div>

          {/* <div className="flex-1 bg-white border border-gray-200 rounded-lg p-4 flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-700">
                Tell <span className="font-medium">non-profits</span> you're interested in getting involved with your time and skills
              </p>
              <button
                className="text-sm text-blue-600 hover:underline mt-1"
                onClick={() => setShowNonProfitModal(true)}
              >
                Get started
              </button>
            </div>
            <button className="text-gray-400 hover:text-gray-600">✖</button>
          </div> */}
        </div>

        {/* Avatar Uploader Modal */}
        {showAvatarUploader && (
          <AvatarUploader
            currentAvatar={profile?.avatar_url}
            onClose={() => setShowAvatarUploader(false)}
            userId={user?.id}
          />
        )}

        {/* Cover Uploader Modal */}
        {showCoverUploader && (
          <AvatarUploader
            currentAvatar={profile?.cover_url}
            onClose={() => setShowCoverUploader(false)}
            userId={user?.id}
            type="cover"
          />
        )}

        {/* Enhancement Modal */}
        {showEnhanceModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg max-w-sm w-full p-6 relative">
              <button
                onClick={() => setShowEnhanceModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="text-lg font-bold text-gray-900 mb-4">
                Enhance your profile with Premium
              </h2>

              <ul className="space-y-3 text-sm text-gray-700">
                <li>
                  <span className="font-medium">Add a custom button across LinkedIn</span>
                  <p className="text-gray-500">
                    Drive visits to your website, portfolio and more.
                  </p>
                </li>
                <li>
                  <span className="font-medium">Use AI profile writing assistant</span>
                  <p className="text-gray-500">
                    Make your profile standout with the help of AI.
                  </p>
                </li>
                <li>
                  <span className="font-medium">Feature profile sections higher</span>
                  <p className="text-gray-500">
                    Showcase key details in your featured section.
                  </p>
                </li>
              </ul>

              <div className="mt-5">
                <button className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-medium py-2 rounded-full">
                  Try Premium for ₹0
                </button>
                <p className="text-xs text-gray-500 text-center mt-2">
                  1-month free trial with 24/7 support. We'll remind you 7 days before your trial ends.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Non-profit Modal */}
        {showNonProfitModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 relative">
              <button
                onClick={() => setShowNonProfitModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="text-xl font-bold text-gray-900 mb-5">How it works</h2>

              <ul className="space-y-3 text-gray-700 text-sm">
                <li className="flex items-start gap-3">
                  <Heart className="h-4 w-4 text-pink-600 mt-0.5" />
                  <span>Tell us about the causes you care about</span>
                </li>
                <li className="flex items-start gap-3">
                  <Wrench className="h-4 w-4 text-pink-600 mt-0.5" />
                  <span>Define your skills and volunteering preferences</span>
                </li>
                <li className="flex items-start gap-3">
                  <Search className="h-4 w-4 text-pink-600 mt-0.5" />
                  <span>Get found in search results when nonprofits search for volunteers</span>
                </li>
                <li className="flex items-start gap-3">
                  <Eye className="h-4 w-4 text-pink-600 mt-0.5" />
                  <span>Have your volunteer preferences displayed on your profile</span>
                </li>
              </ul>

              <div className="flex justify-end mt-6">
                <button
                  onClick={handleContinueFromNonProfit}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-1.5 rounded-full"
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        )}

        <VolunteerModal
          show={showNonProfitModal}
          onClose={() => setShowNonProfitModal(false)}
        />

        <AddProfileSectionModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />

        {/* Resources Modal */}
        <ResourceModal
          isOpen={isResourceOpen}
          onClose={() => setIsResourceOpen(false)}
          pdfRef={pdfRef}
          profile={profile}
        />

        {/* Contact Info Modal */}
        {showContactModal && (
          <ContactInfoModal
            show={showContactModal}
            onClose={() => setShowContactModal(false)}
            profile={profile}
            isOwner={isOwner}
          />
        )}
      </div>

      {/* Profile Views Modal */}
      <ProfileViewModal 
        userId={profile?.id}
        open={showProfileViewsModal}
        onClose={() => setShowProfileViewsModal(false)}
      />

      {/* Other components */}
      <JobPreferencesModal
        show={showJobPrefModal}
        onClose={() => setShowJobPrefModal(false)}
        profile={profile}
      />
      <JobPreferencesEditModal
        show={showJobPrefEditModal}
        onClose={() => setShowJobPrefEditModal(false)}
        profile={profile}
      />
      <SuggestedCard profile={profile} />
      <AnalyticsCard userId={profile?.id} />
    </>
  )
}
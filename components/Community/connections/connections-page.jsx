"use client"

import { useEffect, useState, Suspense } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import useAuthStore from "@/stores/authStore"
import ManageNetworkSidebar from "@/components/Community/connections/manage-network-sidebar"
import ConnectionCard from "@/components/Community/connections/connection-card"
import PendingInvitationCard from "@/components/Community/connections/pending-invitation-card"
import NotificationToast from "@/components/Community/connections/notification-toast"
import useNetwork from "@/hooks/useNetwork"
import { useCatchUpNotifications } from "@/hooks/useCatchUpNotifications"
import { getIconComponent, getIconColor } from "@/lib/utils/iconMapping"
import { useSearchParams, useRouter } from "next/navigation"
import { 
  Users, 
  Bell, 
  Send, 
  UserCheck,
  UserPlus,
  X,
  TrendingUp,
  Cake,
  Building,
  Calendar,
  Zap,
  Check,
  Sparkles,
  Gift,
  Briefcase,
  GraduationCap,
  RefreshCw,
  Filter,
  MessageCircle,
  Heart
} from 'lucide-react'
import Image from "next/image"

// Helper function to slugify full_name for URLs
const slugifyFullName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

function NetworkPageContent() {
  const { profile } = useAuthStore()
  const searchParams = useSearchParams()
  const router = useRouter()
  
  // Use the custom hook for all network data and actions
  const {
    followingList,
    followersList,
    pendingInvitations,
    sentRequests,
    peopleYouMayKnow,
    networkStats,
    loading: networkLoading,
    hasMoreSuggestions,
    loadMoreProfiles,
    notifications,
    removeNotification,
    handleAcceptInvitation,
    handleIgnoreInvitation,
    handleConnect,
    handleFollow,
    handleRemoveSuggestion,
  } = useNetwork()

  // Use the new hook for catch-up notifications
  const {
    catchUpNotifications,
    loading: catchUpLoading,
    error: catchUpError,
    stats: catchUpStats,
    fetchCatchUpNotifications,
    markNotificationAsRead,
    sendWishes,
    congratulateAnniversary
  } = useCatchUpNotifications()

  const [activeTab, setActiveTab] = useState('grow')
  const [catchFilter, setCatchFilter] = useState('all')
  const [sendingActions, setSendingActions] = useState({})
  const [showFilters, setShowFilters] = useState(false)

  // Get most recent connection
  const getRecentConnection = () => {
    if (!followingList || followingList.length === 0) return null
    return followingList[0]
  }

  // Get suggested connections for recent connection
  const getSuggestionsForRecentConnection = () => {
    const recentConnection = getRecentConnection()
    if (!recentConnection || !peopleYouMayKnow) return []
    
    return peopleYouMayKnow
      .filter(person => person && person.id !== recentConnection.id)
      .slice(0, 4)
  }

  useEffect(() => {
    const param = searchParams?.get('tab') || 'grow'
    const allowed = new Set(['grow','catchup'])
    const next = allowed.has(param) ? param : 'grow'
    setActiveTab(next)
  }, [searchParams])

  // Refetch catch-up notifications when filter changes
  useEffect(() => {
    if (activeTab === 'catchup') {
      fetchCatchUpNotifications(catchFilter)
    }
  }, [catchFilter, activeTab, fetchCatchUpNotifications])

  // Updated handleCardClick to use full_name for profile redirects
  const handleCardClick = (user) => {
    if (!user) return
    
    // Try to get full_name from different possible properties
    const fullName = user.full_name || user.name || user.username || user.id
    
    if (fullName) {
      const slug = slugifyFullName(fullName)
      router.push(`/profile/${slug}`)
    }
  }

  // Updated handleProfileImageClick to use full_name
  const handleProfileImageClick = (user) => {
    if (!user) return
    
    // Try to get full_name from different possible properties
    const fullName = user.full_name || user.name || user.username || user.id
    
    if (fullName) {
      const slug = slugifyFullName(fullName)
      router.push(`/profile/${slug}`)
    }
  }

  // UPDATED: Handle send message - redirect to chat with user's ID (same as SHEconomy post card)
  const handleSendMessage = (profileId, fullName) => {
    if (!profileId) return
    // Open chat with specific user using /chat route
    router.push(`/chat?user=${profileId}&name=${encodeURIComponent(fullName || '')}`)
  }

  const handleAction = async (notification, actionType) => {
    if (!notification.profileId) return
    
    const actionKey = `${notification.id}_${actionType}`
    setSendingActions(prev => ({ ...prev, [actionKey]: true }))
    
    try {
      if (actionType === 'wishes' && notification.type === 'birthday') {
        await sendWishes(
          notification.profileId, 
          `Happy Birthday ${notification.daysAway === 0 ? '🎉' : '🎂'}! Best wishes from your network!`
        )
        alert('Birthday wishes sent successfully!')
      } 
      else if (actionType === 'congrats' && notification.type === 'anniversary') {
        await congratulateAnniversary(
          notification.profileId, 
          `Congratulations on ${notification.years} year${notification.years > 1 ? 's' : ''}! 🎊`
        )
        alert('Congratulations sent successfully!')
      }
      else if (actionType === 'connect' && notification.profileId) {
        console.log('Connecting to:', notification.profileId)
      }
      
      await markNotificationAsRead(notification.id)
      
    } catch (error) {
      console.error('Failed to perform action:', error)
      alert('Failed to perform action. Please try again.')
    } finally {
      setSendingActions(prev => ({ ...prev, [actionKey]: false }))
    }
  }

  const filterOptions = [
    { key: 'all', label: 'All', icon: Bell },
    { key: 'birthdays', label: 'Birthdays', icon: Cake },
    { key: 'work_anniversaries', label: 'Anniversaries', icon: Building },
    { key: 'job_changes', label: 'Job Changes', icon: Briefcase },
    { key: 'connection_growth', label: 'Growing Networks', icon: TrendingUp },
    { key: 'recently_active', label: 'Recently Active', icon: Zap }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {notifications.map((notification) => (
        <NotificationToast
          key={notification.id}
          message={notification.message}
          type={notification.type}
          onClose={() => removeNotification(notification.id)}
        />
      ))}

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Sidebar */}
          <div className="hidden lg:block lg:w-1/4">
            <ManageNetworkSidebar networkStats={networkStats} loading={networkLoading.stats} />
          </div>

          {/* Main Content */}
          <main className="flex-1">
            <Tabs value={activeTab} onValueChange={(v) => {
              setActiveTab(v)
              try {
                const params = new URLSearchParams(searchParams.toString())
                params.set('tab', v)
                router.replace('?' + params.toString())
              } catch {}
            }}>
              <TabsList className="w-full bg-white border rounded-lg mb-6 p-1">
                <TabsTrigger
                  value="grow"
                  className="flex-1 py-3 text-sm font-medium text-gray-700 data-[state=active]:text-gray-800 data-[state=active]:border-b-2 data-[state=active]:border-green-600"
                >
                  <span className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Grow
                  </span>
                </TabsTrigger>
                <TabsTrigger
                  value="catchup"
                  className="flex-1 py-3 text-sm font-medium text-gray-700 data-[state=active]:text-green-700 data-[state=active]:border-b-2 data-[state=active]:border-green-600 flex items-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  <span>Catch up</span>
                  {catchUpStats.total > 0 && (
                    <span className="ml-2 w-5 h-5 bg-green-600 text-white text-xs rounded-full flex items-center justify-center">
                      {catchUpStats.total > 9 ? '9+' : catchUpStats.total}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* GROW TAB CONTENT */}
              <TabsContent value="grow" className="space-y-4 sm:space-y-5 md:space-y-6">
                {/* Invitations Section */}
                {pendingInvitations && pendingInvitations.length > 0 && (
                  <Card>
                    <CardContent className="p-4 sm:p-5 md:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                          <h3 className="text-sm sm:text-base md:text-lg font-semibold">Invitations ({pendingInvitations.length})</h3>
                          <div className="flex flex-wrap items-center gap-2 ml-0 sm:ml-4">
                            <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">Received: {pendingInvitations.length}</span>
                            <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">Sent: {sentRequests?.length || 0}</span>
                          </div>
                        </div>
                        <Button variant="ghost" className="text-blue-600 hover:text-blue-700 text-xs sm:text-sm w-fit">
                          See all
                        </Button>
                      </div>
                      
                      <div className="space-y-3 sm:space-y-4">
                        {pendingInvitations.slice(0, 2).map((inv) => (
                          <PendingInvitationCard
                            key={inv.id}
                            invitation={inv}
                            isSender={inv.connectionData?.sender_id === profile.id}
                            onAccept={handleAcceptInvitation}
                            onIgnore={handleIgnoreInvitation}
                            onClick={() => handleCardClick(inv)}
                            compact
                          />
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Sent Requests Section */}
                {sentRequests && sentRequests.length > 0 && (
                  <Card>
                    <CardContent className="p-4 sm:p-5 md:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Send className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
                          <h3 className="text-sm sm:text-base md:text-lg font-semibold">Sent ({sentRequests.length})</h3>
                          <div className="flex flex-wrap items-center gap-2 ml-0 sm:ml-4">
                            <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">Total sent: {sentRequests.length}</span>
                            <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">Received: {pendingInvitations?.length || 0}</span>
                          </div>
                        </div>
                        <Button variant="ghost" className="text-blue-600 hover:text-blue-700 text-xs sm:text-sm w-fit">
                          See all
                        </Button>
                      </div>
                      
                      <div className="space-y-3 sm:space-y-4">
                        {sentRequests.slice(0, 2).map((inv) => (
                          <div key={inv.id} className="bg-white border rounded-lg p-3 sm:p-4 hover:shadow-sm transition-shadow">
                            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div 
                                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden cursor-pointer flex-shrink-0"
                                  onClick={() => handleProfileImageClick(inv)}
                                >
                                  {(inv?.avatar || inv?.avatar_url) ? (
                                    <Image
                                      src={inv.avatar || inv.avatar_url}
                                      alt={inv.name || 'User'}
                                      width={40}
                                      height={40}
                                      className="object-cover w-full h-full"
                                      unoptimized={true}
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gray-200 rounded-full" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p 
                                    className="font-medium hover:text-blue-600 cursor-pointer text-sm sm:text-base truncate" 
                                    onClick={() => handleCardClick(inv)}
                                  >
                                    {inv.name || 'Unknown User'}
                                  </p>
                                  <p className="text-xs sm:text-sm text-gray-500 truncate">{inv.headline || ''}</p>
                                  <p className="text-[10px] sm:text-xs text-gray-400 mt-1">Request sent • Awaiting response</p>
                                </div>
                              </div>
                              <span className="text-[10px] sm:text-xs text-blue-600 font-semibold px-2 py-1 bg-blue-50 rounded w-fit xs:w-auto">
                                Pending
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Recent Connection Announcement */}
                {followingList && followingList.length > 0 && (
                  <Card>
                    <CardContent className="p-4 sm:p-5 md:p-6">
                      <div className="mb-4 sm:mb-5 md:mb-6">
                        <h3 className="text-sm sm:text-base md:text-lg font-semibold mb-3 sm:mb-4">Invitations</h3>
                        
                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 sm:p-4 mb-4 sm:mb-5 md:mb-6">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div
                              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden cursor-pointer flex-shrink-0"
                              onClick={() => handleProfileImageClick(followingList[0])}
                            >
                              {(followingList[0]?.avatar || followingList[0]?.avatar_url) ? (
                                <Image
                                  src={followingList[0].avatar || followingList[0].avatar_url}
                                  alt={followingList[0]?.name || 'Profile'}
                                  width={48}
                                  height={48}
                                  className="object-cover w-full h-full"
                                  unoptimized={true}
                                />
                              ) : (
                                <div className="w-full h-full bg-gray-200" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-800 text-sm sm:text-base">
                                <span 
                                  className="hover:text-blue-600 cursor-pointer"
                                  onClick={() => handleCardClick(followingList[0])}
                                >
                                  {followingList[0]?.name || 'User'}
                                </span> is now a connection
                              </p>
                              <p className="text-xs sm:text-sm text-gray-600 mt-1">
                                You connected recently
                              </p>
                            </div>
                            <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 flex-shrink-0" />
                          </div>
                        </div>

                        <div className="mb-3 sm:mb-4">
                          <h4 className="font-medium text-gray-700 text-sm sm:text-base">
                            Connections you may know
                          </h4>
                        </div>
                      </div>

                      {networkLoading.suggestions ? (
                        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
                          {[...Array(4)].map((_, i) => (
                            <ConnectionCard key={`suggest-skel-${i}`} user={null} loading />
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
                          {getSuggestionsForRecentConnection().map((person) => {
                            if (!person) return null

                            return (
                              <ConnectionCard
                                key={person.id}
                                user={person}
                                onConnect={handleConnect}
                                onFollow={handleFollow}
                                onRemove={handleRemoveSuggestion}
                                showCloseButton={true}
                                onClick={() => handleCardClick(person)}
                                mutualName={followingList[0]?.name?.split(' ')[0]}
                              />
                            )
                          })}
                        </div>
                      )}

                      {getSuggestionsForRecentConnection().length > 0 && (
                        <div className="flex justify-center mt-4 sm:mt-5 md:mt-6">
                          <Button 
                            variant="outline" 
                            className="text-blue-600 border-blue-200 hover:bg-blue-50 text-xs sm:text-sm px-4 sm:px-6 py-1.5 sm:py-2 h-auto"
                            onClick={() => {
                              const element = document.getElementById('people-section')
                              if (element) {
                                element.scrollIntoView({ behavior: 'smooth' })
                              }
                            }}
                          >
                            See more suggestions
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* People You May Know Section */}
                <Card id="people-section">
                  <CardContent className="p-4 sm:p-5 md:p-6">
                    <div className="flex flex-col xs:flex-row xs:items-center justify-between mb-4 sm:mb-5 md:mb-6 gap-2">
                      <div className="flex items-center gap-2">
                        <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
                        <h3 className="text-sm sm:text-base md:text-lg font-semibold">People you may know</h3>
                      </div>
                      <span className="text-xs sm:text-sm text-gray-500">
                        {peopleYouMayKnow?.length || 0} suggestions
                      </span>
                    </div>
                    
                    {networkLoading.suggestions ? (
                      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
                        {[...Array(8)].map((_, i) => (
                          <ConnectionCard key={`skeleton-${i}`} user={null} loading />
                        ))}
                      </div>
                    ) : peopleYouMayKnow && peopleYouMayKnow.length > 0 ? (
                      <>
                        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
                          {peopleYouMayKnow.map((person) => {
                            if (!person) return null
                            
                            return (
                              <ConnectionCard
                                key={person.id}
                                user={person}
                                onConnect={handleConnect}
                                onFollow={handleFollow}
                                onRemove={handleRemoveSuggestion}
                                showCloseButton={true}
                                onClick={() => handleCardClick(person)}
                              />
                            )
                          })}
                        </div>
                        
                        {hasMoreSuggestions && (
                          <div className="flex justify-center mt-5 sm:mt-6 md:mt-7 lg:mt-8">
                            <Button 
                              variant="outline" 
                              onClick={loadMoreProfiles}
                              disabled={networkLoading.loadingMore}
                              className="px-6 sm:px-8 py-1.5 sm:py-2 h-auto text-xs sm:text-sm"
                            >
                              {networkLoading.loadingMore ? (
                                <span className="flex items-center gap-2">
                                  <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-blue-600"></div>
                                  Loading...
                                </span>
                              ) : "Show more people"}
                            </Button>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center py-8 sm:py-10 md:py-12 px-4">
                        <Users className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 text-gray-300 mx-auto mb-3 sm:mb-4" />
                        <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-700 mb-1 sm:mb-2">No suggestions available</h3>
                        <p className="text-xs sm:text-sm text-gray-500">Your network suggestions will appear here</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* CATCH UP TAB CONTENT */}
              <TabsContent value="catchup">
                <Card>
                  <CardContent className="p-3 sm:p-4 md:p-5 lg:p-6">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 md:mb-5 lg:mb-6 gap-3 md:gap-4">
                      <div className="flex items-center gap-2 md:gap-3">
                        <div className={`p-1.5 md:p-2 rounded-lg ${getIconColor('default')}`}>
                          <Bell className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base md:text-lg font-semibold">Stay Connected</h3>
                          <p className="text-xs sm:text-xs md:text-sm text-gray-500">Updates from your network</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => fetchCatchUpNotifications(catchFilter)}
                          disabled={catchUpLoading}
                          className="flex items-center gap-1 sm:gap-2 text-xs px-2 sm:px-2.5 md:px-3 py-1 sm:py-1.5 h-auto"
                        >
                          <RefreshCw className={`w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 ${catchUpLoading ? 'animate-spin' : ''}`} />
                          <span className="hidden xs:inline text-xs">Refresh</span>
                        </Button>
                        
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setShowFilters(!showFilters)}
                          className="lg:hidden px-1.5 sm:px-2 py-1 sm:py-1.5 h-auto"
                        >
                          <Filter className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Stats Summary */}
                    <div className="mb-4 md:mb-5 lg:mb-6 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                      <div className="bg-pink-50 p-2 sm:p-2.5 md:p-3 rounded-lg">
                        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
                          <Cake className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 text-pink-600" />
                          <span className="text-xs sm:text-xs md:text-sm text-gray-600 truncate">Birthdays</span>
                        </div>
                        <p className="text-base sm:text-lg md:text-xl font-bold text-pink-700 mt-0.5 md:mt-1">{catchUpStats.birthdays}</p>
                      </div>
                      
                      <div className="bg-blue-50 p-2 sm:p-2.5 md:p-3 rounded-lg">
                        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
                          <Building className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 text-blue-600" />
                          <span className="text-xs sm:text-xs md:text-sm text-gray-600 truncate">Anniversaries</span>
                        </div>
                        <p className="text-base sm:text-lg md:text-xl font-bold text-blue-700 mt-0.5 md:mt-1">{catchUpStats.anniversaries}</p>
                      </div>
                      
                      <div className="bg-green-50 p-2 sm:p-2.5 md:p-3 rounded-lg">
                        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
                          <Briefcase className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 text-green-600" />
                          <span className="text-xs sm:text-xs md:text-sm text-gray-600 truncate">Updates</span>
                        </div>
                        <p className="text-base sm:text-lg md:text-xl font-bold text-green-700 mt-0.5 md:mt-1">{catchUpStats.updates}</p>
                      </div>
                      
                      <div className="bg-purple-50 p-2 sm:p-2.5 md:p-3 rounded-lg">
                        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
                          <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 text-purple-600" />
                          <span className="text-xs sm:text-xs md:text-sm text-gray-600 truncate">Total</span>
                        </div>
                        <p className="text-base sm:text-lg md:text-xl font-bold text-purple-700 mt-0.5 md:mt-1">{catchUpStats.total}</p>
                      </div>
                    </div>

                    {/* Filters */}
                    <div className={`mb-3 md:mb-4 ${showFilters ? 'block' : 'hidden lg:block'}`}>
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {filterOptions.map((filter) => {
                          const Icon = filter.icon
                          return (
                            <button
                              key={filter.key}
                              onClick={() => {
                                setCatchFilter(filter.key)
                                setShowFilters(false)
                              }}
                              disabled={catchUpLoading}
                              className={`flex items-center gap-1 sm:gap-1.5 md:gap-2 text-xs sm:text-xs md:text-sm px-2 sm:px-2.5 md:px-3 py-1.5 sm:py-1.5 md:py-2 rounded-lg border transition-colors ${
                                catchFilter === filter.key 
                                  ? 'bg-green-700 text-white border-green-700' 
                                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                              } ${catchUpLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4" />
                              <span className="text-xs">{filter.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Error Message */}
                    {catchUpError && (
                      <div className="mb-3 md:mb-4 p-3 sm:p-3 md:p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-start gap-2 sm:gap-2 md:gap-3">
                          <div className="p-1 bg-red-100 rounded flex-shrink-0">
                            <Bell className="w-4 h-4 sm:w-4 sm:h-4 md:w-5 md:h-5 text-red-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-red-800 text-xs sm:text-sm md:text-base">Unable to load notifications</p>
                            <p className="text-red-600 text-xs sm:text-xs md:text-sm mt-1 break-words">{catchUpError}</p>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="mt-2 border-red-200 text-red-700 hover:bg-red-50 text-xs px-2 py-1 h-auto"
                              onClick={() => fetchCatchUpNotifications(catchFilter)}
                            >
                              Try Again
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Loading State */}
                    {catchUpLoading && catchUpNotifications.length === 0 ? (
                      <div className="space-y-2 sm:space-y-3 md:space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="animate-pulse">
                            <div className="flex items-start gap-2 sm:gap-3 md:gap-4 p-3 sm:p-3 md:p-4">
                              <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full bg-gray-200 flex-shrink-0"></div>
                              <div className="flex-1 space-y-1.5 sm:space-y-2 md:space-y-3">
                                <div className="h-3 sm:h-3 md:h-4 bg-gray-200 rounded w-1/3"></div>
                                <div className="h-2 sm:h-2 md:h-3 bg-gray-200 rounded w-1/2"></div>
                                <div className="h-6 sm:h-6 md:h-8 bg-gray-200 rounded w-20 sm:w-24 md:w-32 mt-1 md:mt-2"></div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : catchUpNotifications.length === 0 ? (
                      <div className="text-center py-6 sm:py-8 md:py-10 lg:py-12 px-3 sm:px-4">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 mx-auto mb-3 md:mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                          <Bell className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-gray-400" />
                        </div>
                        <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-700 mb-1 md:mb-2">No updates found</h3>
                        <p className="text-xs sm:text-xs md:text-sm lg:text-base text-gray-500 mb-4 md:mb-6 px-2">No network updates available for the selected filter</p>
                        <Button 
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setCatchFilter('all')
                            fetchCatchUpNotifications('all')
                          }}
                          className="text-xs sm:text-xs md:text-sm px-3 py-1.5 h-auto"
                        >
                          View all notifications
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2 sm:space-y-3 md:space-y-4">
                        {catchUpNotifications.map((notification) => {
                          const Icon = getIconComponent(notification.icon)
                          const isSendingWishes = sendingActions[`${notification.id}_wishes`]
                          const isSendingCongrats = sendingActions[`${notification.id}_congrats`]
                          const isSendingConnect = sendingActions[`${notification.id}_connect`]
                          
                          const fullName = notification.personName || notification.name || notification.username
                          const profileSlug = fullName ? slugifyFullName(fullName) : notification.profileId
                          
                          return (
                            <div 
                              key={notification.id} 
                              className="bg-white border border-gray-200 rounded-lg sm:rounded-xl p-3 sm:p-3 md:p-4 hover:shadow-sm transition-shadow"
                            >
                              <div className="flex gap-2 sm:gap-3 md:gap-4">
                                {/* Avatar/Icon */}
                                <div className="flex-shrink-0">
                                  <div 
                                    className={`w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full overflow-hidden cursor-pointer ${
                                      !notification.avatarUrl ? 'bg-gray-100 flex items-center justify-center' : ''
                                    }`}
                                    onClick={() => profileSlug && router.push(`/profile/${profileSlug}`)}
                                  >
                                    {notification.avatarUrl ? (
                                      <img
                                        src={notification.avatarUrl}
                                        alt={notification.personName}
                                        className="object-cover w-full h-full"
                                      />
                                    ) : (
                                      <Icon className={`w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 ${getIconColor(notification.type).split(' ')[0]}`} />
                                    )}
                                  </div>
                                </div>
                                
                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-start gap-1 sm:gap-2">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 md:gap-2 mb-0.5 sm:mb-1">
                                        <h4 
                                          className="font-semibold text-gray-800 truncate hover:text-blue-600 cursor-pointer text-xs sm:text-sm md:text-base"
                                          onClick={() => profileSlug && router.push(`/profile/${profileSlug}`)}
                                        >
                                          {notification.personName}
                                        </h4>
                                        {notification.connectionCount > 0 && (
                                          <span className="text-[10px] sm:text-xs bg-blue-100 text-blue-800 px-1.5 sm:px-2 py-0.5 rounded-full">
                                            {notification.connectionCount}
                                          </span>
                                        )}
                                      </div>
                                      
                                      <p className="text-gray-600 mb-1 sm:mb-1.5 md:mb-2 text-xs sm:text-xs md:text-sm break-words">
                                        {notification.message}
                                      </p>
                                      
                                      {notification.personRole && (
                                        <p className="text-[10px] sm:text-xs md:text-xs text-gray-500 mb-1.5 sm:mb-2 md:mb-3">
                                          {notification.personRole}
                                        </p>
                                      )}
                                      
                                      <div className="flex flex-wrap items-center gap-1 sm:gap-2 md:gap-3">
                                        <div className="flex items-center gap-1 sm:gap-1.5">
                                          <div className={`p-1 sm:p-1 rounded md:p-1.5 ${getIconColor(notification.type)}`}>
                                            <Icon className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5" />
                                          </div>
                                          <span className="text-[10px] sm:text-xs md:text-xs text-gray-500">{notification.title}</span>
                                        </div>
                                        <span className="text-[8px] sm:text-[10px] md:text-xs text-gray-400 hidden xs:inline">•</span>
                                        <span className="text-[10px] sm:text-xs md:text-xs text-gray-500">{notification.date}</span>
                                      </div>
                                    </div>
                                    
                                    <button 
                                      onClick={() => markNotificationAsRead(notification.id)}
                                      className="text-gray-400 hover:text-gray-600 p-0.5 sm:p-1 flex-shrink-0"
                                      title="Dismiss"
                                    >
                                      <X className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5" />
                                    </button>
                                  </div>
                                  
                                  {/* Action Buttons */}
                                  <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-2 sm:mt-3 md:mt-4">
                                    {notification.type === 'birthday' && (
                                      <Button 
                                        size="sm" 
                                        className="rounded-full px-2 sm:px-3 md:px-4 py-1 sm:py-1 md:py-1.5 h-auto text-[10px] sm:text-xs md:text-sm bg-pink-50 text-pink-700 hover:bg-pink-100 border-pink-200"
                                        onClick={() => handleAction(notification, 'wishes')}
                                        disabled={isSendingWishes}
                                      >
                                        {isSendingWishes ? (
                                          <>
                                            <div className="animate-spin rounded-full h-2 w-2 sm:h-2.5 sm:w-2.5 border-b-2 border-pink-600 mr-1"></div>
                                            <span className="hidden xs:inline">Sending</span>
                                          </>
                                        ) : (
                                          <>
                                            <Gift className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 mr-1" />
                                            <span className="hidden xs:inline">Wishes</span>
                                          </>
                                        )}
                                      </Button>
                                    )}
                                    
                                    {notification.type === 'anniversary' && (
                                      <Button 
                                        size="sm" 
                                        className="rounded-full px-2 sm:px-3 md:px-4 py-1 sm:py-1 md:py-1.5 h-auto text-[10px] sm:text-xs md:text-sm bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200"
                                        onClick={() => handleAction(notification, 'congrats')}
                                        disabled={isSendingCongrats}
                                      >
                                        {isSendingCongrats ? (
                                          <>
                                            <div className="animate-spin rounded-full h-2 w-2 sm:h-2.5 sm:w-2.5 border-b-2 border-blue-600 mr-1"></div>
                                            <span className="hidden xs:inline">Sending</span>
                                          </>
                                        ) : (
                                          <>
                                            <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 mr-1" />
                                            <span className="hidden xs:inline">Congrats</span>
                                          </>
                                        )}
                                      </Button>
                                    )}
                                    
                                    {/* Message button using handleSendMessage */}
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      className="rounded-full px-2 sm:px-3 md:px-4 py-1 sm:py-1 md:py-1.5 h-auto text-[10px] sm:text-xs md:text-sm"
                                      onClick={() => {
                                        if (notification.profileId) {
                                          handleSendMessage(notification.profileId, notification.personName)
                                        }
                                      }}
                                    >
                                      <MessageCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 mr-1" />
                                      <span className="hidden xs:inline">Msg</span>
                                    </Button>
                                    
                                    {notification.type === 'connection_growth' && (
                                      <Button 
                                        size="sm" 
                                        variant="outline"
                                        className="rounded-full px-2 sm:px-3 md:px-4 py-1 sm:py-1 md:py-1.5 h-auto text-[10px] sm:text-xs md:text-sm border-green-200 text-green-700 hover:bg-green-50"
                                        onClick={() => handleAction(notification, 'connect')}
                                        disabled={isSendingConnect}
                                      >
                                        {isSendingConnect ? (
                                          <>
                                            <div className="animate-spin rounded-full h-2 w-2 sm:h-2.5 sm:w-2.5 border-b-2 border-green-600 mr-1"></div>
                                            <span className="hidden xs:inline">Conn</span>
                                          </>
                                        ) : (
                                          <>
                                            <UserPlus className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 mr-1" />
                                            <span className="hidden xs:inline">Connect</span>
                                          </>
                                        )}
                                      </Button>
                                    )}
                                    
                                    <Button 
                                      size="sm" 
                                      variant="ghost"
                                      className="rounded-full px-2 sm:px-3 md:px-4 py-1 sm:py-1 md:py-1.5 h-auto text-[10px] sm:text-xs md:text-sm"
                                      onClick={() => profileSlug && router.push(`/profile/${profileSlug}`)}
                                    >
                                      Profile
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {/* Load More */}
                    {catchUpNotifications.length > 0 && !catchUpLoading && (
                      <div className="flex justify-center mt-4 sm:mt-5 md:mt-6 lg:mt-8">
                        <Button 
                          variant="ghost" 
                          className="text-green-700 hover:text-green-800 text-xs sm:text-xs md:text-sm px-3 py-1.5 h-auto"
                          onClick={() => fetchCatchUpNotifications(catchFilter)}
                        >
                          Load more
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>
    </div>
  )
}

export default function NetworkPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    }>
      <NetworkPageContent />
    </Suspense>
  )
}
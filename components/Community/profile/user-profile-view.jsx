"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, MessageCircle, UserPlus, MoreHorizontal, MapPin, Building2, Calendar, ThumbsUp, Comment , Share, Ellipsis } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { supabase } from "@/lib/supabase"
import useAuthStore from "@/stores/authStore"
import SuggestionsSidebar from  "@/components/Community/layout/suggestions-sidebar"
import ActivitySlider from "@/components/Community/profile/ActivitySlider"
import ProfileMoreDropdown from "@/components/Community/profile/ProfileMoreDropdown"
import  useProfileStore  from "@/stores/profilesStore"
import { connectionService } from "@/lib/services/community/connection-service"
import useChatStore from "@/stores/chat-store"

import { toast } from "sonner"

export default function UserProfileView({ userId }) {
  const router = useRouter()
  const { profile: currentUser } = useAuthStore()
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [connectionStatus, setConnectionStatus] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)

  const [showAvatarModal, setShowAvatarModal] = useState(false)
  const [showCoverModal, setShowCoverModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  
  const { 
    profile: viewedProfile, 
    experiences, 
    education, 
    skills, 
    loadCompleteProfile, 
    isLoading,
    followUser
  } = useProfileStore()

  const handleConnect = async () => {
    if (!currentUser?.id || !userProfile?.id) {
      toast.error('Please log in to connect with users')
      return
    }

    if (connectionStatus === 'accepted') {
      router.push('/community/connections')
      return
    }

    setIsConnecting(true)
    try {
      const result = await connectionService.sendConnectionRequest(userProfile.id)
      
      if (result.success) {
        toast.success(`Connection request sent to ${userProfile.full_name}`)
        setConnectionStatus('pending')
        setTimeout(() => checkConnectionStatus(), 1000)
      } else {
        toast.error(result.error || 'Failed to send connection request')
      }
    } catch (error) {
      console.error('Error connecting:', error)
      toast.error('Failed to send connection request. Please try again.')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleMessage = async () => {
    if (!currentUser?.id || !userProfile?.id) {
      toast.error('Please log in to send messages')
      return
    }

    try {
      router.push(`/chat?user=${userProfile.id}&name=${encodeURIComponent(userProfile.full_name)}`)
      toast.success(`Opening chat with ${userProfile.full_name}`)
    } catch (error) {
      console.error('Failed to start chat:', error)
      toast.error('Failed to start conversation. Please try again.')
    }
  }

  const [cards, setCards] = useState([])
  
  useEffect(() => {
    if (userId) {
      loadCompleteProfile(userId)
      checkConnectionStatus()
    }
  }, [userId])
  
  useEffect(() => {
    if (userId) {
      fetchUserProfile()
      checkConnectionStatus()
    }
  }, [userId])

  const fetchUserProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single()

      if (error) {
        const errorMsg = error?.message || error || 'Unknown error';
        if (!errorMsg.includes('stream') && !errorMsg.includes('fetch')) {
          setUserProfile(null)
          return
        }
      }

      setUserProfile(data)
    } catch (error) {
      console.error("Error fetching profile:", error)
      setUserProfile(null)
    } finally {
      setLoading(false)
    }
  }

  const checkConnectionStatus = async () => {
    if (!currentUser?.id || !userId) return

    try {
      const result = await connectionService.getConnectionStatus(currentUser.id, userId)
      if (result.success && result.data) {
        setConnectionStatus(result.data.status)
      } else {
        setConnectionStatus(null)
      }
    } catch (error) {
      console.error('Error checking connection status:', error)
      setConnectionStatus(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 mt-16 p-4 sm:p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-gray-100 mt-16 p-4 sm:p-6 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-900 mb-2">User not found</h2>
          <p className="text-gray-600 mb-4">The profile you're looking for doesn't exist.</p>
          <Button onClick={() => router.back()} className="bg-pink-600 hover:bg-pink-700">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">


        <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
          {/* Main Content */}
          <div className="w-full lg:w-2/3">
            {/* Profile Header Card */}
            <Card className="mb-4 sm:mb-6 overflow-hidden">
              <CardContent className="p-0">
                {/* Cover Photo */}
                <div className="h-32 sm:h-40 md:h-48 bg-gradient-to-r from-pink-600 to-blue-800 relative rounded-t-lg">
                  {userProfile?.cover_url ? (
                    <img
                      src={userProfile.cover_url}
                      alt="Cover"
                      className="w-full h-full object-cover cursor-pointer"
                      onClick={() => setShowCoverModal(true)}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-r from-blue-600 to-blue-700" />
                  )}
                  
                  {/* Avatar positioned differently on mobile */}
                  <div className="absolute -bottom-12 sm:-bottom-16 left-4 sm:left-6">
                    <Avatar className="h-20 w-20 sm:h-28 sm:w-28 md:h-32 md:w-32 border-4 border-white cursor-pointer" onClick={() => setShowAvatarModal(true)}>
                      <AvatarImage src={userProfile.avatar_url} />
                      <AvatarFallback className="text-lg sm:text-xl md:text-2xl">
                        {userProfile.full_name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </div>

                {/* Profile Info */}
                <div className="pt-14 sm:pt-20 pb-4 sm:pb-6 px-4 sm:px-6">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-4">
                    <div className="flex-1">
                      <h1 className="text-xl sm:text-2xl font-bold text-gray-900 break-words">
                        {userProfile.full_name}
                      </h1>
                      <p className="text-base sm:text-lg text-gray-600 mb-2 break-words">
                        {userProfile.headline || "Professional"}
                      </p>
                      <div className="flex items-center text-sm text-gray-500 mb-2">
                        <MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
                        <span className="break-words">{userProfile.location || "Location not specified"}</span>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-4 text-sm text-blue-600 flex-wrap">
                        <p className="whitespace-nowrap">connections</p>
                        <span className="w-1 h-1 bg-blue-600 rounded-full hidden sm:inline"></span>
                        <button 
                          onClick={() => setShowContactModal(true)} 
                          className="hover:underline whitespace-nowrap"
                        >
                          Contact info
                        </button>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      {currentUser && currentUser.id !== userProfile?.id ? (
                        <>
                          <Button
                            size="sm"
                            className="bg-pink-600 hover:bg-pink-700 text-white w-full sm:w-auto justify-center"
                            onClick={handleMessage}
                          >
                            <MessageCircle className="h-4 w-4 mr-2" />
                            Message
                          </Button>
                          {connectionStatus === "accepted" ? (
                            <Button 
                              size="sm" 
                              className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto justify-center"
                              onClick={handleConnect}
                            >
                              <UserPlus className="h-4 w-4 mr-2" />
                              Connected
                            </Button>
                          ) : connectionStatus === "pending" ? (
                            <Button variant="outline" size="sm" disabled className="w-full sm:w-auto justify-center">
                              <UserPlus className="h-4 w-4 mr-2" />
                              Pending
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto justify-center"
                              onClick={handleConnect}
                              disabled={isConnecting}
                            >
                              <UserPlus className="h-4 w-4 mr-2" />
                              {isConnecting ? 'Connecting...' : 'Connect'}
                            </Button>
                          )}
                        </>
                      ) : !currentUser ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toast.error('Please log in to interact with users')}
                          className="w-full sm:w-auto justify-center"
                        >
                          Login to Connect
                        </Button>
                      ) : null}
                      
                      <div className="flex gap-2">

                        {/* Always show ProfileMoreDropdown except for own profile in some cases */}
                        {currentUser?.id !== userProfile?.id && (
                          <ProfileMoreDropdown
                            userProfile={userProfile}
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bio */}
                  {userProfile.bio && (
                    <div className="mb-4">
                      <p className="text-gray-700 break-words">{userProfile.bio}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Tabs */}
            <Tabs defaultValue="activity" className="mb-4 sm:mb-6">
              <TabsList className="grid w-full grid-cols-3 bg-pink-100 rounded-md p-1 h-auto">
                <TabsTrigger
                  value="activity"
                  className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-pink-700 py-2 text-xs sm:text-sm"
                >
                  Activity
                </TabsTrigger>
                <TabsTrigger
                  value="about"
                  className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-pink-700 py-2 text-xs sm:text-sm"
                >
                  About
                </TabsTrigger>
                <TabsTrigger
                  value="experience"
                  className="data-[state=active]:bg-pink-600 data-[state=active]:text-white text-pink-700 py-2 text-xs sm:text-sm"
                >
                  Experience
                </TabsTrigger>
              </TabsList>

              <TabsContent value="activity">
                <ActivitySlider targetUserId={userId} />
              </TabsContent>

              <TabsContent value="about">
                <Card>
                  <CardContent className="p-4 sm:p-6">
                    <h2 className="text-lg sm:text-xl font-semibold mb-4">About</h2>
                    <p className="text-gray-700 leading-relaxed break-words">
                      {userProfile.bio || "No bio available"}
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="experience">
                <Card>
                  <CardContent className="p-0">
                    {experiences.length > 0 ? (
                      experiences.map((exp) => (
                        <div key={exp.id} className="p-4 sm:p-6 border-b last:border-b-0">
                          <div className="flex items-start space-x-3 sm:space-x-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                              <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-gray-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-base sm:text-lg break-words">{exp.job_title}</h3>
                              <p className="text-gray-600 break-words">{exp.company_name}</p>
                              <p className="text-sm text-gray-500 mt-1">
                                {new Date(exp.start_date).getFullYear()} - {exp.is_current ? 'Present' : new Date(exp.end_date).getFullYear()}
                              </p>
                              {exp.description && (
                                <p className="mt-2 text-gray-700 break-words">{exp.description}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-gray-500">
                        No experience added
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Sidebar */}
          <div className="w-full lg:w-1/3 space-y-4 sm:space-y-6">
            {/* Suggestions Sidebar */}
            <Card className="hidden sm:block">
              <CardContent className="space-y-4 p-4 sm:p-6">
                <SuggestionsSidebar />
              </CardContent>
            </Card>

            {/* Mobile Suggestions - Simplified */}
            <Card className="sm:hidden">
              <CardHeader>
                <CardTitle className="text-lg">Suggestions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-4">
                  <p className="text-gray-600 mb-4">View suggestions to connect with others</p>
                  <Button 
                    size="sm" 
                    onClick={() => router.push('/community/suggestions')}
                    className="bg-pink-600 hover:bg-pink-700"
                  >
                    View All Suggestions
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Skills Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {skills.length > 0 ? (
                    skills.map((skill) => (
                      <Badge 
                        key={skill.id} 
                        variant="secondary" 
                        className="px-2 py-1 text-xs sm:px-3 sm:py-1 sm:text-sm break-words"
                      >
                        {skill.skill_name}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No skills added</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Cover Photo Modal */}
      {showCoverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90 p-4">
          <button
            className="absolute top-4 right-4 text-white text-3xl font-bold hover:text-gray-400 z-10 bg-black bg-opacity-50 rounded-full w-10 h-10 flex items-center justify-center"
            onClick={() => setShowCoverModal(false)}
          >
            &times;
          </button>
          <div className="max-w-4xl w-full mx-auto rounded-lg overflow-hidden shadow-lg border border-white">
            <img
              src={userProfile.cover_url}
              alt="Cover Full View"
              className="w-full h-auto object-cover max-h-[80vh]"
            />
          </div>
        </div>
      )}

      {/* Avatar Modal */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 p-4">
          <div className="relative w-full max-w-md bg-black rounded-xl shadow-2xl flex flex-col items-center justify-center p-6">
            <button
              className="absolute top-3 right-3 text-white text-2xl font-bold hover:text-gray-400 z-10 bg-black bg-opacity-50 rounded-full w-8 h-8 flex items-center justify-center"
              onClick={() => setShowAvatarModal(false)}
            >
              &times;
            </button>
            <div className="w-40 h-40 sm:w-48 sm:h-48 md:w-56 md:h-56 rounded-full overflow-hidden border-4 border-white mb-4">
              <img
                src={userProfile.avatar_url}
                alt="Profile Full View"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* Contact Info Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 p-4">
          <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 max-w-lg w-full relative max-h-[90vh] overflow-y-auto">
            <button
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 text-2xl"
              onClick={() => setShowContactModal(false)}
            >
              &times;
            </button>
            <h2 className="text-lg sm:text-xl font-semibold mb-4">Contact Info</h2>
            <div className="flex items-center mb-3">
              <div className="w-6 h-6 mr-2 bg-pink-600 rounded flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-bold">S</span>
              </div>
              <div className="min-w-0">
                <p className="font-medium truncate">{userProfile.full_name}'s Profile</p>
                <a
                  href={`/profile/${userProfile.username || userProfile.id}`}
                  target="_blank"
                  className="text-blue-600 text-sm hover:underline break-words"
                >
                  /profile/{userProfile.username || userProfile.id}
                </a>
              </div>
            </div>
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded text-sm mt-4">
              <p><strong>Get up to 4.6x replies</strong> when you message with InMail.</p>
              <p>Try premium features and reach out directly.</p>
              <button className="mt-3 bg-yellow-400 hover:bg-yellow-500 text-white px-4 py-1 rounded text-sm">
                Try Premium for ₹0
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
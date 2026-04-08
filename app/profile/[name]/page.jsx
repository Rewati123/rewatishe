"use client"

import { useEffect, useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import useAuthStore from "@/stores/authStore"
import useProfileStore from "@/stores/profilesStore"
import { ProfileHeader } from "@/components/Community/profile/profile-header"
import { ProfileAbout } from "@/components/Community/profile/profile-about"
import { ProfileExperience } from "@/components/Community/profile/profile-experience"
import { ProfileEducation } from "@/components/Community/profile/profile-education"
import { ProfileSkills } from "@/components/Community/profile/profile-skills"
import { EditProfileModal } from "@/components/Community/profile/edit-profile-modal"
import ErrorMessage from "@/components/ui/error-message"
import { Loader2, Copy, Check } from "lucide-react" // Import Copy and Check icons
import { connectionService } from "@/lib/services/community/connection-service"
import UserProfileView from "@/components/Community/profile/user-profile-view"
import SuggestionsSidebar from "@/components/Community/layout/suggestions-sidebar"
import AddProfileSectionModal from "@/components/Community/profile/AddProfileSectionModal"
import ProfileUrl from "@/components/Community/profile/ProfileUrl"
import ResourceModal from "@/components/Community/profile/ResourceModal"
import ProfileLanguageModal from "@/components/Community/profile/ProfileLanguageModal"
import UserActivityFeed from "@/components/Community/profile/UserActivityFeed"
import PublicProfileUrlModal from "@/components/Community/profile/PublicProfileUrlModal"
import LinkedInPostComposerTrigger from "@/components/Community/post-composer/sheconomy-post-composer-trigger"

// Import shared utilities
import { 
  getUserIdFromSlug,
  getCorrectSlugForUser,
  generateProfileSlug,
  slugToFullName,
  getSerialNumberFromSlug,
  getBaseSlug,
  isUuid
} from "@/lib/utils/profileSlug"

export default function ProfilePage() {
  const router = useRouter()
  const { name } = useParams()
  
  const [resolvedUserId, setResolvedUserId] = useState(null)
  const [isResourceOpen, setIsResourceOpen] = useState(false)
  const [multipleUsers, setMultipleUsers] = useState([])
  const [showUserSelection, setShowUserSelection] = useState(false)
  const pdfRef = useRef()
  const [showStickyHeader, setShowStickyHeader] = useState(false)
  const [showOpenTo, setShowOpenTo] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [openLangModal, setOpenLangModal] = useState(false)
  const [openUrlModal, setOpenUrlModal] = useState(false)
  const [currentSlug, setCurrentSlug] = useState('')
  const [isResolving, setIsResolving] = useState(false)
  
  const { user } = useAuthStore()
  const {
    profile,
    experiences,
    education,
    skills,
    isLoading,
    error,
    showEditModal,
    loadCompleteProfile,
    recordProfileView,
    setError,
  } = useProfileStore()
  
  const [connectionCount, setConnectionCount] = useState(0)
  const [isOwner, setIsOwner] = useState(false)

  // Fetch connections count
  useEffect(() => {
    const fetchConnections = async () => {
      try {
        if (!resolvedUserId) return
        const result = await connectionService.getAcceptedConnectionsCount(resolvedUserId)
        if (result.success) {
          setConnectionCount(result.data)
        }
      } catch (error) {
        console.error("Failed to fetch connections", error)
      }
    }

    fetchConnections()
  }, [resolvedUserId])

  // Resolve full_name from URL and fetch profile - FIXED VERSION
  useEffect(() => {
    let isMounted = true
    let abortController = new AbortController()
    
    async function resolveAndFetch() {
      // Prevent multiple simultaneous resolutions
      if (isResolving) {
        console.log('⚠️ Already resolving, skipping...')
        return
      }
      
      try {
        setIsResolving(true)
        
        // If no name parameter, redirect to community
        if (!name) {
          if (isMounted) {
            router.push('/community')
          }
          return
        }

        const urlSlug = Array.isArray(name) ? name[0] : name
        
        // Don't re-resolve if same slug
        if (currentSlug === urlSlug && resolvedUserId) {
          console.log('✅ Same slug, using cached user ID')
          return
        }
        
        if (isMounted) {
          setCurrentSlug(urlSlug)
        }
        
        console.log(`🔍 ProfilePage: Resolving slug: ${urlSlug}`)
        
        // Use shared utility to get user ID from slug
        const userId = await getUserIdFromSlug(urlSlug)
        
        console.log(`🔍 ProfilePage: Found user ID: ${userId}`)
        
        if (!isMounted) return
        
        if (!userId) {
          console.log(`❌ User not found for: ${urlSlug}`)
          setResolvedUserId(null)
          return
        }

        setResolvedUserId(userId)
        
        // Load profile data
        await loadCompleteProfile(userId)
        
        // Record profile view if not owner
        if (user?.id && user.id !== userId) {
          recordProfileView(userId, user.id)
        }

      } catch (e) {
        if (isMounted) {
          console.error('Profile load error', e)
          setResolvedUserId(null)
        }
      } finally {
        if (isMounted) {
          setIsResolving(false)
        }
      }
    }
    
    // Debounce the resolution to prevent rapid calls
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        resolveAndFetch()
      }
    }, 100)
    
    return () => {
      isMounted = false
      abortController.abort()
      clearTimeout(timeoutId)
    }
  }, [name]) // ✅ Remove router from dependencies to prevent loops

  // Sticky header listener
  useEffect(() => {
    const handleScroll = () => {
      setShowStickyHeader(window.scrollY > 200)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Owner check
  useEffect(() => {
    if (user && profile) {
      setIsOwner(user.id === profile.id)
    }
  }, [user, profile])

  // Multiple users selection UI (optional - you can keep or remove)
  if (showUserSelection && multipleUsers.length > 0) {
    const baseName = slugToFullName(currentSlug.replace(/-\d+$/, ''));
    
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white rounded-lg shadow-lg p-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Multiple Users Found</h2>
            <p className="text-gray-600">
              We found <span className="font-semibold">{multipleUsers.length} users</span> with the name 
              <span className="font-semibold text-blue-600"> "{baseName}"</span>
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Please select which profile you want to view:
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {multipleUsers.map((user, index) => {
              const userSlug = generateProfileSlug(user.full_name, index);
              return (
                <div
                  key={user.id}
                  onClick={async () => {
                    const correctSlug = await getCorrectSlugForUser(user.full_name, user.id);
                    router.replace(`/profile/${correctSlug}`);
                  }}
                  className="border rounded-xl p-4 hover:bg-gray-50 hover:border-blue-300 cursor-pointer transition-all duration-200"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={user.avatar_url || "/default-avatar.png"}
                      alt={user.full_name}
                      className="w-14 h-14 rounded-full border-2 border-white shadow"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-800">{user.full_name}</h3>
                        {index === 0 && (
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-medium">
                            First
                          </span>
                        )}
                      </div>
                      
                      {user.occupation && (
                        <p className="text-sm text-gray-600 mb-1">{user.occupation}</p>
                      )}
                      
                      {user.location && (
                        <p className="text-xs text-gray-500 flex items-center gap-1">
                          📍 {user.location}
                        </p>
                      )}
                      
                      <div className="mt-2">
                        <p className="text-xs text-blue-600 font-medium">
                          Profile URL: <code className="bg-blue-50 px-2 py-1 rounded">/profile/{userSlug}</code>
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Registered: {new Date(user.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-center">
                      <span className={`text-lg font-bold ${
                        index === 0 ? 'text-green-600' : 
                        index === 1 ? 'text-blue-600' : 
                        'text-purple-600'
                      }`}>
                        #{index + 1}
                      </span>
                      <span className="text-xs text-gray-500">in list</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <h4 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
              📝 How Profile URLs Work
            </h4>
            <p className="text-sm text-blue-700 mb-2">
              Users with the same name are numbered based on registration date:
            </p>
            <ul className="text-sm text-blue-700 list-disc pl-5 space-y-1">
              <li><strong>First registered "{baseName}"</strong> → <code>/profile/{baseName.toLowerCase().replace(/\s+/g, '-')}</code></li>
              <li><strong>Second registered "{baseName}"</strong> → <code>/profile/{baseName.toLowerCase().replace(/\s+/g, '-')}-1</code></li>
              <li><strong>Third registered "{baseName}"</strong> → <code>/profile/{baseName.toLowerCase().replace(/\s+/g, '-')}-2</code></li>
              <li>...and so on</li>
            </ul>
          </div>
          
          <div className="flex justify-center gap-4">
            <button
              onClick={() => router.push('/community')}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Back to Community
            </button>
            {/* <button
              onClick={() => router.push('/search')}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Search for Someone Else
            </button> */}
          </div>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading && !profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    )
  }

  // Not found - only show if we've tried to resolve and failed
  if (!profile && !isLoading && resolvedUserId === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">😕</span>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Profile Not Found</h2>
          <p className="text-gray-600 mb-6">
            We couldn't find a profile for <code className="bg-gray-100 px-2 py-1 rounded">{currentSlug}</code>
          </p>
          <div className="space-y-3">
            <button 
              onClick={() => router.push('/community')}
              className="w-full bg-pink-600 text-white px-4 py-3 rounded-lg hover:bg-pink-700 transition-colors font-medium"
            >
              Back to Community
            </button>
            <button 
              onClick={() => router.push('/search')}
              className="w-full border border-gray-300 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Search for Profiles
            </button>
          </div>
        </div>
      </div>
    )
  }
  
  // Still resolving
  if (!resolvedUserId || isResolving) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
          <p className="text-gray-600">Finding profile...</p>
        </div>
      </div>
    )
  }

  // Owner view
  if (isOwner) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Sticky Header */}
        {showStickyHeader && (
          <div className="hidden md:block fixed top-0 left-0 w-full bg-white shadow z-50 border-b">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
              {/* Left */}
              <div className="flex items-center gap-3">
                <img
                  src={profile.avatar_url || "/default-avatar.png"}
                  alt={profile.full_name}
                  className="w-10 h-10 rounded-full"
                />
                <div>
                  <p className="font-semibold">
                    {profile.full_name} {profile.last_name}
                  </p>
                  <p className="text-sm text-gray-500">{profile.bio}</p>
                </div>
              </div>

              {/* Right */}
              <div className="flex items-center gap-2 relative">
                <button
                  onClick={() => {
                    const composer = document.querySelector('[data-post-composer]')
                    if (composer) {
                      composer.scrollIntoView({ behavior: 'smooth' })
                      const composerButton = composer.querySelector('button')
                      if (composerButton) {
                        composerButton.click()
                      }
                    }
                  }}
                  className="bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-medium hover:bg-blue-700"
                >
                  Create Post
                </button>
                <button
                  onClick={() => setIsResourceOpen(true)}
                  className="border border-pink-300 px-4 py-1 rounded-full text-sm font-medium hover:bg-pink-100"
                >
                  Resources
                </button>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="border border-pink-500 text-pink-600 px-4 py-1 rounded-full text-sm font-medium hover:bg-blue-50"
                >
                  Add profile section
                </button>

                {/* Open to */}
                <div className="relative">
                  <button
                    onClick={() => setShowOpenTo((prev) => !prev)}
                    className="bg-pink-600 text-white px-4 py-1 rounded-full text-sm font-medium hover:bg-pink-700"
                  >
                    Open to
                  </button>

                  {showOpenTo && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border rounded-lg shadow-lg z-50">
                      <div className="p-4 hover:bg-gray-50 cursor-pointer">
                        <p className="font-semibold text-gray-900">Hiring</p>
                        <p className="text-sm text-gray-500">
                          Share that you're hiring and attract qualified candidates
                        </p>
                      </div>
                      <div className="p-4 hover:bg-gray-50 cursor-pointer border-t">
                        <p className="font-semibold text-gray-900">Providing services</p>
                        <p className="text-sm text-gray-500">
                          Showcase services you offer so new clients can discover you
                        </p>
                      </div>
                      <div className="p-4 hover:bg-gray-50 cursor-pointer border-t">
                        <p className="font-semibold text-gray-900">
                          Finding volunteer opportunities
                        </p>
                        <p className="text-sm text-gray-500">
                          Show that you are open to skill-based volunteering
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="w-full px-4 py-6">
          {error && (
            <ErrorMessage
              message={error}
              dismissible
              onDismiss={() => setError(null)}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left content */}
            <div className="lg:col-span-2 space-y-6">
              <ProfileHeader profile={profile} isOwner={true} connections={connectionCount} />

              {/* Create Post Composer */}
              <div data-post-composer>
                <LinkedInPostComposerTrigger
                  onPostCreated={(postData) => {
                    console.log('Post created:', postData)
                  }}
                />
              </div>

              <ProfileAbout profile={profile} isOwner={true} />
              <UserActivityFeed/>
              <ProfileExperience experiences={experiences} isOwner={true}   userId={profile?.id || resolvedUserId}  />
              <ProfileEducation education={education} isOwner={true}   userId={profile?.id || resolvedUserId} />
<ProfileSkills 
  skills={skills} 
  isOwner={true} 
  userId={profile?.id || resolvedUserId}
/>
              <EditProfileModal />
            </div>

            {/* Right sidebar */}
            <div className="space-y-6 mt-10">
              {/* Profile language & URL section */}
              <div className="bg-white rounded-lg border shadow p-4">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-sm font-medium">Profile language</p>
                  <button
                    onClick={() => setOpenLangModal(true)}
                    className="text-gray-500 hover:text-black"
                  >
                    ✏️
                  </button>
                </div>
                <p className="text-sm text-gray-700 mb-4">English</p>

                <hr className="my-2" />

                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-medium">Public profile & URL</p>
                  <button 
                    className="text-gray-500 hover:text-black" 
                    onClick={() => setOpenUrlModal(true)}
                  >
                    ✏️
                  </button>
                </div>
                <p className="text-sm text-gray-700 mb-1">Your public URL</p>
                {/* Custom Profile URL Display */}
                <ProfileUrlWithSerial 
                  profile={profile} 
                />
              </div>

              {/* Suggestions Sidebar */}
              <SuggestionsSidebar />
            </div>
          </div>
        </div>
        
        <ProfileLanguageModal
          open={openLangModal}
          onClose={() => setOpenLangModal(false)}
        />

        {/* Add Profile Section Modal */}
        <AddProfileSectionModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />

        <ResourceModal
          isOpen={isResourceOpen}
          onClose={() => setIsResourceOpen(false)}
          pdfRef={pdfRef}
          profile={profile}
        />
        
        {/* Updated PublicProfileUrlModal with serial number support */}
        <PublicProfileUrlModal 
          open={openUrlModal} 
          onClose={() => setOpenUrlModal(false)} 
          profile={profile} 
          useFullName={true}
        />
        
        <div style={{ display: "none" }}>
          <div ref={pdfRef}>
            <div className="p-8 bg-white w-[210mm] text-black">
              <h1 className="text-3xl font-bold mb-4">
                {profile?.full_name || "User"}'s Profile
              </h1>

              <div className="flex items-center mb-6">
                {profile?.avatar_url && (
                  <img
                    src={profile.avatar_url}
                    alt="Profile"
                    className="w-24 h-24 rounded-full mr-6"
                  />
                )}
                <div>
                  <h2 className="text-xl font-semibold">
                    {profile?.occupation || "Professional"}
                  </h2>
                  <p className="text-gray-600">
                    {profile?.location || "Location not specified"}
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-2">About</h2>
                <p className="text-gray-700">
                  {profile?.bio || "No bio available"}
                </p>
              </div>

              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-2">Experience</h2>
                {profile?.experience?.length > 0 ? (
                  profile.experience.map((exp, index) => (
                    <div key={index} className="mb-4">
                      <h3 className="font-semibold">{exp.position}</h3>
                      <p className="text-gray-600">{exp.company}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        {exp.start_date} - {exp.end_date || "Present"}
                      </p>
                      {exp.description && (
                        <p className="mt-2 text-gray-700">{exp.description}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500">No experience listed</p>
                )}
              </div>

              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-2">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {profile?.skills?.length > 0 ? (
                    profile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 bg-gray-100 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="text-gray-500">No skills listed</p>
                  )}
                </div>
              </div>

              <div className="text-sm text-gray-500 mt-8">
                <p>Generated on {new Date().toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Public view for other profiles
  return <UserProfileView userId={resolvedUserId} />
}

// Component for Profile URL with Serial Number
function ProfileUrlWithSerial({ profile }) {
  const [profileSlug, setProfileSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    async function calculateSlug() {
      if (profile?.full_name && profile?.id) {
        const slug = await getCorrectSlugForUser(profile.full_name, profile.id);
        setProfileSlug(slug);
      }
      setLoading(false);
    }
    
    calculateSlug();
  }, [profile]);

  const handleCopyUrl = async () => {
    const fullUrl = `${window.location.origin}/profile/${profileSlug}`;
    
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setShowToast(true);
      
      // Hide toast after 2 seconds
      setTimeout(() => {
        setShowToast(false);
      }, 2000);
      
      // Reset copy icon after 3 seconds
      setTimeout(() => {
        setCopied(false);
      }, 3000);
    } catch (error) {
      console.error('Failed to copy URL:', error);
      // You can add an error toast here if needed
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-400">Loading URL...</div>;
  }

  const fullUrl = `${window.location.origin}/profile/${profileSlug}`;
  
  return (
    <div className="space-y-2">
      {/* Toast notification */}
      {showToast && (
        <div className="fixed top-20 right-4 z-50 animate-fade-in">
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
            <Check className="h-4 w-4" />
            <span className="text-sm font-medium">URL copied successfully!</span>
          </div>
        </div>
      )}
      
      <div className="flex items-center gap-2">
        <code className="text-xs bg-gray-100 px-2 py-1.5 rounded flex-1 truncate font-mono">
          {fullUrl}
        </code>
        <button
          onClick={handleCopyUrl}
          className="flex items-center gap-1 text-gray-600 hover:text-black text-xs px-3 py-1.5 border rounded hover:bg-gray-50 transition-colors"
          title="Copy URL to clipboard"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-green-600" />
              <span className="text-green-600">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <p className="text-xs text-gray-500">
        {profileSlug.includes('-') && /-\d+$/.test(profileSlug) ? 
          "Note: Your profile has a number because other users share your name" :
          "Share this link to direct people to your profile"}
      </p>
    </div>
  );
}
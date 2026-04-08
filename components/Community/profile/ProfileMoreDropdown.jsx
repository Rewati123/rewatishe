"use client"

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
  MessageCircle,
  Download,
  UserPlus,
  UserMinus,
  Ellipsis,
  Calendar,
    Link,
} from "lucide-react"
import { useRef, useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import useAuthStore from "@/stores/authStore"
import html2pdf from "html2pdf.js"
import useProfileStore from "@/stores/profilesStore"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import CopyProfileLink from "@/components/ui/copy-profile-link"
export default function ProfileMoreDropdown({ userProfile }) {
  const router = useRouter()
  const { profile: currentUser } = useAuthStore()
  const pdfRef = useRef()
  const [showSuccess, setShowSuccess] = useState(false)
  const [showAboutModal, setShowAboutModal] = useState(false)
  const [showReportModal, setShowReportModal] = useState(false)
  const [showBlockModal, setShowBlockModal] = useState(false)
  const [showReportModals, setShowReportModals] = useState(false)
  const [selectedReason, setSelectedReason] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const [selectedOption, setSelectedOption] = useState("")
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showUnfollowConfirm, setShowUnfollowConfirm] = useState(false) // ✅ NEW

  const { blockUser, followUser, unfollowUser } = useProfileStore()

  const checkConnectionStatus = async (currentUserId, profileUserId) => {
    try {
      const { data, error } = await supabase
        .from("connections")
        .select("status")
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${profileUserId}),and(sender_id.eq.${profileUserId},receiver_id.eq.${currentUserId})`
        )
        .maybeSingle()

      if (error) {
        console.error("Error fetching connection status:", error)
        return null
      }
      return data?.status || null
    } catch (err) {
      console.error("Unexpected error:", err)
      return null
    }
  }

  useEffect(() => {
    if (!currentUser?.id || !userProfile?.id) return

    const fetchStatus = async () => {
      const status = await checkConnectionStatus(currentUser.id, userProfile.id)
      setIsConnected(status === "accepted")
    }

    fetchStatus()
  }, [currentUser, userProfile])

  const handleFollow = async () => {
    if (!currentUser || !userProfile) {
      toast.error('Please log in to follow users')
      return
    }

    setIsLoading(true)
    try {
      const result = await followUser(currentUser.id, userProfile.id, "")
      if (result.success) {
        setIsConnected(true)
        toast.success(`Successfully followed ${userProfile.full_name}`)
        // Refresh connection status after successful follow
        setTimeout(() => {
          checkConnectionStatus(currentUser.id, userProfile.id).then(status => {
            setIsConnected(status === "accepted")
          })
        }, 500)
      } else {
        toast.error(result.error || 'Failed to follow user')
        console.error('Follow request failed:', result.error)
      }
    } catch (error) {
      console.error("Error following:", error)
      toast.error('Failed to follow user. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUnfollow = async () => {
    if (!currentUser || !userProfile) {
      toast.error('Please log in to unfollow users')
      return
    }

    setIsLoading(true)
    try {
      const result = await unfollowUser(currentUser.id, userProfile.id)
      if (result.success) {
        setIsConnected(false)
        setShowUnfollowConfirm(false) // close modal
        toast.success(`You unfollowed ${userProfile.full_name}`)
        // Refresh connection status after successful unfollow
        setTimeout(() => {
          checkConnectionStatus(currentUser.id, userProfile.id).then(status => {
            setIsConnected(status === "accepted")
          })
        }, 500)
      } else {
        toast.error(result.error || 'Failed to unfollow user')
        console.error('Unfollow request failed:', result.error)
      }
    } catch (error) {
      console.error("Error unfollowing:", error)
      toast.error('Failed to unfollow user. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownloadPDF = () => {
    if (!pdfRef.current) return
    const element = pdfRef.current
    const opt = {
      margin: 0.5,
      filename: `${userProfile?.full_name || "user-profile"}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
    }

    html2pdf().set(opt).from(element).save().then(() => {
      setShowSuccess(true)
      setTimeout(() => setShowSuccess(false), 3000)
    })
  }


 const handleSendProfileMessage = () => {
    if (!currentUser?.id) {
      toast.error('Please log in to send messages')
      return
    }
    if (currentUser.id === userProfile?.id) {
      toast.error("You can't message yourself")
      return
    }
    router.push(`/chat?user=${userProfile.id}&name=${encodeURIComponent(userProfile.full_name)}`)
  }


  const formatDate = (isoDateString) => {
    if (!isoDateString) return ""
    const date = new Date(isoDateString)
    return date.toLocaleDateString("en-US", { year: "numeric", month: "long" })
  }

  const handleBlockUser = async () => {
    if (!currentUser || !userProfile) return

    const result = await blockUser(currentUser.id, userProfile.id, userProfile.full_name)

    if (result.success) {
      toast.success(result.message)
      setShowBlockModal(false)
      setShowReportModal(false)
      router.push("/community")
    } else {
      toast.error(result.error)
    }
  }

  const handleSubmit = () => {
    // Handle report submission
    console.log('Report submitted:', selectedOption)
    toast.success('Report submitted successfully')
    setIsOpen(false)
    setSelectedOption('')
  }

  const isOwnProfile = currentUser?.id === userProfile?.id

  return (
    <div className="relative">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="bg-pink-600 hover:bg-pink-700 text-white">
            More
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64">
          <DropdownMenuItem onClick={handleSendProfileMessage}>
           <MessageCircle className="w-4 h-4 mr-2" />
          Send profile in a message
         </DropdownMenuItem>

   

    <DropdownMenuItem onClick={handleDownloadPDF}>
            <Download className="w-4 h-4 mr-2" />
            Download as PDF
          </DropdownMenuItem>

     <DropdownMenuItem asChild className="p-0 hover:bg-transparent">
            <div className="w-full">
              <CopyProfileLink 
                fullName={userProfile?.full_name || userProfile?.name}
                className="w-full justify-start bg-transparent hover:bg-gray-100 text-left px-2 py-1.5 text-sm font-normal rounded-none"
              />
            </div>
          </DropdownMenuItem>

          {/* Follow / Unfollow */}
          {!isOwnProfile && (
            <DropdownMenuItem
              onClick={() =>
                isConnected ? setShowUnfollowConfirm(true) : handleFollow()
              }
              disabled={isLoading}
            >
              {isConnected ? (
                <>
                  <UserMinus className="w-4 h-4 mr-2" />
                  Unfollow
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Follow
                </>
              )}
            </DropdownMenuItem>
          )}

          <DropdownMenuItem onClick={() => setShowReportModal(true)}>
            <Ellipsis className="w-4 h-4 mr-2" />
            Report / Block
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => setShowAboutModal(true)}>
            <Calendar className="w-4 h-4 mr-2" />
            About this profile
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* 🔴 Unfollow Confirmation Modal */}
      {showUnfollowConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full p-6">
            <h2 className="text-lg font-semibold mb-4">
              Unfollow {userProfile?.full_name}
            </h2>
            <p className="text-sm text-gray-600 mb-6">
              Stop seeing posts from {userProfile?.full_name} on your feed. They
              won’t be notified that you’ve unfollowed.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowUnfollowConfirm(false)}
                className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={handleUnfollow}
                disabled={isLoading}
                className="px-4 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700"
              >
                Unfollow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full p-6 relative">
            <button
              className="absolute top-4 right-4 text-gray-600 hover:text-gray-800 text-xl"
              onClick={() => setShowReportModal(false)}
            >
              &times;
            </button>

            <h2 className="text-lg font-semibold mb-4 text-gray-800">Report or block</h2>
            <p className="text-sm text-gray-500 mb-4">Select an action</p>

            <div className="space-y-3">
              <button
                onClick={() => setShowBlockModal(true)}
                className="flex justify-between w-full items-center text-left hover:bg-gray-100 px-3 py-2 rounded-md text-sm font-medium text-gray-900"
              >
                Block {userProfile?.full_name}
                <span className="text-gray-400">&rarr;</span>
              </button>

              <button
                className="flex justify-between w-full items-center text-left hover:bg-gray-100 px-3 py-2 rounded-md text-sm font-medium text-gray-900"
                onClick={() => setIsOpen(true)}
              >
                Report {userProfile?.full_name} or entire account
                <span className="text-gray-400">&rarr;</span>
              </button>

              <button
                onClick={() => setShowReportModals(true)}
                className="flex justify-between w-full items-center text-left hover:bg-gray-100 px-3 py-2 rounded-md text-sm font-medium text-gray-900"
              >
                Report profile element
                <span className="text-gray-400">&rarr;</span>
              </button>
            </div>

            <p className="text-xs text-gray-500 mt-4 bg-gray-50 p-3 rounded-md border border-gray-200">
              If you found a problem with a post, comment, or message, use the reporting option located in those experiences.
            </p>
          </div>
        </div>
      )}

      {/* Report Details Modal */}
      {showReportModals && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg w-[600px] max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              onClick={() => setShowReportModals(false)}
              className="absolute top-3 right-3 text-gray-600 hover:text-gray-900 text-xl"
            >
              &times;
            </button>

            <h2 className="text-lg font-semibold mb-4">Report this profile</h2>
            <p className="mb-4">Select our policy that applies</p>

            <div className="flex flex-wrap gap-2 mb-4">
              {[
                "Fraud or scam", "Misinformation", "Harassment",
                "Dangerous or extremist organizations", "Threats or violence", "Self-harm",
                "Hateful speech", "Graphic content", "Sexual content",
                "Child exploitation", "Illegal goods and services", "Infringement"
              ].map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedReason(item)}
                  className={`px-4 py-2 border rounded-full text-sm ${
                    selectedReason === item
                      ? "bg-pink-600 text-white"
                      : "hover:bg-gray-100"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="text-sm text-gray-600">
              <p className="mb-2">Looking for something else?</p>
              <ul className="list-disc pl-5">
                <li>Let us know this person is deceased</li>
                <li>Suggest a profile correction</li>
              </ul>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setShowReportModals(false)}
                className="px-4 py-2 text-sm rounded-md bg-gray-200 hover:bg-gray-300"
              >
                Back
              </button>
              <button
                disabled={!selectedReason}
                className={`px-4 py-2 text-sm rounded-md text-white ${
                  selectedReason
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-blue-300 cursor-not-allowed"
                }`}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Options Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Report this profile</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                &times;
              </button>
            </div>

            <p className="mb-4 text-sm font-medium text-gray-900">
              Select an option that applies
            </p>

            <div className="space-y-3 mb-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="reportOption"
                  value="impersonation"
                  checked={selectedOption === "impersonation"}
                  onChange={() => setSelectedOption("impersonation")}
                />
                <span>This person is impersonating someone</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="reportOption"
                  value="not_real"
                  checked={selectedOption === "not_real"}
                  onChange={() => setSelectedOption("not_real")}
                />
                <span>This account is not a real person</span>
              </label>
            </div>

            <div className="text-sm text-gray-600 mb-4">
              If you believe this person is no longer with us, you can{" "}
              <a href="#" className="text-blue-600 hover:underline">
                let us know this person is deceased
              </a>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setIsOpen(false)}
                className="text-sm px-4 py-2 border border-gray-300 rounded-md"
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={!selectedOption}
                className={`text-sm px-4 py-2 rounded-md ${
                  selectedOption
                    ? "bg-blue-600 text-white"
                    : "bg-gray-200 text-gray-500 cursor-not-allowed"
                }`}
              >
                Submit report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block Confirmation Modal */}
      {showBlockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center border-b pb-3">
              <h2 className="text-lg font-semibold">Block</h2>
              <button
                onClick={() => setShowBlockModal(false)}
                className="text-gray-500 hover:text-gray-800 text-2xl font-bold"
              >
                &times;
              </button>
            </div>

            <div className="mt-4">
              <p className="text-sm font-medium mb-2">
                You're about to block {userProfile?.full_name}
              </p>
              <p className="text-sm text-gray-600">
                You'll no longer be connected, and will lose any endorsements or recommendations from this person.
              </p>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowBlockModal(false)}
                className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-100"
              >
                Back
              </button>
              <button
                onClick={handleBlockUser}
                className="px-4 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700"
              >
                Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About Profile Modal */}
   {showAboutModal && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 p-4">
    <div className="bg-white rounded-lg shadow-lg max-w-sm w-full p-4 md:p-6 relative max-h-[90vh] overflow-y-auto">
      {/* Close button */}
      <button
        className="absolute top-2 md:top-4 right-2 md:right-4 text-gray-600 hover:text-gray-800 text-2xl md:text-xl w-8 h-8 flex items-center justify-center"
        onClick={() => setShowAboutModal(false)}
        aria-label="Close modal"
      >
        &times;
      </button>

      {/* Modal content */}
      <h2 className="text-lg md:text-xl font-semibold mb-4 text-gray-800 pr-8">
        About this profile
      </h2>

      <div className="mb-4 space-y-2">
        <h3 className="font-bold text-gray-900 text-base md:text-lg">
          {userProfile.full_name}
        </h3>
        <p className="text-xs md:text-sm text-gray-500">
          Joined {formatDate(userProfile.created_at) || "December 2017"}
        </p>
        <p className="text-sm md:text-base text-gray-900">Contact information</p>
        <p className="text-xs md:text-sm text-gray-400">
          Updated over {formatDate(userProfile.updated_at)}
        </p>
        <p className="text-sm md:text-base text-gray-900">Profile photo</p>
        <p className="text-xs md:text-sm text-gray-400">
          Updated over {formatDate(userProfile.updated_at)}
        </p>
      </div>

      <hr className="my-3" />

      <div className="mb-4">
        <div className="flex flex-col xs:flex-row xs:items-center xs:justify-between gap-2 xs:gap-3">
          <p className="font-semibold text-gray-800 flex items-center text-sm md:text-base">
            Verifications <span className="ml-2">✅</span>
          </p>
          <a
            href="#"
            className="text-blue-600 text-xs md:text-sm hover:underline whitespace-normal text-left xs:text-right"
          >
            Learn how members verify information
          </a>
        </div>
      </div>

      <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 mt-3">
        <p className="text-sm font-medium text-gray-800">
          Add a verification badge
        </p>
        <p className="text-xs text-gray-500 mb-2 md:mb-3">
          Verified members get 50% more engagement on average
        </p>
        <button className="text-sm bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 w-full xs:w-auto">
          Verify now
        </button>
      </div>
    </div>
  </div>
)}
      {/* Success Toast */}
      {showSuccess && (
        <div className="absolute top-12 right-0 bg-pink-500 text-white px-4 py-2 rounded shadow-md animate-fade-in-out w-72 text-center">
          PDF downloaded successfully!
        </div>
      )}

      {/* Hidden PDF Content */}
      <div style={{ display: "none" }}>
        <div ref={pdfRef}>
          <div className="p-8 bg-white w-[210mm] text-black">
            <h1 className="text-3xl font-bold mb-4">
              {userProfile?.full_name || "User"}'s Profile
            </h1>

            <div className="flex items-center mb-6">
              {userProfile?.avatar_url && (
                <img
                  src={userProfile.avatar_url}
                  alt="Profile"
                  className="w-24 h-24 rounded-full mr-6"
                />
              )}
              <div>
                <h2 className="text-xl font-semibold">
                  {userProfile?.occupation || "Professional"}
                </h2>
                <p className="text-gray-600">
                  {userProfile?.location || "Location not specified"}
                </p>
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-2">About</h2>
              <p className="text-gray-700">
                {userProfile?.bio || "No bio available"}
              </p>
            </div>

            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-2">Experience</h2>
              {userProfile?.experience?.length > 0 ? (
                userProfile.experience.map((exp, index) => (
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
                {userProfile?.skills?.length > 0 ? (
                  userProfile.skills.map((skill) => (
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

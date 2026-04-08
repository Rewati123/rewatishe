"use client"

import { useState } from "react"
import { Edit3, Plus } from "lucide-react"
import  useProfileStore  from "@/stores/profilesStore"
import { truncateText } from "@/lib/utils/community/profile-utils"

/**
 * Profile about section component
 * @param {Object} props - Component props
 * @param {Object} props.profile - Profile data
 * @param {boolean} props.isOwner - Whether current user owns this profile
 */
export function ProfileAbout({ profile, isOwner = false }) {
  const { openEditModal } = useProfileStore()
  const [isExpanded, setIsExpanded] = useState(false)

  const aboutText = profile?.bio
  const shouldTruncate = aboutText && aboutText.length > 300
  const displayText = shouldTruncate && !isExpanded ? truncateText(aboutText, 300) : aboutText

  const handleEdit = () => {
    openEditModal("about", { bio: profile?.bio || "" })
  }

  const handleAdd = () => {
    openEditModal("about", { bio: "" })
  }

  if (!aboutText && !isOwner) {
    return null
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900">About</h2>
        {isOwner && (
          <button
            onClick={aboutText ? handleEdit : handleAdd}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {aboutText ? <Edit3 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
          </button>
        )}
      </div>

      {aboutText ? (
        <div className="space-y-3">
          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{displayText}</p>
          {shouldTruncate && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              {isExpanded ? "Show less" : "Show more"}
            </button>
          )}
        </div>
      ) : (
        isOwner && (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">Tell people about yourself</p>
            <button
              onClick={handleAdd}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add about section
            </button>
          </div>
        )
      )}
    </div>
  )
}

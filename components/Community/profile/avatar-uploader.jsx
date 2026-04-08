"use client"

import { useState, useRef } from "react"
import { X, Upload, Camera } from "lucide-react"
import useProfileStore from "@/stores/profilesStore"
import { validateImageFile, generateInitials } from "@/lib/utils/community/profile-utils"
import { AuthButton } from "@/components/ui/auth-button"
import ErrorMessage from "@/components/ui/error-message"

/**
 * Image uploader component for avatar and cover
 * @param {Object} props
 * @param {string} props.currentAvatar - current avatar/cover image URL
 * @param {Function} props.onClose - close modal
 * @param {string} props.userId - user ID
 * @param {'avatar' | 'cover'} props.type - type of image
 */
export function AvatarUploader({ currentAvatar, onClose, userId, type = "avatar" }) {
  const { uploadAvatar, isLoading, profile ,uploadCover} = useProfileStore()
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [error, setError] = useState("")
  const fileInputRef = useRef(null)

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validation = validateImageFile(file)
    if (!validation.isValid) {
      setError(validation.errors.join(", "))
      return
    }

    setError("")
    setSelectedFile(file)

    const reader = new FileReader()
    reader.onload = (e) => setPreviewUrl(e.target?.result)
    reader.readAsDataURL(file)
  }

const handleUpload = async () => {
  if (!selectedFile) return

  const uploadFn = type === "cover" ? uploadCover : uploadAvatar
  const response = await uploadFn(userId, selectedFile)

  if (response.success) {
    onClose()
  } else {
    setError(response.error || "Upload failed")
  }
}

  const handleRemoveSelection = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setError("")
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {type === "cover" ? "Update cover photo" : "Update profile photo"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {error && <ErrorMessage message={error} />}

          {/* Image Preview */}
          <div className="flex justify-center">
            <div
              className={
                type === "cover"
                  ? "w-full h-40 rounded-md overflow-hidden border-4 border-gray-200 bg-gray-100"
                  : "w-32 h-32 rounded-full overflow-hidden border-4 border-gray-200 bg-gray-100"
              }
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : currentAvatar ? (
                <img src={currentAvatar} alt="Current" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white text-2xl font-bold bg-blue-600">
                  {type === "avatar" ? generateInitials(profile?.full_name) : "No Cover"}
                </div>
              )}
            </div>
          </div>

          {/* File Upload Button */}
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelect}
              className="hidden"
            />

            {!selectedFile ? (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-3 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
              >
                <Upload className="h-6 w-6 text-gray-400" />
                <div className="text-center">
                  <p className="font-medium text-gray-900">Choose a photo</p>
                  <p className="text-sm text-gray-500">JPEG, PNG, or WebP (max 5MB)</p>
                </div>
              </button>
            ) : (
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Camera className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-900">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500">
                      {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleRemoveSelection}
                  className="p-1 text-gray-400 hover:text-red-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
          <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:text-gray-900">
            Cancel
          </button>
          <AuthButton onClick={handleUpload} loading={isLoading} disabled={!selectedFile}>
            Upload photo
          </AuthButton>
        </div>
      </div>
    </div>
  )
}

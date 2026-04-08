"use client"

import { useRef } from "react"
import { Button } from "@/components/ui/button"

/**
 * Media Uploader Component
 * Handles image and video file uploads with preview
 */
export default function MediaUploader({ mediaFiles, onMediaFilesChange }) {
  const fileInputRef = useRef(null)
  const videoInputRef = useRef(null)

  // Handle media upload
  const handleMediaUpload = (e, type) => {
    const files = Array.from(e.target.files)

    files.forEach((file) => {
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        alert(`File ${file.name} is too large. Maximum size is 10MB.`)
        return
      }

      // Validate file type
      const allowedTypes =
        type === "image"
          ? ["image/jpeg", "image/png", "image/gif", "image/webp"]
          : ["video/mp4", "video/webm", "video/ogg"]

      if (!allowedTypes.includes(file.type)) {
        alert(`File ${file.name} is not a supported ${type} format.`)
        return
      }

      const reader = new FileReader()
      reader.onload = (event) => {
        const newMedia = {
          id: Date.now() + Math.random(),
          file,
          type: type,
          preview: event.target.result,
          name: file.name,
          size: file.size,
        }
        onMediaFilesChange((prev) => [...prev, newMedia])
      }
      reader.readAsDataURL(file)
    })

    // Reset input
    e.target.value = ""
  }

  // Remove media file
  const removeMediaFile = (id) => {
    onMediaFilesChange((prev) => prev.filter((media) => media.id !== id))
  }

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="space-y-4">
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleMediaUpload(e, "image")}
        className="hidden"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        onChange={(e) => handleMediaUpload(e, "video")}
        className="hidden"
      />

      {/* Upload Area */}
      <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-pink-400 transition-colors">
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-pink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-lg font-medium text-gray-900">Select files to begin</p>
            <p className="text-sm text-gray-500">Share images and videos (Max 10MB each)</p>
          </div>

          <div className="flex justify-center space-x-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center space-x-2 bg-white hover:bg-gray-50 border-pink-200 hover:border-pink-300"
            >
              <svg className="w-4 h-4 text-pink-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 7v2.99s-1.99.01-2 0V7h-3s.01-1.99 0-2h3V2h2v3h3v2h-3zm-3 4V8h-3V5H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
              </svg>
              <span>Upload Photos</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => videoInputRef.current?.click()}
              className="flex items-center space-x-2 bg-white hover:bg-gray-50 border-pink-200 hover:border-pink-300"
            >
              <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
              </svg>
              <span>Upload Video</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Media Preview */}
      {mediaFiles.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-medium text-gray-900">Selected Media ({mediaFiles.length})</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {mediaFiles.map((media) => (
              <div key={media.id} className="relative group">
                <div className="relative overflow-hidden rounded-lg bg-gray-100">
                  {media.type === "image" && (
                    <img
                      src={media.preview || "/placeholder.svg"}
                      alt="Upload preview"
                      className="w-full h-32 object-cover"
                    />
                  )}
                  {media.type === "video" && (
                    <video src={media.preview || "/placeholder.svg"} className="w-full h-32 object-cover" controls />
                  )}

                  {/* File info overlay */}
                  <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white p-2">
                    <p className="text-xs truncate">{media.name}</p>
                    <p className="text-xs text-gray-300">{formatFileSize(media.size)}</p>
                  </div>
                </div>

                {/* Remove button */}
                <button
                  onClick={() => removeMediaFile(media.id)}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                  title="Remove file"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

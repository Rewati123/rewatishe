/**
 * Media Upload Utilities
 */

export const validateImageFile = (file) => {
  const maxSize = 10 * 1024 * 1024 // 10MB
  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"]

  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: "Please upload a valid image file (JPEG, PNG, GIF, or WebP)",
    }
  }

  if (file.size > maxSize) {
    return {
      isValid: false,
      error: "Image file size must be less than 10MB",
    }
  }

  return { isValid: true }
}

export const validateVideoFile = (file) => {
  const maxSize = 100 * 1024 * 1024 // 100MB
  const allowedTypes = ["video/mp4", "video/webm", "video/ogg", "video/quicktime"]

  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: "Please upload a valid video file (MP4, WebM, OGG, or MOV)",
    }
  }

  if (file.size > maxSize) {
    return {
      isValid: false,
      error: "Video file size must be less than 100MB",
    }
  }

  return { isValid: true }
}

export const validateDocumentFile = (file) => {
  const maxSize = 25 * 1024 * 1024 // 25MB
  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ]

  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: "Please upload a valid document file (PDF, DOC, DOCX, PPT, or PPTX)",
    }
  }

  if (file.size > maxSize) {
    return {
      isValid: false,
      error: "Document file size must be less than 25MB",
    }
  }

  return { isValid: true }
}

export const uploadToSupabase = async (file, bucket = "posts") => {
  try {
    const { supabase } = await import("../lib/supabase")
    const fileExt = file.name.split(".").pop()
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
    const filePath = `${bucket}/${fileName}`

    const { data, error } = await supabase.storage.from(bucket).upload(filePath, file)

    if (error) throw error

    const publicUrlRes = supabase.storage.from(bucket).getPublicUrl(filePath)
    const publicUrl = publicUrlRes?.data?.publicUrl

    if (!publicUrl) {
      throw new Error('Failed to generate public URL for uploaded file')
    }

    return {
      success: true,
      url: publicUrl,
      path: filePath,
    }
  } catch (error) {
    console.error("Upload error:", error)
    return {
      success: false,
      error: error.message,
    }
  }
}

export const generateThumbnail = (file) => {
  return new Promise((resolve) => {
    if (file.type.startsWith("video/")) {
      const video = document.createElement("video")
      video.preload = "metadata"
      video.onloadedmetadata = () => {
        video.currentTime = 1
      }
      video.onseeked = () => {
        const canvas = document.createElement("canvas")
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext("2d")
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(resolve, "image/jpeg", 0.8)
      }
      video.src = URL.createObjectURL(file)
    } else {
      resolve(null)
    }
  })
}

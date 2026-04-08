import { create } from "zustand"
import { uploadToSupabase, validateImageFile, validateVideoFile, validateDocumentFile } from "@/stores/utils/media-utils"

const useEnhancedFeedStore = create((set, get) => ({
  // Enhanced composer state
  composerOpen: false,
  composerContent: "",
  composerMediaFiles: [],
  composerPollOptions: [],
  composerEventDetails: null,
  composerScheduleDate: null,
  composerLoading: false,
  composerError: null,
  composerDraft: null,

  // Actions
  openComposer: () => set({ composerOpen: true }),
  closeComposer: () =>
    set({
      composerOpen: false,
      composerContent: "",
      composerMediaFiles: [],
      composerPollOptions: [],
      composerEventDetails: null,
      composerScheduleDate: null,
      composerError: null,
    }),

  updateComposerContent: (content) => set({ composerContent: content }),

  setComposerMediaFiles: (files) => set({ composerMediaFiles: files }),

  addComposerMediaFile: (file) =>
    set((state) => ({
      composerMediaFiles: [...state.composerMediaFiles, file],
    })),

  removeComposerMediaFile: (fileId) =>
    set((state) => ({
      composerMediaFiles: state.composerMediaFiles.filter((file) => file.id !== fileId),
    })),

  setComposerPollOptions: (options) => set({ composerPollOptions: options }),

  setComposerEventDetails: (details) => set({ composerEventDetails: details }),

  setComposerScheduleDate: (date) => set({ composerScheduleDate: date }),

  clearComposerError: () => set({ composerError: null }),

  // Enhanced create post with media upload
  createPost: async (postData) => {
    set({ composerLoading: true, composerError: null })

    try {
      const { supabase } = await import("../lib/supabase")

      // Upload media files first
      const uploadedMedia = []
      if (postData.mediaFiles && postData.mediaFiles.length > 0) {
        for (const mediaFile of postData.mediaFiles) {
          let validation

          if (mediaFile.type === "image") {
            validation = validateImageFile(mediaFile.file)
          } else if (mediaFile.type === "video") {
            validation = validateVideoFile(mediaFile.file)
          } else if (mediaFile.type === "document") {
            validation = validateDocumentFile(mediaFile.file)
          }

          if (!validation.isValid) {
            throw new Error(validation.error)
          }

          const uploadResult = await uploadToSupabase(mediaFile.file, "posts")
          if (!uploadResult.success) {
            throw new Error(uploadResult.error)
          }

          uploadedMedia.push({
            type: mediaFile.type,
            url: uploadResult.url,
            name: mediaFile.name,
            size: mediaFile.size,
          })
        }
      }

      // Create post with all data
      const { data, error } = await supabase
        .from("posts")
        .insert({
          content: postData.content,
          visibility: postData.visibility || "public",
          media_files: uploadedMedia.length > 0 ? uploadedMedia : null,
          poll_options: postData.pollOptions || null,
          event_details: postData.eventDetails || null,
          location: postData.location || null,
          hashtags: postData.hashtags || [],
          mentions: postData.mentions || [],
          link_preview: postData.linkPreview || null,
          allow_comments: postData.allowComments !== false,
          allow_reactions: postData.allowReactions !== false,
          scheduled_for: postData.scheduleDate || null,
          user_id: postData.userId,
        })
        .select()
        .single()

      if (error) throw error

      // Add to local state
      set((state) => ({
        posts: [data, ...state.posts],
        composerLoading: false,
      }))

      return { success: true, data }
    } catch (error) {
      console.error("Error creating post:", error)
      set({
        composerError: error.message || "Failed to create post",
        composerLoading: false,
      })
      return { success: false, error: error.message }
    }
  },

  // Save draft
  saveDraft: (draftData) => {
    const draft = {
      ...draftData,
      timestamp: new Date().toISOString(),
    }
    localStorage.setItem("postDraft", JSON.stringify(draft))
    set({ composerDraft: draft })
  },

  // Load draft
  loadDraft: () => {
    try {
      const draft = localStorage.getItem("postDraft")
      if (draft && draft.trim() !== '') {
        try {
          const parsedDraft = JSON.parse(draft)
          if (parsedDraft && typeof parsedDraft === 'object') {
            set({ composerDraft: parsedDraft })
            return parsedDraft
          }
        } catch (parseError) {
          console.warn("Failed to parse post draft JSON, clearing draft:", parseError)
          localStorage.removeItem("postDraft")
        }
      }
    } catch (error) {
      console.warn("Error loading draft:", error)
      localStorage.removeItem("postDraft")
    }
    return null
  },

  // Clear draft
  clearDraft: () => {
    localStorage.removeItem("postDraft")
    set({ composerDraft: null })
  },
}))

export default useEnhancedFeedStore

"use client"

import { useState, useRef, useEffect } from "react"
import { useFormik } from "formik"
import * as Yup from "yup"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import useAuthStore from "@/stores/authStore"
import useFeedStore from "@/stores/community/feed-store"
import PostContentEditor from "./post-content-editor"
import MediaUploader from "./media-uploader"
import PollCreator from "./poll-creator"
import EventCreator from "./event-creator"
import PostComposerFooter from "./post-composer-footer"
import { useToast } from "@/hooks/use-toast"
import useAISuggestionStore from "@/stores/ai-suggestion-store"
import PostComposerRecommendations, { PostComposerInsights } from "@/components/recommendations/PostComposerRecommendations"
// Updated validation schema to handle different post types
import { useRouter, usePathname } from "next/navigation"
const postValidationSchema = Yup.object({
  content: Yup.string().max(3000, "Post content cannot exceed 3000 characters"),
  visibility: Yup.string().oneOf(["public", "connections"]).required(),
  allowComments: Yup.boolean(),
  allowReactions: Yup.boolean(),
})

/**
 * Post Composer Form Component
 * Handles the main form logic and validation
 */
export default function PostComposerForm({ activeTab, onTabChange, onClose }) {
    const router = useRouter()
  const { profile } = useAuthStore()
  const { composerLoading, composerError, createPost, clearComposerError, linkPreview,linkPreviewLoading,linkPreviewError,fetchLinkPreview,
    clearLinkPreview} = useFeedStore()

  // Form state

  const [mediaFiles, setMediaFiles] = useState([])
  const [pollOptions, setPollOptions] = useState(["", ""])
  const [eventDetails, setEventDetails] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    description: "",
  })
  const { toast } = useToast()
  const aiStore = useAISuggestionStore()
  const [aiOpen, setAiOpen] = useState(false)
  const [applyingIdx, setApplyingIdx] = useState(null)
  const [debounceId, setDebounceId] = useState(null)
  const composerPlaceholder = "Start a post, share an update..."
  // Refs
  const textareaRef = useRef(null)

  // Form handling with Formik
  const formik = useFormik({
    initialValues: {
      content: "",
      visibility: "public",
      allowComments: true,
      allowReactions: true,
    },
    validationSchema: postValidationSchema,
    onSubmit: async (values) => {
      await handleSubmitPost(values)
    },
  })

  // Focus textarea when modal opens
  useEffect(() => {
    if (activeTab === "post") {
      setTimeout(() => {
        textareaRef.current?.focus()
      }, 100)
    }
  }, [activeTab])

  // Clear errors when content changes
  useEffect(() => {
    if (formik.values.content || mediaFiles.length > 0) {
      clearComposerError()
    }
  }, [formik.values.content, mediaFiles.length, clearComposerError])


 useEffect(() => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = formik.values.content.match(urlRegex);
    
    if (urls && urls.length > 0) {
      const url = urls[0]; // Take the first URL
      if (!linkPreview || linkPreview.url !== url) {
        fetchLinkPreview(url);
      }
    } else if (linkPreview) {
      clearLinkPreview();
    }
  }, [formik.values.content]);
  // Auto-fetch AI suggestions on type (debounced)
  useEffect(() => {
    const draft = formik.values.content || ""
    if (debounceId) clearTimeout(debounceId)
    const id = setTimeout(async () => {
      try {
        setAiOpen(true)
        const hashtags = (draft.match(/#\w+/g) || []).map(h => h.slice(1))
        const mediaTypes = (mediaFiles || []).map(m => m.type).filter(Boolean)
        await aiStore.fetchSuggestions(
          "community",
          profile?.id,
          {
            draft,
            placeholder: composerPlaceholder,
            postType: activeTab,
            hasMedia: mediaFiles.length > 0,
            mediaTypes,
            hasPoll: activeTab === "poll",
            hasEvent: activeTab === "event",
            linkPreview: linkPreview ? { url: linkPreview.url, domain: linkPreview.domain } : null,
            hashtags
          }
        )
      } catch (e) {
        // non-blocking
      }
    }, 400)
    setDebounceId(id)
    return () => clearTimeout(id)
  }, [formik.values.content, activeTab, mediaFiles.length, linkPreview?.url])

  // Handle form submission with proper validation
  const handleSubmitPost = async (values) => {
    try {
      // Clear any previous errors
      clearComposerError()

      // Determine post type and validate accordingly
      let postType = "text"
      let isValid = false

      if (mediaFiles.length > 0) {
        postType = "media"
        isValid = true // Media posts don't require text content
      } else if (activeTab === "poll" && pollOptions.some((opt) => opt && opt.trim())) {
        postType = "poll"
        isValid = true // Poll posts don't require text content
      } else if (activeTab === "event" && eventDetails.title && eventDetails.title.trim()) {
        postType = "event"
        isValid = true // Event posts don't require text content
      } else if (values.content && values.content.trim()) {
        postType = "text"
        isValid = true
      }

      if (!isValid) {
        // Set a more specific error message
        const errorMessage = getValidationErrorMessage(activeTab, values.content, mediaFiles, pollOptions, eventDetails)
        throw new Error(errorMessage)
      }

      const postData = {
        content: values.content ? values.content.trim() : "",
        type: postType,
        visibility: values.visibility,
        allowComments: values.allowComments,
        allowReactions: values.allowReactions,
        mediaFiles,
        linkPreview,
        pollOptions: activeTab === "poll" ? pollOptions.filter((opt) => opt && opt.trim()) : null,
        eventDetails: activeTab === "event" ? eventDetails : null,
      }

      const result = await createPost(postData)
      if (result && result.success) {
        formik.resetForm()
        setMediaFiles([])
        setPollOptions(["", ""])
        setEventDetails({
          title: "",
          date: "",
          time: "",
          location: "",
          description: "",
        })
      
        // ✅ Show toast using useToast hook
        toast({
          title: "Post Created 🎉",
          description: "Your post has been successfully shared.",
          variant: "default",
        })
      
        onClose()
        return
      }
      
    } catch (error) {
      console.error("Error creating post:", error)
      // Error will be handled by the store and displayed in the UI
    }
  }

  // Get validation error message based on post type
  const getValidationErrorMessage = (tab, content, media, poll, event) => {
    switch (tab) {
      case "media":
        return media.length === 0 ? "Please select at least one image or video" : "Please add content or media"
      case "poll":
        return !poll.some((opt) => opt && opt.trim())
          ? "Please add at least two poll options"
          : "Please add content or poll options"
      case "event":
        return !event.title || !event.title.trim() ? "Please add an event title" : "Please add event details"
      default:
        return "Please add some content to your post"
    }
  }

  // Check if post can be submitted
  const canPost = () => {
    const hasContent = formik.values.content && formik.values.content.trim().length > 0
    const hasMedia = mediaFiles.length > 0
    const hasPoll = activeTab === "poll" && pollOptions.some((opt) => opt && opt.trim())
    const hasEvent = activeTab === "event" && eventDetails.title && eventDetails.title.trim()

    return (hasContent || hasMedia || hasPoll || hasEvent) && !composerLoading
  }

  const charCount = formik.values.content.length
  const isOverLimit = charCount > 3000



   const getProfileUrl = () => {
    if (!profile) return "/community/profile"
  
    const cleanName = profile.full_name
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-') // Replace special characters with hyphens
      .replace(/(^-|-$)/g, '') // Remove leading/trailing hyphens
      || 'user'
  
    return `/community/profile/${cleanName}-${profile.id}`
  }




  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* User Info */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar className="w-12 h-12 ring-2 ring-pink-100 cursor-pointer"  onClick={() => router.push(getProfileUrl())}>
                <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} alt={profile?.full_name} />
                <AvatarFallback className="bg-pink-100 text-pink-700 font-semibold">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-gray-900 cursor-pointer"  onClick={() => router.push(getProfileUrl())}>{profile?.full_name}</p>
                <Select
                  value={formik.values.visibility}
                  onValueChange={(value) => formik.setFieldValue("visibility", value)}
                >
                  <SelectTrigger className="w-36 h-8 text-sm border-gray-300 focus:ring-pink-500 focus:border-pink-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                          </svg>
                        </div>
                        <span>Anyone</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="connections">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 rounded-full bg-pink-500 flex items-center justify-center">
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zm4 18v-6h2.5l-2.54-7.63c-.37-.89-1.27-1.37-2.2-1.37H16c-.8 0-1.54.37-2.01.99L12 10.5 10.01 7.99c-.47-.62-1.21-.99-2.01-.99H6.94c-.93 0-1.83.48-2.2 1.37L1.8 15H4.3v5H6v2h2v-2h8v2h2v-2h2z" />
                          </svg>
                        </div>
                        <span>Connections only</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Content Tabs */}
          <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-gray-100 p-1 rounded-lg">
              <TabsTrigger value="post" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                </svg>
                Post
              </TabsTrigger>
              <TabsTrigger value="media" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 7v2.99s-1.99.01-2 0V7h-3s.01-1.99 0-2h3V2h2v3h3v2h-3zm-3 4V8h-3V5H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
                </svg>
                Media
              </TabsTrigger>
              <TabsTrigger value="poll" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" />
                </svg>
                Poll
              </TabsTrigger>
              <TabsTrigger value="event" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
                </svg>
                Event
              </TabsTrigger>
            </TabsList>

            <TabsContent value="post" className="space-y-4 mt-6">
              <PostContentEditor
                ref={textareaRef}
                value={formik.values.content}
                onChange={(value) => formik.setFieldValue("content", value)}
                onFocus={async () => {
                  try {
                    setAiOpen(true)
                    await aiStore.fetchSuggestions(
                      "community",
                      profile?.id,
                      {
                        draft: formik.values.content || "",
                        placeholder: composerPlaceholder,
                        postType: activeTab,
                        hasMedia: mediaFiles.length > 0
                      }
                    )
                  } catch {}
                }}
                data-field="content"
              />

              {/* Post recommendations */}
              <PostComposerRecommendations
                content={formik.values.content}
                postType={activeTab}
                variant="pills"
                onApplyRecommendation={(recommendation) => {
                  if (recommendation.type === 'insert_text') {
                    const currentContent = formik.values.content
                    const newContent = recommendation.position === 'end'
                      ? currentContent + recommendation.text
                      : recommendation.text + currentContent
                    formik.setFieldValue('content', newContent)
                  }
                }}
              />

              {/* Post insights */}
              <PostComposerInsights
                content={formik.values.content}
                mediaFiles={mediaFiles}
                visibility={formik.values.visibility}
              />
            </TabsContent>


      {/* Add link preview section */}
      {linkPreviewLoading && (
        <div className="p-3 bg-gray-50 rounded border border-gray-200">
          <p>Loading preview...</p>
        </div>
      )}

      {linkPreviewError && (
        <div className="p-3 bg-red-50 rounded border border-red-200 text-red-600 text-sm">
          {linkPreviewError}
        </div>
      )}

      {linkPreview && (
        <div className="mt-3 border rounded-lg overflow-hidden bg-gray-50 relative">
          <button
            onClick={clearLinkPreview}
            className="absolute top-2 right-2 p-1 rounded-full bg-gray-200 hover:bg-gray-300 z-10"
            aria-label="Remove preview"
          >
            ✕
          </button>
          
          {linkPreview.image && (
            <div className="w-full h-40 bg-gray-200 overflow-hidden">
              <img 
                src={linkPreview.image} 
                alt="Preview" 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}
          
          <div className="p-3">
            <p className="text-xs text-gray-500 mb-1">{linkPreview.domain}</p>
            <h4 className="font-medium text-sm line-clamp-2">{linkPreview.title}</h4>
            {linkPreview.description && (
              <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                {linkPreview.description}
              </p>
            )}
            <a 
              href={linkPreview.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 text-xs mt-1 inline-block"
            >
              {linkPreview.url}
            </a>
          </div>
        </div>
      )}


            <TabsContent value="media" className="space-y-4 mt-6">
              <MediaUploader mediaFiles={mediaFiles} onMediaFilesChange={setMediaFiles} />
            </TabsContent>

            <TabsContent value="poll" className="space-y-4 mt-6">
              <PollCreator pollOptions={pollOptions} onPollOptionsChange={setPollOptions} />
            </TabsContent>

            <TabsContent value="event" className="space-y-4 mt-6">
              <EventCreator eventDetails={eventDetails} onEventDetailsChange={setEventDetails} />
            </TabsContent>
          </Tabs>

          {/* Settings */}
          <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700">Allow comments on this post</span>
              <Switch
                checked={formik.values.allowComments}
                onCheckedChange={(checked) => formik.setFieldValue("allowComments", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700">Allow reactions on this post</span>
              <Switch
                checked={formik.values.allowReactions}
                onCheckedChange={(checked) => formik.setFieldValue("allowReactions", checked)}
              />
            </div>
          </div>

          {/* Error Message */}
          {composerError && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                <p className="text-sm text-red-700">{composerError}</p>
              </div>
            </div>
          )}
        {/* AI Suggestions Panel */}
        </div>
      </div>

      {/* Footer */}
      <PostComposerFooter
        charCount={charCount}
        isOverLimit={isOverLimit}
        canPost={canPost()}
        isLoading={composerLoading}
        onSubmit={formik.handleSubmit}
        onCancel={onClose}
      />
    </div>
  )
}

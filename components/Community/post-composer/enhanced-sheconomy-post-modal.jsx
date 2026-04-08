"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { getFirstUrlPreview, getCachedUrlPreview } from "@/lib/utils/url-preview-utils"
import VideoEmbedPlayer from "@/components/ui/video-embed-player"
import MentionInput from "@/components/ui/mention-input"
import HashtagSuggestions from "@/components/ui/hashtag-suggestions"
import { useRouter } from "next/navigation"
import { getCorrectSlugForUser } from "@/lib/utils/profileSlug"
import { 
  Image, 
  Video, 
  Globe, 
  Users, 
  Lock,
  Smile,
  AtSign,
  Hash,
  MapPin,
  ShoppingBag,
  Brain,
  Trash2,
  Check,
  Briefcase,
  AlertCircle,
  ChevronDown,
  Plus,
  Clock,
  BarChart3,
  Calendar,
  X,
  Sliders,
  PartyPopper,
  Sparkles,
  Search,
  FileText
} from "lucide-react"
import LinkedInArticleEditor from "@/components/ui/linkedin-article-editor"
import EventCreator from "@/components/Community/feed/post-composer/event-creator"
import EmojiPicker from 'emoji-picker-react'
import Schedulemodel from "@/components/Community/post-composer/schedule-modal"
import AIInlineSuggestions from "@/components/Community/post-composer/ai-inline-suggestions"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import InstagramImageEditor from "@/components/Community/post-composer/instagram-image-editor"
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import useFeedStore from "@/stores/community/feed-store"
import useAuthStore from "@/stores/authStore"
import useProfileStore from '@/stores/profilesStore'
import useFollowStore from '@/stores/realtime-follow-store'
import { useRealtimeMutations } from "@/hooks/useRealtimeData"
import { useToast } from "@/hooks/use-toast"
import aiSuggestionService from "@/lib/services/ai-suggestion-service"
import mediaUploadService from "@/lib/services/media-upload-service"
import { listingService } from "@/lib/services/shared/listing-service"
import LinkedInCelebrationModal from "@/components/Community/post-composer/linkedin-celebration-modal"
import AIPostCreator from "@/components/Community/post-composer/ai-post-creator"

import SHEconomyEventModal from "@/components/Community/events/SHEconomyEventModal"
import LocationPickerModal from "@/components/Community/post-composer/location-picker-modal"
import { supabase } from '@/lib/supabase'
// Visibility options
const visibilityOptions = [
  {
    value: "public",
    icon: Globe,
    label: "Anyone",
    description: "Visible to anyone on or off the platform"
  },
  {
    value: "connections",
    icon: Users,
    label: "Connections only",
    description: "Visible to your connections"
  },
  {
    value: "private",
    icon: Lock,
    label: "Only you",
    description: "Only visible to you"
  }
]


export default function EnhancedSHEconomyPostModal({ isOpen, onClose, onPost, groupContext, companyId, companyName, initialPostType = "thought" }) {
  // Remove old API-based link preview from store
  // const { composerError, clearComposerError, linkPreview, linkPreviewLoading, linkPreviewError, fetchLinkPreview, clearLinkPreview } = useFeedStore()
  const { composerError, clearComposerError } = useFeedStore()
  const { user, profile } = useAuthStore()
  const { createPost, createPostWithPoll, isSubmitting } = useRealtimeMutations()
  const { toast } = useToast()
   const router = useRouter()
  const [isNavigating, setIsNavigating] = useState(false)
  // Local state for instant link preview (no API needed!)
  const [linkPreview, setLinkPreview] = useState(null)
  
  const [selectedServices, setSelectedServices] = useState([])
  const [showImageEditor, setShowImageEditor] = useState(false)
  const [selectedMediaForEditing, setSelectedMediaForEditing] = useState(null)
  const [showEventCreator, setShowEventCreator] = useState(false)
const [eventDetails, setEventDetails] = useState({
  title: "",
  date: "",
  time: "",
  location: "",
  description: ""
})
  // Core state
  const [content, setContent] = useState("")
  const [visibility, setVisibility] = useState("public")
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showAISuggestions, setShowAISuggestions] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState([])
  const [currentSuggestion, setCurrentSuggestion] = useState("")
  const [mentions, setMentions] = useState([])
  const [hashtags, setHashtags] = useState([])
  const [showMentionDropdown, setShowMentionDropdown] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionResults, setMentionResults] = useState([])
  const [mentionLoading, setMentionLoading] = useState(false)
  const [mentionIndex, setMentionIndex] = useState(0)
  const [showHashtagDropdown, setShowHashtagDropdown] = useState(false)
  const [showScheduleModal, setShowScheduleModal] = useState(false)
  const [scheduledAt, setScheduledAt] = useState(null)
  const [selectedPostType, setSelectedPostType] = useState(initialPostType) // "thought", "poll", "article"
  const [selectedOccasion, setSelectedOccasion] = useState(null) // New state for occasion
  const [articleTitle, setArticleTitle] = useState("") // Article title for article posts
  const [showCelebrationModal, setShowCelebrationModal] = useState(false)
  const [showAICreator, setShowAICreator] = useState(false)

  const [showEventModal, setShowEventModal] = useState(false)
  const [showLocationModal, setShowLocationModal] = useState(false)

  // Poll state
  const [pollData, setPollData] = useState({
    question: "",
    options: ["", ""],
    duration: "1day",
    allowMultiple: false
  })

  // Event state
  const [eventData, setEventData] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    description: ""
  })

  // Emoji
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const emojiPickerRef = useRef(null)
  const textareaRef = useRef(null)
  const mentionSearchRef = useRef(null)
  const { allProfiles = [] } = useProfileStore()
  const { following = [] } = useFollowStore()

  // Media
  const [mediaFiles, setMediaFiles] = useState([])
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const fileInputRef = useRef(null)
  const videoInputRef = useRef(null)

  // Optional context attachments
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [selectedProducts, setSelectedProducts] = useState([])
  
  // Product/Service listing states
  const [showProductModal, setShowProductModal] = useState(false)
  const [showServiceModal, setShowServiceModal] = useState(false)
  const [userProducts, setUserProducts] = useState([])
  const [userServices, setUserServices] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [loadingServices, setLoadingServices] = useState(false)
  const [productSearchQuery, setProductSearchQuery] = useState('')
  const [serviceSearchQuery, setServiceSearchQuery] = useState('')
  const [vendorCurrency, setVendorCurrency] = useState('USD')
  const [currencySymbol, setCurrencySymbol] = useState('$')


  // ✅ Company context
  const companyContext = companyId ? {
    id: companyId,
    name: companyName,
    type: 'company'
  } : null
  // ✅ Combined context - priority: company > group
  const postContext = companyContext || groupContext
  useEffect(() => {
    if (isOpen && postContext) {
      // ✅ Set appropriate visibility for company/group posts
      setVisibility("public");
    }
  }, [isOpen, postContext]);

  // ✅ Group-specific visibility options
 const getVisibilityOptions = () => {
    if (postContext) {
      const contextName = postContext.name;
      const contextType = postContext.type === 'company' ? 'Company' : 'Group';
      
      return [
        {
          value: "public",
          icon: Globe,
          label: `Anyone + ${contextType}`,
          description: `Visible to everyone and ${contextName} ${contextType.toLowerCase()} members`
        },
        {
          value: "connections", 
          icon: Users,
          label: `Connections + ${contextType}`,
          description: `Visible to your connections and ${contextName} ${contextType.toLowerCase()} members`
        }
      ];
    }
    return visibilityOptions;
  };

  const currentVisibilityOptions = getVisibilityOptions();

  // Effects: click outside emoji
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Auto link preview with instant client-side extraction (no API calls!)
  useEffect(() => {
    // Debounce for smooth typing experience
    const timeoutId = setTimeout(() => {
      const urlRegex = /(https?:\/\/[^\s]+)/g
      const urls = content.match(urlRegex)
      
      if (urls && urls.length > 0) {
        const url = urls[0]
        
        // Instant preview generation - no API call needed!
        if (!linkPreview || linkPreview.url !== url) {
          const preview = getCachedUrlPreview(url)
          setLinkPreview(preview)
        }
      } else if (linkPreview) {
        setLinkPreview(null)
      }
    }, 400) // Reduced from 800ms since it's instant now!
    
    // Cleanup timeout on content change
    return () => clearTimeout(timeoutId)
  }, [content, linkPreview])



  // AI suggestions
  useEffect(() => {
    if (isOpen) {
      const userProfile = {
        industry: profile?.industry || 'Technology',
        company: profile?.company,
        role: profile?.headline || 'Professional'
      }
      const context = { postType: selectedPostType, industry: userProfile.industry, role: userProfile.role }
      const suggestions = aiSuggestionService.getPersonalizedSuggestions(userProfile, context)
      setAiSuggestions(suggestions)
    }
  }, [isOpen, profile, selectedPostType])

  // Update post type when initialPostType changes
  useEffect(() => {
    if (isOpen && initialPostType !== selectedPostType) {
      setSelectedPostType(initialPostType)
    }
  }, [isOpen, initialPostType])

  // Image editor open function
  const openImageEditor = (mediaFile) => {
    setSelectedMediaForEditing(mediaFile)
    setShowImageEditor(true)
  }

  // Image editor save handler
  const handleImageEditSave = (editedImage) => {
    setMediaFiles(prev => prev.map(file => 
      file.id === selectedMediaForEditing.id 
        ? { ...file, ...editedImage, edited: true }
        : file
    ))
    setShowImageEditor(false)
    setSelectedMediaForEditing(null)
  }


  const handlePollToContentSwitch = () => {
    setSelectedPostType("thought")
  }

  const handleEventToContentSwitch = () => {
    setSelectedPostType("thought")
  }

  // Fetch user's products from database
  const fetchUserProducts = async () => {
    setLoadingProducts(true)
    try {
      console.log('🔍 Fetching products with type: physical')
      const result = await listingService.getMyListings({
        listing_type: 'physical', // Products are physical listings
        is_active: true,
        limit: 50
      })
      
      console.log('📦 Products fetch result:', result)
      
      if (result.success) {
        setUserProducts(result.listings || [])
        console.log('📦 Loaded products count:', result.listings?.length || 0)
        
        // Extract currency from first product's shop data
        if (result.listings && result.listings.length > 0 && result.listings[0].shop) {
          const shopCurrency = result.listings[0].shop.shop_currency || 'USD'
          console.log('📦 Product Shop Currency:', shopCurrency, 'from shop:', result.listings[0].shop)
          setVendorCurrency(shopCurrency)
          setCurrencySymbol(getCurrencySymbol(shopCurrency))
        }
      } else {
        console.error('❌ Product fetch error:', result.error)
        toast({
          title: "Error fetching products",
          description: result.error || "Could not load your products",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error("Error fetching products:", error)
      toast({
        title: "Error",
        description: "Failed to load products",
        variant: "destructive"
      })
    } finally {
      setLoadingProducts(false)
    }
  }

  // Fetch user's services from database
  const fetchUserServices = async () => {
    setLoadingServices(true)
    try {
      console.log('🔍 Fetching services with type: service')
      const result = await listingService.getMyListings({
        listing_type: 'service', // Services are service listings
        is_active: true,
        limit: 50
      })
      
      console.log('💼 Services fetch result:', result)
      
      if (result.success) {
        setUserServices(result.listings || [])
        console.log('💼 Loaded services count:', result.listings?.length || 0)
        
        // Extract currency from first service's shop data
        if (result.listings && result.listings.length > 0 && result.listings[0].shop) {
          const shopCurrency = result.listings[0].shop.shop_currency || 'USD'
          console.log('💼 Service Shop Currency:', shopCurrency, 'from shop:', result.listings[0].shop)
          setVendorCurrency(shopCurrency)
          setCurrencySymbol(getCurrencySymbol(shopCurrency))
        }
      } else {
        console.error('❌ Service fetch error:', result.error)
        toast({
          title: "Error fetching services",
          description: result.error || "Could not load your services",
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error("Error fetching services:", error)
      toast({
        title: "Error",
        description: "Failed to load services",
        variant: "destructive"
      })
    } finally {
      setLoadingServices(false)
    }
  }

  // Helper function to get currency symbol
  const getCurrencySymbol = (currency) => {
    const symbols = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥',
      'INR': '₹',
      'AUD': 'A$',
      'CAD': 'C$',
      'CHF': 'Fr',
      'CNY': '¥',
      'SEK': 'kr',
      'NZD': 'NZ$'
    }
    return symbols[currency] || '$'
  }

  // Handle opening product modal
  const handleOpenProductModal = () => {
    setShowProductModal(true)
    if (userProducts.length === 0) {
      fetchUserProducts()
    }
  }

  // Handle opening service modal
  const handleOpenServiceModal = () => {
    setShowServiceModal(true)
    if (userServices.length === 0) {
      fetchUserServices()
    }
  }

  // Poll functions
  const addPollOption = () => {
    if (pollData.options.length < 4) {
      setPollData(prev => ({
        ...prev,
        options: [...prev.options, ""]
      }))
    }
  }

  const removePollOption = (index) => {
    if (pollData.options.length > 2) {
      setPollData(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index)
      }))
    }
  }

  const updatePollOption = (index, value) => {
    setPollData(prev => ({
      ...prev,
      options: prev.options.map((option, i) => i === index ? value : option)
    }))
  }

  // Helpers
  const extractMentionsAndHashtags = useCallback((text) => {
    const mentionMatches = text.match(/@[\w]+/g) || []
    const hashtagMatches = text.match(/#[\w]+/g) || []
    setMentions(mentionMatches.map(m => m.substring(1)))
    setHashtags(hashtagMatches.map(h => h.substring(1)))
  }, [])

  const handleContentChange = (e) => {
    const v = e.target.value
    setContent(v)
    extractMentionsAndHashtags(v)
    detectMentionAtCaret()

    // Detect common greeting phrases for AI suggestions (Facebook/LinkedIn style)
    const lowerV = v.toLowerCase()
    const hasGreetingPhrase = /happy\s+birthday|congratulation|congrats|welcome|best\s+wishes|proud\s+to|excited\s+to|thrilled\s+to|glad\s+to/.test(lowerV)
    setShowAISuggestions(hasGreetingPhrase && selectedPostType === "thought" && v.length > 3)
  }

  const detectMentionAtCaret = () => {
    const ta = textareaRef.current
    if (!ta) return
    const pos = ta.selectionStart
    const text = ta.value
    // find start of current token
    let i = pos - 1
    while (i >= 0) {
      const ch = text[i]
      if (ch === '@') { break }
      if (/\s|\n/.test(ch)) { i = -1; break }
      i--
    }
    if (i >= 0 && text[i] === '@') {
      const q = text.substring(i + 1, pos)
      setMentionQuery(q)
      setShowMentionDropdown(true)
      performMentionSearch(q)
    } else {
      setShowMentionDropdown(false)
      setMentionQuery('')
    }
  }

  const performMentionSearch = (q) => {
    if (mentionSearchRef.current) clearTimeout(mentionSearchRef.current)
    setMentionLoading(true)
    
    mentionSearchRef.current = setTimeout(async () => {
      try {
        // Don't search if query is too short (consistent with API)
        if (!q || q.length < 2) {
          setMentionResults([])
          setMentionLoading(false)
          return
        }
        
        // Use the mentions API for consistent behavior (no AI suggestions)
        const response = await fetch(`/api/mentions?q=${encodeURIComponent(q)}`)
        const data = await response.json()
        
        // Transform API response to match expected format
        const results = (data.users || []).map(user => ({
          id: user.id,
          username: user.username,
          full_name: user.name,
          avatar_url: user.avatar
        }))
        
        setMentionResults(results)
      } catch (err) {
        console.error('Mention search error', err)
        // Fallback to local following list only if API fails
        try {
          const candidates = (following || []).map(f => f.user).filter(Boolean)
          const lower = q.toLowerCase()
          const results = candidates.filter(p => {
            return (p.username && p.username.toLowerCase().includes(lower)) || (p.full_name && p.full_name.toLowerCase().includes(lower))
          }).slice(0, 5)
          setMentionResults(results)
        } catch (fallbackErr) {
          setMentionResults([])
        }
      } finally {
        setMentionLoading(false)
      }
    }, 300)
  }

  const handleTextareaKeyDown = (e) => {
    if (!showMentionDropdown) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setMentionIndex(i => Math.min(i + 1, (mentionResults.length || 1) - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setMentionIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      // choose current
      if (mentionResults && mentionResults.length > 0) {
        e.preventDefault()
        const chosen = mentionResults[mentionIndex] || mentionResults[0]
        if (chosen) insertMentionAtCaret(chosen.full_name || chosen.name || chosen.username || chosen.id)
      }
    } else if (e.key === 'Escape') {
      setShowMentionDropdown(false)
    }
  }

  const insertMentionAtCaret = (displayName) => {
    const ta = textareaRef.current
    if (!ta) return
    const pos = ta.selectionStart
    const text = ta.value
    // find '@' start
    let i = pos - 1
    while (i >= 0) {
      const ch = text[i]
      if (ch === '@') break
      if (/\s|\n/.test(ch)) { i = -1; break }
      i--
    }
    if (i < 0) {
      // append
      const newText = text.substring(0, pos) + `@${displayName} ` + text.substring(pos)
      setContent(newText)
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = pos + displayName.length + 2
        ta.focus()
      }, 0)
    } else {
      const before = text.substring(0, i)
      const after = text.substring(pos)
      const newText = before + `@${displayName} ` + after
      setContent(newText)
      setShowMentionDropdown(false)
      setTimeout(() => {
        const newPos = before.length + displayName.length + 2
        ta.selectionStart = ta.selectionEnd = newPos
        ta.focus()
      }, 0)
    }
    // update mentions state
    setTimeout(() => extractMentionsAndHashtags((textareaRef.current || {}).value || content), 0)
  }

  const applyAISuggestion = (suggestion) => {
    if (selectedPostType === "poll") {
      setPollData(prev => ({ ...prev, question: suggestion }))
    } else {
      setContent(suggestion)
    }
    setCurrentSuggestion(suggestion)
    setShowAISuggestions(false)
  }

  const insertMention = (displayName) => {
    if (selectedPostType === "poll") {
      setPollData(prev => ({ ...prev, question: prev.question + `@${displayName} ` }))
    } else {
      setContent(prev => prev + `@${displayName} `)
    }
    setShowMentionDropdown(false)
  }

  const insertHashtag = (tag) => {
    if (selectedPostType === "poll") {
      setPollData(prev => ({ ...prev, question: prev.question + `#${tag} ` }))
    } else {
      setContent(prev => prev + `#${tag} `)
    }
    setShowHashtagDropdown(false)
  }

  const insertEmoji = (emojiData) => {
    const textarea = textareaRef.current
    if (!textarea) return
    
    if (selectedPostType === "poll") {
      setPollData(prev => ({ ...prev, question: prev.question + emojiData.emoji }))
    } else {
      const startPos = textarea.selectionStart
      const endPos = textarea.selectionEnd
      const currentValue = textarea.value
      const newValue = currentValue.substring(0, startPos) + emojiData.emoji + currentValue.substring(endPos)
      setContent(newValue)
      setTimeout(() => {
        textarea.selectionStart = startPos + emojiData.emoji.length
        textarea.selectionEnd = startPos + emojiData.emoji.length
        textarea.focus()
      }, 0)
    }
    setShowEmojiPicker(false)
  }

  // Event creation handler
  const handleEventCreated = (eventData) => {
    // Create a post with event data
    const eventContent = `🎉 I'm hosting an event: ${eventData.eventName}

📅 ${new Date(eventData.startDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })} at ${new Date(`2000-01-01T${eventData.startTime}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })}

${eventData.description ? eventData.description + '\n\n' : ''}${eventData.eventType === 'online' ? '💻 Online Event' : '📍 ' + eventData.location}

#Event #Networking #Community`

    setContent(eventContent)
    setSelectedPostType("thought")
    setShowEventModal(false)

    toast({
      title: "Event details added to post",
      description: "Your event information has been added to the post. You can edit it before publishing."
    })
  }

  // Occasion selection handler
  const handleOccasionSelect = (occasion) => {
    setSelectedOccasion(occasion)
    setSelectedPostType("celebration")
    
    // Use the generated content from the occasion (not the template object)
    const occasionContent = occasion.content || occasion.title || ''
    setContent(occasionContent)
    
    // If there's an uploaded image, add it to media files
    if (occasion.uploadedImage) {
      const imageFile = {
        id: Math.random().toString(36).substr(2, 9),
        type: 'image',
        url: occasion.uploadedImage.url,
        preview: occasion.uploadedImage.preview,
        uploaded: true,
        uploading: false,
        isTemplate: occasion.uploadedImage.isTemplate || false
      }
      setMediaFiles(prev => [...prev, imageFile])
    }
    
    setShowCelebrationModal(false)
  }

  const handleFileUpload = useCallback(async (files, type = "image") => {
    if (!files || files.length === 0) return
    
    setUploadingMedia(true)
    try {
      const fileArray = Array.from(files)
      const newFiles = fileArray.map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        type,
        preview: type === "image" ? URL.createObjectURL(file) : type === "video" ? URL.createObjectURL(file) : null,
        uploaded: false,
        uploading: true,
        progress: 0
      }))

      setMediaFiles(prev => [...prev, ...newFiles])

      const uploadPromises = newFiles.map(async (fileData) => {
        try {
          const result = await mediaUploadService.uploadFile(
            fileData.file,
            type,
            (progress) => {
              console.log(`Upload progress for ${fileData.file.name}:`, progress)
              setMediaFiles(prev => prev.map(item => 
                item.id === fileData.id ? { ...item, progress } : item
              ))
            },
            'posts'
          )

          if (result && result.success && result.url) {
            setMediaFiles(prev => prev.map(item => 
              item.id === fileData.id ? { 
                ...item, 
                uploaded: true, 
                uploading: false, 
                url: result.url, 
                path: result.path, 
                bucket: result.bucket,
                error: null
              } : item
            ))
            return { success: true, id: fileData.id, result }
          } else {
            throw new Error(result?.error || 'Upload failed - no URL returned')
          }
        } catch (error) {
          console.error('File upload error:', error)
          setMediaFiles(prev => prev.map(item => 
            item.id === fileData.id ? { 
              ...item, 
              uploaded: false, 
              uploading: false, 
              error: error.message || 'Upload failed'
            } : item
          ))
          return { success: false, id: fileData.id, error: error.message || 'Upload failed' }
        }
      })

      const results = await Promise.all(uploadPromises)
      const successCount = results.filter(r => r.success).length
      const failCount = results.filter(r => !r.success).length
      
      if (successCount > 0) {
        toast({ 
          title: "Media uploaded", 
          description: `${successCount} file(s) uploaded successfully${failCount > 0 ? `, ${failCount} failed` : ''}` 
        })
      }
      if (failCount > 0) {
        const failedResults = results.filter(r => !r.success)
        toast({ 
          title: "Upload failed", 
          description: failedResults[0]?.error || "Some uploads failed. Please try again.", 
          variant: "destructive" 
        })
      }
    } catch (error) {
      console.error('Upload process error:', error)
      toast({ 
        title: "Upload failed", 
        description: error.message || "Upload process failed. Please try again.", 
        variant: "destructive" 
      })
    } finally {
      setUploadingMedia(false)
    }
  }, [toast])

  const handleMediaFiles = useCallback(async (files) => {
    if (!files || files.length === 0) return
    
    const fileArray = Array.from(files)
    
    // Process files and determine their type
    for (const file of fileArray) {
      const type = file.type.startsWith('image/') ? 'image' : 
                   file.type.startsWith('video/') ? 'video' : 'image'
      await handleFileUpload([file], type)
    }
  }, [handleFileUpload])

  const removeMediaFile = useCallback(async (fileId) => {
    setMediaFiles(prev => {
      const file = prev.find(f => f.id === fileId)
      if (file?.preview) URL.revokeObjectURL(file.preview)
      if (file?.uploaded && file?.path && file?.bucket) {
        mediaUploadService.deleteFile(file.path, file.bucket).catch(() => {})
      }
      return prev.filter(f => f.id !== fileId)
    })
  }, [])

// Add this function after all useState declarations
const handleAvatarClick = async (e) => {
  e.stopPropagation()
  e.preventDefault()
  
  if (!user?.id) {
    console.warn("No user ID found")
    return
  }
  
  const fullName = profile?.full_name || user?.user_metadata?.full_name
  
  if (!fullName) {
    router.push(`/profile/${user.id}`)
    return
  }
  
  setIsNavigating(true)
  try {
    const slug = await getCorrectSlugForUser(fullName, user.id)
    if (slug) {
      router.push(`/profile/${slug}`)
    } else {
      router.push(`/profile/${user.id}`)
    }
  } catch (error) {
    console.error("Navigation error:", error)
    router.push(`/profile/${user.id}`)
  } finally {
    setIsNavigating(false)
  }
}
const handleSubmit = async () => {
  try {
    const uploadedFiles = mediaFiles.filter(f => f.uploaded && f.url)
    const imageUrls = uploadedFiles.filter(f => f.type === 'image').map(f => f.url)
    const videoUrls = uploadedFiles.filter(f => f.type === 'video').map(f => f.url)
    const mediaUrls = uploadedFiles.filter(f => f.type !== 'image' && f.type !== 'video').map(f => f.url)
    
    const hasEventDetails = eventDetails.title || eventDetails.date || eventDetails.time
    
    let result

    console.log('🔍 DEBUG Company/Group Post Data:', {
      postContext: postContext,
      company_id: companyId,
      group_id: groupContext ? groupContext.id : null,
      context_type: postContext?.type,
      context_name: postContext?.name,
      visibility: visibility,
      content_length: content.trim().length,
      postType: selectedPostType,
      user_id: user?.id,
      mentions_before_fix: mentions // ✅ Debug original mentions
    })

    // ✅ FIX: Convert mention names to user IDs
    const fixedMentions = await Promise.all(
      mentions.map(async (mention) => {
        // If it's already a UUID, keep it
        if (typeof mention === 'string' && mention.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
          return mention;
        }
        
        // If it's a username/name, find the user ID
        console.log('🔍 Looking up user ID for mention:', mention);
        
        try {
          // Search in local profiles first
          const localUser = allProfiles.find(p => 
            p.full_name === mention || 
            p.username === mention ||
            (p.full_name && p.full_name.toLowerCase().includes(mention.toLowerCase())) ||
            (p.username && p.username.toLowerCase().includes(mention.toLowerCase()))
          );
          
          if (localUser) {
            console.log('✅ Found user in local profiles:', localUser.id, localUser.full_name);
            return localUser.id;
          }
          
          // If not found locally, search via API
          const response = await fetch(`/api/mentions?q=${encodeURIComponent(mention)}`);
          const data = await response.json();
          
          if (data.users && data.users.length > 0) {
            const apiUser = data.users[0];
            console.log('✅ Found user via API:', apiUser.id, apiUser.name);
            return apiUser.id;
          }
          
          console.warn('❌ User not found for mention:', mention);
          return null; // Return null for users not found
        } catch (error) {
          console.error('Error looking up user:', error);
          return null;
        }
      })
    );

    // Filter out null values and ensure unique IDs
    const validMentions = [...new Set(fixedMentions.filter(Boolean))];
    
    console.log('✅ Fixed mentions:', {
      original: mentions,
      fixed: validMentions
    });

    // ✅ Validate user ID is a valid UUID
    if (!user?.id || typeof user.id !== 'string' || !user.id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
      console.error('❌ INVALID USER ID:', user?.id)
      toast({
        title: "Authentication error",
        description: "Please log in again",
        variant: "destructive"
      })
      return
    }

    const validVisibility = visibility;

    if (selectedPostType === "poll") {
      if (!pollData.question.trim() || pollData.options.some(opt => !opt.trim())) {
        toast({
          title: "Poll incomplete",
          description: "Please add a question and fill all poll options",
          variant: "destructive"
        })
        return
      }

      // Poll के लिए service use करें
      const pollPostData = {
        user_id: user.id,
        content: content.trim(),
        visibility: validVisibility,
        postType: selectedPostType,
        company_id: companyId || null,
        group_id: groupContext ? groupContext.id : null,
        imageUrls,
        videoUrls,
        mediaUrls,
        tags: hashtags,
        mentions: validMentions, // ✅ Use fixed mentions
        question: pollData.question,
        options: pollData.options,
        duration: pollData.duration,
        allowMultiple: pollData.allowMultiple
      }

      console.log('📊 DEBUG Poll Post Data:', pollPostData)
      result = await createPostWithPoll(pollPostData)
    } else {
      // ✅ SMART DATABASE INSERT - Company/Group support
      console.log('🔄 USING SMART DB INSERT FOR COMPANY/GROUP POST')
      
      // Base post data with guaranteed columns
      const basePostData = {
        user_id: user.id,
        content: content.trim(),
        visibility: validVisibility,
        post_type: selectedPostType,
        company_id: companyId || null,
        group_id: groupContext ? groupContext.id : null,
        image_urls: imageUrls.length > 0 ? imageUrls : null,
        video_urls: videoUrls.length > 0 ? videoUrls : null,
        media_urls: mediaUrls.length > 0 ? mediaUrls : null,
        tags: hashtags.length > 0 ? hashtags : null,
        mentions: validMentions.length > 0 ? validMentions : null // ✅ Use fixed mentions
      }

      // ✅ Validate all UUID fields
      const validateUUIDFields = (data) => {
        const uuidFields = ['user_id', 'company_id', 'group_id'];
        const uuidArrayFields = ['mentions'];
        const issues = [];
        
        uuidFields.forEach(field => {
          if (data[field] && typeof data[field] === 'string' && !data[field].match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
            issues.push(`Field "${field}" has invalid UUID: "${data[field]}"`);
          }
        });

        // Validate mentions array
        uuidArrayFields.forEach(field => {
          if (data[field] && Array.isArray(data[field])) {
            data[field].forEach((item, index) => {
              if (item && typeof item === 'string' && !item.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
                issues.push(`Field "${field}[${index}]" has invalid UUID: "${item}"`);
              }
            });
          }
        });
        
        return issues;
      };

      const uuidIssues = validateUUIDFields(basePostData);
      if (uuidIssues.length > 0) {
        console.error('❌ UUID VALIDATION FAILED:', uuidIssues);
        
        // If mentions are the only issue, try without them
        const onlyMentionIssues = uuidIssues.every(issue => issue.includes('mentions'));
        if (onlyMentionIssues) {
          console.log('🔄 Removing mentions due to UUID issues');
          basePostData.mentions = null;
        } else {
          throw new Error('Invalid user data format');
        }
      }

      // ✅ Add optional columns only if they exist in database
      const extendedPostData = {
        ...basePostData,
        ...(selectedLocation && { 
          location_data: typeof selectedLocation === 'object' ? JSON.stringify(selectedLocation) : selectedLocation 
        }),
        ...(selectedProducts.length > 0 && { 
          products_data: Array.isArray(selectedProducts) ? JSON.stringify(selectedProducts) : selectedProducts 
        }),
        ...(selectedServices.length > 0 && { 
          services_data: Array.isArray(selectedServices) ? JSON.stringify(selectedServices) : selectedServices 
        }),
        ...(selectedOccasion && { 
          occasion_data: typeof selectedOccasion === 'object' ? JSON.stringify(selectedOccasion) : selectedOccasion 
        }),
        ...(hasEventDetails && { 
          event_details: typeof eventDetails === 'object' ? JSON.stringify(eventDetails) : eventDetails 
        }),
        ...(linkPreview && { 
          link_preview_data: typeof linkPreview === 'object' ? JSON.stringify(linkPreview) : linkPreview 
        })
      }

      console.log('📝 DEBUG Extended Post Data:', {
        ...extendedPostData,
        user_id: `[UUID: ${extendedPostData.user_id}]`,
        company_id: extendedPostData.company_id ? `[UUID: ${extendedPostData.company_id}]` : null,
        group_id: extendedPostData.group_id ? `[UUID: ${extendedPostData.group_id}]` : null,
        mentions: extendedPostData.mentions ? extendedPostData.mentions.map(id => `[UUID: ${id}]`) : null
      })

      try {
        // First attempt: Try with all columns
        let finalPostData = null;
        
        const { data: directPost, error: directError } = await supabase
          .from('posts')
          .insert([extendedPostData])
          .select(`
            *,
            profiles:user_id (
              id,
              full_name,
              avatar_url,
              headline,
              bio,
              username
            ),
            companies:company_id (
              id,
              name,
              logo_url
            )
          `)
          .single()

        if (directError) {
          console.error('❌ DIRECT DB INSERT ERROR:', directError)
          
          // Second attempt: Try with only base columns (without mentions if they're problematic)
          console.log('🔄 RETRYING WITH BASE COLUMNS ONLY (without mentions)')
          const retryData = { ...basePostData };
          if (uuidIssues.some(issue => issue.includes('mentions'))) {
            retryData.mentions = null;
          }
          
          const { data: retryPost, error: retryError } = await supabase
            .from('posts')
            .insert([retryData])
            .select(`
              *,
              profiles:user_id (
                id,
                full_name,
                avatar_url,
                headline,
                bio,
                username
              ),
              companies:company_id (
                id,
                name,
                logo_url
              )
            `)
            .single()

          if (retryError) {
            console.error('❌ RETRY DB INSERT ERROR:', retryError)
            throw new Error('Database insert failed: ' + (retryError.message || 'Unknown error'))
          } else {
            console.log('✅ RETRY DB INSERT SUCCESS - Using base columns only')
            finalPostData = retryPost
          }
        } else {
          console.log('✅ DIRECT DB INSERT SUCCESS')
          finalPostData = directPost
        }

        if (!finalPostData) {
          throw new Error('No post data returned from database')
        }
        
        // Format response
        result = { 
          success: true, 
          data: { 
            ...finalPostData, 
            companyId: finalPostData.company_id,
            groupId: finalPostData.group_id,
            author: {
              name: finalPostData.profiles?.full_name || 'User',
              avatar: finalPostData.profiles?.avatar_url || '/placeholder.svg',
              headline: finalPostData.profiles?.headline || finalPostData.profiles?.bio || 'Community Member'
            },
            company: finalPostData.companies ? {
              id: finalPostData.companies.id,
              name: finalPostData.companies.name,
              logo: finalPostData.companies.logo_url
            } : null,
            stats: { reactions: 0, comments: 0, views: 0, reposts: 0 },
            reactionCounts: {},
            userReaction: null,
            isOwner: true,
            poll: null,
            tags: finalPostData.tags || [],
            mentions: finalPostData.mentions || [],
            location: selectedLocation,
            products: selectedProducts,
            services: selectedServices,
            occasion: selectedOccasion,
            eventDetails: hasEventDetails ? eventDetails : null,
            linkPreview: linkPreview
          } 
        }
      } catch (dbError) {
        console.error('❌ DATABASE INSERT FAILED:', dbError)
        
        // Final fallback to service
        const servicePostData = {
          user_id: user.id,
          content: content.trim(),
          visibility: validVisibility,
          postType: selectedPostType,
          company_id: companyId || null,
          group_id: groupContext ? groupContext.id : null,
          imageUrls,
          videoUrls,
          mediaUrls,
          tags: hashtags,
          mentions: validMentions, // ✅ Use fixed mentions
          location: selectedLocation,
          products: selectedProducts,
          services: selectedServices,
          occasion: selectedOccasion,
          eventDetails: hasEventDetails ? eventDetails : null,
          linkPreview: linkPreview
        }

        console.log('🔄 FINAL FALLBACK: Using service method')
        result = await createPost(servicePostData)
      }
    }

    // ✅ DEBUG: Check the response
    console.log('✅ DEBUG Post Creation Result:', {
      success: result?.success,
      data: result?.data,
      error: result?.error
    })

    if (result?.success) {
      toast({
        title: "Post published!",
        description: postContext 
          ? `Your post has been shared in ${postContext.name}`
          : "Your post has been shared with your network"
      })
      
      resetForm()
      if (onPost) onPost(result.data)
      onClose()
    } else {
      throw new Error(result?.error || "Failed to create post")
    }
  } catch (error) {
    console.error("❌ FINAL ERROR creating post:", error)
    toast({ 
      title: "Failed to publish", 
      description: error.message || "Something went wrong. Please try again.", 
      variant: "destructive" 
    })
  }
}

  const resetForm = () => {
    setContent("")
    setArticleTitle("")
    setPollData({ question: "", options: ["", ""], duration: "1day", allowMultiple: false })
    setEventData({ title: "", date: "", time: "", location: "", description: "" })
    setSelectedPostType("thought")
    setVisibility("public")
    setMediaFiles([])
    setMentions([])
    setHashtags([])
    setSelectedLocation(null)
    setSelectedProducts([])
    setSelectedServices([])
    setSelectedOccasion(null) // Reset occasion
      setShowEventCreator(false) // Reset event creator
  setEventDetails({ // Reset event details
    title: "",
    date: "",
    time: "",
    location: "",
    description: ""
  })
    setShowAdvanced(false)
  }

  const characterCount = selectedPostType === "poll" ? pollData.question.length : 
                        selectedPostType === "article" ? articleTitle.length + content.length :
                        content.length
  const characterLimit = 3000
  const isNearLimit = characterCount > characterLimit * 0.8
  const isOverLimit = characterCount > characterLimit

  const SelectedVisibilityIcon = visibilityOptions.find(v => v.value === visibility)?.icon || Globe

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
         <DialogContent className="w-full h-screen rounded-none md:rounded-lg md:h-auto max-w-[767px] md:max-w-2xl lg:max-w-4xl md:max-h-[95vh] overflow-y-auto p-0 flex flex-col">
          {/* Header */}
     <DialogHeader className="px-6 py-4 border-b border-gray-200">
  <DialogTitle className="sr-only">Create a new post</DialogTitle>
  
  {/* SHEconomy-style Group Header */}
 {postContext && (
    <div className="flex items-center space-x-2 mb-4 p-3 bg-gray-50 rounded-lg border">
      <div className="flex items-center space-x-3 flex-1">
        {/* Company/Group Avatar */}
        <div className={`w-10 h-10 rounded-md flex items-center justify-center ${
          postContext.type === 'company' ? 'bg-blue-500' : 'bg-gray-300'
        }`}>
          <span className="text-white font-semibold text-sm">
            {postContext.name.charAt(0).toUpperCase()}
          </span>
        </div>
        
        {/* Company/Group Info */}
        <div className="flex-1">
          <div className="flex items-center space-x-2">
            <h4 className="font-semibold text-gray-900 text-sm">
              {postContext.name}
            </h4>
            <Badge variant="secondary" className={
              postContext.type === 'company' 
                ? "bg-blue-100 text-blue-700" 
                : "bg-gray-100 text-gray-700"
            }>
              {postContext.type === 'company' ? 'Company' : 'Group'}
            </Badge>
          </div>
          <p className="text-xs text-gray-600">
            {postContext.type === 'company' ? 'Posting to company page' : 'Posting to this group'}
          </p>
        </div>
      </div>
      
      {/* Visibility Info */}
      <div className="text-right">
        <p className="text-xs text-gray-500">
          {visibility === 'public' ? 'Anyone' : 
           visibility === 'connections' ? 'Connections' : 'Only you'}
        </p>
        <p className="text-xs text-gray-400">
          Visible to {postContext.type === 'company' ? 'company' : 'group'} members
        </p>
      </div>
    </div>
  )}

  <div className="flex items-center justify-between">
    <div className="flex items-center space-x-3">
   <button
  onClick={handleAvatarClick}
  disabled={isNavigating}
  className="block focus:outline-none cursor-pointer"
  style={{ cursor: 'pointer' }}
  aria-label={`Go to ${profile?.full_name || user?.user_metadata?.full_name || 'your'} profile`}
>
  <Avatar className={`w-12 h-12 ring-2 ring-transparent hover:ring-blue-400 transition-all duration-200 ${isNavigating ? 'opacity-50' : ''}`}>
    <AvatarImage 
      src={profile?.avatar_url || user?.user_metadata?.avatar_url || "/placeholder.svg"} 
      alt={profile?.full_name || user?.user_metadata?.full_name || "User"}
    />
    <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
      {(profile?.full_name || user?.user_metadata?.full_name || user?.email || "U").charAt(0).toUpperCase()}
    </AvatarFallback>
  </Avatar>
</button>
      
      <div className="flex-1">
        <h3 className="font-semibold text-gray-900">
          {profile?.full_name || user?.user_metadata?.full_name || "User"}
        </h3>
        
        {/* Simplified visibility dropdown for group posts */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="text-sm text-gray-600 hover:underline cursor-pointer flex items-center space-x-1">
              <span>
                {groupContext ? 
                  `Posting to ${groupContext.name}` : 
                  `Post to ${currentVisibilityOptions.find(v => v.value === visibility)?.label || 'Anyone'}`
                }
              </span>
              <ChevronDown className="w-5 h-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-80 p-4">
            <div className="space-y-4">
              <h4 className="font-semibold text-gray-900">
                {groupContext ? "Post Visibility" : "Who can see your post?"}
              </h4>
              {currentVisibilityOptions.map((option) => {
                const Icon = option.icon
                return (
                  <div
                    key={option.value}
                    onClick={() => setVisibility(option.value)}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer border transition-colors ${
                      visibility === option.value
                        ? "border-blue-600 bg-blue-50"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <Icon className="w-6 h-6 text-gray-600" />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{option.label}</p>
                      <p className="text-sm text-gray-600">{option.description}</p>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      visibility === option.value ? "border-blue-600" : "border-gray-300"
                    }`}>
                      {visibility === option.value && (
                        <div className="w-3 h-3 rounded-full bg-blue-600" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </div>

  {scheduledAt && (
    <div className="flex items-center justify-between mb-3 p-2 bg-gray-50 border rounded">
      <div className="flex items-center gap-2 text-sm text-gray-700">
        <Clock className="w-4 h-4" />
        Posting {scheduledAt.toLocaleString()}
      </div>
      <button 
        className="text-blue-600 text-sm hover:underline"
        onClick={() => setShowScheduleModal(true)}
      >
        Edit
      </button>
    </div>
  )}

  {/* Selected Occasion Display */}
  {selectedOccasion && (
    <div className={`mt-3 p-4 ${selectedOccasion.bgColor} border ${selectedOccasion.borderColor} rounded-lg`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="text-3xl">{selectedOccasion.icon}</div>
          <div>
            <h4 className={`font-semibold ${selectedOccasion.textColor}`}>Celebrating {selectedOccasion.name}</h4>
            <p className={`text-sm ${selectedOccasion.textColor} opacity-80 capitalize`}>{selectedOccasion.type}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSelectedOccasion(null)
            setSelectedPostType("thought")
            setContent("")
          }}
          className={`${selectedOccasion.textColor} hover:bg-white/50`}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )}

  {/* AI Create Button */}
  <div className="mt-3">
    <Button
      variant="outline"
      size="sm"
      onClick={() => setShowAICreator(true)}
      className="flex items-center space-x-2 text-blue-600 border-blue-200 hover:bg-blue-50"
    >
      <Brain className="w-4 h-4" />
      <span>Write with AI</span>
      <Badge variant="secondary" className="ml-1 text-xs">
        <Sparkles className="w-3 h-3 mr-1" />
        New
      </Badge>
    </Button>
  </div>
</DialogHeader>

          {/* Content */}
          <div className="px-6 py-4">
            {/* Post Type Content */}
            {selectedPostType === "poll" ? (
              <div className="space-y-4">
                {/* Poll Header with Cross Button */}
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Create Poll</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handlePollToContentSwitch}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
                
                <div>
                  <Label htmlFor="poll-question">Poll Question</Label>
                  <Input
                    id="poll-question"
                    value={pollData.question}
                    onChange={(e) => setPollData(prev => ({ ...prev, question: e.target.value }))}
                    placeholder="Ask a question..."
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label>Poll Options</Label>
                  <div className="space-y-2 mt-2">
                    {pollData.options.map((option, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Input
                          value={option}
                          onChange={(e) => updatePollOption(index, e.target.value)}
                          placeholder={`Option ${index + 1}`}
                          className="flex-1"
                        />
                        {pollData.options.length > 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePollOption(index)}
                            className="text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {pollData.options.length < 4 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addPollOption}
                      className="mt-2 text-blue-600"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add option
                    </Button>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="poll-multiple"
                      checked={pollData.allowMultiple}
                      onCheckedChange={(checked) => setPollData(prev => ({ ...prev, allowMultiple: checked }))}
                    />
                    <Label htmlFor="poll-multiple" className="text-sm">Multiple choice</Label>
                  </div>
                  
                  <Select value={pollData.duration} onValueChange={(value) => setPollData(prev => ({ ...prev, duration: value }))}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1day">1 day</SelectItem>
                      <SelectItem value="3days">3 days</SelectItem>
                      <SelectItem value="1week">1 week</SelectItem>
                      <SelectItem value="2weeks">2 weeks</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : selectedPostType === "event" ? (
              <div className="space-y-4">
                {/* Event Header with Cross Button */}
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-orange-600">Create Event</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleEventToContentSwitch}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                <div className="space-y-4">
                  {/* Event Title */}
                  <div>
                    <Label htmlFor="event-title" className="text-sm font-medium text-gray-700">Event Title *</Label>
                    <Input
                      id="event-title"
                      value={eventData.title}
                      onChange={(e) => setEventData(prev => ({...prev, title: e.target.value}))}
                      placeholder="Enter event title"
                      className="mt-1 focus:ring-orange-500 focus:border-orange-500"
                      maxLength={100}
                    />
                  </div>

                  {/* Date and Time */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="event-date" className="text-sm font-medium text-gray-700">Date *</Label>
                      <Input
                        id="event-date"
                        type="date"
                        value={eventData.date}
                        onChange={(e) => setEventData(prev => ({...prev, date: e.target.value}))}
                        className="mt-1 focus:ring-orange-500 focus:border-orange-500"
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div>
                      <Label htmlFor="event-time" className="text-sm font-medium text-gray-700">Time *</Label>
                      <Input
                        id="event-time"
                        type="time"
                        value={eventData.time}
                        onChange={(e) => setEventData(prev => ({...prev, time: e.target.value}))}
                        className="mt-1 focus:ring-orange-500 focus:border-orange-500"
                      />
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <Label htmlFor="event-location" className="text-sm font-medium text-gray-700">Location</Label>
                    <Input
                      id="event-location"
                      value={eventData.location}
                      onChange={(e) => setEventData(prev => ({...prev, location: e.target.value}))}
                      placeholder="Enter event location or URL for virtual events"
                      className="mt-1 focus:ring-orange-500 focus:border-orange-500"
                      maxLength={200}
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <Label htmlFor="event-description" className="text-sm font-medium text-gray-700">Description</Label>
                    <textarea
                      id="event-description"
                      value={eventData.description}
                      onChange={(e) => setEventData(prev => ({...prev, description: e.target.value}))}
                      placeholder="Describe your event, agenda, and what attendees can expect..."
                      className="mt-1 w-full min-h-[100px] p-3 border border-gray-300 rounded-md focus:ring-orange-500 focus:border-orange-500 resize-none"
                      maxLength={500}
                    />
                  </div>

                  {/* Event Preview */}
                  {eventData.title && (
                    <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                      <h4 className="font-medium text-orange-900 mb-3 flex items-center">
                        <Calendar className="w-4 h-4 mr-2" />
                        Event Preview
                      </h4>
                      <div className="space-y-2">
                        <h5 className="font-semibold text-lg text-gray-900">{eventData.title}</h5>
                        {(eventData.date || eventData.time) && (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {eventData.date && new Date(eventData.date).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                              {eventData.date && eventData.time && " at "}
                              {eventData.time && new Date(`2000-01-01T${eventData.time}`).toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                                hour12: true
                              })}
                            </span>
                          </div>
                        )}
                        {eventData.location && (
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <MapPin className="w-4 h-4" />
                            <span>{eventData.location}</span>
                          </div>
                        )}
                        {eventData.description && (
                          <p className="text-sm text-gray-700 mt-2 bg-white p-2 rounded border">{eventData.description}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : selectedPostType === "article" ? (
              <div className="space-y-4">
                {/* Article Header */}
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-purple-600 flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Write an Article
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedPostType("thought")}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* Article Title */}
                <div>
                  <Label htmlFor="article-title" className="text-sm font-medium text-gray-700">Article Title *</Label>
                  <Input
                    id="article-title"
                    value={articleTitle}
                    onChange={(e) => setArticleTitle(e.target.value)}
                    placeholder="Enter your article title..."
                    className="mt-1 focus:ring-purple-500 focus:border-purple-500 text-lg font-semibold"
                    maxLength={150}
                  />
                  <div className="text-xs text-gray-500 mt-1">{articleTitle.length}/150 characters</div>
                </div>

                {/* Article Content */}
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">Article Content *</Label>
                  <LinkedInArticleEditor
                    content={content}
                    onChange={setContent}
                    placeholder="Write your article content here... Share your expertise, insights, and thoughts in detail."
                    onMediaUpload={handleMediaFiles}
                    className="focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-purple-500"
                  />
                </div>

                {/* Article Media Upload Controls */}
                <div className="mt-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">Add Media to Article</Label>
                  <div className="flex items-center space-x-2">
                    {/* Photo Upload for Articles */}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={(e) => handleFileUpload(e.target.files, "image")} 
                      accept="image/*" 
                      multiple 
                      className="hidden" 
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingMedia}
                      className="flex items-center space-x-2 bg-white hover:border-purple-500 hover:text-purple-600"
                    >
                      <Image className="w-4 h-4" />
                      <span>Add Images</span>
                    </Button>

                    {/* Video Upload for Articles */}
                    <input 
                      type="file" 
                      ref={videoInputRef} 
                      onChange={(e) => handleFileUpload(e.target.files, "video")} 
                      accept="video/*" 
                      className="hidden" 
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => videoInputRef.current?.click()}
                      disabled={uploadingMedia}
                      className="flex items-center space-x-2 bg-white hover:border-purple-500 hover:text-purple-600"
                    >
                      <Video className="w-4 h-4" />
                      <span>Add Video</span>
                    </Button>

                    {uploadingMedia && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                        <span>Uploading...</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    💡 <strong>Tip:</strong> Add images, videos, and other media to enhance your article content. You can also drag and drop files directly into the editor above.
                  </p>
                  
                  {/* Article Media Preview */}
                  {mediaFiles.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-sm font-medium text-gray-700 mb-2">Article Media ({mediaFiles.length})</p>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {mediaFiles.map((file) => (
                          <div key={file.id} className="relative group">
                            <div className="aspect-square bg-white rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                              {file.type === "image" && file.preview ? (
                                <img src={file.preview} alt="Article media" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Video className="w-6 h-6 text-gray-400" />
                                </div>
                              )}
                            </div>

                            {file.uploading && (
                              <div className="absolute inset-0 bg-black bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mb-1"></div>
                                <div className="text-white text-xs">{file.progress}%</div>
                              </div>
                            )}

                            {file.error && (
                              <div className="absolute inset-0 bg-red-500 bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                                <AlertCircle className="w-4 h-4 text-white mb-1" />
                                <div className="text-white text-xs text-center px-1">Failed</div>
                              </div>
                            )}

                            {file.uploaded && (
                              <div className="absolute top-1 left-1">
                                <div className="bg-green-500 rounded-full p-0.5">
                                  <Check className="w-2 h-2 text-white" />
                                </div>
                              </div>
                            )}

                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => removeMediaFile(file.id)}
                              className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 h-6 w-6"
                              disabled={file.uploading}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
             <div className="relative overflow-visible">
  <textarea
    ref={textareaRef}
    value={content}
    onChange={handleContentChange}
    onKeyDown={handleTextareaKeyDown}
    onClick={detectMentionAtCaret}
    onKeyUp={detectMentionAtCaret}
    onFocus={detectMentionAtCaret}
    placeholder={"What do you want to talk about?"}
    className="w-full min-h-[200px] p-4 resize-none focus:outline-none text-gray-900 placeholder-gray-500"
    style={{
      fontFamily:
        "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    }}
  />

  {/* AI Suggestions for common phrases */}
  {selectedPostType === "thought" && (
    <AIInlineSuggestions
      content={content}
      show={showAISuggestions}
      onClose={() => setShowAISuggestions(false)}
      onSuggestionSelect={(suggestion) => {
        setContent(content + (content.endsWith(' ') ? '' : ' ') + suggestion)
        setShowAISuggestions(false)
        if (textareaRef.current) {
          textareaRef.current.focus()
        }
      }}
    />
  )}

  {/* Mention dropdown */}
  {showMentionDropdown && (
    <div className="absolute left-4 top-24 z-50 w-80 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden">
      <div className="p-2 text-xs text-gray-500">Mention people</div>
      <div className="max-h-48 overflow-y-auto">
        {mentionLoading ? (
          <div className="p-2">Loading...</div>
        ) : mentionResults.length === 0 ? (
          <div className="p-2 text-sm text-gray-500">No results</div>
        ) : (
          mentionResults.map((p, idx) => (
            <button
              key={p.id || p.username}
              onClick={() =>
                insertMentionAtCaret(p.full_name || p.name || p.username || p.id)
              }
              className={`w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-3 ${
                idx === mentionIndex ? "bg-gray-100" : ""
              }`}
            >
              <Avatar className="w-8 h-8">
                <AvatarImage
                  src={p.avatar_url || p.avatar || "/placeholder.svg"}
                />
                <AvatarFallback>
                  {(p.full_name || p.username || "U")
                    .charAt(0)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="text-sm font-medium">
                  {p.full_name || p.username}
                </div>
                <div className="text-xs text-gray-500">
                  @{p.username ||
                    (p.id && String(p.id).slice(0, 8))}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )}

  {/* Character Count */}
  <div className="absolute bottom-4 right-4">
    <Badge
      variant={
        isOverLimit
          ? "destructive"
          : isNearLimit
          ? "secondary"
          : "outline"
      }
      className="text-xs"
    >
      {characterCount}/{characterLimit}
    </Badge>
  </div>
</div>

            )}

{/* LinkedIn-style Hashtag Suggestions */}
{selectedPostType !== "poll" && content.length > 10 && (
  <div className="mt-4">
    <HashtagSuggestions 
      postContent={content}
      onHashtagSelect={(hashtag) => {
        const currentContent = content
        const newContent = currentContent + (currentContent.endsWith(' ') ? '' : ' ') + hashtag + ' '
        setContent(newContent)
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus()
          }
        }, 0)
      }}
      className="mb-4"
      showTrending={true}
    />
  </div>
)}

{/* Content section में Event Creator दिखाएं */}
{showEventCreator && (
  <div className="mt-4 border-t pt-4">
    <EventCreator 
      eventDetails={eventDetails}
      onEventDetailsChange={setEventDetails}
    />
  </div>
)}
            {/* Link preview (only for regular posts) - Now instant with video support! */}
            {selectedPostType !== "poll" && linkPreview && (
              <div className="mt-3">
                {/* Video embed player for video URLs */}
                {linkPreview.type === 'video' && linkPreview.embedUrl ? (
                  <div className="relative">
                    <button
                      onClick={() => setLinkPreview(null)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 hover:bg-black/70 text-white z-20 transition-colors"
                      aria-label="Remove preview"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <VideoEmbedPlayer preview={linkPreview} />
                  </div>
                ) : (
                  /* Regular link preview */
                  <div className="border rounded-lg overflow-hidden bg-gray-50 relative">
                    <button
                      onClick={() => setLinkPreview(null)}
                      className="absolute top-2 right-2 p-1 rounded-full bg-gray-200 hover:bg-gray-300 z-10"
                      aria-label="Remove preview"
                    >
                      ✕
                    </button>

                    {linkPreview.image && linkPreview.type !== 'video' && (
                      <div className="w-full h-56 bg-gray-100 overflow-hidden">
                        <img 
                          src={linkPreview.image} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.style.display = 'none' }}
                        />
                      </div>
                    )}
                    <div className="p-3">
                      <p className="text-xs text-gray-500 mb-1">{linkPreview.domain}</p>
                      <h4 className="font-medium text-sm line-clamp-2">{linkPreview.title}</h4>
                      {linkPreview.description && (
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">{linkPreview.description}</p>
                      )}
                      <a href={linkPreview.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-xs mt-1 inline-block hover:underline">
                        Visit link
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Emoji picker trigger */}
            <div className="relative mt-3" ref={emojiPickerRef}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="flex items-center space-x-2 text-gray-600 hover:text-yellow-600"
              >
                <Smile className="w-5 h-5" />
                <span className="text-sm">Emoji</span>
              </Button>
              {showEmojiPicker && (
                <div className="absolute bottom-full left-0 z-50 max-w-[90vw] sm:max-w-none">
                  <EmojiPicker 
                    onEmojiClick={insertEmoji}
                    width={typeof window !== 'undefined' && window.innerWidth < 640 ? Math.min(280, window.innerWidth - 40) : 300}
                    height={typeof window !== 'undefined' && window.innerWidth < 640 ? 300 : 400}
                    searchDisabled={false}
                    skinTonesDisabled
                    previewConfig={{ showPreview: false }}
                  />
                </div>
              )}
            </div>

            {/* Media Files Display */}
            {mediaFiles.length > 0 && (
              <div className="mt-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {mediaFiles.map((file, index) => (
                    <div key={file.id} className="relative group">
                      <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                        {file.type === "image" && file.preview ? (
                          <img src={file.preview} alt="Upload preview" className="w-full h-full object-cover" />
                        ) : file.type === "video" && file.preview ? (
                          <video 
                            src={file.preview} 
                            className="w-full h-full object-cover" 
                            controls={false}
                            muted
                            onLoadedData={(e) => {
                              // Set video to first frame
                              e.target.currentTime = 0.1
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Video className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                        
                        {/* Video indicator */}
                        {file.type === "video" && (
                          <div className="absolute bottom-2 left-2">
                            <div className="bg-black bg-opacity-60 rounded px-2 py-1 flex items-center space-x-1">
                              <Video className="w-3 h-3 text-white" />
                              <span className="text-white text-xs">Video</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {file.uploading && (
                        <div className="absolute inset-0 bg-black bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                          <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mb-2"></div>
                          <div className="text-white text-sm">{file.progress}%</div>
                        </div>
                      )}

                      {file.error && (
                        <div className="absolute inset-0 bg-red-500 bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                          <AlertCircle className="w-6 h-6 text-white mb-1" />
                          <div className="text-white text-xs text-center px-2">Failed</div>
                          <div className="text-white text-xs text-center px-2 mt-1">{file.error}</div>
                        </div>
                      )}

                      {file.uploaded && (
                        <div className="absolute top-2 left-2">
                          <div className="bg-green-500 rounded-full p-1">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        </div>
                      )}

                      {/* Edit Button - Only for images */}
                      {file.type === "image" && file.uploaded && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openImageEditor(file)}
                          className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-600 text-white hover:bg-blue-700"
                        >
                          <Sliders className="w-4 h-4" />
                        </Button>
                      )}

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => removeMediaFile(file.id)}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        disabled={file.uploading}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>

                      {/* Edited Badge */}
                      {file.edited && (
                        <Badge className="absolute bottom-2 left-2 bg-purple-600">
                          Edited
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showImageEditor && selectedMediaForEditing && (
              <InstagramImageEditor
                imageFile={selectedMediaForEditing}
                onSave={handleImageEditSave}
                onClose={() => {
                  setShowImageEditor(false)
                  setSelectedMediaForEditing(null)
                }}
                onAudioAdd={(audioTrack) => {
                  console.log('Audio track added:', audioTrack)
                }}
              />
            )}        {/* Selected Location */}
            {selectedLocation && (
              <div className="mt-4">
                <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    <span className="text-sm text-blue-900">{selectedLocation.name}</span>
                    <Badge variant="outline" className="text-xs">{selectedLocation.type}</Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedLocation(null)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Selected Products */}
            {selectedProducts.length > 0 && (
              <div className="mt-4">
                <div className="space-y-2">
                  {selectedProducts.map((product) => (
                    <div key={product.id} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <ShoppingBag className="w-4 h-4 text-green-600" />
                        <div>
                          <span className="text-sm font-medium text-green-900">{product.name}</span>
                          <div className="flex items-center space-x-2 text-xs text-green-700">
                            <span>{product.category}</span>
                            <span>•</span>
                            <span>{product.price}</span>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedProducts(prev => prev.filter(p => p.id !== product.id))}
                        className="text-green-600 hover:text-green-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Selected Services */}
            {selectedServices.length > 0 && (
              <div className="mt-4">
                <div className="space-y-2">
                  {selectedServices.map((service) => (
                    <div key={service.id} className="flex items-center justify-between p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Briefcase className="w-4 h-4 text-indigo-600" />
                        <div>
                          <span className="text-sm font-medium text-indigo-900">{service.name}</span>
                          <div className="flex items-center space-x-2 text-xs text-indigo-700">
                            <span>{service.category}</span>
                            <span>•</span>
                            <span>{service.price}</span>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedServices(prev => prev.filter(s => s.id !== service.id))}
                        className="text-indigo-600 hover:text-indigo-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Toolbar */}
            <div className="flex items-center justify-between mt-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-1">
                {/* Photo Button */}
                <input type="file" ref={fileInputRef} onChange={(e) => handleFileUpload(e.target.files, "image")} accept="image/*" multiple className="hidden" />
                <div className="relative group">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingMedia}
                    className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-blue-600 transition-colors"
                  >
                    <Image className="w-6 h-6" />
                  </Button>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Add a photo
                  </div>
                </div>

                {/* Video Button */}
                <input type="file" ref={videoInputRef} onChange={(e) => handleFileUpload(e.target.files, "video")} accept="video/*" className="hidden" />
                <div className="relative group">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => videoInputRef.current?.click()}
                    disabled={uploadingMedia}
                    className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-green-600 transition-colors"
                  >
                    <Video className="w-6 h-6" />
                  </Button>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Add a video
                  </div>
                </div>

                {/* Poll Button - Only show for regular posts */}
                {selectedPostType !== "poll" && (
                  <div className="relative group">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedPostType("poll")}
                      className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-purple-600 transition-colors"
                    >
                      <BarChart3 className="w-6 h-6" />
                    </Button>
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      Create a poll
                    </div>
                  </div>
                )}

                {/* Event Button */}
                <div className="relative group">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEventModal(true)}
                    className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-orange-600 transition-colors"
                  >
                    <Calendar className="w-6 h-6" />
                  </Button>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Create event
                  </div>
                </div>
  {/* Celebrate Occasion Button - NEW */}
                <div className="relative group">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setShowCelebrationModal(true)}
                    className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-yellow-600 transition-colors"
                  >
                    <PartyPopper className="w-6 h-6" />
                  </Button>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Celebrate
                  </div>
                </div>

                {/* Location Button */}
                <div className="relative group">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-orange-600 transition-colors"
                    onClick={() => setShowLocationModal(true)}
                  >
                    <MapPin className="w-6 h-6" />
                  </Button>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Add location
                  </div>
                </div>

                {/* Product Button */}
                <div className="relative group">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleOpenProductModal}
                    className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-purple-600 transition-colors"
                  >
                    <ShoppingBag className="w-6 h-6" />
                  </Button>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    Add product
                  </div>
                </div>

                {/* Service Button */}
                <div className="relative group">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleOpenServiceModal}
                    className="p-2 rounded-full hover:bg-gray-200 text-gray-600 hover:text-indigo-600 transition-colors"
                  >
                    <Briefcase className="w-6 h-6" />
                  </Button>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    Add service
                  </div>
                </div>
              </div>

              {/* More Button */}
              <div className="relative group">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="p-2 rounded-full hover:bg-gray-200 text-gray-600 transition-colors"
                >
                  <Plus className="w-6 h-6" />
                </Button>
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  More options
                </div>
              </div>
            </div>

            {/* Advanced Options */}
            {showAdvanced && (
              <div className="mt-4 p-4 border border-gray-200 rounded-lg space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Mentions</Label>
                    <div className="relative mt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowMentionDropdown(!showMentionDropdown)}
                        className="w-full justify-start"
                      >
                        <AtSign className="w-4 h-4 mr-2" />
                        Mention someone
                      </Button>
                      {showMentionDropdown && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                          <div className="p-2 space-y-1">
                            {mentionResults.slice(0, 5).map((user) => (
                              <button
                                key={user.id}
                                onClick={() => insertMention(user.full_name || user.name || user.username)}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded"
                              >
                                @{user.full_name || user.name || user.username}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Hashtags</Label>
                    <div className="relative mt-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowHashtagDropdown(!showHashtagDropdown)}
                        className="w-full justify-start"
                      >
                        <Hash className="w-4 h-4 mr-2" />
                        Add hashtags
                      </Button>
                      {showHashtagDropdown && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                          <div className="p-2 space-y-1">
                            {["AI", "Technology", "SHEconomy", "Business", "Innovation", "Leadership"].map((tag) => (
                              <button
                                key={tag}
                                onClick={() => insertHashtag(tag)}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded"
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="text-sm text-gray-600">
                  <p className="font-medium mb-2">Tips for a great post:</p>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li>Share authentic experiences and insights</li>
                    <li>Ask questions to encourage engagement</li>
                    <li>Use relevant hashtags to reach your audience</li>
                    <li>Tag relevant connections when appropriate</li>
                    <li>Add location context for events and meetings</li>
                    <li>Include products or services you're highlighting</li>
                  </ul>
                </div>
              </div>
            )}
          </div>









          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowScheduleModal(true)}
                  className="flex items-center space-x-1 text-gray-600 hover:text-blue-600"
                >
                  <Clock className="w-4 h-4" />
                  <span className="text-sm">Schedule</span>
                </Button>

            <Button
  onClick={handleSubmit}
  disabled={
    isSubmitting ||
    isOverLimit ||
    (selectedPostType === "poll"
      ? !pollData.question.trim() || pollData.options.some(opt => !opt.trim())
      : selectedPostType === "event"
      ? !eventData.title.trim() || !eventData.date.trim() || !eventData.time.trim()
      : !content.trim() && mediaFiles.length === 0
    )
  }
  className="bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
>
  {isSubmitting
    ? "Publishing..."
    : selectedPostType === "poll"
      ? (postContext ? `Create Poll in ${postContext.type === 'company' ? 'Company' : 'Group'}` : "Create Poll")
      : selectedPostType === "event"
      ? (postContext ? `Create Event in ${postContext.type === 'company' ? 'Company' : 'Group'}` : "Create Event")
      : (postContext ? `Post to ${postContext.type === 'company' ? 'Company' : 'Group'}` : "Post")
  }
</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>






      <Schedulemodel
        open={showScheduleModal} 
        onClose={() => setShowScheduleModal(false)} 
        onSave={(dt) => setScheduledAt(dt)} 
        initialValue={scheduledAt}
      />
      
      <LinkedInCelebrationModal
        isOpen={showCelebrationModal}
        onClose={() => setShowCelebrationModal(false)}
        onSelect={handleOccasionSelect}
      />
      
      <AIPostCreator
        isOpen={showAICreator}
        onClose={() => setShowAICreator(false)}
        onUseContent={(aiContent) => {
          setContent(aiContent)
          setShowAICreator(false)
        }}
      />

      <SHEconomyEventModal
        isOpen={showEventModal}
        onClose={() => setShowEventModal(false)}
        onEventCreated={handleEventCreated}
      />

      {/* Product Selection Modal */}
      <Dialog open={showProductModal} onOpenChange={setShowProductModal}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col h-screen md:h-auto md:max-h-[80vh] md:rounded-lg rounded-none">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-purple-600" />
              Select Products to Share
            </DialogTitle>
          </DialogHeader>
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search products by name or category..."
              value={productSearchQuery}
              onChange={(e) => setProductSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 w-full"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              data-form-type="other"
            />
            {productSearchQuery && (
              <button
                onClick={() => setProductSearchQuery('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          
          <div className="space-y-4 flex-1 overflow-y-auto">
            {loadingProducts ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
              </div>
            ) : userProducts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <ShoppingBag className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">No products found</p>
                <p className="text-xs mt-1">Create products in your shop to share them in posts</p>
              </div>
            ) : (() => {
              // Filter products based on search query
              const filteredProducts = userProducts.filter(product => {
                const searchLower = productSearchQuery.toLowerCase()
                return (
                  product.listing_title?.toLowerCase().includes(searchLower) ||
                  product.category?.toLowerCase().includes(searchLower) ||
                  product.listing_name?.toLowerCase().includes(searchLower)
                )
              })
              
              return filteredProducts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">No products match your search</p>
                  <p className="text-xs mt-1">Try a different search term</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredProducts.map((product) => {
                    const isSelected = selectedProducts.some(p => p.id === product.id)
                    const primaryImage = product.listing_images?.[0]?.image_url || '/placeholder-product.png'
                    
                    return (
                      <div
                        key={product.id}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedProducts(prev => prev.filter(p => p.id !== product.id))
                          } else {
                            setSelectedProducts(prev => [...prev, product])
                          }
                        }}
                        className={`relative p-3 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md ${
                          isSelected ? 'border-purple-600 bg-purple-50' : 'border-gray-200 hover:border-purple-300'
                        }`}
                      >
                        {isSelected && (
                          <div className="absolute top-2 right-2 bg-purple-600 text-white rounded-full p-1">
                            <Check className="w-4 h-4" />
                          </div>
                        )}
                        <div className="flex gap-3">
                          <img
                            src={primaryImage}
                            alt={product.listing_title}
                            className="w-20 h-20 object-cover rounded-md flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm line-clamp-2">{product.listing_title}</h4>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{product.category}</p>
                            <p className="text-sm font-semibold text-purple-600 mt-1">
                              {currencySymbol}{product.price}
                            </p>
                            {product.shop?.shop_name && (
                              <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                                {product.shop.shop_name}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })()}
            
            <div className="flex justify-between items-center pt-4 border-t">
              <span className="text-sm text-gray-500">
                {selectedProducts.length} selected • Currency: {vendorCurrency}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowProductModal(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => setShowProductModal(false)}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                    Done ({selectedProducts.length})
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Service Selection Modal */}
      <Dialog open={showServiceModal} onOpenChange={setShowServiceModal}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-hidden flex flex-col h-screen md:h-auto md:max-h-[80vh] md:rounded-lg rounded-none">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              Select Services to Share
            </DialogTitle>
          </DialogHeader>
          
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search services by name or category..."
              value={serviceSearchQuery}
              onChange={(e) => setServiceSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 w-full"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              data-form-type="other"
            />
            {serviceSearchQuery && (
              <button
                onClick={() => setServiceSearchQuery('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          
          <div className="space-y-4 flex-1 overflow-y-auto">
            {loadingServices ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : userServices.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Briefcase className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">No services found</p>
                <p className="text-xs mt-1">Create services in your shop to share them in posts</p>
              </div>
            ) : (() => {
              // Filter services based on search query
              const filteredServices = userServices.filter(service => {
                const searchLower = serviceSearchQuery.toLowerCase()
                return (
                  service.listing_title?.toLowerCase().includes(searchLower) ||
                  service.category?.toLowerCase().includes(searchLower) ||
                  service.listing_name?.toLowerCase().includes(searchLower)
                )
              })
              
              return filteredServices.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">No services match your search</p>
                  <p className="text-xs mt-1">Try a different search term</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredServices.map((service) => {
                    const isSelected = selectedServices.some(s => s.id === service.id)
                    const primaryImage = service.listing_images?.[0]?.image_url || '/placeholder-service.png'
                    
                    return (
                      <div
                        key={service.id}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedServices(prev => prev.filter(s => s.id !== service.id))
                          } else {
                            setSelectedServices(prev => [...prev, service])
                          }
                        }}
                        className={`relative p-3 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md ${
                          isSelected ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'
                        }`}
                      >
                        {isSelected && (
                          <div className="absolute top-2 right-2 bg-indigo-600 text-white rounded-full p-1">
                            <Check className="w-4 h-4" />
                          </div>
                        )}
                        <div className="flex gap-3">
                          <img
                            src={primaryImage}
                            alt={service.listing_title}
                            className="w-20 h-20 object-cover rounded-md flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm line-clamp-2">{service.listing_title}</h4>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{service.category}</p>
                            <p className="text-sm font-semibold text-indigo-600 mt-1">
                              {currencySymbol}{service.price}{service.pricing_type === 'hourly' ? '/hr' : ''}
                            </p>
                            {service.shop?.shop_name && (
                              <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                                {service.shop.shop_name}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })()}
            
            <div className="flex justify-between items-center pt-4 border-t">
              <span className="text-sm text-gray-500">
                {selectedServices.length} selected • Currency: {vendorCurrency}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowServiceModal(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => setShowServiceModal(false)}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  Done ({selectedServices.length})
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Location Picker Modal */}
      <LocationPickerModal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onSelectLocation={(location) => setSelectedLocation(location)}
        initialLocation={selectedLocation}
      />
    </>
  )
}

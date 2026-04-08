"use client"

import { useState, useRef, useEffect } from "react"
import { 
  X, 
  Type, 
  Music, 
  Sliders,
  Sparkles,
  Trash2,
  Plus,
  Download,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Layers,
  Crop,
  Contrast,
  Palette,
  Search,
  Play,
  Pause,
  Volume2,
  Upload,
  AlertCircle,
  Youtube
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"

// Filter options
const filterOptions = [
  { name: "Normal", value: "none", icon: Contrast },
  { name: "Clarendon", value: "clarendon", icon: Sparkles },
  { name: "Gingham", value: "gingham", icon: Palette },
  { name: "Moon", value: "moon", icon: Contrast },
  { name: "Lark", value: "lark", icon: Sparkles },
  { name: "Reyes", value: "reyes", icon: Palette },
  { name: "Juno", value: "juno", icon: Contrast },
  { name: "Aden", value: "aden", icon: Sparkles }
]

// Overlay options
const overlayOptions = [
  { name: "None", value: "none", icon: Layers },
  { name: "Vignette", value: "vignette", icon: Layers },
  { name: "Grain", value: "grain", icon: Layers },
  { name: "Light Leak", value: "light-leak", icon: Layers }
]

// Font options
const fontOptions = [
  { name: "Arial", value: "Arial" },
  { name: "Helvetica", value: "Helvetica" },
  { name: "Georgia", value: "Georgia" },
  { name: "Verdana", value: "Verdana" },
  { name: "Times New Roman", value: "Times New Roman" },
  { name: "Courier New", value: "Courier New" }
]

// YouTube API configuration
const YOUTUBE_API_KEY = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY || "YOUR_YOUTUBE_API_KEY"

// YouTube Music API search function
const searchYouTubeMusic = async (query, genre = null) => {
  try {
    let url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=20&key=${YOUTUBE_API_KEY}`
    
    if (genre && genre !== "All") {
      url += `&videoCategoryId=${getYouTubeCategoryId(genre)}`
    }
    
    const response = await fetch(url)
    
    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`)
    }
    
    const data = await response.json()
    
    // Format YouTube data to match our application structure
    return data.items.map(item => ({
      id: item.id.videoId,
      title: item.snippet.title,
      artist: item.snippet.channelTitle,
      duration: "0:00", // YouTube search doesn't provide duration in search results
      genre: genre || "Music",
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=150&h=150&fit=crop",
      platform: "youtube"
    }))
  } catch (error) {
    console.error("YouTube API error:", error)
    throw error
  }
}

// Helper function to get YouTube category IDs
const getYouTubeCategoryId = (genre) => {
  const categoryMap = {
    "Electronic": "10",
    "Rock": "10",
    "Hip Hop": "10",
    "Pop": "10",
    "Ambient": "10",
    "Jazz": "10",
    "Classical": "10",
    "Folk": "10",
    "R&B": "10",
    "Metal": "10",
    "All": "10" // Music category
  }
  return categoryMap[genre] || "10" // Default to Music category
}

// Music genres for filtering
const musicGenres = ["All", "Electronic", "Rock", "Hip Hop", "Pop", "Ambient", "Jazz", "Classical", "Folk", "R&B", "Metal"]

export default function InstagramImageEditor({ 
  imageFile, 
  onSave, 
  onClose
}) {
  const [editorState, setEditorState] = useState({
    brightness: 100,
    contrast: 100,
    saturation: 100,
    warmth: 0,
    exposure: 0,
    filter: "none",
    overlay: "none",
    overlayOpacity: 50,
    textElements: [],
    audioTrack: null,
    zoom: 100,
    rotation: 0,
    crop: { x: 0, y: 0, width: 100, height: 100 },
    flipHorizontal: false,
    flipVertical: false
  })

  const [currentTextElement, setCurrentTextElement] = useState(null)
  const [activeTab, setActiveTab] = useState("adjust")
  const [showTools, setShowTools] = useState(true)
  const canvasRef = useRef(null)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [originalImage, setOriginalImage] = useState(null)
  
  // Music player state
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedGenre, setSelectedGenre] = useState("All")
  const [filteredMusic, setFilteredMusic] = useState([])
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(80)
  const [audioError, setAudioError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [searchError, setSearchError] = useState("")
  const [isYouTubeReady, setIsYouTubeReady] = useState(false)
  
  // YouTube player refs
  const playerRef = useRef(null)
  const progressIntervalRef = useRef(null)

  // Load YouTube IFrame API
  useEffect(() => {
    // Check if YouTube API is already loaded
    if (window.YT) {
      setIsYouTubeReady(true)
      return
    }

    // Load YouTube IFrame API
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    const firstScriptTag = document.getElementsByTagName('script')[0]
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag)

    // Set up global callback
    window.onYouTubeIframeAPIReady = () => {
      setIsYouTubeReady(true)
    }

    return () => {
      if (window.onYouTubeIframeAPIReady) {
        window.onYouTubeIframeAPIReady = null
      }
      stopProgressUpdate()
    }
  }, [])

  // Initialize YouTube player when a track is selected
  useEffect(() => {
    if (!editorState.audioTrack || !isYouTubeReady) return

    const initializePlayer = () => {
      if (playerRef.current) {
        playerRef.current.destroy()
      }

      playerRef.current = new window.YT.Player('youtube-player', {
        height: '0',
        width: '0',
        videoId: editorState.audioTrack.id,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          showinfo: 0
        },
        events: {
          onReady: (event) => {
            const playerDuration = event.target.getDuration()
            setDuration(playerDuration)
            setAudioError("")
          },
          onStateChange: (event) => {
            switch (event.data) {
              case window.YT.PlayerState.PLAYING:
                setIsPlaying(true)
                startProgressUpdate()
                break
              case window.YT.PlayerState.PAUSED:
                setIsPlaying(false)
                stopProgressUpdate()
                break
              case window.YT.PlayerState.ENDED:
                setIsPlaying(false)
                setCurrentTime(0)
                stopProgressUpdate()
                break
              case window.YT.PlayerState.ERROR:
                setAudioError("Failed to play YouTube video. Please try another song.")
                setIsPlaying(false)
                stopProgressUpdate()
                break
            }
          },
          onError: (event) => {
            setAudioError("YouTube playback error. Please try another song.")
            setIsPlaying(false)
            stopProgressUpdate()
          }
        }
      })
    }

    initializePlayer()

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy()
        playerRef.current = null
      }
      stopProgressUpdate()
    }
  }, [editorState.audioTrack, isYouTubeReady])

  // Progress update functions
  const startProgressUpdate = () => {
    stopProgressUpdate()
    progressIntervalRef.current = setInterval(() => {
      if (playerRef.current && playerRef.current.getCurrentTime) {
        const time = playerRef.current.getCurrentTime()
        setCurrentTime(time)
      }
    }, 500)
  }

  const stopProgressUpdate = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current)
      progressIntervalRef.current = null
    }
  }

  // Search YouTube when query or genre changes
  useEffect(() => {
    const searchMusic = async () => {
      if (!searchQuery.trim()) {
        setFilteredMusic([])
        return
      }

      setIsLoading(true)
      setSearchError("")
      
      try {
        const results = await searchYouTubeMusic(searchQuery, selectedGenre)
        setFilteredMusic(results)
      } catch (error) {
        setSearchError("Failed to search for music. Please check your YouTube API key or try again later.")
        setFilteredMusic([])
      } finally {
        setIsLoading(false)
      }
    }

    // Add debounce to prevent too many API calls
    const timeoutId = setTimeout(searchMusic, 500)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, selectedGenre])

  // Audio player controls with YouTube API
  const togglePlayPause = () => {
    if (!playerRef.current) return

    try {
      if (isPlaying) {
        playerRef.current.pauseVideo()
        setIsPlaying(false)
        stopProgressUpdate()
      } else {
        playerRef.current.playVideo()
        setIsPlaying(true)
        setAudioError("")
      }
    } catch (error) {
      console.error("Playback error:", error)
      setAudioError("Failed to play audio. Please try another track.")
      setIsPlaying(false)
    }
  }

  const handleSeek = (value) => {
    if (playerRef.current) {
      playerRef.current.seekTo(value[0], true)
      setCurrentTime(value[0])
    }
  }

  const handleVolumeChange = (value) => {
    setVolume(value[0])
    if (playerRef.current) {
      playerRef.current.setVolume(value[0])
    }
  }

  const selectMusic = async (song) => {
    // Stop current playback
    if (playerRef.current) {
      playerRef.current.stopVideo()
      setIsPlaying(false)
      stopProgressUpdate()
    }
    
    setEditorState(prev => ({ 
      ...prev, 
      audioTrack: song
    }))
    
    setAudioError("")
    setCurrentTime(0)
    setDuration(0)
  }

  const removeMusic = () => {
    if (playerRef.current) {
      playerRef.current.stopVideo()
      playerRef.current.destroy()
      playerRef.current = null
    }
    
    setEditorState(prev => ({ ...prev, audioTrack: null }))
    setIsPlaying(false)
    stopProgressUpdate()
    setAudioError("")
    setCurrentTime(0)
    setDuration(0)
  }

  // Initialize editor
  useEffect(() => {
    if (imageFile && canvasRef.current) {
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => {
        setImageLoaded(true)
        setOriginalImage(img)
        drawCanvas(img)
      }
      img.onerror = () => {
        console.error("Failed to load image")
        setImageLoaded(false)
      }
      img.src = imageFile.preview || URL.createObjectURL(imageFile.file)
    }
  }, [imageFile])

  // Draw canvas with all effects
  const drawCanvas = (img) => {
    const canvas = canvasRef.current
    if (!canvas || !img) return

    const ctx = canvas.getContext('2d')
    
    // Set canvas size maintaining aspect ratio
    const maxWidth = 800
    const maxHeight = 600
    let { width, height } = img
    
    if (width > maxWidth) {
      height = (height * maxWidth) / width
      width = maxWidth
    }
    if (height > maxHeight) {
      width = (width * maxHeight) / height
      height = maxHeight
    }
    
    canvas.width = width
    canvas.height = height
    ctx.clearRect(0, 0, width, height)
    
    // Apply transformations
    ctx.save()
    
    // Apply flip transformations
    if (editorState.flipHorizontal || editorState.flipVertical) {
      ctx.translate(
        editorState.flipHorizontal ? width : 0,
        editorState.flipVertical ? height : 0
      )
      ctx.scale(
        editorState.flipHorizontal ? -1 : 1,
        editorState.flipVertical ? -1 : 1
      )
    }
    
    // Apply rotation
    ctx.translate(width/2, height/2)
    ctx.rotate((editorState.rotation * Math.PI) / 180)
    
    // Apply zoom
    const scale = editorState.zoom / 100
    ctx.scale(scale, scale)
    
    // Apply filters
    ctx.filter = `brightness(${editorState.brightness}%) contrast(${editorState.contrast}%) saturate(${editorState.saturation}%) hue-rotate(${editorState.warmth}deg)`
    
    // Draw image with crop
    const crop = editorState.crop
    const sx = (crop.x / 100) * img.width
    const sy = (crop.y / 100) * img.height
    const sw = (crop.width / 100) * img.width
    const sh = (crop.height / 100) * img.height
    
    ctx.drawImage(img, sx, sy, sw, sh, -width/2, -height/2, width, height)
    ctx.restore()
    
    // Apply overlay
    applyOverlay(ctx, width, height)
    
    // Draw text elements
    editorState.textElements.forEach(textElement => {
      drawTextElement(ctx, textElement, width, height)
    })
  }

  const applyOverlay = (ctx, width, height) => {
    if (editorState.overlay === "none") return

    ctx.globalAlpha = editorState.overlayOpacity / 100
    
    switch(editorState.overlay) {
      case "vignette":
        const gradient = ctx.createRadialGradient(
          width/2, height/2, 0,
          width/2, height/2, Math.max(width, height)/2
        )
        gradient.addColorStop(0, 'transparent')
        gradient.addColorStop(1, 'rgba(0,0,0,0.3)')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, width, height)
        break
      case "grain":
        for (let i = 0; i < 1000; i++) {
          const x = Math.random() * width
          const y = Math.random() * height
          const size = Math.random() * 2
          ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.1})`
          ctx.fillRect(x, y, size, size)
        }
        break
    }
    
    ctx.globalAlpha = 1
  }

  const drawTextElement = (ctx, textElement, width, height) => {
    ctx.save()
    
    ctx.font = `${textElement.fontSize}px ${textElement.fontFamily}`
    ctx.fillStyle = textElement.color
    ctx.textAlign = textElement.alignment
    
    const x = (textElement.x / 100) * width
    const y = (textElement.y / 100) * height
    
    // Draw background
    if (textElement.backgroundColor !== 'transparent') {
      const metrics = ctx.measureText(textElement.text)
      ctx.fillStyle = textElement.backgroundColor
      const bgWidth = metrics.width + 20
      const bgHeight = textElement.fontSize + 10
      const bgX = textElement.alignment === 'center' ? x - bgWidth/2 : 
                 textElement.alignment === 'right' ? x - bgWidth : x - 10
      ctx.fillRect(bgX, y - textElement.fontSize - 5, bgWidth, bgHeight)
    }
    
    // Draw text
    ctx.fillStyle = textElement.color
    ctx.fillText(textElement.text, x, y)
    
    ctx.restore()
  }

  // Adjustment handlers
  const adjustSetting = (setting, value) => {
    setEditorState(prev => ({ ...prev, [setting]: value }))
    if (originalImage) drawCanvas(originalImage)
  }

  const applyFilter = (filter) => {
    setEditorState(prev => ({ ...prev, filter }))
  }

  const applyOverlaySetting = (overlay) => {
    setEditorState(prev => ({ ...prev, overlay }))
    if (originalImage) drawCanvas(originalImage)
  }

  // Transformation handlers
  const rotateImage = (degrees) => {
    setEditorState(prev => ({ 
      ...prev, 
      rotation: (prev.rotation + degrees) % 360 
    }))
  }

  const zoomImage = (factor) => {
    setEditorState(prev => ({ 
      ...prev, 
      zoom: Math.max(10, Math.min(500, prev.zoom * factor))
    }))
  }

  const flipImage = (direction) => {
    if (direction === 'horizontal') {
      setEditorState(prev => ({ ...prev, flipHorizontal: !prev.flipHorizontal }))
    } else {
      setEditorState(prev => ({ ...prev, flipVertical: !prev.flipVertical }))
    }
  }

  const resetAdjustments = () => {
    setEditorState(prev => ({
      ...prev,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      warmth: 0,
      exposure: 0,
      zoom: 100,
      rotation: 0,
      flipHorizontal: false,
      flipVertical: false
    }))
  }

  // Text element handlers
  const addTextElement = () => {
    const newTextElement = {
      id: Date.now(),
      text: "Your text here",
      fontFamily: "Arial",
      fontSize: 24,
      color: "#ffffff",
      backgroundColor: "transparent",
      alignment: "left",
      x: 50,
      y: 50
    }
    
    setEditorState(prev => ({
      ...prev,
      textElements: [...prev.textElements, newTextElement]
    }))
    setCurrentTextElement(newTextElement)
  }

  const updateTextElement = (id, updates) => {
    setEditorState(prev => ({
      ...prev,
      textElements: prev.textElements.map(text => 
        text.id === id ? { ...text, ...updates } : text
      )
    }))
    
    if (currentTextElement?.id === id) {
      setCurrentTextElement(prev => ({ ...prev, ...updates }))
    }
    
    if (originalImage) drawCanvas(originalImage)
  }

  const removeTextElement = (id) => {
    setEditorState(prev => ({
      ...prev,
      textElements: prev.textElements.filter(text => text.id !== id)
    }))
    
    if (currentTextElement?.id === id) {
      setCurrentTextElement(null)
    }
    
    if (originalImage) drawCanvas(originalImage)
  }

  // Handle custom audio upload
  const handleCustomAudioUpload = (event) => {
    const file = event.target.files[0]
    if (file && file.type.startsWith('audio/')) {
      const audioUrl = URL.createObjectURL(file)
      
      // For custom audio, use HTML5 audio element
      const audio = new Audio()
      audio.src = audioUrl
      audio.onloadedmetadata = () => {
        const customSong = {
          id: 'custom-' + Date.now(),
          title: file.name.replace(/\.[^/.]+$/, ""), // Remove extension
          artist: 'Your Audio',
          duration: formatTime(audio.duration || 0),
          genre: 'Custom',
          url: audioUrl,
          thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&h=150&fit=crop',
          file: file,
          isCustom: true
        }
        
        selectCustomAudio(customSong, audio)
      }
      
      audio.onerror = () => {
        const customSong = {
          id: 'custom-' + Date.now(),
          title: file.name.replace(/\.[^/.]+$/, ""),
          artist: 'Your Audio',
          duration: '0:00',
          genre: 'Custom',
          url: audioUrl,
          thumbnail: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&h=150&fit=crop',
          file: file,
          isCustom: true
        }
        
        selectCustomAudio(customSong, null)
      }
    }
  }

  const selectCustomAudio = (song, audioElement) => {
    // Stop YouTube playback if active
    if (playerRef.current) {
      playerRef.current.stopVideo()
      playerRef.current.destroy()
      playerRef.current = null
    }
    
    setEditorState(prev => ({ 
      ...prev, 
      audioTrack: song,
      customAudioElement: audioElement
    }))
    
    setAudioError("")
    setCurrentTime(0)
    setDuration(audioElement ? audioElement.duration : 0)
  }

  // Save handler
  const handleSave = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.toBlob((blob) => {
      if (blob) {
        const editedFile = new File([blob], `edited_${imageFile.name}`, {
          type: 'image/jpeg'
        })
        
        onSave({
          originalFile: imageFile,
          editedFile,
          editorState,
          preview: canvas.toDataURL('image/jpeg')
        })
      }
    }, 'image/jpeg', 0.9)
  }

  const downloadImage = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const link = document.createElement('a')
    link.download = `edited_${imageFile.name}`
    link.href = canvas.toDataURL('image/jpeg')
    link.click()
  }

  if (!imageFile) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white p-6 rounded-lg">
          <p>No image selected</p>
          <Button onClick={onClose} className="mt-4">Close</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header with Tools */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">Edit Image</h2>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowTools(!showTools)}
              className="flex items-center gap-2"
            >
              <Layers className="w-4 h-4" />
              {showTools ? 'Hide Tools' : 'Show Tools'}
            </Button>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={downloadImage}>
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-blue-600 text-white">
              Save
            </Button>
          </div>
        </div>

        {/* Quick Tools Bar */}
        {showTools && (
          <div className="flex items-center gap-2 p-3 border-b bg-gray-50">
            <div className="flex items-center gap-1">
              <span className="text-sm font-medium mr-2">Transform:</span>
              <Button variant="outline" size="sm" onClick={() => rotateImage(90)}>
                <RotateCw className="w-4 h-4" />
                90°
              </Button>
              <Button variant="outline" size="sm" onClick={() => rotateImage(-90)}>
                <RotateCw className="w-4 h-4 rotate-180" />
                -90°
              </Button>
              <Button variant="outline" size="sm" onClick={() => zoomImage(1.2)}>
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => zoomImage(0.8)}>
                <ZoomOut className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => flipImage('horizontal')}>
                Flip H
              </Button>
              <Button variant="outline" size="sm" onClick={() => flipImage('vertical')}>
                Flip V
              </Button>
            </div>
            
            <div className="flex-1"></div>
            
            <Button variant="outline" size="sm" onClick={resetAdjustments}>
              <Contrast className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Image Canvas */}
          <div className="flex-1 flex items-center justify-center p-4 bg-gray-100">
            <div className="relative">
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[400px] border rounded shadow-lg"
              />
              {!imageLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-200 rounded">
                  <p>Loading image...</p>
                </div>
              )}
              
              {/* Zoom and Rotation Info */}
              <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                Zoom: {editorState.zoom}% | Rotate: {editorState.rotation}°
              </div>
            </div>
          </div>

          {/* Editing Controls */}
          <div className="w-full md:w-96 border-t md:border-t-0 md:border-l p-4 overflow-y-auto">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid grid-cols-4 w-full mb-4">
                <TabsTrigger value="adjust" className="flex items-center gap-1 text-xs">
                  <Sliders className="w-3 h-3" />
                  Adjust
                </TabsTrigger>
                <TabsTrigger value="filter" className="flex items-center gap-1 text-xs">
                  <Palette className="w-3 h-3" />
                  Filter
                </TabsTrigger>
                <TabsTrigger value="overlay" className="flex items-center gap-1 text-xs">
                  <Layers className="w-3 h-3" />
                  Overlay
                </TabsTrigger>
                <TabsTrigger value="music" className="flex items-center gap-1 text-xs">
                  <Music className="w-3 h-3" />
                  Music
                </TabsTrigger>
              </TabsList>

              {/* Adjustments Tab */}
              <TabsContent value="adjust" className="space-y-4">
                <div className="space-y-4">
                  {[
                    { label: "Brightness", value: editorState.brightness, min: 0, max: 200, icon: Contrast },
                    { label: "Contrast", value: editorState.contrast, min: 0, max: 200, icon: Contrast },
                    { label: "Saturation", value: editorState.saturation, min: 0, max: 200, icon: Palette },
                    { label: "Warmth", value: editorState.warmth, min: -100, max: 100, icon: Sparkles },
                    { label: "Exposure", value: editorState.exposure, min: -100, max: 100, icon: Sliders }
                  ].map((setting) => (
                    <div key={setting.label}>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium flex items-center gap-2">
                          <setting.icon className="w-3 h-3" />
                          {setting.label}
                        </span>
                        <span className="text-sm">{setting.value}{setting.label !== 'Warmth' ? '%' : '°'}</span>
                      </div>
                      <Slider
                        value={[setting.value]}
                        onValueChange={([value]) => adjustSetting(setting.label.toLowerCase(), value)}
                        min={setting.min}
                        max={setting.max}
                        step={1}
                      />
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* Filters Tab */}
              <TabsContent value="filter">
                <div className="grid grid-cols-2 gap-3">
                  {filterOptions.map((filter) => {
                    const IconComponent = filter.icon
                    return (
                      <button
                        key={filter.value}
                        onClick={() => applyFilter(filter.value)}
                        className={`p-3 rounded-lg border-2 text-left flex items-center gap-2 ${
                          editorState.filter === filter.value 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <IconComponent className="w-4 h-4" />
                        <span className="text-sm font-medium">{filter.name}</span>
                      </button>
                    )
                  })}
                </div>
              </TabsContent>

              {/* Overlay Tab */}
              <TabsContent value="overlay">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {overlayOptions.map((overlay) => {
                      const IconComponent = overlay.icon
                      return (
                        <button
                          key={overlay.value}
                          onClick={() => applyOverlaySetting(overlay.value)}
                          className={`p-3 rounded-lg border-2 text-left flex items-center gap-2 ${
                            editorState.overlay === overlay.value 
                              ? 'border-blue-500 bg-blue-50' 
                              : 'border-gray-200 hover:border-gray-300'
                          }`}
                        >
                          <IconComponent className="w-4 h-4" />
                          <span className="text-sm font-medium">{overlay.name}</span>
                        </button>
                      )
                    })}
                  </div>
                  
                  {editorState.overlay !== 'none' && (
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">Overlay Opacity</span>
                        <span className="text-sm">{editorState.overlayOpacity}%</span>
                      </div>
                      <Slider
                        value={[editorState.overlayOpacity]}
                        onValueChange={([value]) => adjustSetting('overlayOpacity', value)}
                        min={0}
                        max={100}
                        step={1}
                      />
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Music Tab */}
              <TabsContent value="music" className="space-y-4">
                {/* API Key Warning */}
                {YOUTUBE_API_KEY === "YOUR_YOUTUBE_API_KEY" && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Please set your YouTube API Key in the environment variables for music search to work.
                    </AlertDescription>
                  </Alert>
                )}

                {/* YouTube Player Container (hidden) */}
                <div id="youtube-player" className="hidden"></div>

                {/* Selected Track Display */}
                {editorState.audioTrack && (
                  <Card className="mb-4">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <img 
                          src={editorState.audioTrack.thumbnail} 
                          alt={editorState.audioTrack.title}
                          className="w-12 h-12 rounded"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{editorState.audioTrack.title}</p>
                          <p className="text-sm text-gray-600 truncate">{editorState.audioTrack.artist}</p>
                          {editorState.audioTrack.platform === "youtube" && (
                            <span className="text-xs text-red-500 flex items-center gap-1">
                              <Youtube className="w-3 h-3" />
                              YouTube
                            </span>
                          )}
                          {editorState.audioTrack.isCustom && (
                            <span className="text-xs text-blue-500 flex items-center gap-1">
                              <Upload className="w-3 h-3" />
                              Custom Audio
                            </span>
                          )}
                        </div>
                        <Button variant="destructive" size="sm" onClick={removeMusic}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      {/* Error Message */}
                      {audioError && (
                        <div className="text-red-500 text-sm mb-2 p-2 bg-red-50 rounded">
                          {audioError}
                        </div>
                      )}
                      
                      {/* Player Controls */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={togglePlayPause}
                            disabled={!editorState.audioTrack || (editorState.audioTrack.platform === "youtube" && !isYouTubeReady)}
                          >
                            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </Button>
                          <div className="flex-1">
                            <Slider
                              value={[currentTime]}
                              onValueChange={handleSeek}
                              max={duration || 180}
                              step={1}
                              className="mb-1"
                              disabled={!editorState.audioTrack}
                            />
                            <div className="flex justify-between text-xs text-gray-600">
                              <span>{formatTime(currentTime)}</span>
                              <span>{formatTime(duration)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 w-20">
                            <Volume2 className="w-3 h-3" />
                            <Slider
                              value={[volume]}
                              onValueChange={handleVolumeChange}
                              max={100}
                              step={1}
                              disabled={!editorState.audioTrack}
                            />
                          </div>
                        </div>
                        
                        {editorState.audioTrack.platform === "youtube" && !isYouTubeReady && (
                          <div className="text-xs text-yellow-600 bg-yellow-50 p-2 rounded">
                            Loading YouTube player...
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Music Search and Filter */}
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search songs on YouTube..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  
                  <div className="flex flex-wrap gap-1">
                    {musicGenres.map((genre) => (
                      <Button
                        key={genre}
                        variant={selectedGenre === genre ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedGenre(genre)}
                        className="text-xs"
                      >
                        {genre}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Search Error */}
                {searchError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{searchError}</AlertDescription>
                  </Alert>
                )}

                {/* Music Library */}
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {isLoading ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
                      <p className="text-sm text-gray-500 mt-2">Searching YouTube...</p>
                    </div>
                  ) : filteredMusic.length > 0 ? (
                    filteredMusic.map((song) => (
                      <div
                        key={song.id}
                        className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer border ${
                          editorState.audioTrack?.id === song.id 
                            ? 'border-red-500 bg-red-50' 
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                        onClick={() => selectMusic(song)}
                      >
                        <img 
                          src={song.thumbnail} 
                          alt={song.title}
                          className="w-10 h-10 rounded"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{song.title}</p>
                          <p className="text-xs text-gray-600 truncate">{song.artist}</p>
                        </div>
                        <div className="text-xs text-gray-500">
                          {song.duration}
                        </div>
                        <div className="text-xs px-2 py-1 bg-gray-100 rounded">
                          {song.genre}
                        </div>
                      </div>
                    ))
                  ) : searchQuery ? (
                    <div className="text-center py-4 text-gray-500">
                      <Youtube className="w-8 h-8 mx-auto mb-2 text-red-500" />
                      <p>No songs found on YouTube</p>
                      <p className="text-sm">Try a different search term</p>
                    </div>
                  ) : (
                    <div className="text-center py-4 text-gray-500">
                      <Search className="w-8 h-8 mx-auto mb-2" />
                      <p>Search for music on YouTube</p>
                      <p className="text-sm">Enter a search term above</p>
                    </div>
                  )}
                </div>

                {/* Upload Custom Audio */}
                <div className="border-t pt-4 mt-4">
                  <p className="text-sm font-medium mb-2">Add your own audio</p>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleCustomAudioUpload}
                    className="hidden"
                    id="custom-audio-upload"
                  />
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <label htmlFor="custom-audio-upload" className="cursor-pointer flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      Upload Custom Audio
                    </label>
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  )
}

// Helper function to format time
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return "0:00"
  
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
"use client"

import { useState, useRef } from "react"
import { 
  X, 
  Upload, 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Camera,
  ChevronDown,
  Globe,
  Monitor
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import useAuthStore from "@/stores/authStore"
import { useToast } from "@/hooks/use-toast"
import mediaUploadService from "@/lib/services/media-upload-service"

// Event formats for dropdown
const eventFormats = [
  { value: "sheconomy-live", label: "SHEconomy Live", icon: "📺" },
  { value: "webinar", label: "Webinar", icon: "💻" },
  { value: "conference", label: "Conference", icon: "🎤" },
  { value: "workshop", label: "Workshop", icon: "🛠️" },
  { value: "networking", label: "Networking Event", icon: "🤝" },
  { value: "panel", label: "Panel Discussion", icon: "💬" },
  { value: "meetup", label: "Meetup", icon: "👥" },
  { value: "training", label: "Training Session", icon: "📚" },
  { value: "other", label: "Other", icon: "📅" }
]

// Common timezones
const timezones = [
  { value: "UTC", label: "(UTC+00:00) Coordinated Universal Time" },
  { value: "America/New_York", label: "(UTC-05:00) Eastern Time (US & Canada)" },
  { value: "America/Chicago", label: "(UTC-06:00) Central Time (US & Canada)" },
  { value: "America/Denver", label: "(UTC-07:00) Mountain Time (US & Canada)" },
  { value: "America/Los_Angeles", label: "(UTC-08:00) Pacific Time (US & Canada)" },
  { value: "Europe/London", label: "(UTC+00:00) London, Edinburgh, Dublin" },
  { value: "Europe/Paris", label: "(UTC+01:00) Paris, Berlin, Rome, Madrid" },
  { value: "Asia/Kolkata", label: "(UTC+05:30) Chennai, Kolkata, Mumbai, New Delhi" },
  { value: "Asia/Tokyo", label: "(UTC+09:00) Tokyo, Osaka, Sapporo" },
  { value: "Asia/Shanghai", label: "(UTC+08:00) Beijing, Shanghai, Hong Kong" },
  { value: "Australia/Sydney", label: "(UTC+10:00) Sydney, Melbourne" }
]

export default function SHEconomyEventModal({ isOpen, onClose, onEventCreated }) {
  const { user, profile } = useAuthStore()
  const { toast } = useToast()
  const fileInputRef = useRef(null)
  
  // Form state
  const [currentStep, setCurrentStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [coverImage, setCoverImage] = useState(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  
  const [eventData, setEventData] = useState({
    eventType: "online", // online or in-person
    eventFormat: "",
    eventName: "",
    timezone: "Asia/Kolkata",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    location: "",
    description: "",
    isPrivate: false,
    allowGuests: true,
    maxAttendees: ""
  })

  // Handle cover image upload
  const handleImageUpload = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      toast({ title: "Invalid file", description: "Please select an image file", variant: "destructive" })
      return
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      toast({ title: "File too large", description: "Please select an image under 10MB", variant: "destructive" })
      return
    }

    setUploadingImage(true)
    try {
      const result = await mediaUploadService.uploadFile(file, 'image', null, 'event-covers')
      if (result.success) {
        setCoverImage({
          url: result.url,
          path: result.path,
          preview: URL.createObjectURL(file)
        })
        toast({ title: "Image uploaded", description: "Cover image uploaded successfully" })
      } else {
        throw new Error(result.error || "Upload failed")
      }
    } catch (error) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" })
    } finally {
      setUploadingImage(false)
    }
  }

  // Handle form input changes
  const updateEventData = (field, value) => {
    setEventData(prev => ({ ...prev, [field]: value }))
  }

  // Validate current step
  const validateStep = (step) => {
    if (step === 1) {
      return eventData.eventName.trim() && eventData.eventFormat && eventData.startDate && eventData.startTime
    }
    return true
  }

  // Handle next step
  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep === 1) {
        setCurrentStep(2)
      } else {
        handleCreateEvent()
      }
    } else {
      toast({ 
        title: "Please complete all required fields", 
        description: "Event name, format, date and time are required",
        variant: "destructive" 
      })
    }
  }

  // Create event
  const handleCreateEvent = async () => {
    setIsLoading(true)
    try {
      // Combine start date and time
      const startDateTime = eventData.startDate && eventData.startTime
        ? `${eventData.startDate}T${eventData.startTime}:00.000Z`
        : null

      // Combine end date and time (if provided)
      const endDateTime = eventData.endDate && eventData.endTime
        ? `${eventData.endDate}T${eventData.endTime}:00.000Z`
        : null

      const eventPayload = {
        title: eventData.eventName,
        description: eventData.description || `Join us for this ${eventData.eventFormat} event`,
        startDateTime: startDateTime,
        endDateTime: endDateTime,
        location: eventData.location || (eventData.eventType === 'online' ? 'Online Event' : ''),
        privacy: eventData.isPrivate ? 'private' : 'public',
        coverImage: coverImage?.url,
        tags: eventData.eventFormat ? [eventData.eventFormat] : [],
        eventType: eventData.eventType,
        eventFormat: eventData.eventFormat,
        timezone: eventData.timezone,
        maxAttendees: eventData.maxAttendees ? parseInt(eventData.maxAttendees) : null,
        allowGuests: eventData.allowGuests
      }

      console.log('Creating event with payload:', eventPayload)

      // Call API to create the event
      const response = await fetch('/api/community/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(eventPayload)
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to create event')
      }

      toast({
        title: "Event created!",
        description: "Your event has been created successfully"
      })

      if (onEventCreated) {
        onEventCreated(result.data)
      }

      // Dispatch custom event to refresh sidebars
      window.dispatchEvent(new CustomEvent('event-created', {
        detail: result.data
      }))
      
      onClose()
      resetForm()
    } catch (error) {
      toast({ 
        title: "Failed to create event", 
        description: error.message, 
        variant: "destructive" 
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Reset form
  const resetForm = () => {
    setCurrentStep(1)
    setEventData({
      eventType: "online",
      eventFormat: "",
      eventName: "",
      timezone: "Asia/Kolkata",
      startDate: "",
      startTime: "",
      endDate: "",
      endTime: "",
      location: "",
      description: "",
      isPrivate: false,
      allowGuests: true,
      maxAttendees: ""
    })
    setCoverImage(null)
  }

  // Handle close
  const handleClose = () => {
    resetForm()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden p-0">
        <DialogTitle className="text-xl font-semibold text-gray-900 px-6 py-4 border-b flex-shrink-0">Create an event</DialogTitle>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-140px)]">
          {currentStep === 1 ? (
            // Step 1: Basic Event Details
            <div className="px-6 py-4 space-y-6">
              {/* Cover Image Upload */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-3 block">
                  Event cover image
                </Label>
                <div 
                  className={`relative border-2 border-dashed rounded-lg transition-colors cursor-pointer ${
                    coverImage ? 'border-gray-300' : 'border-gray-300 hover:border-gray-400'
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {coverImage ? (
                    <div className="relative">
                      <img 
                        src={coverImage.preview || coverImage.url} 
                        alt="Event cover" 
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center rounded-lg">
                        <div className="text-white text-center">
                          <Camera className="w-8 h-8 mx-auto mb-2" />
                          <p className="text-sm font-medium">Change cover image</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-32 flex flex-col items-center justify-center text-gray-500">
                      {uploadingImage ? (
                        <div className="flex flex-col items-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                          <p className="text-sm">Uploading...</p>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-8 h-8 mb-2" />
                          <p className="text-sm font-medium">Upload cover image</p>
                          <p className="text-xs">Minimum width 480 pixels, 16:9 recommended</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files[0] && handleImageUpload(e.target.files[0])}
                  className="hidden"
                />
              </div>

              {/* Event Type */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-3 block">Event type</Label>
                <RadioGroup 
                  value={eventData.eventType} 
                  onValueChange={(value) => updateEventData('eventType', value)}
                  className="flex gap-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="online" id="online" />
                    <Label htmlFor="online" className="flex items-center gap-2 cursor-pointer">
                      <Monitor className="w-4 h-4" />
                      Online
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="in-person" id="in-person" />
                    <Label htmlFor="in-person" className="flex items-center gap-2 cursor-pointer">
                      <MapPin className="w-4 h-4" />
                      In person
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Event Format */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Event format *
                </Label>
                <Select value={eventData.eventFormat} onValueChange={(value) => updateEventData('eventFormat', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select event format" />
                  </SelectTrigger>
                  <SelectContent>
                    {eventFormats.map((format) => (
                      <SelectItem key={format.value} value={format.value}>
                        <div className="flex items-center gap-2">
                          <span>{format.icon}</span>
                          <span>{format.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Event Name */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Event name *
                </Label>
                <Input
                  value={eventData.eventName}
                  onChange={(e) => updateEventData('eventName', e.target.value)}
                  placeholder="Enter event name"
                  maxLength={100}
                />
              </div>

              {/* Timezone */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">Timezone *</Label>
                <Select value={eventData.timezone} onValueChange={(value) => updateEventData('timezone', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Start Date and Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Start date *
                  </Label>
                  <Input
                    type="date"
                    value={eventData.startDate}
                    onChange={(e) => updateEventData('startDate', e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Start time *
                  </Label>
                  <Input
                    type="time"
                    value={eventData.startTime}
                    onChange={(e) => updateEventData('startTime', e.target.value)}
                  />
                </div>
              </div>

              {/* End Date and Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">End date</Label>
                  <Input
                    type="date"
                    value={eventData.endDate}
                    onChange={(e) => updateEventData('endDate', e.target.value)}
                    min={eventData.startDate || new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">End time</Label>
                  <Input
                    type="time"
                    value={eventData.endTime}
                    onChange={(e) => updateEventData('endTime', e.target.value)}
                  />
                </div>
              </div>
            </div>
          ) : (
            // Step 2: Additional Details
            <div className="px-6 py-4 space-y-6">
              {/* Location (if in-person or hybrid) */}
              {(eventData.eventType === "in-person") && (
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Event location *
                  </Label>
                  <Input
                    value={eventData.location}
                    onChange={(e) => updateEventData('location', e.target.value)}
                    placeholder="Enter venue address or location"
                  />
                </div>
              )}

              {/* Online Event URL */}
              {eventData.eventType === "online" && (
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Event link (optional)
                  </Label>
                  <Input
                    value={eventData.location}
                    onChange={(e) => updateEventData('location', e.target.value)}
                    placeholder="Enter meeting link or streaming URL"
                    type="url"
                  />
                </div>
              )}

              {/* Description */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Event description
                </Label>
                <Textarea
                  value={eventData.description}
                  onChange={(e) => updateEventData('description', e.target.value)}
                  placeholder="Describe your event, agenda, and what attendees can expect..."
                  className="min-h-[120px]"
                  maxLength={1000}
                />
              </div>

              {/* Max Attendees */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Maximum attendees (optional)
                </Label>
                <Input
                  type="number"
                  value={eventData.maxAttendees}
                  onChange={(e) => updateEventData('maxAttendees', e.target.value)}
                  placeholder="Enter maximum number of attendees"
                  min="1"
                  max="10000"
                />
              </div>

              {/* Privacy Settings */}
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-3 block">Event privacy</Label>
                <RadioGroup 
                  value={eventData.isPrivate ? "private" : "public"} 
                  onValueChange={(value) => updateEventData('isPrivate', value === "private")}
                  className="space-y-3"
                >
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="public" id="public" className="mt-1" />
                    <div>
                      <Label htmlFor="public" className="font-medium cursor-pointer">Public</Label>
                      <p className="text-sm text-gray-500">Anyone can see and join this event</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="private" id="private" className="mt-1" />
                    <div>
                      <Label htmlFor="private" className="font-medium cursor-pointer">Private</Label>
                      <p className="text-sm text-gray-500">Only invited people can see and join</p>
                    </div>
                  </div>
                </RadioGroup>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50 flex justify-between">
          <Button 
            variant="outline" 
            onClick={currentStep === 1 ? handleClose : () => setCurrentStep(1)}
          >
            {currentStep === 1 ? "Cancel" : "Back"}
          </Button>
          <Button 
            onClick={handleNext}
            disabled={!validateStep(currentStep) || isLoading}
            className="min-w-[80px]"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : currentStep === 1 ? (
              "Next"
            ) : (
              "Create Event"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

"use client"

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Image, 
  Video, 
  Calendar, 
  MapPin, 
  BarChart3, 
  Package, 
  Briefcase,
  PartyPopper,
  Globe,
  Users,
  Lock,
  X,
  Plus,
  Smile
} from 'lucide-react'
import { toast } from 'sonner'
import useAuthStore from '@/stores/authStore'

const POST_TYPES = {
  TEXT: 'text',
  POLL: 'poll',
  EVENT: 'event',
  CELEBRATION: 'celebration',
  PRODUCT: 'product',
  SERVICE: 'service'
}

const PRIVACY_OPTIONS = [
  { value: 'public', label: 'Anyone', icon: Globe },
  { value: 'connections', label: 'Connections only', icon: Users },
  { value: 'private', label: 'Only me', icon: Lock }
]

export default function EnhancedPostComposer({ onPost, onClose }) {
  const { user, profile } = useAuthStore()
  const [postType, setPostType] = useState(POST_TYPES.TEXT)
  const [content, setContent] = useState('')
  const [privacy, setPrivacy] = useState('public')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef(null)
  
  // Media state
  const [media, setMedia] = useState([])
  
  // Poll state
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [pollDuration, setPollDuration] = useState('7') // days
  
  // Event state
  const [eventData, setEventData] = useState({
    title: '',
    date: '',
    time: '',
    location: '',
    description: ''
  })
  
  // Celebration state
  const [celebrationData, setCelebrationData] = useState({
    occasion: '',
    date: '',
    description: ''
  })
  
  // Location state
  const [location, setLocation] = useState('')
  
  // Product state
  const [productData, setProductData] = useState({
    name: '',
    price: '',
    currency: 'INR',
    description: '',
    category: ''
  })
  
  // Service state
  const [serviceData, setServiceData] = useState({
    title: '',
    price: '',
    currency: 'INR',
    description: '',
    category: '',
    duration: ''
  })

  const handleMediaUpload = (event) => {
    const files = Array.from(event.target.files)
    const newMedia = files.map(file => ({
      id: Date.now() + Math.random(),
      file,
      type: file.type.startsWith('image/') ? 'image' : 'video',
      url: URL.createObjectURL(file)
    }))
    setMedia(prev => [...prev, ...newMedia])
  }

  const removeMedia = (id) => {
    setMedia(prev => prev.filter(item => item.id !== id))
  }

  const addPollOption = () => {
    if (pollOptions.length < 4) {
      setPollOptions(prev => [...prev, ''])
    }
  }

  const updatePollOption = (index, value) => {
    setPollOptions(prev => prev.map((option, i) => i === index ? value : option))
  }

  const removePollOption = (index) => {
    if (pollOptions.length > 2) {
      setPollOptions(prev => prev.filter((_, i) => i !== index))
    }
  }

  const handleSubmit = async () => {
    if (!content.trim() && postType === POST_TYPES.TEXT) {
      toast.error('Please write something to share')
      return
    }

    setIsSubmitting(true)
    
    try {
      const postData = {
        content,
        post_type: postType,
        privacy,
        location,
        media: media.map(m => ({ type: m.type, file: m.file }))
      }

      // Add type-specific data
      switch (postType) {
        case POST_TYPES.POLL:
          postData.poll_data = {
            question: content || 'Poll Question',
            options: pollOptions.filter(opt => opt.trim()),
            duration_days: parseInt(pollDuration)
          }
          break
        case POST_TYPES.EVENT:
          postData.event_data = eventData
          break
        case POST_TYPES.CELEBRATION:
          postData.celebration_data = celebrationData
          break
        case POST_TYPES.PRODUCT:
          postData.product_data = productData
          break
        case POST_TYPES.SERVICE:
          postData.service_data = serviceData
          break
      }

      await onPost(postData)
      
      // Reset form
      setContent('')
      setPostType(POST_TYPES.TEXT)
      setMedia([])
      setPollOptions(['', ''])
      setEventData({ title: '', date: '', time: '', location: '', description: '' })
      setCelebrationData({ occasion: '', date: '', description: '' })
      setLocation('')
      setProductData({ name: '', price: '', currency: 'INR', description: '', category: '' })
      setServiceData({ title: '', price: '', currency: 'INR', description: '', category: '', duration: '' })
      
      toast.success('Post shared successfully!')
      onClose?.()
      
    } catch (error) {
      console.error('Error creating post:', error)
      toast.error('Failed to share post')
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderTypeSpecificContent = () => {
    switch (postType) {
      case POST_TYPES.POLL:
        return (
          <div className="space-y-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <h3 className="font-semibold text-blue-700 dark:text-blue-300">Create a Poll</h3>
            {pollOptions.map((option, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  placeholder={`Option ${index + 1}`}
                  value={option}
                  onChange={(e) => updatePollOption(index, e.target.value)}
                  className="flex-1"
                />
                {pollOptions.length > 2 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removePollOption(index)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            {pollOptions.length < 4 && (
              <Button
                variant="outline"
                size="sm"
                onClick={addPollOption}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Option
              </Button>
            )}
            <div className="flex gap-2 items-center">
              <label className="text-sm font-medium">Poll Duration:</label>
              <select
                value={pollDuration}
                onChange={(e) => setPollDuration(e.target.value)}
                className="px-3 py-1 border rounded-md"
              >
                <option value="1">1 day</option>
                <option value="3">3 days</option>
                <option value="7">1 week</option>
                <option value="14">2 weeks</option>
                <option value="30">1 month</option>
              </select>
            </div>
          </div>
        )

      case POST_TYPES.EVENT:
        return (
          <div className="space-y-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <h3 className="font-semibold text-green-700 dark:text-green-300">Create an Event</h3>
            <Input
              placeholder="Event title"
              value={eventData.title}
              onChange={(e) => setEventData(prev => ({ ...prev, title: e.target.value }))}
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={eventData.date}
                onChange={(e) => setEventData(prev => ({ ...prev, date: e.target.value }))}
              />
              <Input
                type="time"
                value={eventData.time}
                onChange={(e) => setEventData(prev => ({ ...prev, time: e.target.value }))}
              />
            </div>
            <Input
              placeholder="Event location"
              value={eventData.location}
              onChange={(e) => setEventData(prev => ({ ...prev, location: e.target.value }))}
            />
            <Textarea
              placeholder="Event description"
              value={eventData.description}
              onChange={(e) => setEventData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
        )

      case POST_TYPES.CELEBRATION:
        return (
          <div className="space-y-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <h3 className="font-semibold text-purple-700 dark:text-purple-300">Celebrate an Occasion</h3>
            <select
              value={celebrationData.occasion}
              onChange={(e) => setCelebrationData(prev => ({ ...prev, occasion: e.target.value }))}
              className="w-full px-3 py-2 border rounded-md"
            >
              <option value="">Select occasion</option>
              <option value="birthday">Birthday</option>
              <option value="anniversary">Work Anniversary</option>
              <option value="promotion">Promotion</option>
              <option value="achievement">Achievement</option>
              <option value="milestone">Milestone</option>
              <option value="graduation">Graduation</option>
              <option value="new_job">New Job</option>
              <option value="other">Other</option>
            </select>
            <Input
              type="date"
              value={celebrationData.date}
              onChange={(e) => setCelebrationData(prev => ({ ...prev, date: e.target.value }))}
            />
            <Textarea
              placeholder="What are you celebrating?"
              value={celebrationData.description}
              onChange={(e) => setCelebrationData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
        )

      case POST_TYPES.PRODUCT:
        return (
          <div className="space-y-4 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
            <h3 className="font-semibold text-orange-700 dark:text-orange-300">Add a Product</h3>
            <Input
              placeholder="Product name"
              value={productData.name}
              onChange={(e) => setProductData(prev => ({ ...prev, name: e.target.value }))}
            />
            <div className="grid grid-cols-2 gap-2">
              <div className="flex gap-2">
                <select
                  value={productData.currency}
                  onChange={(e) => setProductData(prev => ({ ...prev, currency: e.target.value }))}
                  className="px-3 py-2 border rounded-md"
                >
                  <option value="INR">₹ INR</option>
                  <option value="USD">$ USD</option>
                  <option value="EUR">€ EUR</option>
                </select>
                <Input
                  type="number"
                  placeholder="Price"
                  value={productData.price}
                  onChange={(e) => setProductData(prev => ({ ...prev, price: e.target.value }))}
                />
              </div>
              <Input
                placeholder="Category"
                value={productData.category}
                onChange={(e) => setProductData(prev => ({ ...prev, category: e.target.value }))}
              />
            </div>
            <Textarea
              placeholder="Product description"
              value={productData.description}
              onChange={(e) => setProductData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
        )

      case POST_TYPES.SERVICE:
        return (
          <div className="space-y-4 p-4 bg-teal-50 dark:bg-teal-900/20 rounded-lg">
            <h3 className="font-semibold text-teal-700 dark:text-teal-300">Add a Service</h3>
            <Input
              placeholder="Service title"
              value={serviceData.title}
              onChange={(e) => setServiceData(prev => ({ ...prev, title: e.target.value }))}
            />
            <div className="grid grid-cols-3 gap-2">
              <div className="flex gap-2">
                <select
                  value={serviceData.currency}
                  onChange={(e) => setServiceData(prev => ({ ...prev, currency: e.target.value }))}
                  className="px-3 py-2 border rounded-md"
                >
                  <option value="INR">₹ INR</option>
                  <option value="USD">$ USD</option>
                  <option value="EUR">€ EUR</option>
                </select>
                <Input
                  type="number"
                  placeholder="Price"
                  value={serviceData.price}
                  onChange={(e) => setServiceData(prev => ({ ...prev, price: e.target.value }))}
                />
              </div>
              <Input
                placeholder="Category"
                value={serviceData.category}
                onChange={(e) => setServiceData(prev => ({ ...prev, category: e.target.value }))}
              />
              <Input
                placeholder="Duration"
                value={serviceData.duration}
                onChange={(e) => setServiceData(prev => ({ ...prev, duration: e.target.value }))}
              />
            </div>
            <Textarea
              placeholder="Service description"
              value={serviceData.description}
              onChange={(e) => setServiceData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
        )

      default:
        return null
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-gradient-to-r from-[#D21361] to-[#B8114E] rounded-full flex items-center justify-center">
            <span className="text-white font-semibold">
              {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
            </span>
          </div>
          <div className="flex-1">
            <p className="font-semibold">{profile?.full_name || 'User'}</p>
            <div className="flex items-center gap-2">
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value)}
                className="text-sm border rounded px-2 py-1"
              >
                {PRIVACY_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Content Input */}
        <Textarea
          placeholder="What do you want to talk about?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="min-h-[120px] mb-4 resize-none border-none shadow-none text-lg"
        />

        {/* Type-specific content */}
        {renderTypeSpecificContent()}

        {/* Location */}
        {location && (
          <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg mb-4">
            <MapPin className="w-4 h-4 text-gray-500" />
            <span className="text-sm">{location}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation('')}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Media Preview */}
        {media.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mb-4">
            {media.map(item => (
              <div key={item.id} className="relative">
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt="Upload preview"
                    className="w-full h-32 object-cover rounded-lg"
                  />
                ) : (
                  <video
                    src={item.url}
                    className="w-full h-32 object-cover rounded-lg"
                    controls
                  />
                )}
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => removeMedia(item.id)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2">
            {/* Post Type Buttons */}
            <Button
              variant={postType === POST_TYPES.POLL ? "default" : "ghost"}
              size="sm"
              onClick={() => setPostType(POST_TYPES.POLL)}
            >
              <BarChart3 className="w-4 h-4 mr-1" />
              Poll
            </Button>
            
            <Button
              variant={postType === POST_TYPES.EVENT ? "default" : "ghost"}
              size="sm"
              onClick={() => setPostType(POST_TYPES.EVENT)}
            >
              <Calendar className="w-4 h-4 mr-1" />
              Event
            </Button>
            
            <Button
              variant={postType === POST_TYPES.CELEBRATION ? "default" : "ghost"}
              size="sm"
              onClick={() => setPostType(POST_TYPES.CELEBRATION)}
            >
              <PartyPopper className="w-4 h-4 mr-1" />
              Celebrate
            </Button>
            
            <Button
              variant={postType === POST_TYPES.PRODUCT ? "default" : "ghost"}
              size="sm"
              onClick={() => setPostType(POST_TYPES.PRODUCT)}
            >
              <Package className="w-4 h-4 mr-1" />
              Product
            </Button>
            
            <Button
              variant={postType === POST_TYPES.SERVICE ? "default" : "ghost"}
              size="sm"
              onClick={() => setPostType(POST_TYPES.SERVICE)}
            >
              <Briefcase className="w-4 h-4 mr-1" />
              Service
            </Button>
          </div>

          {/* Media and Location Buttons */}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleMediaUpload}
              className="hidden"
            />
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Image className="w-4 h-4" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const loc = prompt('Add location:')
                if (loc) setLocation(loc)
              }}
            >
              <MapPin className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || (!content.trim() && postType === POST_TYPES.TEXT)}
            className="bg-[#D21361] hover:bg-[#B8114E]"
          >
            {isSubmitting ? 'Posting...' : 'Post'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
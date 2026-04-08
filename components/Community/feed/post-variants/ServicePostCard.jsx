"use client"

import { useState } from 'react'
import { 
  Calendar,
  Clock,
  MapPin,
  Star,
  Users,
  Award,
  CheckCircle,
  Phone,
  Mail,
  MessageCircle,
  Briefcase,
  Heart,
  Bookmark,
  Share2,
  ExternalLink,
  DollarSign,
  Timer,
  Shield,
  Zap,
  UserCheck,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  Camera,
  PenTool
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"
import { useRouter } from "next/navigation"

// Service types configuration
const SERVICE_TYPES = {
  consultation: { label: 'Consultation', icon: MessageCircle, color: 'blue' },
  design: { label: 'Design', icon: Sparkles, color: 'purple' },
  coaching: { label: 'Coaching', icon: UserCheck, color: 'green' },
  marketing: { label: 'Marketing', icon: TrendingUp, color: 'orange' },
  development: { label: 'Development', icon: Briefcase, color: 'indigo' },
  wellness: { label: 'Wellness', icon: Heart, color: 'pink' },
  education: { label: 'Education', icon: Award, color: 'amber' },
  photography: { label: 'Photography', icon: Camera, color: 'red' },
  writing: { label: 'Writing', icon: PenTool, color: 'teal' },
  legal: { label: 'Legal', icon: Shield, color: 'gray' }
}

// Experience levels
const EXPERIENCE_LEVELS = {
  entry: { label: 'Entry Level', color: 'green' },
  intermediate: { label: 'Intermediate', color: 'blue' },
  expert: { label: 'Expert', color: 'purple' },
  specialist: { label: 'Specialist', color: 'orange' }
}

export default function ServicePostCard({ 
  post, 
  author, 
  isExpanded, 
  shouldTruncate, 
  displayContent,
  onExpandToggle, 
  onProfileClick,
  onArticleClick, 
  getVisibilityIcon,
  children 
}) {
  const [isLiked, setIsLiked] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [isInterested, setIsInterested] = useState(false)
  const router = useRouter()
  
  // Extract service data
  const service = post?.service || post?.listing || {}
  const serviceName = service?.title || post?.service_name || post?.title
  const serviceType = service?.type || post?.service_type || 'consultation'
  const price = service?.price || post?.price
  const duration = service?.duration || service?.service_duration || post?.duration
  const rating = service?.average_rating || post?.rating || 0
  const reviewCount = service?.review_count || post?.review_count || 0
  const experienceLevel = service?.experience_level || post?.experience_level || 'intermediate'
  const isAvailable = service?.is_available !== false
  const responseTime = service?.response_time || post?.response_time || '24 hours'
  const location = service?.location || author?.location
  const deliveryMethod = service?.delivery_method || post?.delivery_method || 'online'
  const completedProjects = service?.completed_projects || author?.completed_projects || 0
  const certifications = service?.certifications || author?.certifications || []
  const specialties = service?.specialties || post?.specialties || []
  
  // Get service type config
  const serviceConfig = SERVICE_TYPES[serviceType] || SERVICE_TYPES.consultation
  const ServiceIcon = serviceConfig.icon
  const experienceConfig = EXPERIENCE_LEVELS[experienceLevel] || EXPERIENCE_LEVELS.intermediate
  
  const getTimeAgo = () => {
    if (!post?.created_at) return ''
    try {
      return formatTimeAgo(post.created_at)
    } catch {
      return ''
    }
  }

  const handleServiceClick = () => {
    if (service?.id) {
      const serviceUrl = service.slug ? `/service/${service.slug}` : `/service/${service.id}`
      router.push(serviceUrl)
    }
  }

  const handleBookService = (e) => {
    e.stopPropagation()
    console.log('Book service:', serviceName)
  }

  const handleContact = (e) => {
    e.stopPropagation()
    console.log('Contact service provider:', author?.name)
  }

  const handleInterested = (e) => {
    e.stopPropagation()
    setIsInterested(!isInterested)
  }

  const handleLike = (e) => {
    e.stopPropagation()
    setIsLiked(!isLiked)
  }

  const handleSave = (e) => {
    e.stopPropagation()
    setIsSaved(!isSaved)
  }

  return (
    <Card className="w-full bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-lg transition-all duration-200 mb-4 overflow-hidden">
      <CardContent className="p-0">
        {/* Service Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-3 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ServiceIcon className="w-5 h-5" />
              <span className="font-medium text-sm">{serviceConfig.label} Service</span>
              {certifications.length > 0 && (
                <Badge className="bg-yellow-500 text-white text-xs px-2 py-0.5">
                  <Award className="w-3 h-3 mr-1" />
                  Certified
                </Badge>
              )}
            </div>
            
            <Badge className="bg-purple-500 text-white text-xs px-2 py-0.5">
              {experienceConfig.label}
            </Badge>
          </div>
        </div>

        {/* Provider Section */}
        <div className="p-3 pb-2 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar 
                className="w-10 h-10 cursor-pointer" 
                onClick={onProfileClick}
              >
                <AvatarImage src={author?.avatar} alt={author?.name} />
                <AvatarFallback className="bg-blue-500 text-white font-medium">
                  {author?.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <h4 
                    className="font-medium text-gray-900 hover:text-blue-600 cursor-pointer text-sm"
                    onClick={onProfileClick}
                  >
                    {author?.name || 'Service Provider'}
                  </h4>
                  <span className="text-xs text-gray-500">• {getTimeAgo()}</span>
                </div>
                {author?.professional_title && (
                  <p className="text-xs text-gray-600">{author.professional_title}</p>
                )}
              </div>
            </div>
            {children?.header}
          </div>
          
          {/* Provider Stats */}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
            {rating > 0 && (
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                <span>{rating.toFixed(1)} ({reviewCount})</span>
              </div>
            )}
            {completedProjects > 0 && (
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <span>{completedProjects} completed</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Timer className="w-3 h-3" />
              <span>Responds in {responseTime}</span>
            </div>
          </div>
        </div>

        {/* Service Showcase */}
        <div className="cursor-pointer" onClick={handleServiceClick}>
          <div className="p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1">
                <h3 className="font-semibold text-lg text-gray-900 mb-1 line-clamp-2 hover:text-blue-600 transition-colors">
                  {serviceName}
                </h3>
                
                {/* Service Details */}
                <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                  {duration && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{duration}</span>
                    </div>
                  )}
                  
                  {location && (
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      <span>{location}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>{deliveryMethod}</span>
                  </div>
                </div>
              </div>
              
              {/* Price */}
              <div className="text-right">
                <div className="text-xl font-bold text-blue-600">
                  {price ? `$${price}` : 'Quote on request'}
                </div>
                {duration && (
                  <div className="text-xs text-gray-500">
                    per {duration}
                  </div>
                )}
              </div>
            </div>

            {/* Specialties */}
            {specialties.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {specialties.slice(0, 3).map((specialty, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {specialty}
                  </Badge>
                ))}
                {specialties.length > 3 && (
                  <Badge variant="outline" className="text-xs text-gray-500">
                    +{specialties.length - 3} more
                  </Badge>
                )}
              </div>
            )}

            {/* Description */}
            {displayContent && (
              <div className="mb-4">
                <p className="text-gray-700 text-sm leading-relaxed">
                  {shouldTruncate && !isExpanded 
                    ? `${displayContent.slice(0, 150)}...` 
                    : displayContent
                  }
                </p>
                {shouldTruncate && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onExpandToggle()
                    }}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-1"
                  >
                    {isExpanded ? 'Show less' : 'Read more'}
                  </button>
                )}
              </div>
            )}

            {/* Service Features */}
            <div className="flex flex-wrap gap-2 mb-4">
              {isAvailable && (
                <Badge variant="outline" className="text-xs text-green-600 border-green-200">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Available Now
                </Badge>
              )}
              
              {deliveryMethod === 'online' && (
                <Badge variant="outline" className="text-xs text-blue-600 border-blue-200">
                  <Zap className="w-3 h-3 mr-1" />
                  Remote Service
                </Badge>
              )}
              
              {certifications.length > 0 && (
                <Badge variant="outline" className="text-xs text-purple-600 border-purple-200">
                  <Shield className="w-3 h-3 mr-1" />
                  Licensed & Insured
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-4 pb-4">
          <Separator className="mb-4" />
          <div className="flex items-center gap-3">
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white flex-1"
              onClick={handleBookService}
              disabled={!isAvailable}
            >
              <Calendar className="w-4 h-4 mr-2" />
              {isAvailable ? 'Book Service' : 'Currently Unavailable'}
            </Button>
            
            <Button variant="outline" onClick={handleContact}>
              <MessageCircle className="w-4 h-4 mr-2" />
              Contact
            </Button>
            
            <Button
              variant="outline"
              onClick={handleInterested}
              className={isInterested ? 'bg-blue-50 border-blue-200' : ''}
            >
              <ThumbsUp className={`w-4 h-4 ${isInterested ? 'text-blue-600' : 'text-gray-600'}`} />
            </Button>
          </div>
        </div>

        {/* Service Stats */}
        <div className="px-4 py-3 bg-blue-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Heart className="w-4 h-4" />
                <span>{post?.likes_count || 0} likes</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>{service?.interested_count || 0} interested</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span>Popular in {serviceConfig.label}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}

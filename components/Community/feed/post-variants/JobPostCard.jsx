"use client"

import { useState } from 'react'
import { 
  Briefcase,
  MapPin,
  Clock,
  DollarSign,
  Users,
  Building2,
  GraduationCap,
  Calendar,
  Eye,
  BookmarkPlus,
  ExternalLink,
  Timer,
  CheckCircle,
  AlertCircle
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatTimeAgo } from "@/lib/utils/community/feed-utils"

const JOB_TYPES = {
  'full-time': { label: 'Full-time', color: 'bg-green-100 text-green-800' },
  'part-time': { label: 'Part-time', color: 'bg-blue-100 text-blue-800' },
  'contract': { label: 'Contract', color: 'bg-purple-100 text-purple-800' },
  'freelance': { label: 'Freelance', color: 'bg-orange-100 text-orange-800' },
  'internship': { label: 'Internship', color: 'bg-pink-100 text-pink-800' },
  'remote': { label: 'Remote', color: 'bg-indigo-100 text-indigo-800' }
}

const EXPERIENCE_LEVELS = {
  'entry': 'Entry Level',
  'mid': 'Mid Level', 
  'senior': 'Senior Level',
  'executive': 'Executive'
}

export default function JobPostCard({ 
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
  const [isSaved, setIsSaved] = useState(false)
  
  // Extract job data
  const jobTitle = post?.job_title || post?.title
  const company = post?.company || author?.company
  const location = post?.location || post?.job_location
  const jobType = post?.job_type || 'full-time'
  const salary = post?.salary || post?.salary_range
  const experience = post?.experience_level || post?.experience
  const applications = post?.applications_count || 0
  const deadline = post?.application_deadline
  const isUrgent = post?.is_urgent || false
  const requirements = post?.requirements || []
  const benefits = post?.benefits || []
  
  const jobTypeInfo = JOB_TYPES[jobType] || JOB_TYPES['full-time']
  
  const getTimeAgo = () => {
    if (!post?.created_at) return ''
    try {
      return formatTimeAgo(post.created_at)
    } catch {
      return ''
    }
  }

  const handleApply = () => {
    // Handle job application
    console.log('Apply to job:', jobTitle)
  }

  const handleSave = () => {
    setIsSaved(!isSaved)
  }

  return (
    <Card className="w-full bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 mb-4">
      <CardContent className="p-0">
        {/* Job Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-lg">{jobTitle}</h3>
                  {isUrgent && (
                    <Badge className="bg-red-500 text-white text-xs px-2 py-1">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      Urgent
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm opacity-90">
                  <Building2 className="w-4 h-4" />
                  <span>{company}</span>
                  {location && (
                    <>
                      <span>•</span>
                      <MapPin className="w-4 h-4" />
                      <span>{location}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge className={jobTypeInfo.color}>
                {jobTypeInfo.label}
              </Badge>
            </div>
          </div>
        </div>

        {/* Author Section */}
        <div className="p-4 pb-2 bg-gray-50 border-b border-gray-100">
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
                    {author?.name || 'Anonymous User'}
                  </h4>
                  <span className="text-xs text-gray-500">• Posted {getTimeAgo()}</span>
                </div>
                {author?.headline && (
                  <p className="text-xs text-gray-600">{author.headline}</p>
                )}
              </div>
            </div>
            {children?.header}
          </div>
        </div>

        {/* Job Details */}
        <div className="p-4">
          {/* Key Information */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            {salary && (
              <div className="flex items-center gap-2 text-sm">
                <DollarSign className="w-4 h-4 text-green-600" />
                <div>
                  <p className="text-gray-600">Salary</p>
                  <p className="font-medium text-gray-900">{salary}</p>
                </div>
              </div>
            )}
            
            {experience && (
              <div className="flex items-center gap-2 text-sm">
                <GraduationCap className="w-4 h-4 text-purple-600" />
                <div>
                  <p className="text-gray-600">Experience</p>
                  <p className="font-medium text-gray-900">
                    {EXPERIENCE_LEVELS[experience] || experience}
                  </p>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-gray-600">Applicants</p>
                <p className="font-medium text-gray-900">{applications}</p>
              </div>
            </div>
            
            {deadline && (
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-red-600" />
                <div>
                  <p className="text-gray-600">Deadline</p>
                  <p className="font-medium text-gray-900">
                    {new Date(deadline).toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Job Description */}
          {displayContent && (
            <div className="mb-4">
              <h5 className="font-medium text-gray-900 mb-2">Job Description</h5>
              <div className="prose prose-sm max-w-none">
                <div 
                  className="cursor-pointer hover:bg-blue-50 p-2 -m-2 rounded transition-colors"
                  onClick={onArticleClick}
                >
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {shouldTruncate && !isExpanded 
                      ? `${displayContent.slice(0, 300)}...` 
                      : displayContent
                    }
                  </p>
                </div>
                {shouldTruncate && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={onExpandToggle}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      {isExpanded ? 'Show less' : 'Show more'}
                    </button>
                    <span className="text-gray-400">•</span>
                    <button
                      onClick={onArticleClick}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      View full job details
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Requirements */}
          {requirements.length > 0 && (
            <div className="mb-4">
              <h5 className="font-medium text-gray-900 mb-2">Requirements</h5>
              <ul className="space-y-1">
                {requirements.slice(0, 3).map((req, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
              {requirements.length > 3 && !isExpanded && (
                <button
                  onClick={onExpandToggle}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-2"
                >
                  View all {requirements.length} requirements
                </button>
              )}
            </div>
          )}

          {/* Benefits */}
          {benefits.length > 0 && (
            <div className="mb-4">
              <h5 className="font-medium text-gray-900 mb-2">Benefits</h5>
              <div className="flex flex-wrap gap-2">
                {benefits.slice(0, 4).map((benefit, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {benefit}
                  </Badge>
                ))}
                {benefits.length > 4 && (
                  <Badge variant="outline" className="text-xs">
                    +{benefits.length - 4} more
                  </Badge>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="px-4 pb-4">
          <Separator className="mb-4" />
          <div className="flex items-center gap-3">
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white flex-1"
              onClick={handleApply}
            >
              <Briefcase className="w-4 h-4 mr-2" />
              Apply Now
            </Button>
            
            <Button 
              variant="outline"
              onClick={handleSave}
              className={`flex items-center gap-2 ${isSaved ? 'bg-blue-50 border-blue-200 text-blue-700' : ''}`}
            >
              <BookmarkPlus className="w-4 h-4" />
              {isSaved ? 'Saved' : 'Save'}
            </Button>
            
            <Button variant="outline" size="icon">
              <ExternalLink className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Job Statistics */}
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Eye className="w-4 h-4" />
                <span>{post?.views_count || 0} views</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-4 h-4" />
                <span>{applications} applications</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Timer className="w-4 h-4" />
              <span>Posted {getTimeAgo()}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        {children?.actions}
      </CardContent>
    </Card>
  )
}
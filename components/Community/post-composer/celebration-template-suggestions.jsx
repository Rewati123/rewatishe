"use client"

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Clock, 
  TrendingUp, 
  Sparkles, 
  ArrowRight,
  Calendar,
  Briefcase,
  GraduationCap,
  Award
} from 'lucide-react'
import { useCelebrationProfile } from '@/hooks/useCelebrationProfile'

const getTimeBasedSuggestions = (profileData) => {
  const now = new Date()
  const month = now.getMonth()
  const dayOfWeek = now.getDay()
  const hour = now.getHours()
  
  // Check for work anniversary
  if (profileData) {
    const anniversary = getWorkAnniversary(profileData)
    if (anniversary && isNearAnniversary(anniversary.nextAnniversary)) {
      return {
        title: "Work Anniversary Approaching",
        subtitle: `${anniversary.years} years at ${anniversary.company}`,
        templates: ['work-anniversary', 'team-appreciation', 'custom'],
        reason: `Your work anniversary is coming up!`
      }
    }
  }
  
  // Weekend suggestions
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return {
      title: "Weekend Reflection",
      subtitle: "Perfect time to celebrate achievements",
      templates: ['work-anniversary', 'project-launch', 'custom'],
      reason: "Weekends are great for reflecting on accomplishments"
    }
  }
  
  // Monday motivation
  if (dayOfWeek === 1 && hour < 12) {
    return {
      title: "Monday Motivation",
      subtitle: "Start the week with positive energy",
      templates: ['new-job', 'promotion', 'team-appreciation'],
      reason: "Monday announcements get great visibility"
    }
  }
  
  // Profile-based suggestions for new users
  if (profileData && profileData.profileCompletion < 50) {
    return {
      title: "Getting Started",
      subtitle: "Share your professional journey",
      templates: ['new-job', 'education', 'custom'],
      reason: "Great way to introduce yourself to the community"
    }
  }
  
  // Graduation season (May-June)
  if (month >= 4 && month <= 5) {
    return {
      title: "Graduation Season",
      subtitle: "Celebrate educational milestones",
      templates: ['education', 'new-job', 'custom'],
      reason: "Peak graduation and career transition period"
    }
  }
  
  // Year-end reflections (November-December)
  if (month >= 10) {
    return {
      title: "Year-End Reflection",
      subtitle: "Share your annual achievements",
      templates: ['work-anniversary', 'project-launch', 'promotion'],
      reason: "Great time to reflect on yearly accomplishments"
    }
  }
  
  // Default suggestions
  return {
    title: "Trending Now",
    subtitle: "Popular celebration templates",
    templates: ['new-job', 'work-anniversary', 'education'],
    reason: "Most popular templates this week"
  }
}

// Helper functions
const getWorkAnniversary = (profileData) => {
  if (!profileData?.workAnniversaryDates?.length) return null
  
  const current = profileData.workAnniversaryDates[0]
  if (!current?.startDate) return null

  const startDate = new Date(current.startDate)
  const now = new Date()
  const years = now.getFullYear() - startDate.getFullYear()
  
  const anniversaryThisYear = new Date(now.getFullYear(), startDate.getMonth(), startDate.getDate())
  const hasPassedThisYear = now >= anniversaryThisYear
  
  return {
    years: hasPassedThisYear ? years : years - 1,
    company: current.company,
    position: current.position,
    nextAnniversary: anniversaryThisYear > now ? anniversaryThisYear : 
      new Date(now.getFullYear() + 1, startDate.getMonth(), startDate.getDate())
  }
}

const isNearAnniversary = (anniversaryDate) => {
  const now = new Date()
  const diffInDays = Math.abs(anniversaryDate - now) / (1000 * 60 * 60 * 24)
  return diffInDays <= 30 // Within 30 days
}

const templateMeta = {
  'new-job': {
    icon: Briefcase,
    label: 'New Position',
    color: 'blue',
    description: 'Share career moves and new opportunities'
  },
  'work-anniversary': {
    icon: Calendar,
    label: 'Work Anniversary',
    color: 'purple',
    description: 'Celebrate time at your company'
  },
  'education': {
    icon: GraduationCap,
    label: 'Education',
    color: 'green',
    description: 'Academic achievements and certifications'
  },
  'promotion': {
    icon: Award,
    label: 'Promotion',
    color: 'orange',
    description: 'Career advancement and new roles'
  },
  'project-launch': {
    icon: TrendingUp,
    label: 'Project Launch',
    color: 'indigo',
    description: 'Successful project completions'
  },
  'team-appreciation': {
    icon: Sparkles,
    label: 'Team Thanks',
    color: 'pink',
    description: 'Appreciate colleagues and teams'
  },
  'custom': {
    icon: Sparkles,
    label: 'Custom',
    color: 'gray',
    description: 'Create your own celebration'
  }
}

const colorClasses = {
  blue: 'bg-blue-100 text-blue-700 border-blue-200',
  purple: 'bg-purple-100 text-purple-700 border-purple-200',
  green: 'bg-green-100 text-green-700 border-green-200',
  orange: 'bg-orange-100 text-orange-700 border-orange-200',
  indigo: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  pink: 'bg-pink-100 text-pink-700 border-pink-200',
  gray: 'bg-gray-100 text-gray-700 border-gray-200'
}

export default function CelebrationTemplateSuggestions({ onTemplateSelect }) {
  const { profileData, loading: profileLoading } = useCelebrationProfile()
  const [suggestions, setSuggestions] = useState(null)
  
  useEffect(() => {
    if (!profileLoading) {
      setSuggestions(getTimeBasedSuggestions(profileData))
    }
  }, [profileData, profileLoading])
  
  if (!suggestions) return null
  
  return (
    <Card className="p-6 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border-blue-100">
      <div className="flex items-start gap-4 mb-6">
        <div className="p-3 bg-white rounded-xl shadow-sm">
          <Clock className="w-6 h-6 text-blue-600" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-gray-900 text-lg mb-1">
            {suggestions.title}
          </h3>
          <p className="text-gray-600 text-sm mb-2">
            {suggestions.subtitle}
          </p>
          <div className="flex items-center gap-2 text-xs text-blue-600">
            <TrendingUp className="w-3 h-3" />
            <span>{suggestions.reason}</span>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        {suggestions.templates.map((templateId) => {
          const template = templateMeta[templateId]
          const Icon = template.icon
          
          return (
            <Button
              key={templateId}
              variant="outline"
              className={`h-auto p-4 flex-col gap-3 bg-white hover:bg-gray-50 ${colorClasses[template.color]} border transition-all duration-200 hover:scale-105 hover:shadow-md`}
              onClick={() => onTemplateSelect(templateId)}
            >
              <Icon className="w-5 h-5" />
              <div className="text-center">
                <div className="font-medium text-sm">
                  {template.label}
                </div>
                <div className="text-xs opacity-75 mt-1">
                  {template.description}
                </div>
              </div>
            </Button>
          )
        })}
      </div>
      
      <div className="flex items-center justify-between pt-4 border-t border-white/50">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Sparkles className="w-4 h-4" />
          <span>Personalized for you</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-blue-600 hover:text-blue-800"
          onClick={() => onTemplateSelect('custom')}
        >
          <span>Create custom</span>
          <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </Card>
  )
}
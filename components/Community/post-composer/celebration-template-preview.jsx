"use client"

import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { 
  Briefcase, 
  GraduationCap, 
  Trophy, 
  Star, 
  Sparkles, 
  Users, 
  Heart,
  CheckCircle,
  MapPin
} from 'lucide-react'
import useAuthStore from '@/stores/authStore'
import { useCelebrationProfile } from '@/hooks/useCelebrationProfile'

const celebrationTemplates = {
  'new-job': {
    title: 'New Job',
    category: 'Career',
    icon: '💼'
  },
  'work-anniversary': {
    title: 'Work Anniversary',
    category: 'Career',
    icon: '🎉'
  },
  'education': {
    title: 'Education Achievement',
    category: 'Education',
    icon: '🎓'
  },
  'promotion': {
    title: 'Promotion',
    category: 'Career',
    icon: '⭐'
  },
  'project-launch': {
    title: 'Project Launch',
    category: 'Achievement',
    icon: '✨'
  },
  'team-appreciation': {
    title: 'Team Appreciation',
    category: 'Recognition',
    icon: '👥'
  },
  'custom': {
    title: 'Custom Celebration',
    category: 'General',
    icon: '❤️'
  }
}

const templateIcons = {
  'new-job': Briefcase,
  'work-anniversary': Trophy,
  'education': GraduationCap,
  'promotion': Star,
  'project-launch': Sparkles,
  'team-appreciation': Users,
  'custom': Heart
}

const templateColors = {
  'new-job': {
    bg: 'bg-gradient-to-br from-blue-50 to-indigo-100',
    border: 'border-blue-200',
    text: 'text-blue-700',
    accent: 'bg-blue-500'
  },
  'work-anniversary': {
    bg: 'bg-gradient-to-br from-purple-50 to-pink-100',
    border: 'border-purple-200',
    text: 'text-purple-700',
    accent: 'bg-purple-500'
  },
  'education': {
    bg: 'bg-gradient-to-br from-green-50 to-emerald-100',
    border: 'border-green-200',
    text: 'text-green-700',
    accent: 'bg-green-500'
  },
  'promotion': {
    bg: 'bg-gradient-to-br from-orange-50 to-yellow-100',
    border: 'border-orange-200',
    text: 'text-orange-700',
    accent: 'bg-orange-500'
  },
  'project-launch': {
    bg: 'bg-gradient-to-br from-indigo-50 to-blue-100',
    border: 'border-indigo-200',
    text: 'text-indigo-700',
    accent: 'bg-indigo-500'
  },
  'team-appreciation': {
    bg: 'bg-gradient-to-br from-pink-50 to-rose-100',
    border: 'border-pink-200',
    text: 'text-pink-700',
    accent: 'bg-pink-500'
  },
  'custom': {
    bg: 'bg-gradient-to-br from-gray-50 to-slate-100',
    border: 'border-gray-200',
    text: 'text-gray-700',
    accent: 'bg-gray-500'
  }
}

export default function CelebrationTemplatePreview({ 
  template,
  content,
  templateData,
  media,
  location,
  className = "" 
}) {
  const { user } = useAuthStore()
  const { profileData, fullName, currentPosition, currentCompany, avatarUrl } = useCelebrationProfile()
  
  // Get template info - handle both template ID string and template object
  const templateId = typeof template === 'string' ? template : template?.id
  const templateInfo = celebrationTemplates[templateId] || celebrationTemplates.custom
  
  if (!templateId || (!content || content.trim() === '')) {
    return (
      <Card className="w-full">
        <CardContent className="p-6 text-center text-gray-500">
          <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>Select a template and start writing to see preview</p>
        </CardContent>
      </Card>
    )
  }

  const Icon = templateIcons[templateId] || Heart
  const colors = templateColors[templateId] || templateColors.custom

  return (
    <Card className={`w-full max-w-2xl mx-auto overflow-hidden shadow-lg ${className}`}>
      {/* Celebration Header */}
      <div className={`relative ${colors.bg} ${colors.border} border-b-2 p-6 overflow-hidden`}>
        {/* Decorative corner ribbon */}
        <div className={`absolute top-0 right-0 w-0 h-0 border-l-[50px] border-l-transparent border-t-[50px] ${colors.accent.replace('bg-', 'border-t-')}`}></div>
        
        {/* Celebration badge */}
        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1 shadow-md">
          <span className="text-sm font-medium text-gray-700">🎊 Celebrating</span>
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-4">
            <div className="relative">
              <Avatar className="w-16 h-16 border-4 border-white shadow-lg">
                <AvatarImage src={avatarUrl || user?.avatar_url} />
                <AvatarFallback className="text-lg">
                  {(fullName || user?.name || 'U').charAt(0)}
                </AvatarFallback>
              </Avatar>
              {/* Celebration emoji badge */}
              <div className={`absolute -bottom-2 -right-2 w-8 h-8 ${colors.accent} rounded-full flex items-center justify-center border-2 border-white shadow-md`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-xl font-bold text-white drop-shadow-md">
                  {fullName || user?.name || 'Your Name'}
                </h3>
                <CheckCircle className="w-5 h-5 text-white drop-shadow-md" />
              </div>
              <p className="text-white/90 text-sm drop-shadow-sm">
                {currentPosition ? `${currentPosition}${currentCompany ? ` at ${currentCompany}` : ''}` : 'Professional'}
              </p>
              <p className="text-white/70 text-xs mt-1">
                Just now
              </p>
            </div>
          </div>

          {/* Celebration announcement */}
          <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 border border-white/30">
            <div className="flex items-center gap-3">
              <div className={`p-3 ${colors.accent} rounded-full shadow-lg`}>
                <Icon className="w-8 h-8 text-white" />
              </div>
              <div>
                <h4 className="text-white font-semibold text-lg drop-shadow-sm">
                  {templateInfo?.category || 'Career'} Milestone!
                </h4>
                <p className="text-white/80 text-sm">
                  This is a special moment worth celebrating
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* User info bar */}
      <div className="px-6 py-3 bg-white border-b">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={avatarUrl || user?.avatar_url} />
            <AvatarFallback>
              {(fullName || user?.name || 'U').charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-semibold text-gray-900">
                {fullName || user?.name || 'Your Name'}
              </p>
              <CheckCircle className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-sm text-gray-500">
              {currentPosition ? `${currentPosition}${currentCompany ? ` at ${currentCompany}` : ''}` : 'Professional'}
            </p>
          </div>
        </div>
      </div>

      <CardContent className="p-6">
        {/* Post Content */}
        <div className="mb-6">
          <p className="text-gray-900 leading-relaxed text-base whitespace-pre-line">
            {content}
          </p>
          
          {/* Location */}
          {location && (
            <div className="flex items-center gap-1 mt-3 text-sm text-gray-600">
              <MapPin className="w-4 h-4" />
              <span>{location}</span>
            </div>
          )}
          
          {/* Template category badge */}
          <div className="mt-3">
            <Badge variant="secondary" className={`${colors.text} ${colors.bg}`}>
              <Icon className="w-3 h-3 mr-1" />
              Celebration
            </Badge>
          </div>
        </div>

        {/* Media Content */}
        {media && media.length > 0 && (
          <div className="mb-6 rounded-xl overflow-hidden">
            <img
              src={media[0].url}
              alt="Celebration media"
              className="w-full h-80 object-cover"
            />
          </div>
        )}

        {/* Congratulations prompt */}
        <div className={`p-4 ${colors.bg} rounded-xl border ${colors.border}`}>
          <p className={`text-sm ${colors.text} font-medium mb-3`}>
            🎉 Say congratulations to {fullName?.split(' ')[0] || 'them'}!
          </p>
          <p className="text-xs text-gray-600 mb-3">
            Celebrate their achievement and show your support
          </p>
          <div className="flex gap-2">
            <div className={`px-3 py-1 ${colors.accent} text-white rounded-full text-sm font-medium`}>
              🎊 Celebrate
            </div>
            <div className="px-3 py-1 border border-gray-300 text-gray-600 rounded-full text-sm">
              👏 Clap
            </div>
            <div className="px-3 py-1 border border-gray-300 text-gray-600 rounded-full text-sm">
              ❤️ Love
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
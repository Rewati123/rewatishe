"use client"

import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Briefcase, 
  GraduationCap, 
  Trophy, 
  Star, 
  Sparkles, 
  Users, 
  Heart,
  TrendingUp,
  Eye
} from 'lucide-react'

const popularExamples = [
  {
    id: 'new-job-example',
    template: 'new-job',
    title: "I'm happy to share that I'm starting a new position as Senior Software Engineer at TechCorp!",
    category: "Career",
    icon: Briefcase,
    color: "blue",
    stats: { views: 1234, reactions: 89 },
    preview: "Perfect for announcing new roles and career moves"
  },
  {
    id: 'education-example',
    template: 'education',
    title: "Excited to share that I've completed my Master of Science in Data Science from Stanford University!",
    category: "Education",
    icon: GraduationCap,
    color: "green",
    stats: { views: 856, reactions: 67 },
    preview: "Great for sharing educational achievements and certifications"
  },
  {
    id: 'anniversary-example',
    template: 'work-anniversary',
    title: "Today marks 3 years at TechCorp! Time flies when you're passionate about what you do.",
    category: "Professional",
    icon: Trophy,
    color: "purple",
    stats: { views: 2341, reactions: 156 },
    preview: "Celebrate work milestones and company loyalty"
  },
  {
    id: 'promotion-example',
    template: 'promotion',
    title: "I'm thrilled to announce that I've been promoted to Engineering Manager at TechCorp!",
    category: "Achievement",
    icon: Star,
    color: "orange",
    stats: { views: 1789, reactions: 124 },
    preview: "Share your career advancement and new responsibilities"
  }
]

const colorClasses = {
  blue: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-700',
    gradient: 'from-blue-50 to-indigo-100'
  },
  green: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-700',
    gradient: 'from-green-50 to-emerald-100'
  },
  purple: {
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    text: 'text-purple-700',
    gradient: 'from-purple-50 to-pink-100'
  },
  orange: {
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-700',
    gradient: 'from-orange-50 to-yellow-100'
  }
}

export default function CelebrationTemplateGallery({ onTemplateSelect }) {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Popular celebration examples
        </h3>
        <p className="text-gray-600">
          See how others are sharing their achievements
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {popularExamples.map((example) => {
          const Icon = example.icon
          const colors = colorClasses[example.color]
          
          return (
            <Card 
              key={example.id}
              className="group relative overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
              onClick={() => onTemplateSelect?.(example.template)}
            >
              {/* Header with gradient */}
              <div className={`p-4 bg-gradient-to-r ${colors.gradient} border-b ${colors.border}`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className={`p-2 bg-white rounded-lg shadow-sm`}>
                    <Icon className={`w-5 h-5 ${colors.text}`} />
                  </div>
                  <div>
                    <Badge variant="secondary" className="text-xs">
                      {example.category}
                    </Badge>
                  </div>
                </div>
                
                <p className="text-gray-900 font-medium text-sm leading-relaxed line-clamp-3">
                  {example.title}
                </p>
              </div>

              {/* Footer with stats */}
              <div className="p-4 bg-white">
                <p className="text-xs text-gray-600 mb-3">
                  {example.preview}
                </p>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>{example.stats.views}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      <span>{example.stats.reactions}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1 text-xs text-blue-600 font-medium group-hover:text-blue-800">
                    <TrendingUp className="w-3 h-3" />
                    <span>Use template</span>
                  </div>
                </div>
              </div>

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </Card>
          )
        })}
      </div>

      {/* Call to action */}
      <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
        <div className="mb-3">
          <Sparkles className="w-8 h-8 text-blue-600 mx-auto" />
        </div>
        <h4 className="font-semibold text-gray-900 mb-2">
          Ready to share your achievement?
        </h4>
        <p className="text-sm text-gray-600 mb-4">
          Choose a template above or create something custom that reflects your unique story
        </p>
        <div className="flex items-center justify-center gap-2 text-sm text-blue-600">
          <Trophy className="w-4 h-4" />
          <span>Join thousands celebrating their success</span>
        </div>
      </div>
    </div>
  )
}
"use client"

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import AIJobTitleInput from '@/components/ui/ai-job-title-input'
import { 
  Calendar,
  Building,
  MapPin,
  User,
  GraduationCap,
  Trophy,
  Briefcase,
  Star,
  Sparkles,
  Users,
  ChevronRight,
  Info
} from 'lucide-react'
import { useCelebrationProfile } from '@/hooks/useCelebrationProfile'

const templateFieldConfigs = {
  'new-job': {
    title: 'New Job Details',
    icon: Briefcase,
    color: 'blue',
    fields: [
      { key: 'position', label: 'Job Title', icon: User, required: true, placeholder: 'e.g., Senior Product Manager' },
      { key: 'company', label: 'Company', icon: Building, required: true, placeholder: 'e.g., TechCorp Inc.' },
      { key: 'location', label: 'Location', icon: MapPin, required: false, placeholder: 'e.g., San Francisco, CA' },
      { key: 'startDate', label: 'Start Date', icon: Calendar, required: false, type: 'date' }
    ]
  },
  'work-anniversary': {
    title: 'Work Anniversary',
    icon: Trophy,
    color: 'purple',
    fields: [
      { key: 'years', label: 'Years at Company', icon: Calendar, required: true, type: 'number', placeholder: 'e.g., 3' },
      { key: 'company', label: 'Company', icon: Building, required: true, placeholder: 'e.g., TechCorp Inc.' },
      { key: 'position', label: 'Current Position', icon: User, required: false, placeholder: 'e.g., Senior Developer' },
      { key: 'highlights', label: 'Key Achievements', icon: Star, required: false, placeholder: 'e.g., Led 5 major projects' }
    ]
  },
  'education': {
    title: 'Education Achievement',
    icon: GraduationCap,
    color: 'green',
    fields: [
      { key: 'degree', label: 'Degree/Certification', icon: GraduationCap, required: true, placeholder: 'e.g., Master of Science' },
      { key: 'institution', label: 'Institution', icon: Building, required: true, placeholder: 'e.g., Stanford University' },
      { key: 'field', label: 'Field of Study', icon: User, required: false, placeholder: 'e.g., Data Science' },
      { key: 'graduationDate', label: 'Completion Date', icon: Calendar, required: false, type: 'date' }
    ]
  },
  'promotion': {
    title: 'Promotion Details',
    icon: Star,
    color: 'orange',
    fields: [
      { key: 'newRole', label: 'New Position', icon: User, required: true, placeholder: 'e.g., Engineering Manager' },
      { key: 'company', label: 'Company', icon: Building, required: true, placeholder: 'e.g., TechCorp Inc.' },
      { key: 'previousRole', label: 'Previous Position', icon: User, required: false, placeholder: 'e.g., Senior Developer' },
      { key: 'promotionDate', label: 'Effective Date', icon: Calendar, required: false, type: 'date' }
    ]
  },
  'project-launch': {
    title: 'Project Launch',
    icon: Sparkles,
    color: 'indigo',
    fields: [
      { key: 'projectName', label: 'Project Name', icon: Star, required: true, placeholder: 'e.g., Mobile App 2.0' },
      { key: 'description', label: 'Project Description', icon: Info, required: false, placeholder: 'Brief description of the project' },
      { key: 'company', label: 'Company/Organization', icon: Building, required: false, placeholder: 'e.g., TechCorp Inc.' },
      { key: 'teamSize', label: 'Team Size', icon: Users, required: false, type: 'number', placeholder: 'e.g., 8' }
    ]
  },
  'team-appreciation': {
    title: 'Team Appreciation',
    icon: Users,
    color: 'pink',
    fields: [
      { key: 'teamMembers', label: 'Team/Colleagues', icon: Users, required: true, placeholder: 'e.g., Sarah, Mike, and the Design Team' },
      { key: 'achievement', label: 'What They Achieved', icon: Trophy, required: true, placeholder: 'e.g., Successfully launched the new product' },
      { key: 'company', label: 'Company/Organization', icon: Building, required: false, placeholder: 'e.g., TechCorp Inc.' },
      { key: 'impact', label: 'Impact/Results', icon: Star, required: false, placeholder: 'e.g., 50% increase in user engagement' }
    ]
  }
}

const colorClasses = {
  blue: 'border-blue-200 bg-blue-50',
  purple: 'border-purple-200 bg-purple-50',
  green: 'border-green-200 bg-green-50',
  orange: 'border-orange-200 bg-orange-50',
  indigo: 'border-indigo-200 bg-indigo-50',
  pink: 'border-pink-200 bg-pink-50'
}

export default function CelebrationTemplateForm({ 
  template, 
  templateData, 
  onTemplateDataChange,
  className = ""
}) {
  const { getTemplateData } = useCelebrationProfile()
  const [formData, setFormData] = useState({})
  const [isAutoFilled, setIsAutoFilled] = useState(false)

  const config = templateFieldConfigs[template]

  useEffect(() => {
    if (template && !isAutoFilled) {
      // Auto-fill with profile data
      const profileData = getTemplateData(template)
      setFormData(profileData)
      onTemplateDataChange?.(profileData)
      setIsAutoFilled(true)
    }
  }, [template, getTemplateData, onTemplateDataChange, isAutoFilled])

  const handleFieldChange = (fieldKey, value) => {
    const newData = { ...formData, [fieldKey]: value }
    setFormData(newData)
    onTemplateDataChange?.(newData)
  }

  const handleAutoFill = () => {
    const profileData = getTemplateData(template)
    setFormData(profileData)
    onTemplateDataChange?.(profileData)
  }

  if (!config) return null

  const Icon = config.icon
  const colorClass = colorClasses[config.color] || colorClasses.blue

  return (
    <Card className={`${colorClass} border-2 ${className}`}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Icon className="w-5 h-5 text-gray-700" />
            </div>
            <div>
              <CardTitle className="text-lg text-gray-900">
                {config.title}
              </CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                Fill in the details to personalize your celebration
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoFill}
            className="text-blue-600 border-blue-200 hover:bg-blue-50"
          >
            <Sparkles className="w-4 h-4 mr-1" />
            Auto-fill
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {config.fields.map((field) => {
            const FieldIcon = field.icon
            
            return (
              <div key={field.key} className="space-y-2">
                <Label 
                  htmlFor={field.key} 
                  className="flex items-center gap-2 text-sm font-medium text-gray-700"
                >
                  <FieldIcon className="w-4 h-4" />
                  {field.label}
                  {field.required && (
                    <Badge variant="secondary" className="text-xs">
                      Required
                    </Badge>
                  )}
                </Label>
                
                {field.key === 'position' || field.key === 'newRole' || field.key === 'previousRole' ? (
                  <AIJobTitleInput
                    value={formData[field.key] || ''}
                    onChange={(value) => handleFieldChange(field.key, value)}
                    placeholder={field.placeholder}
                    template={template}
                    label=""
                    className="w-full"
                  />
                ) : (
                  <Input
                    id={field.key}
                    type={field.type || 'text'}
                    value={formData[field.key] || ''}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="bg-white border-gray-200 focus:border-blue-400 focus:ring-blue-400"
                    required={field.required}
                  />
                )}
              </div>
            )
          })}
        </div>

        {/* Template tip */}
        <div className="mt-6 p-3 bg-white/70 rounded-lg border border-gray-200">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-gray-600">
              <strong className="text-gray-800">Tip:</strong> {getTemplateTip(template)}
            </div>
          </div>
        </div>

        {/* Progress indicator */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Form completion</span>
            <span>{getCompletionPercentage(config.fields, formData)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${getCompletionPercentage(config.fields, formData)}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Helper functions
function getTemplateTip(template) {
  const tips = {
    'new-job': 'Include your excitement and what you\'re looking forward to in your new role.',
    'work-anniversary': 'Mention specific achievements or growth during your time at the company.',
    'education': 'Share what you learned and how it will impact your career goals.',
    'promotion': 'Highlight the journey that led to this promotion and thank your supporters.',
    'project-launch': 'Describe the impact and what makes this project special.',
    'team-appreciation': 'Be specific about contributions and how they made a difference.'
  }
  return tips[template] || 'Share what makes this moment special and meaningful to you.'
}

function getCompletionPercentage(fields, formData) {
  const requiredFields = fields.filter(f => f.required)
  const filledRequired = requiredFields.filter(f => formData[f.key]?.trim()).length
  const allFilledFields = fields.filter(f => formData[f.key]?.trim()).length
  
  // Weight required fields more heavily
  const requiredWeight = 0.7
  const optionalWeight = 0.3
  
  const requiredCompletion = requiredFields.length > 0 ? (filledRequired / requiredFields.length) : 1
  const overallCompletion = fields.length > 0 ? (allFilledFields / fields.length) : 1
  
  const weighted = (requiredCompletion * requiredWeight) + (overallCompletion * optionalWeight)
  
  return Math.round(weighted * 100)
}
"use client"

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Sparkles, 
  Camera, 
  Image as ImageIcon, 
  FileText, 
  Smile,
  MapPin,
  Users,
  Globe,
  Lock,
  Settings,
  X,
  Upload
} from 'lucide-react'
import CelebrationTemplatePreview from './celebration-template-preview'
import CelebrationTemplateSuggestions from './celebration-template-suggestions'
import CelebrationTemplateGallery from './celebration-template-gallery'
import CelebrationTemplateForm from './celebration-template-form'
import { useCelebrationProfile } from '@/hooks/useCelebrationProfile'

const celebrationTemplates = {
  'new-job': {
    title: 'New Job',
    placeholder: "I'm happy to share that I'm starting a new position as...",
    fields: ['position', 'company', 'startDate'],
    icon: '💼'
  },
  'work-anniversary': {
    title: 'Work Anniversary',
    placeholder: "Today marks [X] years at [Company]! Time flies when...",
    fields: ['years', 'company', 'achievements'],
    icon: '🎉'
  },
  'education': {
    title: 'Education Achievement',
    placeholder: "Excited to share that I've completed my...",
    fields: ['degree', 'institution', 'field'],
    icon: '🎓'
  },
  'promotion': {
    title: 'Promotion',
    placeholder: "I'm thrilled to announce that I've been promoted to...",
    fields: ['newRole', 'company', 'highlights'],
    icon: '⭐'
  },
  'project-launch': {
    title: 'Project Launch',
    placeholder: "Proud to announce the launch of...",
    fields: ['projectName', 'description', 'teamSize'],
    icon: '🚀'
  },
  'team-appreciation': {
    title: 'Team Appreciation',
    placeholder: "I want to take a moment to appreciate...",
    fields: ['teamMembers', 'achievement', 'gratitude'],
    icon: '🙏'
  },
  'custom': {
    title: 'Custom Celebration',
    placeholder: "Share what you're celebrating...",
    fields: ['customTitle', 'description'],
    icon: '✨'
  }
}

const visibilityOptions = [
  { value: 'public', label: 'Anyone', icon: Globe, description: 'Visible to everyone on SHEconomy' },
  { value: 'connections', label: 'Connections only', icon: Users, description: 'Only your connections can see this' },
  { value: 'private', label: 'Only me', icon: Lock, description: 'Only you can see this post' }
]

export default function EnhancedCelebrationComposer({ 
  isOpen, 
  onClose, 
  onPost,
  initialTemplate = null,
  showBackButton = false,
  onBack = null
}) {
  const { profileData, getTemplateData, fullName, currentPosition, currentCompany, location: profileLocation } = useCelebrationProfile()
  const [selectedTemplate, setSelectedTemplate] = useState(initialTemplate)
  const [content, setContent] = useState('')
  const [templateData, setTemplateData] = useState({})
  const [media, setMedia] = useState([])
  const [visibility, setVisibility] = useState('public')
  const [location, setLocation] = useState('')
  const [isPosting, setIsPosting] = useState(false)
  const [activeTab, setActiveTab] = useState('compose')
  const fileInputRef = useRef(null)

  if (!isOpen) return null

  const handleTemplateSelect = (templateId) => {
    setSelectedTemplate(templateId)
    setActiveTab('compose')
    
    // Pre-fill content and data based on template and profile
    const template = celebrationTemplates[templateId]
    
    if (template) {
      // Get template-specific data from profile (if available)
      const profileTemplateData = profileData ? getTemplateData(templateId) : {}
      setTemplateData(profileTemplateData)
      
      // Generate personalized content
      let personalizedContent = template.placeholder
      
      // Always set the template content, even if profile data is unavailable
      if (profileData && profileTemplateData) {
        // Try to personalize with profile data
        switch (templateId) {
          case 'new-job':
            if (profileTemplateData.position && profileTemplateData.company) {
              personalizedContent = `I'm happy to share that I'm starting a new position as ${profileTemplateData.position} at ${profileTemplateData.company}!`
            }
            break
            
          case 'work-anniversary':
            if (profileTemplateData.years && profileTemplateData.company) {
              personalizedContent = `Today marks ${profileTemplateData.years} year${profileTemplateData.years > 1 ? 's' : ''} at ${profileTemplateData.company}! Time flies when you're passionate about what you do.`
            }
            break
            
          case 'promotion':
            if (profileTemplateData.newRole && profileTemplateData.company) {
              personalizedContent = `I'm thrilled to announce that I've been promoted to ${profileTemplateData.newRole} at ${profileTemplateData.company}!`
            }
            break
            
          case 'education':
            if (profileTemplateData.field) {
              personalizedContent = `Excited to share that I've completed my studies in ${profileTemplateData.field}!`
            }
            break
        }
      }
      
      setContent(personalizedContent)
      
      // Set location from profile if available
      if (profileLocation && !location) {
        setLocation(profileLocation)
      }
    } else if (template) {
      setContent(template.placeholder)
    }
  }

  const handleMediaUpload = (event) => {
    const files = Array.from(event.target.files)
    // Handle file upload logic here
    console.log('Files selected:', files)
  }

  const handlePost = async () => {
    if (!content.trim() && media.length === 0) return
    
    setIsPosting(true)
    
    try {
      const postData = {
        content: content.trim(),
        template: selectedTemplate,
        templateData,
        media,
        visibility,
        location: location.trim() || null,
        type: 'celebration'
      }
      
      await onPost(postData)
      
      // Reset form
      setContent('')
      setTemplateData({})
      setMedia([])
      setLocation('')
      setSelectedTemplate(null)
      onClose()
    } catch (error) {
      console.error('Failed to post celebration:', error)
    } finally {
      setIsPosting(false)
    }
  }

  const currentTemplate = selectedTemplate ? celebrationTemplates[selectedTemplate] : null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden bg-white">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center gap-3">
            {showBackButton && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onBack}
                className="text-gray-500 hover:text-gray-700 mr-2"
              >
                ←
              </Button>
            )}
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <Sparkles className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {currentTemplate ? `${currentTemplate.icon} ${currentTemplate.title}` : 'Celebrate an Achievement'}
              </h2>
              <p className="text-sm text-gray-600">
                Share your success with the community
              </p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 m-6 mb-0">
              <TabsTrigger value="suggestions">Smart Suggestions</TabsTrigger>
              <TabsTrigger value="gallery">Browse Examples</TabsTrigger>
              <TabsTrigger value="compose">Compose Post</TabsTrigger>
            </TabsList>

            <TabsContent value="suggestions" className="p-6">
              <CelebrationTemplateSuggestions onTemplateSelect={handleTemplateSelect} />
            </TabsContent>

            <TabsContent value="gallery" className="p-6">
              <CelebrationTemplateGallery onTemplateSelect={handleTemplateSelect} />
            </TabsContent>

            <TabsContent value="compose" className="p-6">
              {!selectedTemplate ? (
                <div className="text-center py-12">
                  <Sparkles className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Choose a celebration template
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Select from suggestions or browse examples to get started
                  </p>
                  <div className="flex gap-3 justify-center">
                    <Button onClick={() => setActiveTab('suggestions')}>
                      View Suggestions
                    </Button>
                    <Button variant="outline" onClick={() => setActiveTab('gallery')}>
                      Browse Examples
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Form */}
                  <div className="space-y-6">
                    {/* Template Header */}
                    <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                      <span className="text-2xl">{currentTemplate.icon}</span>
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {currentTemplate.title}
                        </h3>
                        <Button
                          variant="link"
                          size="sm"
                          className="p-0 h-auto text-blue-600"
                          onClick={() => setSelectedTemplate(null)}
                        >
                          Change template
                        </Button>
                      </div>
                    </div>

                    {/* Template-specific form */}
                    <CelebrationTemplateForm
                      template={selectedTemplate}
                      templateData={templateData}
                      onTemplateDataChange={setTemplateData}
                    />

                    {/* Content Input */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-gray-700">
                        Your celebration message
                      </label>
                      <Textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={currentTemplate.placeholder}
                        className="min-h-[120px] resize-none"
                        maxLength={3000}
                      />
                      <div className="flex justify-between items-center text-sm text-gray-500">
                        <span>{content.length}/3000 characters</span>
                        <Button variant="ghost" size="sm">
                          <Smile className="w-4 h-4 mr-1" />
                          Add emoji
                        </Button>
                      </div>
                    </div>

                    {/* Media Upload */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-gray-700">
                        Add media (optional)
                      </label>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <ImageIcon className="w-4 h-4 mr-2" />
                          Photo
                        </Button>
                        <Button variant="outline" size="sm">
                          <Camera className="w-4 h-4 mr-2" />
                          Camera
                        </Button>
                        <Button variant="outline" size="sm">
                          <FileText className="w-4 h-4 mr-2" />
                          Document
                        </Button>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*,video/*"
                        onChange={handleMediaUpload}
                        className="hidden"
                      />
                    </div>

                    {/* Location */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-gray-700">
                        Add location (optional)
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="Where are you?"
                          className="pl-10"
                        />
                      </div>
                    </div>

                    {/* Visibility */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-gray-700">
                        Who can see this?
                      </label>
                      <div className="space-y-2">
                        {visibilityOptions.map((option) => {
                          const Icon = option.icon
                          return (
                            <div
                              key={option.value}
                              className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                visibility === option.value
                                  ? 'border-blue-500 bg-blue-50'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                              onClick={() => setVisibility(option.value)}
                            >
                              <Icon className="w-4 h-4 text-gray-600" />
                              <div className="flex-1">
                                <div className="font-medium text-sm text-gray-900">
                                  {option.label}
                                </div>
                                <div className="text-xs text-gray-600">
                                  {option.description}
                                </div>
                              </div>
                              <div className={`w-4 h-4 rounded-full border-2 ${
                                visibility === option.value
                                  ? 'border-blue-500 bg-blue-500'
                                  : 'border-gray-300'
                              }`}>
                                {visibility === option.value && (
                                  <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">Preview</h3>
                    <CelebrationTemplatePreview
                      template={selectedTemplate}
                      content={content}
                      templateData={templateData}
                      media={media}
                      location={location}
                    />
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        {selectedTemplate && activeTab === 'compose' && (
          <div className="p-6 border-t bg-gray-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Celebration Post
                </Badge>
                <Button variant="ghost" size="sm">
                  <Settings className="w-4 h-4 mr-1" />
                  Advanced
                </Button>
              </div>
              
              <div className="flex items-center gap-3">
                <Button 
                  variant="outline" 
                  onClick={onClose}
                  disabled={isPosting}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handlePost}
                  disabled={(!content.trim() && media.length === 0) || isPosting}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isPosting ? (
                    <>
                      <Upload className="w-4 h-4 mr-2 animate-spin" />
                      Posting...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Post Celebration
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
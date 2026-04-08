"use client"

import { useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  X, 
  Upload, 
  Image as ImageIcon, 
  ChevronLeft, 
  Sparkles,
  Trophy,
  Briefcase,
  GraduationCap,
  Heart,
  Users,
  Star,
  Calendar,
  MapPin
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import mediaUploadService from "@/lib/services/media-upload-service"
import CelebrationTemplatePreview from "./celebration-template-preview"
import useAuthStore from "@/stores/authStore"

const linkedInTemplates = [
  {
    id: 'new-job',
    title: "I'm happy to share that I'm starting a new position as [Job Title] at [Company]!",
    category: "Career",
    icon: Briefcase,
    color: "blue",
    bgGradient: "from-blue-50 to-indigo-100",
    borderColor: "border-blue-200",
    textColor: "text-blue-700",
    description: "Share your new job announcement",
    fields: [
      { name: 'jobTitle', label: 'Job Title', placeholder: 'Software Engineer', required: true },
      { name: 'company', label: 'Company', placeholder: 'Tech Corp', required: true },
      { name: 'startDate', label: 'Start Date', placeholder: 'January 2024', type: 'text' },
      { name: 'location', label: 'Location', placeholder: 'San Francisco, CA' }
    ]
  },
  {
    id: 'work-anniversary',
    title: "Today marks [X years] at [Company]! Time flies when you're passionate about what you do.",
    category: "Professional",
    icon: Trophy,
    color: "purple",
    bgGradient: "from-purple-50 to-pink-100",
    borderColor: "border-purple-200",
    textColor: "text-purple-700",
    description: "Celebrate work milestone",
    fields: [
      { name: 'years', label: 'Years', placeholder: '2', required: true },
      { name: 'company', label: 'Company', placeholder: 'Tech Corp', required: true },
      { name: 'role', label: 'Current Role', placeholder: 'Senior Developer' }
    ]
  },
  {
    id: 'education',
    title: "Excited to share that I've completed my [Degree/Certification] in [Field] from [Institution]!",
    category: "Education",
    icon: GraduationCap,
    color: "green",
    bgGradient: "from-green-50 to-emerald-100",
    borderColor: "border-green-200",
    textColor: "text-green-700",
    description: "Share educational achievement",
    fields: [
      { name: 'degree', label: 'Degree/Certification', placeholder: 'Master of Science', required: true },
      { name: 'field', label: 'Field of Study', placeholder: 'Computer Science', required: true },
      { name: 'institution', label: 'Institution', placeholder: 'Stanford University', required: true },
      { name: 'year', label: 'Year', placeholder: '2024' }
    ]
  },
  {
    id: 'promotion',
    title: "I'm thrilled to announce that I've been promoted to [New Title] at [Company]!",
    category: "Achievement",
    icon: Star,
    color: "orange",
    bgGradient: "from-orange-50 to-yellow-100",
    borderColor: "border-orange-200",
    textColor: "text-orange-700",
    description: "Celebrate your promotion",
    fields: [
      { name: 'newTitle', label: 'New Title', placeholder: 'Senior Manager', required: true },
      { name: 'company', label: 'Company', placeholder: 'Tech Corp', required: true },
      { name: 'previousTitle', label: 'Previous Title', placeholder: 'Team Lead' }
    ]
  },
  {
    id: 'project-launch',
    title: "Proud to announce the launch of [Project Name]! This has been an incredible journey.",
    category: "Achievement",
    icon: Sparkles,
    color: "indigo",
    bgGradient: "from-indigo-50 to-blue-100",
    borderColor: "border-indigo-200",
    textColor: "text-indigo-700",
    description: "Share project milestone",
    fields: [
      { name: 'projectName', label: 'Project Name', placeholder: 'Mobile App 2.0', required: true },
      { name: 'description', label: 'Brief Description', placeholder: 'Revolutionary mobile experience', type: 'textarea' },
      { name: 'teamSize', label: 'Team Size', placeholder: '5 people' }
    ]
  },
  {
    id: 'team-appreciation',
    title: "Grateful to work with such an amazing team! Here's to our recent success with [Achievement].",
    category: "Team",
    icon: Users,
    color: "pink",
    bgGradient: "from-pink-50 to-rose-100",
    borderColor: "border-pink-200",
    textColor: "text-pink-700",
    description: "Appreciate your team",
    fields: [
      { name: 'achievement', label: 'Team Achievement', placeholder: 'Q4 Goals', required: true },
      { name: 'teamName', label: 'Team Name', placeholder: 'Engineering Team' }
    ]
  },
  {
    id: 'custom',
    title: "I'm excited to share...",
    category: "Custom",
    icon: Heart,
    color: "gray",
    bgGradient: "from-gray-50 to-slate-100",
    borderColor: "border-gray-200",
    textColor: "text-gray-700",
    description: "Create your own message",
    fields: [
      { name: 'customTitle', label: 'Your Announcement', placeholder: 'What would you like to celebrate?', type: 'textarea', required: true }
    ]
  }
]

export default function LinkedInCelebrationModal({ isOpen, onClose, onSelect }) {
  const [step, setStep] = useState('template') // 'template', 'customize', 'media'
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [formData, setFormData] = useState({})
  const [uploadedImage, setUploadedImage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [generatedContent, setGeneratedContent] = useState('')
  const fileInputRef = useRef(null)
  const { toast } = useToast()
  const { profile, user } = useAuthStore()

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template)
    setFormData({})
    setStep('customize')
  }

  const handleInputChange = (fieldName, value) => {
    setFormData(prev => ({
      ...prev,
      [fieldName]: value
    }))
  }

  const generateContent = () => {
    if (!selectedTemplate) return ''
    
    let content = selectedTemplate.title
    
    // Replace placeholders with form data
    Object.entries(formData).forEach(([key, value]) => {
      if (value && value.trim()) {
        // Handle common placeholder patterns
        const patterns = {
          jobTitle: /\[Job Title\]/g,
          company: /\[Company\]/g,
          years: /\[X years\]/g,
          degree: /\[Degree\/Certification\]/g,
          field: /\[Field\]/g,
          institution: /\[Institution\]/g,
          newTitle: /\[New Title\]/g,
          projectName: /\[Project Name\]/g,
          achievement: /\[Achievement\]/g,
          customTitle: /I'm excited to share\.\.\./g
        }
        
        if (patterns[key]) {
          content = content.replace(patterns[key], value)
        }
      }
    })
    
    return content
  }

  const handleNext = () => {
    if (step === 'customize') {
      const content = generateContent()
      setGeneratedContent(content)
      setStep('preview')
    } else if (step === 'preview') {
      // Create final celebration data
      const celebrationData = {
        type: selectedTemplate.id,
        category: selectedTemplate.category.toLowerCase(),
        title: generatedContent,
        template: selectedTemplate,
        formData,
        uploadedImage,
        content: generatedContent
      }
      
      onSelect(celebrationData)
      onClose()
      
      // Reset state
      setStep('template')
      setSelectedTemplate(null)
      setFormData({})
      setGeneratedContent('')
      setUploadedImage(null)
    }
  }

  const handleBack = () => {
    if (step === 'customize') {
      setStep('template')
      setSelectedTemplate(null)
    } else if (step === 'preview') {
      setStep('customize')
    }
  }

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return
    
    setUploading(true)
    try {
      const file = files[0]
      const reader = new FileReader()
      
      reader.onload = async (e) => {
        const previewUrl = e.target.result
        
        const result = await mediaUploadService.uploadFile(
          file,
          "image",
          (progress) => console.log("Upload progress:", progress),
          "celebrations",
          user
        )
        
        if (result && result.url) {
          setUploadedImage({
            url: result.url,
            preview: previewUrl
          })
          toast({
            title: "Image uploaded successfully",
            description: "Your celebration image is ready"
          })
        }
        
        setUploading(false)
      }
      
      reader.readAsDataURL(file)
    } catch (error) {
      console.error("Upload error:", error)
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive"
      })
      setUploading(false)
    }
  }

  const canProceed = () => {
    if (step === 'customize') {
      const requiredFields = selectedTemplate?.fields?.filter(field => field.required) || []
      return requiredFields.every(field => formData[field.name]?.trim())
    }
    return true
  }

  return (
   <Dialog open={isOpen} onOpenChange={onClose}>
  <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden p-0">
    <DialogHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50 sticky top-0 z-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {step !== 'template' && (
            <Button variant="ghost" size="sm" onClick={handleBack}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
          )}
          <div>
            <DialogTitle className="text-xl font-semibold text-gray-900">
              {step === 'template' && "Celebrate an achievement"}
              {step === 'customize' && `Customize your ${selectedTemplate?.category?.toLowerCase()} post`}
              {step === 'preview' && "Preview your celebration"}
            </DialogTitle>
            <p className="text-sm text-gray-600 mt-1">
              {step === 'template' && "Choose a template or write something custom"}
              {step === 'customize' && "Fill in the details to personalize your message"}
              {step === 'preview' && "Review and publish your celebration"}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="w-5 h-5" />
        </Button>
      </div>
    </DialogHeader>

    <div className="flex flex-col" style={{ height: 'calc(90vh - 140px)' }}>
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {step === 'template' && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  What would you like to celebrate?
                </h3>
                <p className="text-gray-600">
                  Choose from our LinkedIn-style templates or create something custom
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {linkedInTemplates.map((template) => {
                  const Icon = template.icon
                  return (
                    <div
                      key={template.id}
                      onClick={() => handleTemplateSelect(template)}
                      className={`group relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 bg-gradient-to-br ${template.bgGradient} ${template.borderColor}`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`p-3 bg-white rounded-lg shadow-sm group-hover:scale-110 transition-transform`}>
                          <Icon className={`w-6 h-6 ${template.textColor}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="secondary" className="text-xs">
                              {template.category}
                            </Badge>
                          </div>
                          <h4 className={`font-semibold ${template.textColor} mb-2 line-clamp-2`}>
                            {template.title.split('[')[0]}...
                          </h4>
                          <p className="text-sm text-gray-600">
                            {template.description}
                          </p>
                        </div>
                      </div>
                      
                      {/* Hover effect overlay */}
                      <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 rounded-xl transition-opacity"></div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {step === 'customize' && selectedTemplate && (
            <div className="space-y-6">
              <div className={`p-4 rounded-lg bg-gradient-to-r ${selectedTemplate.bgGradient} ${selectedTemplate.borderColor} border`}>
                <div className="flex items-center gap-3">
                  <selectedTemplate.icon className={`w-8 h-8 ${selectedTemplate.textColor}`} />
                  <div>
                    <h3 className={`font-semibold ${selectedTemplate.textColor}`}>
                      {selectedTemplate.category} Celebration
                    </h3>
                    <p className={`text-sm ${selectedTemplate.textColor} opacity-80`}>
                      {selectedTemplate.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {selectedTemplate.fields?.map((field) => (
                  <div key={field.name}>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </Label>
                    {field.type === 'textarea' ? (
                      <Textarea
                        placeholder={field.placeholder}
                        value={formData[field.name] || ''}
                        onChange={(e) => handleInputChange(field.name, e.target.value)}
                        className="min-h-[100px] resize-y"
                      />
                    ) : (
                      <Input
                        placeholder={field.placeholder}
                        value={formData[field.name] || ''}
                        onChange={(e) => handleInputChange(field.name, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Live Preview */}
              <div className="border rounded-lg p-4 bg-gray-50">
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Preview
                </Label>
                <p className="text-gray-900 italic">
                  {generateContent() || selectedTemplate.title}
                </p>
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-6">
              <div className="text-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  How your celebration will look
                </h3>
                <p className="text-gray-600 text-sm">
                  This is how your post will appear in your network's feed
                </p>
              </div>

              {/* Live Preview - Scrollable section */}
              <div className="max-h-[400px] overflow-y-auto border rounded-lg p-4">
                <CelebrationTemplatePreview
                  celebrationData={{
                    type: selectedTemplate.id,
                    title: generatedContent,
                    template: selectedTemplate,
                    uploadedImage
                  }}
                  userProfile={profile}
                />
              </div>

              {/* Add Image Section */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-gray-700">
                  Add a photo (optional)
                </Label>
                
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => handleFileUpload(e.target.files)}
                  accept="image/*"
                  className="hidden"
                />
                
                {uploadedImage ? (
                  <div className="relative">
                    <img
                      src={uploadedImage.preview}
                      alt="Celebration"
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setUploadedImage(null)}
                      className="absolute top-2 right-2"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-400 transition-colors cursor-pointer text-center"
                  >
                    {uploading ? (
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                        <p className="text-gray-600">Uploading...</p>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 font-medium">Click to add a photo</p>
                        <p className="text-sm text-gray-500 mt-1">PNG, JPG up to 10MB</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer - Fixed at bottom */}
      <div className="px-6 py-4 border-t bg-gray-50 flex justify-between items-center sticky bottom-0 z-10">
        <div className="text-sm text-gray-500">
          {step === 'template' && `${linkedInTemplates.length} templates available`}
          {step === 'customize' && 'Fill required fields to continue'}
          {step === 'preview' && 'Ready to publish your celebration'}
        </div>
        
        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          
          {(step === 'customize' || step === 'preview') && (
            <Button 
              onClick={handleNext} 
              disabled={!canProceed() || uploading}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {step === 'customize' && 'Preview'}
              {step === 'preview' && 'Share Celebration'}
            </Button>
          )}
        </div>
      </div>
    </div>
  </DialogContent>
</Dialog>
  )
}
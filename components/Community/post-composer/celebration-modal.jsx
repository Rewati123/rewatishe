"use client"

import { useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { X, Upload, Image as ImageIcon } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import mediaUploadService from "@/lib/services/media-upload-service"

const celebrationTemplates = [
  {
    id: 1,
    name: "New Educational Milestone",
    type: "education",
    icon: "🎓",
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
    textColor: "text-blue-700"
  },
  {
    id: 2,
    name: "Work Anniversary",
    type: "professional",
    icon: "🎉",
    bgColor: "bg-purple-50",
    borderColor: "border-purple-200",
    textColor: "text-purple-700"
  },
  {
    id: 3,
    name: "New Job",
    type: "career",
    icon: "💼",
    bgColor: "bg-green-50",
    borderColor: "border-green-200",
    textColor: "text-green-700"
  },
  {
    id: 4,
    name: "Career Milestone",
    type: "achievement",
    icon: "🚀",
    bgColor: "bg-orange-50",
    borderColor: "border-orange-200",
    textColor: "text-orange-700"
  }
]

export default function CelebrationModal({ isOpen, onClose, onSelect }) {
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [uploadedImage, setUploadedImage] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)
  const { toast } = useToast()

  const handleTemplateSelect = (template) => {
    console.log("Selected template:", template)
    setSelectedTemplate(template)
  }

  const handleNext = () => {
    console.log("Handle Next clicked")
    if (selectedTemplate) {
      const templateWithImage = {
        ...selectedTemplate,
        uploadedImage
      }
      console.log("Template with image:", templateWithImage)
      onSelect(templateWithImage)
      onClose()
    }
  }

  const handleFileUpload = async (files) => {
    console.log("File upload triggered:", files)
    if (!files || files.length === 0) return
    
    setUploading(true)
    try {
      const file = files[0]
      console.log("Selected file:", file)

      // ✅ Generate base64 preview (safe for CSP)
      const reader = new FileReader()
      reader.onload = async (e) => {
        const previewUrl = e.target.result
        console.log("Generated base64 preview URL:", previewUrl)

        const result = await mediaUploadService.uploadFile(
          file,
          "image",
          (progress) => console.log("Upload progress:", progress),
          "posts"
        )
        
        console.log("Upload result:", result)

        if (result && result.url) {
          setUploadedImage({
            url: result.url,
            preview: previewUrl
          })
          toast({
            title: "Image uploaded",
            description: "Your celebration image has been uploaded successfully"
          })
        } else {
          throw new Error("Upload succeeded but no URL returned")
        }

        setUploading(false)
      }
      reader.readAsDataURL(file) // ✅ Base64 preview (safe)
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

  const handleBack = () => {
    console.log("Back button clicked")
    if (selectedTemplate) {
      setSelectedTemplate(null)
    } else {
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 py-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">
              {selectedTemplate ? selectedTemplate.name : "What are you celebrating?"}
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="p-6">
          {!selectedTemplate ? (
            // Template selection view
            <div className="space-y-4">
              <p className="text-gray-600 mb-6">
                Select a milestone to share with your network
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {celebrationTemplates.map((template) => (
                  <div
                    key={template.id}
                    onClick={() => handleTemplateSelect(template)}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${template.bgColor} ${template.borderColor}`}
                  >
                    <div className="flex items-center space-x-3 mb-3">
                      <span className="text-3xl">{template.icon}</span>
                      <div>
                        <h3 className={`font-semibold ${template.textColor}`}>
                          {template.name}
                        </h3>
                        <p className={`text-sm ${template.textColor} opacity-70 capitalize`}>
                          {template.type}
                        </p>
                      </div>
                    </div>
                    <div className="w-full h-24 bg-white/50 rounded border-2 border-dashed border-gray-300 flex items-center justify-center mb-3">
                      <ImageIcon className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className={`text-xs ${template.textColor} opacity-60`}>
                      Celebrating an {template.type}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            // Template detail + upload section
            <div className="space-y-6">
              <div className={`p-4 rounded-lg ${selectedTemplate.bgColor} ${selectedTemplate.borderColor} border-2`}>
                <div className="flex items-center space-x-3 mb-4">
                  <span className="text-4xl">{selectedTemplate.icon}</span>
                  <div>
                    <h3 className={`text-lg font-semibold ${selectedTemplate.textColor}`}>
                      Celebrating {selectedTemplate.name}
                    </h3>
                    <p className={`text-sm ${selectedTemplate.textColor} opacity-80 capitalize`}>
                      {selectedTemplate.type}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="text-center">
                  <h4 className="font-semibold text-gray-900 mb-2">Add a photo</h4>
                  <p className="text-sm text-gray-600 mb-4">Or select from below</p>
                  
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => handleFileUpload(e.target.files)}
                    accept="image/*"
                    className="hidden"
                  />
                  
                  {uploadedImage ? (
                    <div className="relative">
                      <p className="text-sm text-gray-500 mb-2">Preview Image:</p>
                      <img
                        src={uploadedImage.preview}
                        alt="Uploaded celebration"
                        className="w-full h-48 object-cover rounded-lg border"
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
                    <div>
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-400 transition-colors cursor-pointer"
                      >
                        {uploading ? (
                          <div className="flex flex-col items-center">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-2"></div>
                            <p className="text-gray-600">Uploading...</p>
                          </div>
                        ) : (
                          <>
                            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-600">Click to upload or drag and drop</p>
                            <p className="text-sm text-gray-500 mt-1">PNG, JPG up to 10MB</p>
                          </>
                        )}
                      </div>

                      {/* ✅ Optional Template Selection */}
                      {!uploadedImage && (
                        <div className="mt-5">
                          <p className="text-sm text-gray-600 mb-3">Or choose a template:</p>
                          <div className="grid grid-cols-2 gap-3">
                            {[1, 2, 3, 4].map((i) => (
                              <div
                                key={i}
                                onClick={() =>
                                  setUploadedImage({
                                    url: `/celebration-templates/${selectedTemplate.type}-${i}.jpg`,
                                    preview: `/celebration-templates/${selectedTemplate.type}-${i}.jpg`,
                                    isTemplate: true
                                  })
                                }
                                className="aspect-video bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg border-2 border-transparent hover:border-blue-400 cursor-pointer flex items-center justify-center"
                              >
                                <span className="text-2xl">{selectedTemplate.icon}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50 flex justify-between">
          <Button variant="outline" onClick={handleBack}>
            {selectedTemplate ? "Back" : "Cancel"}
          </Button>
          
          {selectedTemplate && (
            <Button 
              onClick={handleNext} 
              disabled={uploading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              {uploading ? "Uploading..." : "Next"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

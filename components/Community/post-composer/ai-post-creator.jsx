"use client"

import { useState, useEffect } from "react"
import { Brain, Sparkles, RefreshCw, Copy, Check, Wand2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import useAuthStore from "@/stores/authStore"
import aiPostService from "@/lib/services/ai-post-service"

const POST_TEMPLATES = [
  {
    id: 1,
    title: "Professional Achievement",
    prompt: "Share a recent professional milestone or achievement",
    icon: "🏆",
    category: "Career"
  },
  {
    id: 2,
    title: "Industry Insight",
    prompt: "Share your thoughts on a current industry trend",
    icon: "💡",
    category: "Thought Leadership"
  },
  {
    id: 3,
    title: "Team Appreciation",
    prompt: "Appreciate your team or colleagues for their work",
    icon: "👥",
    category: "Team"
  },
  {
    id: 4,
    title: "Learning Experience",
    prompt: "Share something new you learned recently",
    icon: "📚",
    category: "Learning"
  },
  {
    id: 5,
    title: "Business Update",
    prompt: "Share an update about your business or project",
    icon: "📈",
    category: "Business"
  },
  {
    id: 6,
    title: "Motivational Post",
    prompt: "Share an inspiring message or quote",
    icon: "⭐",
    category: "Inspiration"
  }
]

const WRITING_TONES = [
  { id: "professional", label: "Professional", description: "Formal and business-focused" },
  { id: "casual", label: "Casual", description: "Friendly and conversational" },
  { id: "inspiring", label: "Inspiring", description: "Motivational and uplifting" },
  { id: "educational", label: "Educational", description: "Informative and teaching" },
  { id: "personal", label: "Personal", description: "Authentic and relatable" }
]



export default function AIPostCreator({ isOpen, onClose, onUseContent }) {
  const { profile } = useAuthStore()
  const [step, setStep] = useState(1) // 1: Template selection, 2: Prompt input, 3: Generated content
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [customPrompt, setCustomPrompt] = useState("")
  const [selectedTone, setSelectedTone] = useState("professional")
  const [generatedContent, setGeneratedContent] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template)
    setCustomPrompt(template.prompt)
    setStep(2)
  }

  const handleGenerate = async () => {
    if (!customPrompt.trim()) return
    
    setIsGenerating(true)
    setStep(3)
    
    try {
      const result = await aiPostService.generateContent(customPrompt, {
        tone: selectedTone,
        length: 'medium',
        includeHashtags: true,
        includeEmojis: true,
        userProfile: profile
      })
      
      if (result.success) {
        setGeneratedContent(result.content)
      } else {
        throw new Error('Failed to generate content')
      }
    } catch (error) {
      console.error("Error generating content:", error)
      setGeneratedContent("Sorry, I couldn't generate content right now. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRegenerate = () => {
    handleGenerate()
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleUse = () => {
    onUseContent(generatedContent)
    onClose()
  }

  const resetFlow = () => {
    setStep(1)
    setSelectedTemplate(null)
    setCustomPrompt("")
    setGeneratedContent("")
    setSelectedTone("professional")
  }

  useEffect(() => {
    if (!isOpen) {
      resetFlow()
    }
  }, [isOpen])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Brain className="w-5 h-5 text-blue-600" />
            <span>Create with AI</span>
            <Badge variant="secondary" className="ml-2">
              <Sparkles className="w-3 h-3 mr-1" />
              Beta
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Step 1: Template Selection */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">What would you like to write about?</h3>
                <p className="text-sm text-gray-600">Choose a template to get started, or create your own prompt.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {POST_TEMPLATES.map((template) => (
                  <Card 
                    key={template.id}
                    className="cursor-pointer hover:shadow-md transition-shadow border-2 hover:border-blue-200"
                    onClick={() => handleTemplateSelect(template)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-3">
                        <div className="text-2xl">{template.icon}</div>
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{template.title}</h4>
                          <p className="text-xs text-gray-600 mt-1">{template.prompt}</p>
                          <Badge variant="outline" className="mt-2 text-xs">
                            {template.category}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Separator />

              <div>
                <h4 className="font-medium mb-2">Or write your own prompt</h4>
                <Textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Describe what you want to write about..."
                  className="min-h-[80px]"
                />
                <Button 
                  onClick={() => setStep(2)} 
                  disabled={!customPrompt.trim()}
                  className="mt-3"
                >
                  Continue <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Tone Selection & Generate */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">Choose your writing tone</h3>
                <p className="text-sm text-gray-600">Select the tone that best fits your message.</p>
              </div>

              <div className="space-y-2">
                {WRITING_TONES.map((tone) => (
                  <div
                    key={tone.id}
                    onClick={() => setSelectedTone(tone.id)}
                    className={`p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                      selectedTone === tone.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-sm">{tone.label}</h4>
                        <p className="text-xs text-gray-600">{tone.description}</p>
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        selectedTone === tone.id ? "border-blue-500 bg-blue-500" : "border-gray-300"
                      }`}>
                        {selectedTone === tone.id && (
                          <div className="w-full h-full rounded-full bg-white scale-50" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <h4 className="font-medium text-sm mb-2">Your prompt:</h4>
                <p className="text-sm text-gray-700">{customPrompt}</p>
              </div>

              <div className="flex space-x-3">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={handleGenerate} className="flex-1">
                  <Wand2 className="w-4 h-4 mr-2" />
                  Generate Post
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Generated Content */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Generated Post</h3>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRegenerate}
                    disabled={isGenerating}
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isGenerating ? 'animate-spin' : ''}`} />
                    Regenerate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    disabled={isGenerating}
                  >
                    {copied ? (
                      <Check className="w-4 h-4 mr-2" />
                    ) : (
                      <Copy className="w-4 h-4 mr-2" />
                    )}
                    {copied ? "Copied!" : "Copy"}
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg p-4 bg-gray-50 min-h-[200px]">
                {isGenerating ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                      <p className="text-sm text-gray-600">Generating your post...</p>
                    </div>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap text-sm text-gray-800">
                    {generatedContent}
                  </div>
                )}
              </div>

              {!isGenerating && (
                <div className="flex space-x-3">
                  <Button variant="outline" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button onClick={handleUse} className="flex-1">
                    Use This Post
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
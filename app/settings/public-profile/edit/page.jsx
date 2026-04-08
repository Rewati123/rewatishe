"use client"

import { useState } from "react"
import { ArrowLeft, User, Camera, MapPin, Building2, Sparkles } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"

export default function EditPublicProfile() {
  const router = useRouter()
  const [profile, setProfile] = useState({
    firstName: "Sarah",
    lastName: "Johnson",
    headline: "Senior Product Manager at TechCorp",
    location: "San Francisco, CA",
    industry: "Technology",
    about: "Passionate about building products that solve real problems..."
  })

  const updateProfile = (field, value) => {
    setProfile(prev => ({ ...prev, [field]: value }))
  }

  const getWordCount = (text) => {
    return text.split(/\s+/).filter(word => word.length > 0).length
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit public profile</h1>
            <p className="text-gray-600">Update your profile information with AI assistance</p>
          </div>
        </div>

        {/* AI Features Notice */}
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4 mb-6">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            <h3 className="font-semibold text-purple-900">AI-Powered Profile Enhancement</h3>
          </div>
          <p className="text-sm text-purple-700 mt-1">
            Start typing in any field to get AI suggestions. Professional headlines get short suggestions, while the About section receives comprehensive 500+ word content.
          </p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile photo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4">
                <Avatar className="w-20 h-20">
                  <AvatarImage src="/placeholder.svg" />
                  <AvatarFallback>SJ</AvatarFallback>
                </Avatar>
                <div>
                  <Button variant="outline" size="sm">
                    <Camera className="w-4 h-4 mr-2" />
                    Change photo
                  </Button>
                  <p className="text-sm text-gray-600 mt-1">JPG, PNG or GIF. Max size 10MB.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                Basic information
                <Badge variant="secondary" className="ml-2 text-xs">
                  <Sparkles className="w-3 h-3 mr-1" />
                  AI Enhanced
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First name</Label>
                  <Input
                    id="firstName"
                    value={profile.firstName}
                    onChange={(e) => updateProfile('firstName', e.target.value)}
                    context="name"
                    aiEnabled={true}
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last name</Label>
                  <Input
                    id="lastName"
                    value={profile.lastName}
                    onChange={(e) => updateProfile('lastName', e.target.value)}
                    context="name"
                    aiEnabled={true}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="headline" className="flex items-center">
                  Professional headline
                  <Badge variant="outline" className="ml-2 text-xs">
                    Short suggestions
                  </Badge>
                </Label>
                <Input
                  id="headline"
                  value={profile.headline}
                  onChange={(e) => updateProfile('headline', e.target.value)}
                  placeholder="e.g. Senior Product Manager at TechCorp"
                  context="headline"
                  aiEnabled={true}
                />
                <p className="text-xs text-gray-500 mt-1">
                  💡 Start typing to get professional headline suggestions
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
                    <Input
                      id="location"
                      className="pl-10"
                      value={profile.location}
                      onChange={(e) => updateProfile('location', e.target.value)}
                      context="location"
                      aiEnabled={true}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="industry">Industry</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
                    <Input
                      id="industry"
                      className="pl-10"
                      value={profile.industry}
                      onChange={(e) => updateProfile('industry', e.target.value)}
                      context="industry"
                      aiEnabled={true}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  About
                  <Badge variant="outline" className="ml-2 text-xs">
                    500+ word suggestions
                  </Badge>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {getWordCount(profile.about)} words
                </Badge>
              </CardTitle>
              <p className="text-sm text-gray-600">
                Describe your professional background, achievements, and career goals. AI will provide comprehensive suggestions to help you craft a compelling profile.
              </p>
            </CardHeader>
            <CardContent>
              <Textarea
                value={profile.about}
                onChange={(e) => updateProfile('about', e.target.value)}
                rows={8}
                placeholder="Tell your professional story..."
                context="about"
                aiEnabled={true}
                className="min-h-[200px]"
              />
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center space-x-4 text-xs text-gray-500">
                  <span>💡 Start typing to get comprehensive AI suggestions</span>
                  <span>•</span>
                  <span>Minimum 500 words per suggestion</span>
                </div>
                <div className="text-sm text-gray-600">
                  {profile.about.length}/2000 characters
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Tips Card */}
          <Card className="bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center text-blue-900">
                <Sparkles className="w-5 h-5 mr-2" />
                AI Suggestion Tips
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800">
                <div>
                  <h4 className="font-semibold mb-2">For Short Fields (Name, Headline):</h4>
                  <ul className="space-y-1">
                    <li>• Get 3 quick suggestions per input</li>
                    <li>• Context-aware completions</li>
                    <li>• Professional formatting</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">For About Section:</h4>
                  <ul className="space-y-1">
                    <li>• Comprehensive 500+ word suggestions</li>
                    <li>• Professional storytelling</li>
                    <li>• Structured content with depth</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end space-x-4">
            <Button variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button>Save Changes</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

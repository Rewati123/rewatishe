"use client"

import { useState, useEffect } from "react"
import { Lightbulb, CheckCircle2, TrendingUp } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import UnifiedAIService from "@/lib/services/unified-ai-service"

export default function AIProfileSuggestions({ profile }) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!profile) return

    const fetchSuggestions = async () => {
      setLoading(true)
      try {
        const profileText = `${profile.full_name} ${profile.bio || ''} ${profile.headline || ''}`
        const tags = await UnifiedAIService.getAutoTags(profileText, 'profile')
        
        const profileSuggestions = []
        
        if (!profile.avatar_url) {
          profileSuggestions.push('Add a profile photo to increase visibility')
        }
        if (!profile.bio || profile.bio.length < 20) {
          profileSuggestions.push('Write a compelling bio (50-200 characters)')
        }
        if (!profile.headline) {
          profileSuggestions.push('Add a professional headline')
        }
        if (!profile.website_url) {
          profileSuggestions.push('Add your website or portfolio URL')
        }
        if (profile.follower_count < 10) {
          profileSuggestions.push('Engage with community posts to gain followers')
        }

        setSuggestions(profileSuggestions)
      } catch (error) {
        console.error('Error fetching profile suggestions:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchSuggestions()
  }, [profile])

  if (suggestions.length === 0) return null

  return (
    <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-cyan-50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-blue-600" />
          Complete Your Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {suggestions.map((suggestion, idx) => (
          <Alert key={idx} className="border-blue-200 bg-white">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-sm text-gray-700">
              {suggestion}
            </AlertDescription>
          </Alert>
        ))}
      </CardContent>
    </Card>
  )
}

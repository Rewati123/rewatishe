"use client"

import { useState, useEffect } from "react"
import { Sparkles, Zap, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import UnifiedAIService from "@/lib/services/unified-ai-service"

export default function AIReplySuggestions({ 
  messageContent = "",
  conversationContext = "",
  onSuggestionSelect,
  show = false
}) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!show || !messageContent || messageContent.length < 5) {
      setSuggestions([])
      return
    }

    const fetchSuggestions = async () => {
      setLoading(true)
      try {
        const replySuggestions = await UnifiedAIService.getMessageReplySuggestions(
          messageContent,
          conversationContext
        )
        setSuggestions(Array.isArray(replySuggestions) ? replySuggestions : [])
      } catch (error) {
        console.error("Error fetching reply suggestions:", error)
        setSuggestions([])
      } finally {
        setLoading(false)
      }
    }

    fetchSuggestions()
  }, [messageContent, conversationContext, show])

  if (!show || suggestions.length === 0) return null

  return (
    <Card className="mt-3 p-3 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
      <div className="flex items-center gap-2 mb-2">
        <Zap className="w-4 h-4 text-green-600" />
        <span className="text-xs font-medium text-green-900">Smart replies</span>
      </div>
      <div className="space-y-2">
        {loading ? (
          <div className="text-xs text-gray-500 py-2">Generating suggestions...</div>
        ) : (
          suggestions.map((suggestion, index) => (
            <Button
              key={index}
              variant="outline"
              size="sm"
              onClick={() => onSuggestionSelect(suggestion)}
              className="w-full justify-between text-left text-xs h-auto py-2 px-3 hover:bg-green-100 border-green-200"
            >
              <span className="line-clamp-2">{suggestion}</span>
              <ArrowRight className="w-3 h-3 flex-shrink-0 ml-2 text-green-600" />
            </Button>
          ))
        )}
      </div>
    </Card>
  )
}

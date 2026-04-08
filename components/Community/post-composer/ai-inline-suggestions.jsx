"use client"

import { useState, useEffect } from "react"
import { Lightbulb, X, ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import dynamicAISuggestionService from "@/lib/services/dynamic-ai-suggestion-service"
import useAuthStore from "@/stores/authStore"

export default function AIInlineSuggestions({ 
  content, 
  onSuggestionSelect, 
  show = false,
  onClose 
}) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const { user } = useAuthStore()

  useEffect(() => {
    if (show && content.length >= 2) {
      setLoading(true)
      dynamicAISuggestionService.getDynamicSuggestions(
        content, 
        'post_content', 
        'textarea', 
        user?.id
      ).then(dynamicSuggestions => {
        setSuggestions(dynamicSuggestions.slice(0, 3))
        setLoading(false)
      }).catch(() => {
        setSuggestions([])
        setLoading(false)
      })
    } else {
      setSuggestions([])
    }
  }, [content, show, user?.id])

  if (!show || suggestions.length === 0) return null

  return (
    <Card className="absolute top-full left-0 right-0 mt-2 z-50 shadow-lg border-blue-200">
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            {loading ? <Loader2 className="w-4 h-4 text-blue-600 animate-spin" /> : <Lightbulb className="w-4 h-4 text-blue-600" />}
            <span className="text-sm font-medium text-blue-900">
              AI Suggestions
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="space-y-1">
          {loading ? (
            <div className="text-center py-2 text-sm text-gray-500">Loading suggestions...</div>
          ) : (
            suggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => onSuggestionSelect(suggestion)}
                className="w-full text-left p-2 text-sm text-gray-700 hover:bg-blue-50 rounded-md transition-colors flex items-center justify-between group"
              >
                <span className="line-clamp-2">{suggestion}</span>
                <ArrowRight className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2" />
              </button>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
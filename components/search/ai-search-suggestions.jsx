"use client"

import { useState, useEffect } from "react"
import { Search, Sparkles, TrendingUp, Clock } from "lucide-react"
import { Card } from "@/components/ui/card"
import UnifiedAIService from "@/lib/services/unified-ai-service"

export default function AISearchSuggestions({ 
  query = "",
  context = 'all',
  onSuggestionSelect,
  show = false
}) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!show || !query || query.length < 2) {
      setSuggestions([])
      return
    }

    const fetchSuggestions = async () => {
      setLoading(true)
      try {
        const searchSuggestions = await UnifiedAIService.getSearchSuggestions(query, context)
        setSuggestions(Array.isArray(searchSuggestions) ? searchSuggestions : [])
      } catch (error) {
        console.error("Error fetching search suggestions:", error)
        setSuggestions([])
      } finally {
        setLoading(false)
      }
    }

    const debounceTimer = setTimeout(fetchSuggestions, 300)
    return () => clearTimeout(debounceTimer)
  }, [query, context, show])

  if (!show || (suggestions.length === 0 && !loading)) return null

  return (
    <Card className="absolute top-full left-0 right-0 mt-1 z-50 border-blue-200 bg-white max-h-[400px] overflow-y-auto">
      {loading ? (
        <div className="p-4 text-center text-sm text-gray-600">
          <div className="flex items-center justify-center gap-2">
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
            <span>Finding suggestions...</span>
          </div>
        </div>
      ) : suggestions.length > 0 ? (
        <div className="py-2">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => onSuggestionSelect(suggestion)}
              className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors border-b border-gray-100 last:border-b-0 flex items-start gap-3 group"
            >
              <Search className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900 truncate">{suggestion.text || suggestion}</p>
                {suggestion.category && (
                  <p className="text-xs text-gray-500 mt-1">{suggestion.category}</p>
                )}
              </div>
              {suggestion.trending && (
                <div className="flex items-center gap-1 text-xs text-orange-600 flex-shrink-0">
                  <TrendingUp className="w-3 h-3" />
                  Trending
                </div>
              )}
            </button>
          ))}
        </div>
      ) : null}
    </Card>
  )
}

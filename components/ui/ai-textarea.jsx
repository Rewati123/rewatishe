import * as React from "react"
import { cn } from "@/lib/utils"
import { useAISuggestions } from "@/hooks/useAISuggestions"
import dynamicAISuggestionService from "@/lib/services/dynamic-ai-suggestion-service"

const AITextarea = React.forwardRef(({ className, context = 'general', fieldName = '', placeholder, onChange, ...props }, ref) => {
  const { suggestions, getSuggestions, setSuggestions } = useAISuggestions()
  const [showSuggestions, setShowSuggestions] = React.useState(false)
  const [isExpanded, setIsExpanded] = React.useState(false)

  // Generate intelligent placeholder if not provided
  const intelligentPlaceholder = React.useMemo(() => {
    if (placeholder) return placeholder
    return dynamicAISuggestionService.getIntelligentPlaceholder(context, 'textarea', fieldName)
  }, [placeholder, context, fieldName])

  const handleChange = (e) => {
    const value = e.target.value
    onChange?.(e)

    setShowSuggestions(value.trim().length >= 1)
    // Pass 'textarea' as elementType to get 500+ word suggestions
    getSuggestions(value, context, 'textarea')
  }

  const applySuggestion = (suggestion) => {
    const event = { target: { value: suggestion } }
    onChange?.(event)
    setShowSuggestions(false)
    setSuggestions([])
  }

  const getWordCount = (text) => {
    return text.split(/\s+/).filter(word => word.length > 0).length
  }

  const truncateText = (text, maxLength = 150) => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }

  return (
    <div className="relative">
      <textarea
        placeholder={intelligentPlaceholder}
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        onChange={handleChange}
        {...props}
      />
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-[9999] w-full mt-1 bg-white border rounded-md shadow-lg max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between px-3 py-2 border-b sticky top-0 bg-white">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">AI Suggestions</span>
              <span className="text-xs text-gray-500">({suggestions.length} available)</span>
            </div>
            <button
              type="button"
              aria-label="Close suggestions"
              className="text-gray-500 hover:text-gray-700 p-1"
              onClick={() => { setShowSuggestions(false); setSuggestions([]) }}
            >
              ×
            </button>
          </div>
          {suggestions.map((suggestion, index) => {
            const wordCount = getWordCount(suggestion)
            const isLongSuggestion = wordCount >= 500
            
            return (
              <div
                key={index}
                className="border-b last:border-b-0"
              >
                <div className="px-3 py-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-gray-600">
                      Suggestion {index + 1}
                    </span>
                    <div className="flex items-center space-x-2">
                      <span className={`text-xs px-2 py-1 rounded ${
                        isLongSuggestion 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {wordCount} words
                      </span>
                      {isLongSuggestion && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                          Comprehensive
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-800 mb-3">
                    {isExpanded || suggestion.length <= 300 
                      ? suggestion 
                      : truncateText(suggestion, 300)
                    }
                  </div>
                  
                  <div className="flex items-center justify-between">
                    {suggestion.length > 300 && (
                      <button
                        type="button"
                        className="text-xs text-blue-600 hover:text-blue-800"
                        onClick={() => setIsExpanded(!isExpanded)}
                      >
                        {isExpanded ? 'Show less' : 'Show more'}
                      </button>
                    )}
                    
                    <button
                      type="button"
                      className="ml-auto bg-brand-600 text-white px-3 py-1 rounded text-xs hover:bg-brand-700 transition-colors"
                      onClick={() => applySuggestion(suggestion)}
                    >
                      Use this suggestion
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
          
          <div className="px-3 py-2 bg-gray-50 text-xs text-gray-600">
            💡 These suggestions are AI-generated and contain at least 500 words for comprehensive content.
          </div>
        </div>
      )}
    </div>
  )
})
AITextarea.displayName = "AITextarea"

export { AITextarea }

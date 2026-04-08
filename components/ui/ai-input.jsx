import * as React from "react"
import { cn } from "@/lib/utils"
import { useAISuggestions } from "@/hooks/useAISuggestions"
import dynamicAISuggestionService from "@/lib/services/dynamic-ai-suggestion-service"

const AIInput = React.forwardRef(({ className, type, context = 'general', fieldName = '', placeholder, onChange, ...props }, ref) => {
  const { suggestions, getSuggestions, setSuggestions } = useAISuggestions()
  const [showSuggestions, setShowSuggestions] = React.useState(false)

  // Generate intelligent placeholder if not provided
  const intelligentPlaceholder = React.useMemo(() => {
    if (placeholder) return placeholder
    return dynamicAISuggestionService.getIntelligentPlaceholder(context, 'input', fieldName)
  }, [placeholder, context, fieldName])

  const handleChange = (e) => {
    const value = e.target.value
    onChange?.(e)

    setShowSuggestions(value.trim().length >= 1)
    // Use LinkedIn-style suggestions for better professional results
    getSuggestions(value, context, 'input')
  }

  const applySuggestion = (suggestion) => {
    const event = { target: { value: suggestion } }
    onChange?.(event)
    setShowSuggestions(false)
    setSuggestions([])
  }

  return (
    <div className="relative">
      <input
        type={type}
        placeholder={intelligentPlaceholder}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        onChange={handleChange}
        {...props}
      />
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-[9999] w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
          <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 sticky top-0 bg-white">
            <span className="text-xs font-medium text-gray-600">AI Suggestions</span>
            <button
              type="button"
              aria-label="Close suggestions"
              className="text-gray-400 hover:text-gray-600 p-1 text-lg leading-none"
              onClick={() => { setShowSuggestions(false); setSuggestions([]) }}
            >
              ×
            </button>
          </div>
          {suggestions.map((suggestion, index) => (
            <div
              key={index}
              className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm text-gray-900 border-b border-gray-50 last:border-b-0"
              onClick={() => applySuggestion(suggestion)}
              title={suggestion}
            >
              <span className="block truncate">{suggestion}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
})
AIInput.displayName = "AIInput"

export { AIInput }

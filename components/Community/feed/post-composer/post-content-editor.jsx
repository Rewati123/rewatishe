"use client"

import { forwardRef, useState } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Sparkles, FileText } from "lucide-react"

/**
 * Post Content Editor Component
 * Handles text input with auto-resize, validation, and AI suggestions
 */
const PostContentEditor = forwardRef(
  ({ value, onChange, onFocus, error, touched, placeholder = "What do you want to talk about?" }, ref) => {
    const [showAIHelp, setShowAIHelp] = useState(false)

    // Handle content change with auto-resize
    const handleContentChange = (e) => {
      const content = e.target.value
      onChange(content)

      // Auto-resize textarea
      const textarea = e.target
      textarea.style.height = "auto"
      textarea.style.height = Math.min(textarea.scrollHeight, 300) + "px"
    }

    const getWordCount = (text) => {
      return text?.split(/\s+/).filter(word => word.length > 0).length || 0
    }

    const handleFocus = (e) => {
      setShowAIHelp(true)
      onFocus?.(e)
    }

    return (
      <div className="space-y-3">
        {/* AI Helper Notice */}
        {showAIHelp && (
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-3">
            <div className="flex items-center space-x-2 mb-1">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-900">AI Writing Assistant</span>
              <Badge variant="secondary" className="text-xs">
                500+ word suggestions
              </Badge>
            </div>
            <p className="text-xs text-purple-700">
              Start typing to get comprehensive AI suggestions for your post. Great for articles, detailed updates, and thought leadership content.
            </p>
          </div>
        )}

        <div className="relative">
          <Textarea
            ref={ref}
            value={value}
            onChange={handleContentChange}
            onFocus={handleFocus}
            placeholder={placeholder}
            context="content"
            aiEnabled={true}
            className="min-h-[140px] max-h-[400px] resize-none border-none shadow-none text-lg placeholder:text-gray-500 focus:ring-0 p-0 leading-relaxed focus:outline-none"
            maxLength={3000}
            style={{ height: "auto" }}
          />
          
          {/* Word count and AI indicator */}
          <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
            <div className="flex items-center space-x-3">
              {value && (
                <span className="flex items-center">
                  <FileText className="w-3 h-3 mr-1" />
                  {getWordCount(value)} words
                </span>
              )}
              <span>💡 AI suggests comprehensive content</span>
            </div>
            <div>
              {value?.length || 0}/3000 characters
            </div>
          </div>
        </div>

        {error && touched && (
          <p className="text-sm text-red-600 flex items-center">
            <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
            {error}
          </p>
        )}

        {/* AI Writing Tips */}
        {showAIHelp && value && value.length < 50 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <h4 className="text-sm font-semibold text-blue-900 mb-2">AI Writing Tips:</h4>
            <ul className="text-xs text-blue-800 space-y-1">
              <li>• Start with a topic or question to get detailed expansion</li>
              <li>• Try: "The importance of..." or "How to..."</li>
              <li>• AI provides structured, professional content</li>
              <li>• Perfect for thought leadership and detailed posts</li>
            </ul>
          </div>
        )}
      </div>
    )
  },
)

PostContentEditor.displayName = "PostContentEditor"

export default PostContentEditor

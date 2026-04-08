'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useAISuggestions } from '@/hooks/useAISuggestions'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Loader2 } from 'lucide-react'

export default function AIDropdownSuggestions({ 
  children, 
  context = 'general', 
  minChars = 2,
  disabled = false,
  placeholder = 'Type for AI suggestions...',
  onSuggestionSelect,
  className = '',
  dropdownClassName = '',
  elementType = null // Allow manual override
}) {
  const [showDropdown, setShowDropdown] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [isExpanded, setIsExpanded] = useState(false)
  const containerRef = useRef(null)
  const inputRef = useRef(null)
  
  const { suggestions, loading, getSuggestions } = useAISuggestions()

  // Detect element type from children or default
  const getElementType = () => {
    if (elementType) return elementType
    
    if (children && children.type) {
      const tagName = typeof children.type === 'string' ? children.type : children.type.displayName
      if (tagName === 'textarea' || tagName === 'Textarea' || tagName === 'AITextarea') {
        return 'textarea'
      }
    }
    
    return 'input' // default
  }

  const detectedElementType = getElementType()

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Handle input changes
  const handleInputChange = (value) => {
    setInputValue(value)
    setSelectedIndex(-1)
    
    if (disabled) return
    
    if (value.length >= minChars) {
      // Pass detected element type to get appropriate suggestions
      getSuggestions(value, context, detectedElementType)
      setShowDropdown(true)
    } else {
      setShowDropdown(false)
    }
  }

  // Handle suggestion selection
  const handleSuggestionSelect = (suggestion) => {
    setInputValue(suggestion)
    setShowDropdown(false)
    setSelectedIndex(-1)
    
    if (onSuggestionSelect) {
      onSuggestionSelect(suggestion)
    }
    
    // Update the input field
    if (inputRef.current) {
      inputRef.current.value = suggestion
      inputRef.current.focus()
      
      // Trigger input event for controlled components
      const event = new Event('input', { bubbles: true })
      inputRef.current.dispatchEvent(event)
    }
  }

  // Handle keyboard navigation
  const handleKeyDown = (event) => {
    if (!showDropdown || suggestions.length === 0) return

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : 0
        )
        break
      case 'ArrowUp':
        event.preventDefault()
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : suggestions.length - 1
        )
        break
      case 'Enter':
        if (selectedIndex >= 0 && suggestions[selectedIndex]) {
          event.preventDefault()
          handleSuggestionSelect(suggestions[selectedIndex])
        }
        break
      case 'Escape':
        setShowDropdown(false)
        setSelectedIndex(-1)
        break
    }
  }

  const getWordCount = (text) => {
    return text.split(/\s+/).filter(word => word.length > 0).length
  }

  const truncateText = (text, maxLength = 150) => {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }

  // Clone children and add event handlers
  const enhancedChildren = children ? 
    React.cloneElement(children, {
      ref: inputRef,
      onChange: (e) => {
        handleInputChange(e.target.value)
        if (children.props.onChange) {
          children.props.onChange(e)
        }
      },
      onFocus: (e) => {
        if (inputValue.length >= minChars && suggestions.length > 0) {
          setShowDropdown(true)
        }
        if (children.props.onFocus) {
          children.props.onFocus(e)
        }
      },
      onKeyDown: (e) => {
        handleKeyDown(e)
        if (children.props.onKeyDown) {
          children.props.onKeyDown(e)
        }
      }
    }) : (
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={() => {
          if (inputValue.length >= minChars && suggestions.length > 0) {
            setShowDropdown(true)
          }
        }}
        onKeyDown={handleKeyDown}
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${className}`}
      />
    )

  return (
    <div ref={containerRef} className="relative w-full">
      {enhancedChildren}
      
      {/* AI indicator when suggestions are available */}
      {!disabled && suggestions.length > 0 && !showDropdown && (
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
          <Sparkles className="w-4 h-4 text-purple-500" />
        </div>
      )}
      
      {/* Loading indicator */}
      {loading && (
        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
          <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
        </div>
      )}

      {/* Enhanced suggestions dropdown for textarea or basic for input */}
      {showDropdown && suggestions.length > 0 && !disabled && (
        <div className={`absolute top-full left-0 right-0 bg-white border rounded-lg shadow-lg z-50 mt-1 ${
          detectedElementType === 'textarea' ? 'max-h-96' : 'max-h-60'
        } overflow-y-auto ${dropdownClassName}`}>
          
          {detectedElementType === 'textarea' ? (
            // Enhanced UI for textarea suggestions
            <>
              <div className="flex items-center justify-between px-3 py-2 border-b sticky top-0 bg-white">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  <span className="text-sm font-medium text-gray-700">AI Suggestions</span>
                  <span className="text-xs text-gray-500">({suggestions.length} available)</span>
                </div>
              </div>
              
              {suggestions.map((suggestion, index) => {
                const wordCount = getWordCount(suggestion)
                const isLongSuggestion = wordCount >= 500
                
                return (
                  <div
                    key={index}
                    className={`border-b last:border-b-0 ${
                      selectedIndex === index ? 'bg-purple-50' : ''
                    }`}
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
                      
                      <div className="text-sm text-gray-800 mb-3 cursor-pointer"
                           onClick={() => handleSuggestionSelect(suggestion)}
                           onMouseEnter={() => setSelectedIndex(index)}>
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
                          className="ml-auto bg-purple-600 text-white px-3 py-1 rounded text-xs hover:bg-purple-700 transition-colors"
                          onClick={() => handleSuggestionSelect(suggestion)}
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
            </>
          ) : (
            // Basic UI for input suggestions
            <div className="p-2">
              <div className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                AI Suggestions
              </div>
              <div className="space-y-1">
                {suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className={`p-2 rounded cursor-pointer text-sm transition-colors ${
                      selectedIndex === index 
                        ? 'bg-purple-100 text-purple-900' 
                        : 'hover:bg-gray-100'
                    }`}
                    onClick={() => handleSuggestionSelect(suggestion)}
                    onMouseEnter={() => setSelectedIndex(index)}
                  >
                    {suggestion}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

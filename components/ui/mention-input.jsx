"use client"

import { useState, useRef, useEffect } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export default function MentionInput({ 
  value, 
  onChange, 
  placeholder = "What's on your mind?",
  className = "",
  onMentionSelect,
  onHashtagSelect 
}) {
  const [showMentions, setShowMentions] = useState(false)
  const [showHashtags, setShowHashtags] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [hashtagQuery, setHashtagQuery] = useState('')
  const [cursorPosition, setCursorPosition] = useState(0)
  const [suggestions, setSuggestions] = useState([])
  const textareaRef = useRef(null)

  // Fetch suggestions from API
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (mentionQuery && mentionQuery.length >= 2) { // Require minimum 2 characters for mentions
        try {
          const response = await fetch(`/api/mentions?q=${encodeURIComponent(mentionQuery)}`)
          const data = await response.json()
          setSuggestions(data.users || [])
        } catch (error) {
          console.error('Error fetching mentions:', error)
          setSuggestions([])
        }
      } else if (hashtagQuery) {
        try {
          // Pass post content for better AI suggestions - ensure it's a string
          const contentStr = typeof value === 'string' ? value : JSON.stringify(value)
          const postContent = encodeURIComponent(contentStr.slice(0, 100)) // First 100 chars for context  
          const response = await fetch(`/api/hashtags?q=${encodeURIComponent(hashtagQuery)}&content=${postContent}`)
          const data = await response.json()
          setSuggestions(data.hashtags || [])
        } catch (error) {
          console.error('Error fetching hashtags:', error)
          setSuggestions([])
        }
      }
    }

    // Reduced debounce for better UX, especially for hashtags
    const debounceTimer = setTimeout(fetchSuggestions, hashtagQuery ? 200 : 400)
    return () => clearTimeout(debounceTimer)
  }, [mentionQuery, hashtagQuery, value])

  const handleInputChange = (e) => {
    const newValue = e.target.value
    const cursorPos = e.target.selectionStart
    
    onChange(newValue)
    setCursorPosition(cursorPos)

    // Check for @ mentions
    const beforeCursor = newValue.slice(0, cursorPos)
    const mentionMatch = beforeCursor.match(/@(\w*)$/)
    
    if (mentionMatch) {
      setMentionQuery(mentionMatch[1])
      setShowMentions(true)
      setShowHashtags(false)
      return
    }

    // Check for # hashtags
    const hashtagMatch = beforeCursor.match(/#(\w*)$/)
    
    if (hashtagMatch) {
      setHashtagQuery(hashtagMatch[1])
      setShowHashtags(true)
      setShowMentions(false)
      return
    }

    // Hide suggestions if no match
    setShowMentions(false)
    setShowHashtags(false)
    setMentionQuery('')
    setHashtagQuery('')
  }

  const insertMention = (user) => {
    const beforeCursor = value.slice(0, cursorPosition)
    const afterCursor = value.slice(cursorPosition)
    
    // Use display name in the text (what user sees)
    const mentionText = `@${user.name} `
    const beforeMention = beforeCursor.replace(/@\w*$/, '')
    const newValue = beforeMention + mentionText + afterCursor
    
    onChange(newValue)
    setShowMentions(false)
    setMentionQuery('')
    
    if (onMentionSelect) {
      onMentionSelect(user)
    }

    // Focus back to textarea
    setTimeout(() => {
      textareaRef.current?.focus()
      const newCursorPos = beforeMention.length + mentionText.length
      textareaRef.current?.setSelectionRange(newCursorPos, newCursorPos)
    }, 0)
  }

  const insertHashtag = (hashtag) => {
    const beforeCursor = value.slice(0, cursorPosition)
    const afterCursor = value.slice(cursorPosition)
    
    // Ensure hashtag starts with # and add space
    const hashtagText = hashtag.startsWith('#') ? `${hashtag} ` : `#${hashtag} `
    const beforeHashtag = beforeCursor.replace(/#\w*$/, '')
    const newValue = beforeHashtag + hashtagText + afterCursor
    
    onChange(newValue)
    setShowHashtags(false)
    setHashtagQuery('')
    
    if (onHashtagSelect) {
      onHashtagSelect(hashtag)
    }

    // Focus back to textarea
    setTimeout(() => {
      textareaRef.current?.focus()
      const newCursorPos = beforeHashtag.length + hashtagText.length
      textareaRef.current?.setSelectionRange(newCursorPos, newCursorPos)
    }, 0)
  }

  const handleKeyDown = (e) => {
    if ((showMentions || showHashtags) && suggestions.length > 0) {
      if (e.key === 'Escape') {
        setShowMentions(false)
        setShowHashtags(false)
        setMentionQuery('')
        setHashtagQuery('')
        return
      }
      
      if (e.key === 'Enter' && suggestions.length > 0) {
        e.preventDefault()
        if (showMentions) {
          insertMention(suggestions[0])
        } else if (showHashtags) {
          insertHashtag(suggestions[0])
        }
        return
      }
      
      // Tab key also selects first suggestion
      if (e.key === 'Tab' && suggestions.length > 0) {
        e.preventDefault()
        if (showMentions) {
          insertMention(suggestions[0])
        } else if (showHashtags) {
          insertHashtag(suggestions[0])
        }
        return
      }
    }
  }

  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`w-full resize-none border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 ${className}`}
        rows={3}
      />

      {/* Basic Mentions Dropdown - No AI suggestions */}
      {showMentions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-md max-h-40 overflow-y-auto">
          {suggestions.map((user) => (
            <button
              key={user.id}
              onClick={() => insertMention(user)}
              className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 text-left transition-colors duration-150"
            >
              <Avatar className="w-7 h-7">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="text-xs">{user.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{user.name}</div>
                <div className="text-xs text-gray-500 truncate">@{user.username}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* LinkedIn-style Hashtags Dropdown */}
      {showHashtags && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
          <div className="p-2 border-b border-gray-100">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500 uppercase tracking-wide">
              <span className="text-blue-600">#</span>
              <span>Suggested Hashtags</span>
            </div>
          </div>
          <div className="p-1">
            {suggestions.map((hashtag, index) => (
              <button
                key={index}
                onClick={() => insertHashtag(hashtag)}
                className="w-full flex items-center gap-3 p-2 hover:bg-blue-50 text-left rounded-md transition-colors duration-150 group"
              >
                <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                  <span className="text-blue-600 font-bold text-sm">#</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-blue-700 group-hover:text-blue-800 truncate">
                    {hashtag.replace('#', '')}
                  </div>
                  <div className="text-xs text-gray-500">
                    Add to increase reach
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div className="p-2 border-t border-gray-100 bg-gray-50 rounded-b-lg">
            <div className="text-xs text-gray-500 text-center">
              💡 AI-powered suggestions based on your content
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
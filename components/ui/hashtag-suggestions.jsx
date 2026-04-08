"use client"

import { useState, useEffect } from 'react'
import { Sparkles, TrendingUp, Hash } from 'lucide-react'

export default function HashtagSuggestions({ 
  postContent = '', 
  onHashtagSelect, 
  className = "",
  showTrending = true 
}) {
  const [suggestions, setSuggestions] = useState([])
  const [trending, setTrending] = useState([])
  const [loading, setLoading] = useState(false)

  // Fetch contextual hashtag suggestions based on post content
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!postContent || postContent.length < 10) {
        setSuggestions([])
        return
      }

      setLoading(true)
      try {
        // Ensure postContent is a string
        const contentStr = typeof postContent === 'string' ? postContent : JSON.stringify(postContent)
        const response = await fetch(`/api/hashtags?q=${encodeURIComponent('')}&content=${encodeURIComponent(contentStr.slice(0, 200))}`)
        const data = await response.json()
        setSuggestions(data.hashtags || [])
      } catch (error) {
        console.error('Error fetching hashtag suggestions:', error)
        setSuggestions([])
      } finally {
        setLoading(false)
      }
    }

    const debounceTimer = setTimeout(fetchSuggestions, 500)
    return () => clearTimeout(debounceTimer)
  }, [postContent])

  // Fetch trending hashtags
  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const response = await fetch('/api/hashtags?q=')
        const data = await response.json()
        setTrending(data.hashtags || [])
      } catch (error) {
        console.error('Error fetching trending hashtags:', error)
        setTrending([])
      }
    }

    if (showTrending) {
      fetchTrending()
    }
  }, [showTrending])

  const handleHashtagClick = (hashtag) => {
    if (onHashtagSelect) {
      onHashtagSelect(hashtag)
    }
  }

  if (!suggestions.length && !trending.length) {
    return null
  }

  return (
    <div className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}>
      {/* AI Suggestions Section */}
      {suggestions.length > 0 && (
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span className="text-sm font-medium text-gray-900">AI Suggestions</span>
            {loading && (
              <div className="w-3 h-3 border border-purple-600 border-t-transparent rounded-full animate-spin"></div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.slice(0, 6).map((hashtag, index) => (
              <button
                key={index}
                onClick={() => handleHashtagClick(hashtag)}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-full text-sm font-medium transition-colors duration-150 border border-purple-200 hover:border-purple-300"
              >
                <Hash className="w-3 h-3" />
                {hashtag.replace('#', '')}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Based on your post content
          </p>
        </div>
      )}

      {/* Trending Section */}
      {showTrending && trending.length > 0 && (
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium text-gray-900">Trending</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {trending.slice(0, 8).map((hashtag, index) => (
              <button
                key={index}
                onClick={() => handleHashtagClick(hashtag)}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-full text-sm font-medium transition-colors duration-150 border border-blue-200 hover:border-blue-300"
              >
                <Hash className="w-3 h-3" />
                {hashtag.replace('#', '')}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Popular on SHEconomy
          </p>
        </div>
      )}
    </div>
  )
}
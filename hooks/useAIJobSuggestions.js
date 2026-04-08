"use client"

import { useState, useCallback, useRef } from 'react'
import { useCelebrationProfile } from './useCelebrationProfile'

/**
 * Hook for AI-powered job title suggestions
 * Provides intelligent, context-aware job title recommendations
 */
export function useAIJobSuggestions() {
  const { profileData } = useCelebrationProfile()
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const debounceTimer = useRef(null)

  const fetchSuggestions = useCallback(async (query, template = null) => {
    if (!query || query.length < 1) {
      setSuggestions([])
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/ai/job-suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query.trim(),
          template,
          profileData
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch suggestions')
      }

      if (result.success) {
        setSuggestions(result.suggestions || [])
      } else {
        throw new Error(result.error || 'Failed to get suggestions')
      }
    } catch (err) {
      console.error('Error fetching job suggestions:', err)
      setError(err.message)
      
      // Fallback to basic suggestions
      const fallbackSuggestions = getFallbackSuggestions(query)
      setSuggestions(fallbackSuggestions)
    } finally {
      setLoading(false)
    }
  }, [profileData])

  const debouncedFetchSuggestions = useCallback((query, template = null, delay = 300) => {
    // Clear existing timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }

    // Set new timer
    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(query, template)
    }, delay)
  }, [fetchSuggestions])

  const clearSuggestions = useCallback(() => {
    setSuggestions([])
    setError(null)
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }
  }, [])

  return {
    suggestions,
    loading,
    error,
    fetchSuggestions,
    debouncedFetchSuggestions,
    clearSuggestions
  }
}

// Fallback suggestions when API fails
function getFallbackSuggestions(query) {
  const fallbackTitles = [
    'Software Engineer',
    'Product Manager', 
    'Marketing Manager',
    'Business Analyst',
    'Project Manager',
    'Sales Manager',
    'Data Scientist',
    'UX Designer',
    'Operations Manager',
    'Financial Analyst',
    'HR Manager',
    'Content Manager',
    'Strategy Manager',
    'Account Manager',
    'Engineering Manager'
  ]

  const queryLower = query.toLowerCase()
  
  return fallbackTitles
    .filter(title => title.toLowerCase().includes(queryLower))
    .slice(0, 6)
    .map(title => ({
      title,
      category: 'general',
      relevanceScore: title.toLowerCase().startsWith(queryLower) ? 5 : 3
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
}
"use client"

import { useState, useEffect } from "react"
import { Lightbulb, X, ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import dynamicCommentSuggestionService from "@/lib/services/dynamic-comment-suggestion-service"
import useAuthStore from "@/stores/authStore"

export default function CommentAISuggestions({
  postContent = "",
  parentCommentContent = "",
  commentText = "",
  onSuggestionSelect,
  show = false,
  isReply = false,
  postAuthor = null,
  commentAuthor = null
}) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const { profile } = useAuthStore()

  useEffect(() => {
    if (!show) {
      setSuggestions([])
      setHasError(false)
      return
    }

    setLoading(true)
    setHasError(false)

    const generateSuggestions = async () => {
      try {
        let newSuggestions = []

        if (isReply && parentCommentContent) {
          newSuggestions = await dynamicCommentSuggestionService.getDynamicReplySuggestions(
            parentCommentContent,
            commentAuthor || { name: "User" },
            profile,
            commentText
          )
        } else if (!isReply && postContent) {
          newSuggestions = await dynamicCommentSuggestionService.getDynamicCommentSuggestions(
            postContent,
            "post",
            postAuthor || { name: "User" },
            profile,
            commentText
          )
        }

        const processedSuggestions = Array.isArray(newSuggestions)
          ? newSuggestions.slice(0, 3)
          : []

        setSuggestions(processedSuggestions)

        if (processedSuggestions.length === 0) {
          console.warn("No suggestions generated", { isReply, postContent, parentCommentContent })
        }
      } catch (error) {
        console.error("Error generating suggestions:", error)
        setHasError(true)
        setSuggestions([])
      } finally {
        setLoading(false)
      }
    }

    const debounceTimer = setTimeout(generateSuggestions, 300)
    return () => clearTimeout(debounceTimer)
  }, [commentText, show, postContent, parentCommentContent, isReply, profile, commentAuthor, postAuthor])

  if (!show) return null

  if (loading) {
    return (
      <Card className="mt-2 border-blue-200 bg-gradient-to-r from-blue-50 to-transparent animate-pulse">
        <CardContent className="p-3">
          <div className="flex items-center space-x-2">
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
            <span className="text-xs font-medium text-blue-900">
              {isReply ? "Generating reply suggestions..." : "Generating comment suggestions..."}
            </span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (hasError) {
    return (
      <Card className="mt-2 border-red-200 bg-red-50">
        <CardContent className="p-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-red-700">Could not generate suggestions</span>
            <button
              onClick={() => setHasError(false)}
              className="text-xs text-red-600 hover:text-red-700 ml-auto"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (suggestions.length === 0) return null

  return (
    <Card className="mt-2 border-blue-200 bg-gradient-to-r from-blue-50 to-transparent">
      <CardContent className="p-3">
        <div className="flex items-center space-x-2 mb-2">
          <Lightbulb className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-medium text-blue-900">
            {isReply ? "Reply suggestions" : "Comment suggestions"}
          </span>
        </div>

        <div className="space-y-1">
          {suggestions.map((suggestion, index) => {
            const suggestionText = typeof suggestion === 'string' ? suggestion : suggestion?.text || ''
            return (
              <button
                key={index}
                onClick={() => onSuggestionSelect(suggestionText)}
                className="w-full text-left p-2 text-xs text-gray-700 hover:bg-blue-100 rounded transition-colors flex items-center justify-between group"
              >
                <span className="line-clamp-2">{suggestionText}</span>
                <ArrowRight className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2" />
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

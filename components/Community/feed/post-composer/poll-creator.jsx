"use client"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import useFeedStore from "@/stores/community/feed-store"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

/**
 * Poll Creator Component
 * Handles poll creation with validation and error handling
 * 
 * @param {Object} props
 * @param {Function} [props.onClose] - Callback when closing the creator
 * @param {string} [props.initialQuestion] - Initial poll question for editing
 */
export default function PollCreator({ 
  onClose, 
  initialQuestion = "" 
}) {
  // Get state and actions from store with fallbacks
  const {
    pollQuestion = initialQuestion || '',
    pollOptions = ['', ''],
    pollDuration = '1day',
    pollLoading = false,
    pollError = null,
    setPollQuestion,
    setPollDuration,
    addPollOption,
    removePollOption,
    updatePollOption,
    createPostWithPoll,
    resetPollCreator
  } = useFeedStore()

  // Local state for validation
  const [localErrors, setLocalErrors] = useState({})
  const [touched, setTouched] = useState({})

  // Ensure pollOptions is always an array
  const safePollOptions = Array.isArray(pollOptions) ? pollOptions : ['', '']

  // Validate form fields
  const validate = () => {
    const errors = {}
    
    // Validate question
    if (!pollQuestion.trim()) {
      errors.question = "Poll question is required"
    }
    
    // Validate at least 2 non-empty options
    const validOptions = safePollOptions.filter(opt => opt.trim())
    if (validOptions.length < 2) {
      errors.options = "At least 2 options are required"
    }
    
    // Validate individual options
    safePollOptions.forEach((opt, index) => {
      if (!opt.trim() && touched[`option-${index}`]) {
        errors[`option-${index}`] = "Option cannot be empty"
      }
    })

    setLocalErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Handle option text changes
  const handlePollOptionChange = (index, value) => {
    updatePollOption(index, value)
    setTouched(prev => ({ ...prev, [`option-${index}`]: true }))
  }

  // Handle question text changes
  const handleQuestionChange = (e) => {
    setPollQuestion(e.target.value)
    setTouched(prev => ({ ...prev, question: true }))
  }

  // Handle duration selection
  const handleDurationChange = (value) => {
    setPollDuration(value)
  }



  // Validate when inputs change
  useEffect(() => {
    validate()
  }, [pollQuestion, safePollOptions, pollDuration])

  // Format duration for display
  const getDurationText = () => {
    switch(pollDuration) {
      case '1day': return 'Ends in 1 day'
      case '3days': return 'Ends in 3 days'
      case '1week': return 'Ends in 1 week'
      case '2weeks': return 'Ends in 2 weeks'
      default: return ''
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" />
          </svg>
          <h3 className="font-semibold text-gray-900">Create a poll</h3>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close poll creator"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Poll Question */}
      <div className="space-y-1">
        <label htmlFor="poll-question" className="block text-sm font-medium text-gray-700">
          Question
        </label>
        <Input
          id="poll-question"
          value={pollQuestion}
          onChange={handleQuestionChange}
          placeholder="Ask a question..."
          className={cn(
            "focus:ring-pink-500 focus:border-pink-500",
            touched.question && localErrors.question && "border-red-500 focus:ring-red-500"
          )}
          maxLength={200}
          disabled={pollLoading}
        />
        {touched.question && localErrors.question && (
          <p className="text-sm text-red-600">{localErrors.question}</p>
        )}
      </div>

      {/* Poll Options */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">
          Options
        </label>
        
        {safePollOptions.map((option, index) => (
          <div key={index} className="flex items-center space-x-2">
            <span className="text-sm text-gray-500 w-8 flex-shrink-0">{index + 1}.</span>
            <Input
              value={option}
              onChange={(e) => handlePollOptionChange(index, e.target.value)}
              placeholder={`Option ${index + 1}`}
              className={cn(
                "flex-1 focus:ring-pink-500 focus:border-pink-500",
                touched[`option-${index}`] && localErrors[`option-${index}`] && "border-red-500 focus:ring-red-500"
              )}
              maxLength={100}
              disabled={pollLoading}
            />
            {safePollOptions.length > 2 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removePollOption(index)}
                className="text-red-500 hover:text-red-700 hover:bg-red-50 flex-shrink-0"
                disabled={pollLoading}
                aria-label={`Remove option ${index + 1}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            )}
          </div>
        ))}

        {safePollOptions.length < 4 && (
          <Button
            type="button"
            variant="outline"
            onClick={addPollOption}
            className="w-full border-pink-200 text-pink-600 hover:bg-pink-50 hover:border-pink-300"
            disabled={pollLoading}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add another option
          </Button>
        )}

        {localErrors.options && (
          <p className="text-sm text-red-600">{localErrors.options}</p>
        )}
      </div>

      {/* Poll Settings */}
      <div className="flex items-center space-x-4 pt-4 border-t border-gray-200">
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">Poll length:</span>
          <Select 
            value={pollDuration} 
            onValueChange={handleDurationChange}
            disabled={pollLoading}
          >
            <SelectTrigger className="w-32 focus:ring-pink-500 focus:border-pink-500">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1day">1 day</SelectItem>
              <SelectItem value="3days">3 days</SelectItem>
              <SelectItem value="1week">1 week</SelectItem>
              <SelectItem value="2weeks">2 weeks</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Poll Preview */}
      {pollQuestion.trim() && safePollOptions.some(opt => opt.trim()) && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-3">Poll Preview</h4>
          <div className="space-y-2">
            <p className="text-sm font-medium">{pollQuestion}</p>
            {safePollOptions
              .filter(opt => opt.trim())
              .map((option, index) => (
                <div 
                  key={index} 
                  className="flex items-center space-x-3 p-2 bg-white rounded border"
                >
                  <div className="w-4 h-4 border-2 border-gray-300 rounded-full"></div>
                  <span className="text-sm text-gray-700">{option}</span>
                </div>
              ))}
          </div>
          <p className="mt-2 text-xs text-gray-500">
            {getDurationText()}
          </p>
        </div>
      )}

      {/* Error and Actions */}
      <div className="pt-4 border-t border-gray-200">
        {pollError && (
          <p className="mb-3 text-sm text-red-600">{pollError}</p>
        )}

        <div className="flex justify-end space-x-3">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pollLoading}
            >
              Cancel
            </Button>
          )}
       
        </div>
      </div>
    </div>
  )
}
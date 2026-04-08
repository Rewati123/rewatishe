"use client"

import { useState, useEffect, useRef } from 'react'
import { MessageCircle, Heart, Reply, Lightbulb, Sparkles } from 'lucide-react'

const CommentRecommendations = ({ 
  commentValue = "",
  postContent = "",
  postAuthor = null,
  onApplyRecommendation = null,
  isReply = false
}) => {
  const [recommendations, setRecommendations] = useState([])
  const [aiSuggestions, setAiSuggestions] = useState([])
  const [showRecommendations, setShowRecommendations] = useState(false)
  const [loading, setLoading] = useState(false)
  const [suggestionsPosition, setSuggestionsPosition] = useState('bottom')
  const suggestionsRef = useRef(null)

  useEffect(() => {
    if (!commentValue || commentValue.length < 2) {
      setRecommendations([])
      setAiSuggestions([])
      setShowRecommendations(false)
      return
    }

    setLoading(true)

    const debounceTimer = setTimeout(async () => {
      try {
        // Generate basic completion suggestions
        const basicSuggestions = generateCompletionSuggestions()
        
        // Generate AI-powered suggestions
        const aiPoweredSuggestions = await generateAISuggestions()
        
        setRecommendations(basicSuggestions)
        setAiSuggestions(aiPoweredSuggestions)
        setShowRecommendations(basicSuggestions.length > 0 || aiPoweredSuggestions.length > 0)
      } catch (error) {
        console.error('Failed to generate suggestions:', error)
        // Fallback to basic suggestions only
        const basicSuggestions = generateCompletionSuggestions()
        setRecommendations(basicSuggestions)
        setAiSuggestions([])
        setShowRecommendations(basicSuggestions.length > 0)
      } finally {
        setLoading(false)
      }
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [commentValue, postContent, postAuthor])

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
        setShowRecommendations(false)
      }
    }

    if (showRecommendations) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showRecommendations])

  // Adjust suggestions position based on available space
  useEffect(() => {
    if (showRecommendations && suggestionsRef.current) {
      const rect = suggestionsRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      
      // If not enough space below (less than 200px), show above
      if (spaceBelow < 200 && spaceAbove > 200) {
        setSuggestionsPosition('top')
      } else {
        setSuggestionsPosition('bottom')
      }
    }
  }, [showRecommendations, recommendations, aiSuggestions])

  // Generate basic completion suggestions
  const generateCompletionSuggestions = () => {
    const suggestions = []
    const lowerComment = commentValue.toLowerCase()
    
    // Basic pattern matching
    if (lowerComment.includes('thank')) {
      suggestions.push(
        { text: 'Thank you for sharing this!', category: 'appreciation', type: 'basic' },
        { text: 'Thanks for the insights!', category: 'appreciation', type: 'basic' }
      )
    } else if (lowerComment.includes('great')) {
      suggestions.push(
        { text: 'Great point!', category: 'agreement', type: 'basic' },
        { text: 'Great work on this!', category: 'praise', type: 'basic' }
      )
    } else if (lowerComment.includes('love')) {
      suggestions.push(
        { text: 'Love this perspective!', category: 'positive', type: 'basic' },
        { text: 'Love how you explained this!', category: 'positive', type: 'basic' }
      )
    } else if (lowerComment.includes('agree')) {
      suggestions.push(
        { text: 'Agree completely!', category: 'agreement', type: 'basic' },
        { text: 'Agree with your points here.', category: 'agreement', type: 'basic' }
      )
    } else if (lowerComment.includes('interesting')) {
      suggestions.push(
        { text: 'Interesting perspective!', category: 'engagement', type: 'basic' },
        { text: 'Interesting points to consider.', category: 'engagement', type: 'basic' }
      )
    }
    
    return suggestions
  }

  // Generate AI-powered contextual suggestions
  const generateAISuggestions = async () => {
    if (!postContent && !commentValue) return []

    const suggestions = []
    const lowerComment = commentValue.toLowerCase()
    const lowerPost = postContent.toLowerCase()

    // Context-aware AI suggestions based on post content and user input
    if (lowerPost.includes('birthday') || lowerComment.includes('birthday') || lowerComment.includes('wish')) {
      suggestions.push(
        { text: 'Wishing you a fantastic birthday filled with joy and success! 🎉', category: 'celebration', type: 'ai' },
        { text: 'Hope your special day brings you happiness and wonderful memories!', category: 'celebration', type: 'ai' },
        { text: 'Many happy returns! May this year be your best one yet! 🎂', category: 'celebration', type: 'ai' }
      )
    } else if (lowerPost.includes('congratulations') || lowerPost.includes('achievement') || lowerPost.includes('success')) {
      suggestions.push(
        { text: 'Congratulations on this incredible achievement! Well deserved! 🎉', category: 'achievement', type: 'ai' },
        { text: 'Amazing work! Your dedication and hard work really paid off.', category: 'achievement', type: 'ai' },
        { text: 'This is fantastic news! So happy for your success!', category: 'achievement', type: 'ai' }
      )
    } else if (lowerPost.includes('?') || lowerPost.includes('question') || lowerPost.includes('help')) {
      suggestions.push(
        { text: 'Great question! From my experience, I\'d suggest considering...', category: 'helpful', type: 'ai' },
        { text: 'I\'ve faced a similar situation. Here\'s what worked for me...', category: 'helpful', type: 'ai' },
        { text: 'This is a thoughtful question. I think the key factors to consider are...', category: 'helpful', type: 'ai' }
      )
    } else if (lowerPost.includes('launch') || lowerPost.includes('new') || lowerPost.includes('product')) {
      suggestions.push(
        { text: 'This looks incredibly innovative! Excited to see where this goes.', category: 'innovation', type: 'ai' },
        { text: 'Congratulations on the launch! The market timing seems perfect for this.', category: 'business', type: 'ai' },
        { text: 'Really impressed by the thoughtful approach you\'ve taken. Best of luck!', category: 'supportive', type: 'ai' }
      )
    } else {
      // General contextual suggestions based on comment intent
      if (lowerComment.includes('how') || lowerComment.includes('what')) {
        suggestions.push(
          { text: 'That\'s a really insightful question. I\'d love to hear others\' thoughts too.', category: 'engagement', type: 'ai' },
          { text: 'Great point to bring up. This deserves more discussion.', category: 'engagement', type: 'ai' }
        )
      } else if (lowerComment.includes('think') || lowerComment.includes('believe')) {
        suggestions.push(
          { text: 'I share your perspective on this. Thanks for articulating it so well.', category: 'agreement', type: 'ai' },
          { text: 'Your viewpoint adds valuable nuance to this discussion.', category: 'thoughtful', type: 'ai' }
        )
      } else {
        suggestions.push(
          { text: 'Thanks for sharing your thoughts! This adds great value to the conversation.', category: 'appreciation', type: 'ai' },
          { text: 'Really appreciate your perspective on this topic.', category: 'engagement', type: 'ai' },
          { text: 'This is exactly the kind of insight that makes these discussions worthwhile.', category: 'positive', type: 'ai' }
        )
      }
    }

    return suggestions.slice(0, 3) // Limit to 3 AI suggestions
  }

  const handleApplyRecommendation = (recommendation) => {
    if (onApplyRecommendation) {
      onApplyRecommendation({
        type: 'insert_text',
        text: recommendation.text || '',
        recommendation
      })
    }
    setShowRecommendations(false)
  }

  // Quick suggestion chips that appear when focusing on comment input
  const QuickSuggestionChips = () => {
    if (!showRecommendations || loading) return null
    if (recommendations.length === 0) return null

    // Filter for concise suggestions only
    const conciseSuggestions = recommendations
      .filter(rec => rec.text && rec.text.length <= 50)
      .slice(0, 3)

    if (conciseSuggestions.length === 0) return null

    return (
      <div className="mt-2 flex flex-wrap gap-2">
        {conciseSuggestions.map((rec, index) => (
          <button
            key={index}
            onClick={() => handleApplyRecommendation(rec)}
            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-full text-sm transition-colors"
          >
            <Lightbulb className="h-3 w-3" />
            {rec.text}
          </button>
        ))}
      </div>
    )
  }

  // Floating suggestions that appear while typing (LinkedIn style)
  const FloatingSuggestions = () => {
    if (!commentValue || commentValue.length < 2) return null
    if (loading && recommendations.length === 0 && aiSuggestions.length === 0) {
      return (
        <div ref={suggestionsRef} className={`absolute left-0 right-0 ${suggestionsPosition === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'} bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg shadow-xl z-50 p-3`}>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600 animate-pulse" />
            <span className="text-sm text-gray-600">Generating suggestions...</span>
          </div>
        </div>
      )
    }

    const allSuggestions = [...aiSuggestions, ...recommendations]
      .filter(rec => rec.text && rec.text.length <= 120)
      .slice(0, 4) // Show up to 4 suggestions

    if (allSuggestions.length === 0) return null

    return (
      <div ref={suggestionsRef} className={`absolute left-0 right-0 ${suggestionsPosition === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'} bg-white/95 backdrop-blur-sm border border-gray-200 rounded-lg shadow-xl z-50 p-3 max-h-64 overflow-y-auto`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-gray-900">AI Suggestions</span>
          </div>
          <button
            onClick={() => setShowRecommendations(false)}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close suggestions"
          >
            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* AI Suggestions Section */}
        {aiSuggestions.length > 0 && (
          <div className="mb-3">
            <div className="flex items-center gap-1 mb-2">
              <Sparkles className="h-3 w-3 text-purple-600" />
              <span className="text-xs font-medium text-purple-700 uppercase tracking-wide">AI Powered</span>
            </div>
            <div className="space-y-2">
              {aiSuggestions.slice(0, 3).map((rec, index) => (
                <button
                  key={`ai-${index}`}
                  onClick={() => handleApplyRecommendation(rec)}
                  className="w-full text-left p-3 hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 rounded-lg border border-purple-100 hover:border-purple-200 transition-all duration-200 group"
                >
                  <div className="text-sm font-medium text-gray-900 group-hover:text-purple-900">{rec.text}</div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-purple-600 capitalize">{rec.category}</span>
                    <Sparkles className="h-3 w-3 text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Basic Suggestions Section */}
        {recommendations.length > 0 && (
          <div>
            {aiSuggestions.length > 0 && (
              <div className="flex items-center gap-1 mb-2">
                <Lightbulb className="h-3 w-3 text-blue-600" />
                <span className="text-xs font-medium text-blue-700 uppercase tracking-wide">Quick Complete</span>
              </div>
            )}
            <div className="space-y-2">
              {recommendations.slice(0, 2).map((rec, index) => (
                <button
                  key={`basic-${index}`}
                  onClick={() => handleApplyRecommendation(rec)}
                  className="w-full text-left p-2 hover:bg-blue-50 rounded border border-blue-100 hover:border-blue-200 transition-colors"
                >
                  <div className="text-sm font-medium text-gray-900">{rec.text}</div>
                  <div className="text-xs text-blue-600 mt-1 capitalize">{rec.category}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Dynamic comment enhancement tips based on post content
  const CommentTips = ({ show }) => {
    if (!show) return null

    // Generate dynamic tips based on post analysis
    const generateDynamicTips = () => {
      const tips = []
      
      if (postType === 'achievement') {
        tips.push({
          icon: <Heart className="h-4 w-4 text-red-500" />,
          text: "Celebrate their success",
          description: "Acknowledgment builds stronger connections"
        })
      }
      
      if (postContent.includes('?')) {
        tips.push({
          icon: <Reply className="h-4 w-4 text-blue-500" />,
          text: "Share your experience",
          description: "Personal insights help answer questions"
        })
      }
      
      // Default tip based on content length
      if (postContent.length > 100) {
        tips.push({
          icon: <MessageCircle className="h-4 w-4 text-green-500" />,
          text: "Reference specific points",
          description: "Detailed responses show you read carefully"
        })
      }
      
      return tips.length > 0 ? tips : [
        {
          icon: <Lightbulb className="h-4 w-4 text-blue-500" />,
          text: "Add your perspective",
          description: "Personal insights make conversations richer"
        }
      ]
    }

    const dynamicTips = generateDynamicTips()

    return (
      <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
        <div className="text-sm font-medium text-gray-900 mb-2">💡 Context Tips</div>
        <div className="space-y-2">
          {dynamicTips.map((tip, index) => (
            <div key={index} className="flex items-start gap-2">
              {tip.icon}
              <div>
                <div className="text-sm text-gray-900">{tip.text}</div>
                <div className="text-xs text-gray-600">{tip.description}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return {
    QuickSuggestionChips,
    FloatingSuggestions,
    CommentTips,
    setShowRecommendations,
    recommendations
  }
}

// Smart comment starter component with dynamic, concise suggestions
export const SmartCommentStarter = ({ 
  postContent,
  postType = "general",
  onSelectStarter,
  className = ""
}) => {
  const [starters, setStarters] = useState([])

  useEffect(() => {
    if (!postContent) return

    const generateQuickStarters = () => {
      const quickStarters = []
      const lowerContent = postContent.toLowerCase()
      
      // Birthday and celebration posts
      if (/\b(happy birthday|birthday|bday)\b/.test(lowerContent)) {
        quickStarters.push(
          "Happy Birthday! 🎉",
          "Hope you have a wonderful day!",
          "Wishing you all the best! 🎂"
        )
      }
      // General celebrations
      else if (/\b(happy|congratulations|congrats|celebrate|festival|diwali|christmas|new year|anniversary)\b/.test(lowerContent)) {
        quickStarters.push(
          "Congratulations! 🎉",
          "Wishing you joy and happiness!",
          "Hope you have a great celebration! ✨"
        )
      }
      // Greetings
      else if (/\b(hello|hi|good morning|good evening|good night|hey)\b/.test(lowerContent)) {
        quickStarters.push(
          "Hello there!",
          "Nice to connect!",
          "Hope you're doing well!"
        )
      }
      // Achievement posts
      else if (/\b(excited|proud|announce|launched|completed|achieved|success)\b/.test(lowerContent)) {
        quickStarters.push(
          "Congratulations! 🎉",
          "Amazing work!",
          "Well deserved success!"
        )
      }
      // Question posts
      else if (lowerContent.includes('?') || /\b(what|how|why|when|where|which)\b/.test(lowerContent)) {
        quickStarters.push(
          "Great question!",
          "From my experience...",
          "I've found that..."
        )
      }
      // Product/launch posts
      else if (/\b(product|launch|feature|release|new)\b/.test(lowerContent)) {
        quickStarters.push(
          "This looks interesting!",
          "How does it work?",
          "Great innovation!"
        )
      }
      // General posts
      else {
        quickStarters.push(
          "Thanks for sharing!",
          "Interesting perspective!",
          "This resonates with me."
        )
      }
      
      return quickStarters.slice(0, 3).map(text => ({ text, category: 'quick' }))
    }

    setStarters(generateQuickStarters())
  }, [postContent, postType])

  if (starters.length === 0) return null

  return (
    <div className={`${className}`}>
      <div className="text-xs text-gray-600 mb-2">Quick starters:</div>
      <div className="flex flex-wrap gap-2">
        {starters.map((starter, index) => (
          <button
            key={index}
            onClick={() => onSelectStarter(starter.text)}
            className="text-xs bg-white border border-gray-200 hover:border-blue-300 hover:bg-blue-50 rounded-full px-3 py-1 transition-colors"
          >
            {starter.text}
          </button>
        ))}
      </div>
    </div>
  )
}

export default CommentRecommendations

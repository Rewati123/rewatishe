import { NextResponse } from 'next/server'
import OpenAI from 'openai'
import dynamicAISuggestionService from '@/lib/services/dynamic-ai-suggestion-service'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export const runtime = 'nodejs'

const apiKey = process.env.OPENAI_API_KEY
const openai = apiKey ? new OpenAI({ apiKey }) : null

function titleCase(str) {
  return str
    .toLowerCase()
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function generateDynamicSuggestions(text, context, elementType = 'input') {
  if (!text) return []
  
  const lc = text.toLowerCase()
  const words = text.split(/\s+/).filter(Boolean)
  const lastWord = words[words.length - 1]?.toLowerCase() || ''
  
  // Real-time content analysis
  const isQuestion = lc.includes('?') || /\b(what|how|why|when|where|which)\b/.test(lc)
  const isAchievement = /\b(excited|proud|announce|launched|completed|achieved|success)\b/.test(lc)
  const isChallenge = /\b(challenge|difficult|struggle|problem|issue|help)\b/.test(lc)
  const isTech = /\b(tech|software|app|digital|code|development|ai|innovation)\b/.test(lc)
  const isBusiness = /\b(business|startup|entrepreneur|growth|strategy|marketing|sales)\b/.test(lc)
  const isCareer = /\b(career|job|work|professional|skills|experience)\b/.test(lc)
  
  // Celebration and greeting detection
  const isBirthday = /\b(happy birthday|birthday|bday)\b/.test(lc)
  const isCelebration = /\b(happy|congratulations|congrats|celebrate|festival|diwali|christmas|new year|anniversary)\b/.test(lc)
  const isGreeting = /\b(hello|hi|good morning|good evening|good night|hey)\b/.test(lc)
  const isWish = /\b(wish|wishing|best wishes|good luck)\b/.test(lc)
  
  const suggestions = []
  
  if (elementType === 'textarea') {
    // Generate independent contextual suggestions
    if (isBirthday) {
      suggestions.push(
        'Hope you have a wonderful day! 🎉',
        'Wishing you all the best on your special day!',
        'May this year bring you joy and success! 🎂'
      )
    } else if (isCelebration) {
      suggestions.push(
        'Wishing you joy and happiness! ✨',
        'Hope you have a fantastic celebration!',
        'May this bring you lots of good fortune! 🎊'
      )
    } else if (isGreeting) {
      suggestions.push(
        'Hope you\'re having a great day!',
        'Nice to connect with you!',
        'Wishing you a wonderful time ahead!'
      )
    } else if (isWish) {
      suggestions.push(
        'Sending positive vibes your way!',
        'Hope everything works out perfectly!',
        'You\'ve got this! 💪'
      )
    } else if (isQuestion) {
      suggestions.push(
        'I\'d love to hear different perspectives on this.',
        'What has been your experience?',
        'Any insights would be appreciated.'
      )
    } else if (isAchievement) {
      suggestions.push(
        'This milestone means a lot to me.',
        'Grateful for all the support.',
        'Excited for what comes next.'
      )
    } else if (isChallenge) {
      suggestions.push(
        'Working on finding solutions.',
        'Learning from this experience.',
        'Open to suggestions and advice.'
      )
    } else if (isTech) {
      suggestions.push(
        'Technology continues to evolve rapidly.',
        'User experience remains the priority.',
        'Innovation drives progress forward.'
      )
    } else if (isBusiness) {
      suggestions.push(
        'Data-driven decisions lead to success.',
        'Customer feedback shapes our strategy.',
        'Sustainable growth requires planning.'
      )
    } else {
      suggestions.push(
        'This experience taught valuable lessons.',
        'Excited to share more updates.',
        'Looking forward to connecting further.'
      )
    }
  } else {
    // Generate word completions for inputs
    if (lastWord.length > 2) {
      const completions = getWordCompletions(lastWord, isTech, isBusiness, isCareer)
      completions.forEach(completion => {
        const newText = words.slice(0, -1).concat(completion).join(' ')
        suggestions.push(newText)
      })
    }
    
    // Generate independent contextual words
    if (suggestions.length === 0) {
      if (isTech) {
        suggestions.push('solutions', 'innovation', 'development')
      } else if (isBusiness) {
        suggestions.push('strategy', 'growth', 'success')
      } else if (isCareer) {
        suggestions.push('experience', 'skills', 'expertise')
      } else {
        suggestions.push('excellence', 'impact', 'results')
      }
    }
  }
  
  return suggestions.filter(Boolean).slice(0, 3)
}

function getWordCompletions(partial, isTech, isBusiness, isCareer) {
  const completions = []
  
  if (isTech) {
    const techWords = ['development', 'innovation', 'solutions', 'systems', 'platforms', 'applications']
    completions.push(...techWords.filter(word => word.startsWith(partial)))
  }
  
  if (isBusiness) {
    const businessWords = ['strategy', 'growth', 'management', 'leadership', 'operations', 'marketing']
    completions.push(...businessWords.filter(word => word.startsWith(partial)))
  }
  
  if (isCareer) {
    const careerWords = ['experience', 'skills', 'development', 'opportunities', 'achievements', 'goals']
    completions.push(...careerWords.filter(word => word.startsWith(partial)))
  }
  
  // General completions
  const generalWords = ['excellence', 'success', 'improvement', 'collaboration', 'innovation', 'results']
  completions.push(...generalWords.filter(word => word.startsWith(partial)))
  
  return [...new Set(completions)].slice(0, 3)
}

export async function POST(request) {
  try {
    const { text, context = 'general', elementType = 'input', minWords = 50 } = await request.json()

    if (!text || text.length < 2) {
      return NextResponse.json({ suggestions: [] })
    }

    // Get user ID for personalized suggestions
    let userId = null
    try {
      const supabase = await createServerSupabaseClient()
      const { data: { user } } = await supabase.auth.getUser()
      userId = user?.id
    } catch (error) {
      // Continue without user context
    }

    // First try dynamic content-based suggestions
    try {
      const dynamicSuggestions = await dynamicAISuggestionService.getDynamicSuggestions(
        text, context, elementType, userId
      )
      
      if (dynamicSuggestions && dynamicSuggestions.length > 0) {
        return NextResponse.json({ 
          suggestions: dynamicSuggestions,
          source: 'dynamic',
          elementType,
          wordCounts: dynamicSuggestions.map(s => s.split(/\s+/).length)
        })
      }
    } catch (dynamicError) {
      console.error('Dynamic suggestions failed:', dynamicError)
    }

    // If OpenAI is not configured, use dynamic local suggestions
    if (!openai) {
      return NextResponse.json({ 
        suggestions: generateDynamicSuggestions(text, context, elementType),
        source: 'dynamic_local'
      })
    }

    // Generate concise, contextual prompts
    let prompt, maxTokens, temperature

    if (elementType === 'textarea') {
      prompt = `Complete this text with 1-2 relevant sentences that naturally continue the thought: "${text}". Provide 3 different short completions (max 30 words each). Return as JSON array of strings.`
      maxTokens = 200
      temperature = 0.8
    } else {
      prompt = `Complete this ${context} text with relevant words or short phrase: "${text}". Provide 3 brief completions (max 10 words each). Return JSON array of strings.`
      maxTokens = 100
      temperature = 0.8
    }

    let suggestions = []
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ 
          role: 'system', 
          content: elementType === 'textarea' 
            ? 'You are a concise writing assistant. Provide brief, relevant completions that naturally continue the user\'s thought. Keep responses under 30 words.'
            : 'You are a text completion assistant. Provide short, contextual completions under 10 words.'
        }, { 
          role: 'user', 
          content: prompt 
        }],
        temperature,
        max_tokens: maxTokens
      })

      const content = response.choices[0]?.message?.content || '[]'
      
      // Try to parse as JSON first
      try {
        const parsed = JSON.parse(content)
        if (Array.isArray(parsed)) {
          suggestions = parsed
        }
      } catch (parseError) {
        // If not JSON, try to extract suggestions from the response
        const lines = content.split('\n').filter(line => line.trim().length > 0)
        if (lines.length > 0) {
          suggestions = lines.slice(0, 3)
        }
      }

      // Validate minimum word count for textarea suggestions
      if (elementType === 'textarea' && minWords > 0) {
        suggestions = suggestions.filter(suggestion => {
          const wordCount = suggestion.split(/\s+/).length
          return wordCount >= minWords
        })
      }

    } catch (error) {
      console.error('OpenAI API error:', error)
      // Fall back to deterministic suggestions
    }

    if (!Array.isArray(suggestions) || suggestions.length === 0) {
      suggestions = generateDynamicSuggestions(text, context, elementType)
    }

    return NextResponse.json({ 
      suggestions: suggestions.slice(0, 3),
      source: 'openai',
      elementType,
      wordCounts: suggestions.map(s => s.split(/\s+/).length)
    })
  } catch (error) {
    console.error('AI suggestions error:', error)
    return NextResponse.json({ 
      suggestions: ['Start typing for suggestions...', 'Share your thoughts', 'What\'s on your mind?'],
      source: 'error_fallback'
    })
  }
}

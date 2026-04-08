'use client'
import { useRef, useState, useCallback } from 'react'

function titleCase(str) {
  return String(str || '')
    .toLowerCase()
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function localFallbackSuggestions(raw, ctx, elementType = 'input') {
  const text = String(raw || '').trim()
  if (!text) return []
  const lc = text.toLowerCase()
  const words = text.split(/\s+/).filter(Boolean)
  const lastWord = words[words.length - 1]?.toLowerCase() || ''

  // Dynamic content analysis
  const isBirthday = /\b(happy birthday|birthday|bday)\b/.test(lc)
  const isCelebration = /\b(happy|congratulations|congrats|celebrate|festival|diwali|christmas|new year|anniversary)\b/.test(lc)
  const isGreeting = /\b(hello|hi|good morning|good evening|good night|hey)\b/.test(lc)
  const isQuestion = lc.includes('?') || /\b(what|how|why|when|where|which)\b/.test(lc)
  const isAchievement = /\b(excited|proud|announce|launched|completed|achieved|success)\b/.test(lc)
  const isTech = /\b(tech|software|app|digital|code|development|ai|innovation)\b/.test(lc)
  const isBusiness = /\b(business|startup|entrepreneur|growth|strategy|marketing|sales)\b/.test(lc)
  const isCareer = /\b(career|job|work|professional|skills|experience)\b/.test(lc)

  const suggestions = []

  if (elementType === 'textarea') {
    // Generate contextual suggestions based on content
    if (isBirthday) {
      suggestions.push(
        'Hope you have a wonderful day! 🎉',
        'Wishing you all the best!',
        'May this year bring joy and success! 🎂'
      )
    } else if (isCelebration) {
      suggestions.push(
        'Wishing you joy and happiness! ✨',
        'Hope you have a great celebration!',
        'May this bring good fortune! 🎊'
      )
    } else if (isGreeting) {
      suggestions.push(
        'Hope you\'re having a great day!',
        'Nice to connect with you!',
        'Wishing you well!'
      )
    } else if (isQuestion) {
      suggestions.push(
        'I\'d love to hear different perspectives.',
        'What has been your experience?',
        'Any insights would be appreciated.'
      )
    } else if (isAchievement) {
      suggestions.push(
        'This milestone means a lot.',
        'Grateful for the support.',
        'Excited for what comes next.'
      )
    } else if (isTech) {
      suggestions.push(
        'Technology continues to evolve rapidly.',
        'User experience remains key.',
        'Innovation drives progress.'
      )
    } else if (isBusiness) {
      suggestions.push(
        'Data-driven decisions lead to success.',
        'Customer feedback shapes strategy.',
        'Growth requires planning.'
      )
    } else {
      suggestions.push(
        'This experience taught valuable lessons.',
        'Excited to share more updates.',
        'Looking forward to connecting.'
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
    const techWords = ['development', 'innovation', 'solutions', 'systems', 'platforms']
    completions.push(...techWords.filter(word => word.startsWith(partial)))
  }
  
  if (isBusiness) {
    const businessWords = ['strategy', 'growth', 'management', 'leadership', 'operations']
    completions.push(...businessWords.filter(word => word.startsWith(partial)))
  }
  
  if (isCareer) {
    const careerWords = ['experience', 'skills', 'development', 'opportunities', 'achievements']
    completions.push(...careerWords.filter(word => word.startsWith(partial)))
  }
  
  const generalWords = ['excellence', 'success', 'improvement', 'collaboration', 'innovation']
  completions.push(...generalWords.filter(word => word.startsWith(partial)))
  
  return [...new Set(completions)].slice(0, 3)
}

export const useAISuggestions = () => {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [source, setSource] = useState('local')

  // cache per context+seed to make subsequent requests instant
  const cacheRef = useRef(new Map())
  const lastKeyRef = useRef('')
  const requestVersionRef = useRef(0)

  const getSuggestions = useCallback(async (text, context = 'general', elementType = 'input') => {
    const seed = String(text || '')
    const ctx = String(context || 'general')
    const key = `${ctx}::${elementType}::${seed.trim().toLowerCase()}`

    if (!seed || seed.length < 2) {
      setSuggestions([])
      return
    }

    // 1) Instant local suggestions
    const local = localFallbackSuggestions(seed, ctx, elementType)
    if (local.length) setSuggestions(local)

    // 2) Use cache if available (prevents flicker)
    const cached = cacheRef.current.get(key)
    if (cached && Array.isArray(cached.suggestions) && cached.suggestions.length) {
      setSuggestions(cached.suggestions)
      setSource(cached.source || 'cached')
      return
    }

    // 3) Version this request, and ignore stale results
    const myVersion = ++requestVersionRef.current
    lastKeyRef.current = key

    setLoading(true)
    try {
      // Try to use the enhanced dynamic AI suggestion service for LinkedIn-style suggestions
      const dynamicAISuggestionService = (await import('@/lib/services/dynamic-ai-suggestion-service')).default
      let server = await dynamicAISuggestionService.getLinkedInStyleSuggestions(seed, ctx, elementType)
      
      // Fallback to API if dynamic service fails
      if (!server || !Array.isArray(server) || server.length === 0) {
        const response = await fetch('/api/ai-suggestions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            text: seed, 
            context: ctx,
            elementType: elementType,
            minWords: elementType === 'textarea' ? 500 : 50
          })
        })

        if (response.ok) {
          const data = await response.json().catch(() => ({ suggestions: [] }))
          server = Array.isArray(data.suggestions) ? data.suggestions : []
        } else {
          server = []
        }
      }

      // Ignore out-of-date responses
      if (lastKeyRef.current !== key || myVersion !== requestVersionRef.current) return

      if (server && server.length) {
        cacheRef.current.set(key, { suggestions: server, source: 'dynamic' })
        setSuggestions(server)
        setSource('dynamic')
      }
    } catch (e) {
      // swallow network errors and fallback to local suggestions
      console.log('AI service fallback to local suggestions')
    } finally {
      if (lastKeyRef.current === key && myVersion === requestVersionRef.current) setLoading(false)
    }
  }, [])

  return { suggestions, loading, getSuggestions, setSuggestions }
}

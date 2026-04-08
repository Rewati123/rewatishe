import { NextResponse } from 'next/server'

const INTENT_PATTERNS = {
  search: {
    patterns: /find|search|look for|show me|where|looking for/i,
    suggestedAction: 'open_search'
  },
  purchase: {
    patterns: /buy|purchase|how much|price|cost|get|order/i,
    suggestedAction: 'open_checkout'
  },
  help: {
    patterns: /help|assist|support|need|how do|how to|question|problem|issue|error/i,
    suggestedAction: 'open_support'
  },
  information: {
    patterns: /tell me|what is|explain|describe|how does|information|details/i,
    suggestedAction: 'show_details'
  },
  complaint: {
    patterns: /complaint|issue|problem|broken|not working|doesn't|defective|bad|poor/i,
    suggestedAction: 'open_issue_form'
  },
  feedback: {
    patterns: /feedback|suggest|idea|improvement|feature|rating|review|opinion/i,
    suggestedAction: 'open_feedback'
  },
  booking: {
    patterns: /book|appointment|schedule|reserve|slot|time|when available/i,
    suggestedAction: 'open_booking'
  },
  recommendation: {
    patterns: /recommend|suggest|best|what should|which one|similar|like|alternative/i,
    suggestedAction: 'show_recommendations'
  },
  transaction: {
    patterns: /payment|refund|cancellation|return|exchange|order status|track/i,
    suggestedAction: 'open_orders'
  }
}

function detectIntent(text) {
  const lowerText = text.toLowerCase()
  let highestConfidence = 0
  let detectedIntent = 'general'
  
  for (const [intent, config] of Object.entries(INTENT_PATTERNS)) {
    if (config.patterns.test(lowerText)) {
      const confidence = Math.min(0.95, 0.6 + (text.split(' ').length * 0.02))
      
      if (confidence > highestConfidence) {
        highestConfidence = confidence
        detectedIntent = intent
      }
    }
  }
  
  return {
    intent: detectedIntent,
    confidence: highestConfidence,
    suggestedAction: INTENT_PATTERNS[detectedIntent]?.suggestedAction || 'default'
  }
}

export async function POST(request) {
  try {
    const { text } = await request.json()

    if (!text || text.length < 3) {
      return NextResponse.json(
        { intent: 'unknown', confidence: 0, suggestedAction: 'default' },
        { status: 400 }
      )
    }

    const result = detectIntent(text)

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error('Intent detection error:', error)
    return NextResponse.json(
      { intent: 'unknown', confidence: 0, suggestedAction: 'default' },
      { status: 500 }
    )
  }
}

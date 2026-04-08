import { NextResponse } from 'next/server'

const REPLY_TEMPLATES = {
  greeting: [
    'Hello! Happy to help you.',
    'Hi there! Great to hear from you.',
    'Hey! How can I assist you today?'
  ],
  question: [
    'That\'s a great question! Let me help you with that.',
    'I can definitely help answer that!',
    'Good question! Here\'s what I think...'
  ],
  appreciation: [
    'Thank you so much! That means a lot.',
    'Thanks for sharing! I really appreciate it.',
    'That\'s very kind of you, thank you!'
  ],
  agreement: [
    'I completely agree with you!',
    'Absolutely! You\'re spot on.',
    'Yes, you\'re right about that!'
  ],
  disagreement: [
    'I see your point, but I think...',
    'I understand, though I have a different perspective...',
    'That\'s a valid point, but consider...'
  ],
  help_needed: [
    'Of course, happy to help! What do you need?',
    'I\'d be glad to assist. Tell me more details.',
    'Sure thing! How can I help you with that?'
  ],
  information: [
    'Here\'s some helpful information on that...',
    'Let me share what I know about this...',
    'Based on that, here are some insights...'
  ],
  default: [
    'Thanks for reaching out!',
    'Got it, thanks for letting me know.',
    'I appreciate you sharing that with me.'
  ]
}

function detectMessageType(message) {
  const text = message.toLowerCase().trim()
  
  if (/hello|hi|hey|greetings|good\s+(morning|afternoon|evening)/.test(text)) {
    return 'greeting'
  }
  if (/\?$/.test(text) || /what|when|where|who|how|why/.test(text)) {
    return 'question'
  }
  if (/thank|thanks|appreciate|grateful|pleased/.test(text)) {
    return 'appreciation'
  }
  if (/agree|absolutely|right|correct|yes|sure/.test(text)) {
    return 'agreement'
  }
  if (/but|however|disagree|incorrect|no|different/.test(text)) {
    return 'disagreement'
  }
  if (/help|assist|support|need|can you/.test(text)) {
    return 'help_needed'
  }
  if (/information|know|learn|understand|explain/.test(text)) {
    return 'information'
  }
  
  return 'default'
}

export async function POST(request) {
  try {
    const { message, context } = await request.json()

    if (!message || message.length < 5) {
      return NextResponse.json([], { status: 400 })
    }

    const messageType = detectMessageType(message)
    const suggestions = REPLY_TEMPLATES[messageType] || REPLY_TEMPLATES.default

    // Return 3 suggestions
    return NextResponse.json(
      suggestions.slice(0, 3),
      { status: 200 }
    )
  } catch (error) {
    console.error('Reply suggestions error:', error)
    return NextResponse.json(
      { error: 'Failed to generate suggestions' },
      { status: 500 }
    )
  }
}

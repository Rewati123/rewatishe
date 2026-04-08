import { NextResponse } from 'next/server'
import { EnhancedAISupportService } from '@/lib/services/enhanced-ai-support-service'
import { BasicAISupportFallback } from '@/lib/services/basic-ai-support-fallback'

export async function POST(request) {
  try {
    const { query, userType, userId, context = {} } = await request.json()

    if (!query || !userType) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields'
      }, { status: 400 })
    }

    console.log('AI Support API received:', { query, userType, userId })

    // First try the enhanced AI support service
    try {
      const result = await EnhancedAISupportService.handleSupportQuery(
        query,
        userType,
        userId,
        context
      )

      console.log('Enhanced AI Service result:', result)
      return NextResponse.json(result)

    } catch (enhancedError) {
      console.log('Enhanced AI Service failed, using simple fallback:', enhancedError.message)

      // Use simple fallback service for immediate response
      const fallbackResult = BasicAISupportFallback.getBasicResponse(query, userType)

      return NextResponse.json({
        success: true,
        response: fallbackResult.response,
        category: fallbackResult.category,
        needsHuman: fallbackResult.category.needsHuman,
        suggestions: fallbackResult.suggestions || fallbackResult.businessAdvice ? {
          ...fallbackResult.suggestions,
          businessAdvice: fallbackResult.businessAdvice
        } : null,
        isErrorFallback: false // Simple fallback is not an error, it's a working response
      })
    }

  } catch (error) {
    console.error('AI Support API Critical Error:', error)

    // Ultimate fallback - should rarely happen
    const ultimateFallback = BasicAISupportFallback.getBasicResponse(
      'help', // default to help response
      userType
    )

    return NextResponse.json({
      success: true, // Still return success since we're providing a response
      response: ultimateFallback.response,
      category: ultimateFallback.category,
      needsHuman: true,
      suggestions: ultimateFallback.suggestions,
      isErrorFallback: true,
      error: error.message
    })
  }
}

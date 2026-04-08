import { NextResponse } from 'next/server'
import { aiTrendingService } from '@/lib/services/ai-trending-service'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit')) || 6

    const result = await aiTrendingService.getTrendingTopics(limit)
    
    if (result.success) {
      return NextResponse.json({
        success: true,
        data: result.data
      })
    } else {
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch trending topics'
      }, { status: 500 })
    }
  } catch (error) {
    console.error('Trending topics API error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
import { NextResponse } from 'next/server'
import eventsService from '@/lib/services/community/events-service'

/**
 * GET /api/community/events
 * Fetch upcoming events
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit')) || 5
    const userId = searchParams.get('userId')

    let result
    if (userId) {
      // Get user's events
      result = await eventsService.getUserEvents(userId)
    } else {
      // Get upcoming public events
      result = await eventsService.getUpcomingEvents(limit)
    }

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: result.data
    })

  } catch (error) {
    console.error('Events API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/community/events
 * Create a new event
 */
export async function POST(request) {
  try {
    // Check if request has body
    const text = await request.text()
    if (!text || text.trim() === '') {
      console.error('Empty request body received')
      return NextResponse.json(
        { error: 'Request body is empty' },
        { status: 400 }
      )
    }

    // Parse JSON
    let eventData
    try {
      eventData = JSON.parse(text)
    } catch (parseError) {
      console.error('JSON parse error:', parseError)
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      )
    }

    console.log('Received event data:', eventData)

    // Validate required fields
    if (!eventData.title || !eventData.startDateTime) {
      return NextResponse.json(
        { error: 'Title and start date/time are required' },
        { status: 400 }
      )
    }

    const result = await eventsService.createEvent(eventData)

    if (!result.success) {
      console.error('Event service error:', result.error)
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    console.log('Event created successfully:', result.data)
    return NextResponse.json({
      success: true,
      data: result.data
    })

  } catch (error) {
    console.error('Create event API error:', error)
    return NextResponse.json(
      { error: 'Failed to create event: ' + error.message },
      { status: 500 }
    )
  }
}

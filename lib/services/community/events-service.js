import { supabase } from "@/lib/supabase"

export class EventsService {
  /**
   * Create a new event
   * @param {Object} eventData - Event data
   * @returns {Object} Result with created event
   */
  async createEvent(eventData) {
    try {
      // Get current user
      const { data: authData, error: authError } = await supabase.auth.getUser()
      const user = authData?.user
      if (authError || !user) {
        throw new Error('User not authenticated')
      }

      // Validate required fields
      if (!eventData.title) {
        throw new Error('Event title is required')
      }
      if (!eventData.startDateTime) {
        throw new Error('Event start date and time is required')
      }

      // Parse and validate dates
      let startTime, endTime
      try {
        startTime = new Date(eventData.startDateTime).toISOString()
      } catch (error) {
        throw new Error('Invalid start date/time format')
      }

      if (eventData.endDateTime) {
        try {
          endTime = new Date(eventData.endDateTime).toISOString()
        } catch (error) {
          throw new Error('Invalid end date/time format')
        }
      }

      // Prepare event data
      const event = {
        user_id: user.id,
        content: eventData.description || `Join us for this ${eventData.eventFormat || 'event'}`,
        post_type: 'event',
        visibility: eventData.privacy || 'public',
        event_title: eventData.title,
        event_description: eventData.description,
        event_location: eventData.location,
        event_start_time: startTime,
        event_end_time: endTime,
        event_rsvp_enabled: true,
        image_urls: eventData.coverImage ? [eventData.coverImage] : [],
        tags: eventData.tags || [],
        metadata: {
          eventType: eventData.eventType,
          eventFormat: eventData.eventFormat,
          timezone: eventData.timezone,
          maxAttendees: eventData.maxAttendees,
          allowGuests: eventData.allowGuests
        },
        created_at: new Date().toISOString(),
        published_at: new Date().toISOString()
      }

      console.log('Creating event with data:', event)

      // Insert event as a post
      const { data, error } = await supabase
        .from('posts')
        .insert(event)
        .select(`
          *,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url,
            headline
          )
        `)
        .single()

      if (error) {
        console.error('Create event error:', error)
        throw new Error(`Failed to create event: ${error.message}`)
      }

      return {
        success: true,
        data: data,
        error: null
      }
    } catch (error) {
      console.error('EventsService.createEvent error:', error)
      return {
        success: false,
        data: null,
        error: error.message
      }
    }
  }

  /**
   * Get upcoming events
   * @param {number} limit - Number of events to fetch
   * @returns {Object} Result with events array
   */
  async getUpcomingEvents(limit = 5) {
    try {
      const now = new Date().toISOString()

      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url,
            headline
          )
        `)
        .eq('post_type', 'event')
        .eq('visibility', 'public')
        .gte('event_start_time', now)
        .order('event_start_time', { ascending: true })
        .limit(limit)

      if (error) {
        console.error('Get upcoming events error:', error)
        throw new Error(`Failed to fetch events: ${error.message}`)
      }

      // Transform events for sidebar display
      const events = (data || []).map(event => ({
        id: event.id,
        title: event.event_title || event.content?.substring(0, 50) + '...',
        description: event.event_description || event.content,
        date: this.formatEventDate(event.event_start_time),
        time: this.formatEventTime(event.event_start_time),
        location: event.event_location || 'Online',
        type: event.event_location ? 'In-person' : 'Virtual',
        attendees: Math.floor(Math.random() * 500) + 10, // Mock attendee count for now
        coverImage: event.image_urls?.[0],
        organizer: event.profiles,
        startTime: event.event_start_time,
        endTime: event.event_end_time
      }))

      return {
        success: true,
        data: events,
        error: null
      }
    } catch (error) {
      console.error('EventsService.getUpcomingEvents error:', error)
      return {
        success: false,
        data: [],
        error: error.message
      }
    }
  }

  /**
   * Get user's created events
   * @param {string} userId - User ID
   * @returns {Object} Result with user events
   */
  async getUserEvents(userId) {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (
            id,
            full_name,
            username,
            avatar_url,
            headline
          )
        `)
        .eq('post_type', 'event')
        .eq('user_id', userId)
        .order('event_start_time', { ascending: true })

      if (error) {
        console.error('Get user events error:', error)
        throw new Error(`Failed to fetch user events: ${error.message}`)
      }

      return {
        success: true,
        data: data || [],
        error: null
      }
    } catch (error) {
      console.error('EventsService.getUserEvents error:', error)
      return {
        success: false,
        data: [],
        error: error.message
      }
    }
  }

  /**
   * Format event date for display
   * @param {string} dateTime - ISO date string
   * @returns {string} Formatted date
   */
  formatEventDate(dateTime) {
    if (!dateTime) return ''
    
    const date = new Date(dateTime)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow'
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      })
    }
  }

  /**
   * Format event time for display
   * @param {string} dateTime - ISO date string
   * @returns {string} Formatted time
   */
  formatEventTime(dateTime) {
    if (!dateTime) return ''
    
    const date = new Date(dateTime)
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    })
  }
}

// Export singleton instance
export const eventsService = new EventsService()
export default eventsService

"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { 
  Calendar, 
  MapPin, 
  Users, 
  Search, 
  Filter,
  ChevronLeft,
  Clock,
  Globe,
  VideoIcon
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useRouter } from "next/navigation"
import useAuthStore from "@/stores/authStore"
import EventTriggerButton from "@/components/Community/events/EventTriggerButton"

export default function CommunityEventsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filter, setFilter] = useState("all") // all, upcoming, past, my-events

  // Fetch events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/community/events?limit=20')
        const result = await response.json()
        
        if (result.success) {
          setEvents(result.data)
        }
      } catch (error) {
        console.error('Error fetching events:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()

    // Listen for new events
    const handleEventCreated = () => {
      fetchEvents()
    }

    window.addEventListener('event-created', handleEventCreated)
    
    return () => {
      window.removeEventListener('event-created', handleEventCreated)
    }
  }, [])

  // Filter events based on search and filter type
  const filteredEvents = events.filter(event => {
    if (searchQuery && !event.title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false
    }

    const now = new Date()
    const eventDate = new Date(event.startTime)

    switch (filter) {
      case "upcoming":
        return eventDate >= now
      case "past":
        return eventDate < now
      case "my-events":
        return event.organizer?.id === user?.id
      default:
        return true
    }
  })

  const handleEventCreated = (newEvent) => {
    setEvents(prev => [newEvent, ...prev])
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.back()}
                className="p-2"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Events</h1>
                <p className="text-sm text-gray-600">
                  Discover and join community events
                </p>
              </div>
            </div>
            
            <EventTriggerButton onEventCreated={handleEventCreated} />
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search events..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex gap-2">
              {["all", "upcoming", "past", "my-events"].map((filterType) => (
                <Button
                  key={filterType}
                  variant={filter === filterType ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter(filterType)}
                  className="capitalize"
                >
                  {filterType.replace("-", " ")}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {filteredEvents.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Calendar className="w-16 h-16 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? "No events found" : "No events yet"}
              </h3>
              <p className="text-gray-600 mb-6">
                {searchQuery 
                  ? "Try adjusting your search or filters"
                  : "Be the first to create an event for the community!"
                }
              </p>
              {!searchQuery && (
                <EventTriggerButton onEventCreated={handleEventCreated} />
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredEvents.map((event) => (
              <Card key={event.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Event Image */}
                    {event.coverImage && (
                      <div className="sm:w-48 h-32 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                        <img
                          src={event.coverImage}
                          alt={event.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    
                    {/* Event Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900 line-clamp-2">
                            {event.title}
                          </h3>
                          <p className="text-gray-600 mt-1 line-clamp-2">
                            {event.description}
                          </p>
                        </div>
                        <Badge 
                          variant={event.type === 'Virtual' ? 'secondary' : 'outline'}
                          className="ml-2 flex-shrink-0"
                        >
                          {event.type === 'Virtual' ? (
                            <VideoIcon className="w-3 h-3 mr-1" />
                          ) : (
                            <MapPin className="w-3 h-3 mr-1" />
                          )}
                          {event.type}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          <span>{event.date}</span>
                        </div>
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          <span>{event.time}</span>
                        </div>
                        {event.location && (
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-1" />
                            <span className="truncate">{event.location}</span>
                          </div>
                        )}
                        <div className="flex items-center">
                          <Users className="w-4 h-4 mr-1" />
                          <span>{event.attendees} attending</span>
                        </div>
                      </div>

                      {/* Organizer */}
                      {event.organizer && (
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Avatar className="w-6 h-6">
                              <AvatarImage src={event.organizer.avatar_url} />
                              <AvatarFallback className="text-xs">
                                {event.organizer.full_name?.[0] || 'U'}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-gray-600">
                              Organized by {event.organizer.full_name}
                            </span>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              View Details
                            </Button>
                            <Button size="sm">
                              RSVP
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

"use client"

import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

/**
 * Event Creator Component
 * Handles event creation with date, time, location, and description
 */
export default function EventCreator({ eventDetails, onEventDetailsChange }) {
  // Handle event detail change
  const handleEventChange = (field, value) => {
    onEventDetailsChange({
      ...eventDetails,
      [field]: value,
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
        </svg>
        <h3 className="font-semibold text-gray-900">Create an event</h3>
      </div>

      <div className="space-y-4">
        {/* Event Title */}
        <div>
          <label htmlFor="event-title" className="block text-sm font-medium text-gray-700 mb-1">
            Event Title *
          </label>
          <Input
            id="event-title"
            value={eventDetails.title}
            onChange={(e) => handleEventChange("title", e.target.value)}
            placeholder="Enter event title"
            className="focus:ring-pink-500 focus:border-pink-500"
            maxLength={100}
          />
        </div>

        {/* Date and Time */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="event-date" className="block text-sm font-medium text-gray-700 mb-1">
              Date *
            </label>
            <Input
              id="event-date"
              type="date"
              value={eventDetails.date}
              onChange={(e) => handleEventChange("date", e.target.value)}
              className="focus:ring-pink-500 focus:border-pink-500"
            />
          </div>
          <div>
            <label htmlFor="event-time" className="block text-sm font-medium text-gray-700 mb-1">
              Time *
            </label>
            <Input
              id="event-time"
              type="time"
              value={eventDetails.time}
              onChange={(e) => handleEventChange("time", e.target.value)}
              className="focus:ring-pink-500 focus:border-pink-500"
            />
          </div>
        </div>

        {/* Location */}
        <div>
          <label htmlFor="event-location" className="block text-sm font-medium text-gray-700 mb-1">
            Location
          </label>
          <Input
            id="event-location"
            value={eventDetails.location}
            onChange={(e) => handleEventChange("location", e.target.value)}
            placeholder="Enter event location"
            className="focus:ring-pink-500 focus:border-pink-500"
            maxLength={200}
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="event-description" className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <Textarea
            id="event-description"
            value={eventDetails.description}
            onChange={(e) => handleEventChange("description", e.target.value)}
            placeholder="Describe your event"
            className="min-h-[100px] focus:ring-pink-500 focus:border-pink-500"
            maxLength={500}
          />
        </div>
      </div>

      {/* Event Preview */}
      {eventDetails.title && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-3">Event Preview</h4>
          <div className="space-y-2">
            <h5 className="font-semibold text-lg text-gray-900">{eventDetails.title}</h5>
            {(eventDetails.date || eventDetails.time) && (
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z" />
                  <path d="M12.5 7H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
                </svg>
                <span>
                  {eventDetails.date && new Date(eventDetails.date).toLocaleDateString()}
                  {eventDetails.date && eventDetails.time && " at "}
                  {eventDetails.time}
                </span>
              </div>
            )}
            {eventDetails.location && (
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                <span>{eventDetails.location}</span>
              </div>
            )}
            {eventDetails.description && <p className="text-sm text-gray-700 mt-2">{eventDetails.description}</p>}
          </div>
        </div>
      )}
    </div>
  )
}

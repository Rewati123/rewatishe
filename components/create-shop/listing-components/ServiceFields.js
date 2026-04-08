'use client'

import React from 'react'
import OAuthConnectionComponent from '@/components/oauth/OAuthConnectionComponent.js'

/**
 * ServiceFields Component
 * Fields specific to service listings
 */
const ServiceFields = ({
  formData,
  onFieldChange,
  onFieldsChange,
  validationErrors = {},
  isDisabled = false
}) => {

  const handleChange = (field, value) => {
    onFieldChange(field, value)
  }

  const durationOptions = [
    { value: 15, label: '15 minutes' },
    { value: 30, label: '30 minutes' },
    { value: 45, label: '45 minutes' },
    { value: 60, label: '1 hour' },
    { value: 90, label: '1.5 hours' },
    { value: 120, label: '2 hours' },
    { value: 180, label: '3 hours' },
    { value: 240, label: '4 hours' },
    { value: 480, label: '8 hours (full day)' }
  ]

  return (
    <div className="space-y-6">      {/* Service Type */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center">
          <input
            type="radio"
            id="online_service"
            name="service_delivery"
            checked={formData.is_online === true}
            onChange={() => handleChange('is_online', true)}
            disabled={isDisabled}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 disabled:cursor-not-allowed"
          />
          <label htmlFor="online_service" className="ml-2 text-sm text-gray-700">
            Online Service
          </label>
        </div>
        <div className="flex items-center">
          <input
            type="radio"
            id="in_person_service"
            name="service_delivery"
            checked={formData.is_online === false}
            onChange={() => handleChange('is_online', false)}
            disabled={isDisabled}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 disabled:cursor-not-allowed"
          />
          <label htmlFor="in_person_service" className="ml-2 text-sm text-gray-700">
            Home Service
          </label>
        </div>
      </div>

      {/* OAuth Configuration for Online Services */}
      {formData.is_online === true && (
        <div className="border border-blue-200 rounded-lg p-4 bg-blue-50">
          <h3 className="text-lg font-medium text-blue-900 mb-3">
            Online Service Configuration
          </h3>
          <p className="text-sm text-blue-700 mb-4">
            To provide online services, you need to connect your meeting platform account (Zoom or Google Meet) 
            to automatically create meetings for your customers.
          </p>
          <OAuthConnectionComponent />
        </div>
      )}

      {/* Booking Duration */}
      <div>
        <label htmlFor="booking_duration_minutes" className="block text-sm font-medium text-gray-700 mb-2">
          Service Duration *
        </label>
        <select
          id="booking_duration_minutes"
          value={formData.booking_duration_minutes || 60}
          onChange={(e) => handleChange('booking_duration_minutes', parseInt(e.target.value))}
          disabled={isDisabled}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.booking_duration_minutes ? 'border-red-300 bg-red-50' : 'border-gray-300'
          }`}
        >
          {durationOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {validationErrors.booking_duration_minutes && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.booking_duration_minutes}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          How long does this service typically take?
        </p>      </div>

      {/* Maximum Attendees */}
      <div>
        <label htmlFor="max_attendees" className="block text-sm font-medium text-gray-700 mb-2">
          Maximum Attendees
        </label>
        <input
          type="number"
          id="max_attendees"
          value={formData.max_attendees || 1}
          onChange={(e) => handleChange('max_attendees', parseInt(e.target.value) || 1)}
          placeholder="Enter maximum number of attendees"
          disabled={isDisabled}
          min="1"
          max="100"
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.max_attendees ? 'border-red-300 bg-red-50' : 'border-gray-300'
          }`}
        />
        {validationErrors.max_attendees && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.max_attendees}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          How many people can participate in one session?
        </p>
      </div>

      {/* Requires Approval */}
      <div className="flex items-center">
        <input
          type="checkbox"
          id="requires_approval"
          checked={formData.requires_approval || false}
          onChange={(e) => handleChange('requires_approval', e.target.checked)}
          disabled={isDisabled}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
        />
        <label htmlFor="requires_approval" className="ml-2 block text-sm text-gray-700">
          Require approval before booking
        </label>
      </div>
      <p className="text-sm text-gray-500">
        Enable this if you want to review and approve booking requests before they're confirmed
      </p>

      {/* Service Preparation */}
      <div>
        <label htmlFor="preparation_notes" className="block text-sm font-medium text-gray-700 mb-2">
          Preparation Notes
        </label>
        <textarea
          id="preparation_notes"
          rows={3}
          value={formData.listing_metadata?.preparation_notes || ''}
          onChange={(e) => handleChange('listing_metadata', {
            ...formData.listing_metadata,
            preparation_notes: e.target.value
          })}
          placeholder="What should customers prepare or bring for this service?"
          disabled={isDisabled}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none"
        />
        <p className="mt-1 text-sm text-gray-500">
          Instructions for customers on how to prepare for the service
        </p>
      </div>

      {/* Service Deliverables */}
      <div>
        <label htmlFor="deliverables" className="block text-sm font-medium text-gray-700 mb-2">
          What's Included
        </label>
        <textarea
          id="deliverables"
          rows={3}
          value={formData.listing_metadata?.deliverables || ''}
          onChange={(e) => handleChange('listing_metadata', {
            ...formData.listing_metadata,
            deliverables: e.target.value
          })}
          placeholder="What will customers receive from this service?"
          disabled={isDisabled}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none"
        />
        <p className="mt-1 text-sm text-gray-500">
          Describe what customers will get from this service
        </p>
      </div>

      {/* Cancellation Policy */}
      <div>
        <label htmlFor="cancellation_policy" className="block text-sm font-medium text-gray-700 mb-2">
          Cancellation Policy
        </label>
        <select
          id="cancellation_policy"
          value={formData.listing_metadata?.cancellation_policy || 'flexible'}
          onChange={(e) => handleChange('listing_metadata', {
            ...formData.listing_metadata,
            cancellation_policy: e.target.value
          })}
          disabled={isDisabled}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
        >
          <option value="flexible">Flexible - Free cancellation up to 24 hours</option>
          <option value="moderate">Moderate - Free cancellation up to 48 hours</option>
          <option value="strict">Strict - Free cancellation up to 1 week</option>
          <option value="no_refund">No Refund - No cancellation allowed</option>
        </select>
        <p className="mt-1 text-sm text-gray-500">
          When can customers cancel their booking for a refund?
        </p>
      </div>
    </div>
  )
}

export default ServiceFields

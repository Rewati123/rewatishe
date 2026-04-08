'use client'

import React from 'react'

/**
 * DigitalProductFields Component
 * Fields specific to digital product listings
 */
const DigitalProductFields = ({
  formData,
  onFieldChange,
  onFieldsChange,
  validationErrors = {},
  isDisabled = false
}) => {

  const handleChange = (field, value) => {
    onFieldChange(field, value)
  }

  const fileTypeOptions = [
    { value: 'pdf', label: 'PDF Document' },
    { value: 'image', label: 'Image File' },
    { value: 'video', label: 'Video File' },
    { value: 'audio', label: 'Audio File' },
    { value: 'software', label: 'Software/App' },
    { value: 'ebook', label: 'E-book' },
    { value: 'course', label: 'Online Course' },
    { value: 'template', label: 'Template/Design' },
    { value: 'other', label: 'Other' }
  ]

  return (
    <div className="space-y-6">
      {/* Digital File Type */}
      <div>
        <label htmlFor="digital_file_type" className="block text-sm font-medium text-gray-700 mb-2">
          File Type *
        </label>
        <select
          id="digital_file_type"
          value={formData.digital_file_type || ''}
          onChange={(e) => handleChange('digital_file_type', e.target.value)}
          disabled={isDisabled}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.digital_file_type ? 'border-red-300 bg-red-50' : 'border-gray-300'
          }`}
        >
          <option value="">Select file type</option>
          {fileTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {validationErrors.digital_file_type && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.digital_file_type}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          What type of digital product are you selling?
        </p>
      </div>

      {/* Digital File URL */}
      <div>
        <label htmlFor="digital_file_url" className="block text-sm font-medium text-gray-700 mb-2">
          Download URL *
        </label>
        <input
          type="url"
          id="digital_file_url"
          value={formData.digital_file_url || ''}
          onChange={(e) => handleChange('digital_file_url', e.target.value)}
          placeholder="https://example.com/secure-download-link"
          disabled={isDisabled}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.digital_file_url ? 'border-red-300 bg-red-50' : 'border-gray-300'
          }`}
        />
        {validationErrors.digital_file_url && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.digital_file_url}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Secure URL where customers can download the file after purchase
        </p>
      </div>

      {/* File Size */}
      <div>
        <label htmlFor="digital_file_size" className="block text-sm font-medium text-gray-700 mb-2">
          File Size (MB)
        </label>
        <input
          type="number"
          id="digital_file_size"
          value={formData.digital_file_size || ''}
          onChange={(e) => handleChange('digital_file_size', parseFloat(e.target.value) || null)}
          placeholder="Enter file size in megabytes"
          disabled={isDisabled}
          min="0"
          step="0.1"
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.digital_file_size ? 'border-red-300 bg-red-50' : 'border-gray-300'
          }`}
        />
        {validationErrors.digital_file_size && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.digital_file_size}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Approximate file size to set customer expectations
        </p>
      </div>

      {/* Download Limit */}
      <div>
        <label htmlFor="download_limit" className="block text-sm font-medium text-gray-700 mb-2">
          Download Limit
        </label>
        <input
          type="number"
          id="download_limit"
          value={formData.download_limit || ''}
          onChange={(e) => handleChange('download_limit', parseInt(e.target.value) || null)}
          placeholder="Enter maximum download attempts (leave empty for unlimited)"
          disabled={isDisabled}
          min="1"
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.download_limit ? 'border-red-300 bg-red-50' : 'border-gray-300'
          }`}
        />
        {validationErrors.download_limit && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.download_limit}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Maximum number of times a customer can download the file (optional)
        </p>
      </div>

      {/* Digital Product Features */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="text-sm font-medium text-gray-700 mb-3">Digital Product Features</h3>
        <div className="space-y-3">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="instant_download"
              checked={formData.listing_metadata?.instant_download !== false}
              onChange={(e) => handleChange('listing_metadata', {
                ...formData.listing_metadata,
                instant_download: e.target.checked
              })}
              disabled={isDisabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label htmlFor="instant_download" className="ml-2 text-sm text-gray-700">
              Instant download after purchase
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="drm_protected"
              checked={formData.listing_metadata?.drm_protected || false}
              onChange={(e) => handleChange('listing_metadata', {
                ...formData.listing_metadata,
                drm_protected: e.target.checked
              })}
              disabled={isDisabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label htmlFor="drm_protected" className="ml-2 text-sm text-gray-700">
              DRM protected content
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="includes_source"
              checked={formData.listing_metadata?.includes_source || false}
              onChange={(e) => handleChange('listing_metadata', {
                ...formData.listing_metadata,
                includes_source: e.target.checked
              })}
              disabled={isDisabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label htmlFor="includes_source" className="ml-2 text-sm text-gray-700">
              Includes source files
            </label>
          </div>
        </div>
      </div>

      {/* License Information */}
      <div>
        <label htmlFor="license_info" className="block text-sm font-medium text-gray-700 mb-2">
          License Information
        </label>
        <textarea
          id="license_info"
          rows={3}
          value={formData.listing_metadata?.license_info || ''}
          onChange={(e) => handleChange('listing_metadata', {
            ...formData.listing_metadata,
            license_info: e.target.value
          })}
          placeholder="Describe usage rights and restrictions..."
          disabled={isDisabled}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none"
        />
        <p className="mt-1 text-sm text-gray-500">
          Explain how customers can use this digital product
        </p>
      </div>
    </div>
  )
}

export default DigitalProductFields

'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useListingsStore } from '@/stores/listingsStore'
import { 
  LISTING_TYPES, 
  LISTING_TYPE_OPTIONS, 
  getDefaultListingFormData,
  validateListingFormStep,
  prepareListingDataForSubmission
} from '@/lib/utils/listing-utils'

// Import listing component modules
import BasicListingInfo from './listing-components/BasicListingInfo'
import PhysicalProductFields from './listing-components/PhysicalProductFields'
import DigitalProductFields from './listing-components/DigitalProductFields'
import ServiceFields from './listing-components/ServiceFields'
import PricingAndInventory from './listing-components/PricingAndInventory'
import ListingImages from './listing-components/ListingImages'
import SEOMetadata from './listing-components/SEOMetadata'

/**
 * FirstListingStep Component
 * Main form component for creating marketplace listings with dynamic field rendering
 */
const FirstListingStep = ({ 
  onNext, 
  onCancel, 
  initialData = null,
  shopId 
}) => {
  // Store access
  const { createListing, isLoading, error } = useListingsStore()

  // Form state
  const [formData, setFormData] = useState(() => 
    initialData || getDefaultListingFormData(LISTING_TYPES.PHYSICAL)
  )
  const [validationErrors, setValidationErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState('basic')

  // Memoized validation
  const validation = useMemo(() => 
    validateListingFormStep(formData), 
    [formData]
  )

  // Update validation errors when form data changes
  useEffect(() => {
    setValidationErrors(validation.errors || {})
  }, [validation])

  // Handle listing type change
  const handleListingTypeChange = useCallback((newType) => {
    if (newType !== formData.listing_type) {
      const defaultData = getDefaultListingFormData(newType)
      setFormData(prev => ({
        ...defaultData,
        // Preserve basic fields that were already filled
        title: prev.title,
        description: prev.description,
        price: prev.price,
        business_id: prev.business_id || shopId
      }))
    }
  }, [formData.listing_type, shopId])

  // Handle field updates from child components
  const handleFieldChange = useCallback((field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }, [])

  // Handle multiple field updates at once
  const handleFieldsChange = useCallback((updates) => {
    setFormData(prev => ({
      ...prev,
      ...updates
    }))
  }, [])

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validation.isValid) {
      console.warn('Form validation failed:', validation.errors)
      return
    }

    if (!shopId) {
      setValidationErrors({ business_id: 'Business ID is required' })
      return
    }

    setIsSubmitting(true)

    try {
      // Prepare data for submission
      const submissionData = prepareListingDataForSubmission({
        ...formData,
        business_id: shopId
      })

      console.log('Submitting listing data:', submissionData)

      // Create listing via store
      const result = await createListing(submissionData)

      if (result.success) {
        console.log('Listing created successfully:', result.listing)
        
        // Call onNext with the created listing
        if (onNext) {
          onNext(result.listing)
        }
      } else {
        console.error('Failed to create listing:', result.error)
        setValidationErrors({ 
          submit: result.error || 'Failed to create listing' 
        })
      }
    } catch (error) {
      console.error('Error submitting listing:', error)
      setValidationErrors({ 
        submit: 'An unexpected error occurred. Please try again.' 
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Save as draft handler
  const handleSaveDraft = async () => {
    setIsSubmitting(true)

    try {
      const draftData = prepareListingDataForSubmission({
        ...formData,
        business_id: shopId,
        listing_status: 'draft'
      })

      const result = await createListing(draftData)

      if (result.success) {
        console.log('Draft saved successfully:', result.listing)
        // Optionally show success message or navigate
      } else {
        setValidationErrors({ 
          draft: result.error || 'Failed to save draft' 
        })
      }
    } catch (error) {
      console.error('Error saving draft:', error)
      setValidationErrors({ 
        draft: 'Failed to save draft. Please try again.' 
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Render type-specific fields
  const renderTypeSpecificFields = () => {
    const commonProps = {
      formData,
      onFieldChange: handleFieldChange,
      onFieldsChange: handleFieldsChange,
      validationErrors,
      isDisabled: isSubmitting
    }

    switch (formData.listing_type) {
      case LISTING_TYPES.PHYSICAL:
        return <PhysicalProductFields {...commonProps} />
      
      case LISTING_TYPES.DIGITAL:
        return <DigitalProductFields {...commonProps} />
      
      case LISTING_TYPES.SERVICE:
        return <ServiceFields {...commonProps} />
      
      default:
        return null
    }
  }

  // Tab configuration
  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: '📝' },
    { id: 'type-specific', label: 'Details', icon: getListingTypeIcon(formData.listing_type) },
    { id: 'pricing', label: 'Pricing', icon: '💰' },
    { id: 'images', label: 'Images', icon: '🖼️' },
    { id: 'seo', label: 'SEO', icon: '🔍' }
  ]

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Create New Listing
        </h2>
        <p className="text-gray-600">
          Add your product or service to the marketplace
        </p>
      </div>

      {/* Error Display */}
      {(error || validationErrors.submit || validationErrors.draft) && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="text-red-800">
            {error || validationErrors.submit || validationErrors.draft}
          </div>
        </div>
      )}

      {/* Listing Type Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-3">
          What type of listing is this?
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {LISTING_TYPE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleListingTypeChange(option.value)}
              className={`p-4 border-2 rounded-lg text-left transition-all duration-200 ${
                formData.listing_type === option.value
                  ? 'border-blue-500 bg-blue-50 text-blue-900'
                  : 'border-gray-200 hover:border-gray-300 text-gray-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className="text-2xl">{option.icon}</span>
                <div>
                  <div className="font-medium">{option.label}</div>
                  <div className="text-sm text-gray-500">{option.description}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Form Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition-colors duration-200 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information Tab */}
        {activeTab === 'basic' && (
          <BasicListingInfo
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldsChange={handleFieldsChange}
            validationErrors={validationErrors}
            isDisabled={isSubmitting}
          />
        )}

        {/* Type-Specific Fields Tab */}
        {activeTab === 'type-specific' && renderTypeSpecificFields()}        {/* Pricing and Inventory Tab */}
        {activeTab === 'pricing' && (
          <PricingAndInventory
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldsChange={handleFieldsChange}
            validationErrors={validationErrors}
            isDisabled={isSubmitting}
            shopData={null}
          />
        )}

        {/* Images Tab */}
        {activeTab === 'images' && (
          <ListingImages
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldsChange={handleFieldsChange}
            validationErrors={validationErrors}
            isDisabled={isSubmitting}
          />
        )}

        {/* SEO Tab */}
        {activeTab === 'seo' && (
          <SEOMetadata
            formData={formData}
            onFieldChange={handleFieldChange}
            onFieldsChange={handleFieldsChange}
            validationErrors={validationErrors}
            isDisabled={isSubmitting}
          />
        )}

        {/* Form Actions */}
        <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
          <div className="flex-1 flex gap-4">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isSubmitting ? 'Saving...' : 'Save as Draft'}
            </button>

            <button
              type="submit"
              disabled={!validation.isValid || isSubmitting}
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isSubmitting ? 'Creating...' : 'Create Listing'}
            </button>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-6 py-3 text-gray-600 hover:text-gray-800 disabled:opacity-50 transition-colors duration-200"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Form Validation Summary */}
      {!validation.isValid && Object.keys(validation.errors).length > 0 && (
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h4 className="text-sm font-medium text-yellow-800 mb-2">
            Please fix the following issues:
          </h4>
          <ul className="text-sm text-yellow-700 space-y-1">
            {Object.entries(validation.errors).map(([field, error]) => (
              <li key={field}>• {error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// Helper function to get icon for listing type
function getListingTypeIcon(listingType) {
  const icons = {
    [LISTING_TYPES.PHYSICAL]: '📦',
    [LISTING_TYPES.DIGITAL]: '💾',
    [LISTING_TYPES.SERVICE]: '⚡'
  }
  return icons[listingType] || '📝'
}

export default FirstListingStep

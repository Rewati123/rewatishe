"use client"

/**
 * Create Shop Form Component
 * Form for creating a new shop using shop service and store
 */

import { useState, useEffect } from 'react'
import { Store, Loader2, Save, X } from 'lucide-react'
import useShopStore from '@/stores/shopStore'
import { COMMON_SHOP_CATEGORIES, SUPPORTED_CURRENCIES } from '@/lib/utils/shop-utils'
import EmailInput from '@/components/ui/email-input'
import PhoneNumberInput from "@/components/ui/PhoneNumberInput"

export default function CreateShopForm({ isOpen, onClose, onSuccess }) {
  const {
    shopFormData,
    setShopFormData,
    validation,
    isCreatingShop,
    error,
    createShop,
    validateShopForm,
    resetShopFormData,
    clearError,
    updateShopCategories
  } = useShopStore()

  const [selectedCategories, setSelectedCategories] = useState([])

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      resetShopFormData()
      clearError()
      setSelectedCategories([])
    }
  }, [isOpen, resetShopFormData, clearError])

  // Update form data when input changes
  const handleInputChange = (field, value) => {
    setShopFormData({ [field]: value })
    clearError()
  }

  // Handle category selection
  const handleCategoryToggle = (category) => {
    const newCategories = selectedCategories.includes(category)
      ? selectedCategories.filter(cat => cat !== category)
      : [...selectedCategories, category]
    
    setSelectedCategories(newCategories)
    updateShopCategories(newCategories)
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate form
    const isValid = validateShopForm()
    if (!isValid) {
      return
    }

    // Create shop
    const result = await createShop()
    
    if (result.success) {
      console.log('🎉 Shop created successfully!')
      onSuccess?.(result.shop)
      onClose()
    }
  }

  // Handle modal close
  const handleClose = () => {
    if (!isCreatingShop) {
      resetShopFormData()
      clearError()
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <Store className="w-6 h-6 text-pink-600" />
            <h2 className="text-xl font-semibold text-gray-900">Create Your Shop</h2>
          </div>
          <button
            onClick={handleClose}
            disabled={isCreatingShop}
            className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          {/* Shop Name - Required */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shop Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={shopFormData.shop_name}
              onChange={(e) => handleInputChange('shop_name', e.target.value)}
              placeholder="Enter your shop name"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 ${
                validation.errors.shop_name ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isCreatingShop}
              required
            />
            {validation.errors.shop_name && (
              <p className="mt-1 text-sm text-red-600">{validation.errors.shop_name}</p>
            )}
          </div>

          {/* Shop Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shop Description
            </label>
            <textarea
              value={shopFormData.shop_description}
              onChange={(e) => handleInputChange('shop_description', e.target.value)}
              placeholder="Describe your shop and what you sell"
              rows={3}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 ${
                validation.errors.shop_description ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isCreatingShop}
            />
            {validation.errors.shop_description && (
              <p className="mt-1 text-sm text-red-600">{validation.errors.shop_description}</p>
            )}
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Shop Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Shop Email
              </label>
              <EmailInput
                value={shopFormData.shop_email}
                onChange={(value) => handleInputChange('shop_email', value)}
                placeholder="shop@example.com"
                error={validation.errors.shop_email}
                disabled={isCreatingShop}
                className="py-2"
              />
            </div>

            {/* Shop Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Shop Phone
              </label>
              <PhoneNumberInput
                value={shopFormData.shop_phone_number}
                onChange={(val) => handleInputChange('shop_phone_number', val)}
                placeholder="+1 555 123 4567"
                defaultCountry="us"
                disabled={isCreatingShop}
                error={validation.errors.shop_phone_number}
              />
              {validation.errors.shop_phone_number && (
                <p className="mt-1 text-sm text-red-600">{validation.errors.shop_phone_number}</p>
              )}
            </div>
          </div>

          {/* Website URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Website URL
            </label>
            <input
              type="url"
              value={shopFormData.website_url}
              onChange={(e) => handleInputChange('website_url', e.target.value)}
              placeholder="https://your-website.com"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 ${
                validation.errors.website_url ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isCreatingShop}
            />
            {validation.errors.website_url && (
              <p className="mt-1 text-sm text-red-600">{validation.errors.website_url}</p>
            )}
          </div>

          {/* Currency */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Currency
            </label>
            <select
              value={shopFormData.shop_currency}
              onChange={(e) => handleInputChange('shop_currency', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 ${
                validation.errors.shop_currency ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isCreatingShop}
            >
              {SUPPORTED_CURRENCIES.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.symbol} {currency.name} ({currency.code})
                </option>
              ))}
            </select>
            {validation.errors.shop_currency && (
              <p className="mt-1 text-sm text-red-600">{validation.errors.shop_currency}</p>
            )}
          </div>

          {/* Shop Categories */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shop Categories
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto border rounded-lg p-3">
              {COMMON_SHOP_CATEGORIES.map((category) => (
                <label key={category} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(category)}
                    onChange={() => handleCategoryToggle(category)}
                    disabled={isCreatingShop}
                    className="rounded border-gray-300 text-pink-600 focus:ring-pink-500"
                  />
                  <span className="text-sm text-gray-700">{category}</span>
                </label>
              ))}
            </div>
            {validation.errors.shop_categories && (
              <p className="mt-1 text-sm text-red-600">{validation.errors.shop_categories}</p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              type="button"
              onClick={handleClose}
              disabled={isCreatingShop}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreatingShop || !validation.isValid}
              className="px-6 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 disabled:opacity-50 flex items-center space-x-2"
            >
              {isCreatingShop ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Create Shop</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

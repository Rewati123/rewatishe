/**
 * Shop Categories Step Component
 * Step 2 of the Create Shop wizard
 */

import { COMMON_SHOP_CATEGORIES } from '@/lib/utils/shop-utils'

export default function ShopTypeStep({ formData, updateFormData }) {
  const toggleCategory = (category) => {
    updateFormData('shop_categories', 
      formData.shop_categories.includes(category)
        ? formData.shop_categories.filter(c => c !== category)
        : [...formData.shop_categories, category]
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Shop Categories</h2>
        <p className="text-gray-600">Help customers understand what you offer by selecting relevant categories</p>
      </div>      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-4">
            Select Categories * (Choose all that apply to your shop)
          </label>          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {COMMON_SHOP_CATEGORIES.map(category => (
              <label key={category} className="flex items-center space-x-3 cursor-pointer p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={formData.shop_categories.includes(category)}
                  onChange={() => toggleCategory(category)}
                  className="text-pink-600 focus:ring-pink-600 rounded"
                />
                <span className="text-sm text-gray-700 flex-1">{category}</span>
              </label>
            ))}
          </div>
          {formData.shop_categories.length > 0 && (
            <p className="text-xs text-gray-500 mt-3">
              Selected: {formData.shop_categories.length} {formData.shop_categories.length === 1 ? 'category' : 'categories'}
            </p>
          )}
          {formData.shop_categories.length === 0 && (
            <p className="text-xs text-red-500 mt-3">
              Please select at least one category for your shop.
            </p>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-700">
                <strong>Tip:</strong> Selecting accurate categories helps customers find your shop more easily and improves your visibility in search results.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

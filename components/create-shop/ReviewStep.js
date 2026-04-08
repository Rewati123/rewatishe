/**
 * Review Step Component
 * Step 5 of the Create Shop wizard
 */

import { SUPPORTED_CURRENCIES } from '@/lib/utils/shop-utils'

export default function ReviewStep({ shopFormData, isConfirmed, setIsConfirmed }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Review Your Information</h2>
        <p className="text-gray-600">Please review all information before creating your shop</p>
      </div>

      <div className="bg-gray-50 rounded-lg p-6 space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Basic Information</h3>
          <div className="space-y-2">            <div className="flex justify-between">
              <span className="text-gray-600">Shop Name:</span>
              <span className="font-medium text-gray-900">{shopFormData.shop_name}</span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-gray-600">Description:</span>
              <span className="font-medium text-gray-900 max-w-md text-right">
                {shopFormData.shop_description}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Currency:</span>
              <span className="font-medium text-gray-900">
                {SUPPORTED_CURRENCIES.find(c => c.code === shopFormData.shop_currency)?.name} 
                ({SUPPORTED_CURRENCIES.find(c => c.code === shopFormData.shop_currency)?.symbol})
              </span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Shop Categories</h3>
          <div className="space-y-2">            <div className="flex justify-between items-start">
              <span className="text-gray-600">Categories:</span>
              <span className="font-medium text-gray-900 max-w-md text-right">
                {shopFormData.shop_categories.join(', ')}
              </span>
            </div>
          </div>
        </div>        {(shopFormData.shop_email || shopFormData.shop_phone_number) && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Contact Information</h3>
            <div className="space-y-2">
              {shopFormData.shop_email && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Email:</span>
                  <span className="font-medium text-gray-900">{shopFormData.shop_email}</span>
                </div>
              )}
              {shopFormData.shop_phone_number && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Phone:</span>
                  <span className="font-medium text-gray-900">{shopFormData.shop_phone_number}</span>
                </div>
              )}
            </div>
          </div>
        )}        {(shopFormData.website_url || Object.values(shopFormData.social_links).some(link => link)) && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Online Presence</h3>
            <div className="space-y-2">
              {shopFormData.website_url && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Website:</span>
                  <span className="font-medium text-gray-900 truncate max-w-md">{shopFormData.website_url}</span>
                </div>
              )}
              {Object.entries(shopFormData.social_links)
                .filter(([platform, link]) => link)
                .map(([platform, link]) => (
                  <div key={platform} className="flex justify-between">
                    <span className="text-gray-600 capitalize">{platform}:</span>
                    <span className="font-medium text-gray-900 truncate max-w-md">{link}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <label className="flex items-start space-x-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isConfirmed}
            onChange={(e) => setIsConfirmed(e.target.checked)}
            className="mt-1 text-pink-600 focus:ring-pink-600 rounded"
          />
          <div className="text-sm text-gray-700">
            <div className="font-semibold mb-2">Please confirm the following:</div>
            <ul className="space-y-1 list-disc list-inside text-gray-600">
              <li>I have reviewed all the information above and it is accurate</li>
              <li>I understand that this information will be used to create my shop profile</li>
              <li>I agree to the SHEconomy terms of service for vendors</li>
              <li>I confirm that I am eligible to create a shop on this platform</li>
            </ul>
          </div>
        </label>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="w-5 h-5 text-green-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-green-700">
              <strong>Next Step:</strong> After creating your shop, you'll be able to add your first product listing to start selling!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Contact Information Step Component
 * Step 3 of the Create Shop wizard
 */

import EmailInput from '@/components/ui/email-input';
import PhoneNumberInput from "@/components/ui/PhoneNumberInput";

export default function ContactInfoStep({ formData, updateFormData }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Contact Information</h2>
        <p className="text-gray-600">Help customers reach you (all fields are optional)</p>
      </div>

      <div className="space-y-4">        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop Email
          </label>
          <EmailInput
            value={formData.shop_email}
            onChange={(value) => updateFormData('shop_email', value)}
            className="py-3"
            placeholder="shop@example.com"
          />
          <p className="text-xs text-gray-500 mt-1">Customers can use this to contact you about orders</p>
        </div>        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop Phone Number
          </label>
          <PhoneNumberInput
            value={formData.shop_phone_number}
            onChange={(val) => updateFormData('shop_phone_number', val)}
            defaultCountry="us"
            placeholder="+1 555 123 4567"
          />
          <p className="text-xs text-gray-500 mt-1">Include country code for international customers</p>
        </div>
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
              <strong>Privacy Note:</strong> Your contact information will only be shown to customers when they place orders. You can always update this information later.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

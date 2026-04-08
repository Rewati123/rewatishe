/**
 * Owner Profile Step Component
 * Step for collecting shop owner details
 */

import { useState } from 'react'
import { Upload, X } from 'lucide-react'

export default function OwnerProfileStep({ formData, updateFormData }) {
  const [logoPreview, setLogoPreview] = useState(formData.logo_url || null)

  const handleLogoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const dataUrl = e.target.result
        setLogoPreview(dataUrl)
        updateFormData('logo_url', dataUrl)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeLogo = () => {
    setLogoPreview(null)
    updateFormData('logo_url', '')
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Owner Profile</h2>
        <p className="text-gray-600">Tell us about yourself and your business</p>
      </div>

      <div className="space-y-4">
        {/* Shop Logo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop Logo
          </label>
          <div className="flex items-center space-x-4">
            {logoPreview ? (
              <div className="relative">
                <img
                  src={logoPreview}
                  alt="Shop logo preview"
                  className="w-20 h-20 rounded-lg object-cover border-2 border-gray-200"
                />
                <button
                  onClick={removeLogo}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                <Upload className="w-6 h-6 text-gray-400" />
              </div>
            )}
            <div>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
                id="logo-upload"
              />
              <label
                htmlFor="logo-upload"
                className="cursor-pointer bg-white border border-gray-300 rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {logoPreview ? 'Change Logo' : 'Upload Logo'}
              </label>
              <p className="text-xs text-gray-500 mt-1">JPG, PNG up to 2MB</p>
            </div>
          </div>
        </div>

        {/* Legal Business Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Legal Business Name *
          </label>
          <input
            type="text"
            value={formData.legal_name || ''}
            onChange={(e) => updateFormData('legal_name', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            placeholder="Enter your legal business name"
          />
          <p className="text-xs text-gray-500 mt-1">This should match your official business registration</p>
        </div>

        {/* Owner Full Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Owner Full Name *
          </label>
          <input
            type="text"
            value={formData.owner_name || ''}
            onChange={(e) => updateFormData('owner_name', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            placeholder="Enter your full name"
          />
        </div>

        {/* Business Registration Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Business Registration Number
          </label>
          <input
            type="text"
            value={formData.registration_number || ''}
            onChange={(e) => updateFormData('registration_number', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            placeholder="Enter your business registration number (optional)"
          />
        </div>

        {/* Tax ID */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tax ID / GST Number
          </label>
          <input
            type="text"
            value={formData.tax_id || ''}
            onChange={(e) => updateFormData('tax_id', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            placeholder="Enter your tax ID or GST number (optional)"
          />
        </div>
      </div>
    </div>
  )
}
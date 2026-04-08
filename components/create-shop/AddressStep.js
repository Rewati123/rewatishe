/**
 * Address Step Component
 * Step for collecting business and warehouse addresses
 */

import { useState } from 'react'
import AddressSelector from '@/components/ui/AddressSelector'

export default function AddressStep({ formData, updateFormData }) {
  const [sameAsBusinessAddress, setSameAsBusinessAddress] = useState(true)

  const handleSameAddressToggle = (checked) => {
    setSameAsBusinessAddress(checked)
    if (checked) {
      // Copy business address to warehouse address
      updateFormData('warehouse_address', { ...formData.business_address })
    }
  }

  const updateBusinessAddress = (field, value) => {
    updateFormData('business_address', {
      ...formData.business_address,
      [field]: value
    })
    
    // If same address is checked, also update warehouse address
    if (sameAsBusinessAddress) {
      updateFormData('warehouse_address', {
        ...formData.business_address,
        [field]: value
      })
    }
  }

  const updateWarehouseAddress = (field, value) => {
    updateFormData('warehouse_address', {
      ...formData.warehouse_address,
      [field]: value
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Business Address</h2>
        <p className="text-gray-600">Where is your business located?</p>
      </div>

      {/* Business Address */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">Business Address *</h3>
        
        <AddressSelector
          address={formData.business_address || {}}
          onAddressChange={(address) => {
            updateFormData('business_address', address)
            if (sameAsBusinessAddress) {
              updateFormData('warehouse_address', address)
            }
          }}
          required={true}
        />
      </div>

      {/* Warehouse Address */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">Warehouse/Shipping Address</h3>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={sameAsBusinessAddress}
              onChange={(e) => handleSameAddressToggle(e.target.checked)}
              className="rounded border-gray-300 text-pink-600 focus:ring-pink-600"
            />
            <span className="ml-2 text-sm text-gray-600">Same as business address</span>
          </label>
        </div>

        {!sameAsBusinessAddress && (
          <AddressSelector
            address={formData.warehouse_address || {}}
            onAddressChange={(address) => updateFormData('warehouse_address', address)}
            required={true}
          />
        )}e="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
              >
                <option value="IN">India</option>
                <option value="US">United States</option>
                <option value="GB">United Kingdom</option>
                <option value="CA">Canada</option>
                <option value="AU">Australia</option>
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
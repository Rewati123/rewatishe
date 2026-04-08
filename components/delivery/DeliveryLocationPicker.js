/**
 * Delivery Location Picker
 * Amazon-style delivery location selector
 */

import { useState, useEffect } from 'react'
import { MapPin, Plus, Check, Edit, Trash2 } from 'lucide-react'
import { addressService } from '@/lib/services/address-service'
import AddDeliveryLocationModal from './AddDeliveryLocationModal'
import useAuthStore from '@/stores/authStore'

export default function DeliveryLocationPicker({ 
  selectedAddress, 
  onAddressSelect,
  showAddButton = true 
}) {
  const { user } = useAuthStore()
  const [addresses, setAddresses] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [showAllAddresses, setShowAllAddresses] = useState(false)

  useEffect(() => {
    if (user) {
      loadAddresses()
    }
  }, [user])

  const loadAddresses = async () => {
    setIsLoading(true)
    const result = await addressService.getUserAddresses(user.id)
    if (result.success) {
      setAddresses(result.data)
      // Auto-select default address if none selected
      if (!selectedAddress && result.data.length > 0) {
        const defaultAddr = result.data.find(addr => addr.is_default) || result.data[0]
        onAddressSelect(defaultAddr)
      }
    }
    setIsLoading(false)
  }

  const handleAddAddress = async (addressData) => {
    const result = await addressService.addAddress(user.id, addressData)
    if (result.success) {
      await loadAddresses()
      onAddressSelect(result.data)
    }
  }

  const handleSetDefault = async (addressId) => {
    const result = await addressService.setDefaultAddress(addressId, user.id)
    if (result.success) {
      await loadAddresses()
    }
  }

  const handleDeleteAddress = async (addressId) => {
    if (confirm('Are you sure you want to delete this address?')) {
      const result = await addressService.deleteAddress(addressId, user.id)
      if (result.success) {
        await loadAddresses()
        if (selectedAddress?.id === addressId) {
          const remaining = addresses.filter(addr => addr.id !== addressId)
          onAddressSelect(remaining[0] || null)
        }
      }
    }
  }

  const formatAddress = (address) => {
    return `${address.address_line_1}, ${address.city}, ${address.state} ${address.postal_code}`
  }

  const getAddressDisplayName = (address) => {
    return address.address_label || address.address_type.charAt(0).toUpperCase() + address.address_type.slice(1)
  }

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
        <div className="h-12 bg-gray-200 rounded"></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Current Selection */}
      {selectedAddress && (
        <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <MapPin className="w-5 h-5 text-gray-600 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">
                  Deliver to {getAddressDisplayName(selectedAddress)}
                </p>
                <p className="text-sm text-gray-600">
                  {formatAddress(selectedAddress)}
                </p>
                {selectedAddress.is_default && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 mt-1">
                    Default
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={() => setShowAllAddresses(!showAllAddresses)}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              Change
            </button>
          </div>
        </div>
      )}

      {/* Address List */}
      {(showAllAddresses || !selectedAddress) && (
        <div className="space-y-2">
          <h3 className="font-medium text-gray-900">Choose a delivery address</h3>
          
          {addresses.map((address) => (
            <div
              key={address.id}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                selectedAddress?.id === address.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => {
                onAddressSelect(address)
                setShowAllAddresses(false)
              }}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className="flex items-center mt-1">
                    {selectedAddress?.id === address.id ? (
                      <Check className="w-4 h-4 text-blue-600" />
                    ) : (
                      <div className="w-4 h-4 border border-gray-300 rounded-full"></div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-medium text-gray-900">
                        {getAddressDisplayName(address)}
                      </p>
                      {address.address_label && (
                        <span className="text-xs text-gray-500 capitalize">
                          ({address.address_type})
                        </span>
                      )}
                      {address.is_default && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">
                      {formatAddress(address)}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {!address.is_default && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleSetDefault(address.id)
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800"
                    >
                      Set as default
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteAddress(address.id)
                    }}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Add New Address */}
          {showAddButton && (
            <button
              onClick={() => setShowModal(true)}
              className="w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors"
            >
              <div className="flex items-center justify-center space-x-2 text-gray-600">
                <Plus className="w-5 h-5" />
                <span>Add a new address</span>
              </div>
            </button>
          )}
        </div>
      )}

      {/* Add Address Modal */}
      <AddDeliveryLocationModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSave={handleAddAddress}
      />
    </div>
  )
}
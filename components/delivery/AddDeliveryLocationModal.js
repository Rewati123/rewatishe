/**
 * Add Delivery Location Modal
 * Modal for adding new delivery addresses using country-state-city-pincode
 */

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { Country, State, City } from 'country-state-city'

export default function AddDeliveryLocationModal({ isOpen, onClose, onSave }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [pincode, setPincode] = useState('')
  const [state, setState] = useState('')
  const [city, setCity] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [landmark, setLandmark] = useState('')
  const [country, setCountry] = useState('IN')
  
  const [countries] = useState(Country.getAllCountries())
  const [states, setStates] = useState([])
  const [cities, setCities] = useState([])
  const [label, setLabel] = useState('Home')
  const [isDefault, setIsDefault] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Initialize with India states on mount
  useEffect(() => {
    const indiaStates = State.getStatesOfCountry('IN')
    setStates(indiaStates)
  }, [])

  // Update states when country changes
  useEffect(() => {
    if (country) {
      const countryStates = State.getStatesOfCountry(country)
      setStates(countryStates)
      setState('')
      setCity('')
      setCities([])
    }
  }, [country])

  // Update cities when state changes
  useEffect(() => {
    if (country && state) {
      const stateCities = City.getCitiesOfState(country, state)
      setCities(stateCities)
      setCity('')
    }
  }, [country, state])

  const handleSave = async () => {
    if (!name || !pincode || !state || !city || !addressLine) {
      alert('Please fill in all required fields')
      return
    }

    setIsSaving(true)
    try {
      const selectedCountry = countries.find(c => c.isoCode === country)
      const selectedState = states.find(s => s.isoCode === state)
      
      await onSave({
        address_line_1: addressLine,
        address_line_2: landmark,
        city: city,
        state: selectedState?.name || state,
        postal_code: pincode,
        country: selectedCountry?.name || 'India',
        address_type: label.toLowerCase(),
        address_label: name,
        is_default: isDefault
      })
      
      // Reset form
      setName('')
      setPhone('')
      setPincode('')
      setState('')
      setCity('')
      setAddressLine('')
      setLandmark('')
      setLabel('Home')
      setIsDefault(false)
      onClose()
    } catch (error) {
      console.error('Error saving address:', error)
      alert('Failed to save address. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Add delivery location</h2>
            <p className="text-sm text-gray-600 mt-1">Save a new delivery address for faster checkout.</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Name and Phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                placeholder="Full name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone (optional)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                placeholder="Phone number"
              />
            </div>
          </div>

          {/* Pincode and State */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                placeholder="6 digits [0-9] PIN code"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              >
                <option value="">Select State</option>
                {states.map((stateItem) => (
                  <option key={stateItem.isoCode} value={stateItem.isoCode}>
                    {stateItem.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* City */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              disabled={!state}
            >
              <option value="">Select City</option>
              {cities.map((cityItem) => (
                <option key={cityItem.name} value={cityItem.name}>
                  {cityItem.name}
                </option>
              ))}
            </select>
          </div>

          {/* Address Line */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Address line</label>
            <textarea
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              rows={3}
              placeholder="House No, Building, Street, Area"
            />
          </div>

          {/* Landmark */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Landmark (optional)</label>
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              placeholder="E.g. near apollo hospital"
            />
          </div>

          {/* Label and Default */}
          <div className="flex items-center justify-between">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Label</label>
              <select
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is-default"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="rounded border-gray-300 text-pink-600 focus:ring-pink-600"
              />
              <label htmlFor="is-default" className="ml-2 text-sm text-gray-700">
                Set as default
              </label>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t">
          <button
            onClick={onClose}
            className="px-6 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-8 py-2 bg-pink-600 text-white rounded-md hover:bg-pink-700 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}xt-white rounded-md hover:bg-pink-700 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
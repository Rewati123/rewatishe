/**
 * Address Selector Component
 * Uses country-state-city-pincode package for address selection
 */

import { useState, useEffect } from 'react'
import { Country, State, City } from 'country-state-city'
import { validatePincode } from 'country-state-city-pincode'

export default function AddressSelector({ 
  address = {}, 
  onAddressChange, 
  required = false,
  className = "" 
}) {
  const [countries] = useState(Country.getAllCountries())
  const [states, setStates] = useState([])
  const [cities, setCities] = useState([])
  const [pincodeError, setPincodeError] = useState('')

  // Update states when country changes
  useEffect(() => {
    if (address.country) {
      const countryStates = State.getStatesOfCountry(address.country)
      setStates(countryStates)
      setCities([]) // Clear cities when country changes
    } else {
      setStates([])
      setCities([])
    }
  }, [address.country])

  // Update cities when state changes
  useEffect(() => {
    if (address.country && address.state) {
      const stateCities = City.getCitiesOfState(address.country, address.state)
      setCities(stateCities)
    } else {
      setCities([])
    }
  }, [address.country, address.state])

  const handleFieldChange = async (field, value) => {
    const updatedAddress = { ...address, [field]: value }
    
    // Clear dependent fields when parent changes
    if (field === 'country') {
      updatedAddress.state = ''
      updatedAddress.city = ''
      setPincodeError('')
    } else if (field === 'state') {
      updatedAddress.city = ''
      setPincodeError('')
    } else if (field === 'postal_code') {
      // Validate pincode
      if (value && address.country) {
        try {
          const isValid = await validatePincode(value, address.country)
          if (!isValid) {
            setPincodeError('Invalid postal code for selected country')
          } else {
            setPincodeError('')
          }
        } catch (error) {
          setPincodeError('')
        }
      } else {
        setPincodeError('')
      }
    }
    
    onAddressChange(updatedAddress)
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Address Line 1 {required && '*'}
          </label>
          <input
            type="text"
            value={address.address_line_1 || ''}
            onChange={(e) => handleFieldChange('address_line_1', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            placeholder="Street address"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Address Line 2
          </label>
          <input
            type="text"
            value={address.address_line_2 || ''}
            onChange={(e) => handleFieldChange('address_line_2', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            placeholder="Apartment, suite, etc."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Country {required && '*'}
          </label>
          <select
            value={address.country || ''}
            onChange={(e) => handleFieldChange('country', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
          >
            <option value="">Select Country</option>
            {countries.map((country) => (
              <option key={country.isoCode} value={country.isoCode}>
                {country.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            State/Province {required && '*'}
          </label>
          <select
            value={address.state || ''}
            onChange={(e) => handleFieldChange('state', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            disabled={!address.country}
          >
            <option value="">Select State</option>
            {states.map((state) => (
              <option key={state.isoCode} value={state.isoCode}>
                {state.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            City {required && '*'}
          </label>
          <select
            value={address.city || ''}
            onChange={(e) => handleFieldChange('city', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            disabled={!address.state}
          >
            <option value="">Select City</option>
            {cities.map((city) => (
              <option key={city.name} value={city.name}>
                {city.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Postal Code {required && '*'}
          </label>
          <input
            type="text"
            value={address.postal_code || ''}
            onChange={(e) => handleFieldChange('postal_code', e.target.value)}
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent ${
              pincodeError ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder="Postal code"
          />
          {pincodeError && (
            <p className="text-red-500 text-xs mt-1">{pincodeError}</p>
          )}
        </div>
      </div>
    </div>
  )
}
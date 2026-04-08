"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import Script from "next/script"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { MapPin, Search, X, Navigation, Globe, Building2, MapPinned } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function LocationPickerModal({ isOpen, onClose, onSelectLocation, initialLocation = null }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedPlace, setSelectedPlace] = useState(initialLocation)
  const [googleMapsLoaded, setGoogleMapsLoaded] = useState(false)
  const searchInputRef = useRef(null)
  const autocompleteService = useRef(null)
  const placesService = useRef(null)
  const { toast } = useToast()

  // Check if Google Maps is already loaded
  useEffect(() => {
    if (typeof window !== 'undefined' && window.google && window.google.maps) {
      setGoogleMapsLoaded(true)
    }
  }, [])

  // Initialize Google Places Autocomplete Service
  useEffect(() => {
    if (isOpen && googleMapsLoaded && window.google) {
      try {
        autocompleteService.current = new window.google.maps.places.AutocompleteService()
        // Create a dummy map element for PlacesService (required by Google Maps API)
        const dummyMap = document.createElement('div')
        placesService.current = new window.google.maps.places.PlacesService(dummyMap)
      } catch (error) {
        console.error('Error initializing Google Places:', error)
      }
    }
  }, [isOpen, googleMapsLoaded])

  // Search for places using Google Places Autocomplete
  const searchPlaces = useCallback(async (query) => {
    if (!query.trim() || !autocompleteService.current) {
      setSuggestions([])
      return
    }

    setLoading(true)
    try {
      autocompleteService.current.getPlacePredictions(
        {
          input: query,
          types: ['establishment', 'geocode'], // Allow both places and addresses
        },
        (predictions, status) => {
          setLoading(false)
          if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
            setSuggestions(predictions.map(prediction => ({
              id: prediction.place_id,
              name: prediction.structured_formatting.main_text,
              address: prediction.structured_formatting.secondary_text || '',
              fullText: prediction.description,
              placeId: prediction.place_id,
              types: prediction.types
            })))
          } else {
            setSuggestions([])
          }
        }
      )
    } catch (error) {
      console.error('Error searching places:', error)
      setLoading(false)
      setSuggestions([])
    }
  }, [])

  // Debounce search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        searchPlaces(searchQuery)
      } else {
        setSuggestions([])
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, searchPlaces])

  // Get detailed place information
  const getPlaceDetails = useCallback((placeId, placeName, placeAddress) => {
    if (!placesService.current) {
      // Fallback if PlacesService not available
      const location = {
        name: placeName,
        address: placeAddress,
        placeId: placeId,
        type: 'place'
      }
      setSelectedPlace(location)
      return
    }

    placesService.current.getDetails(
      {
        placeId: placeId,
        fields: ['name', 'formatted_address', 'geometry', 'types', 'place_id']
      },
      (place, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
          const location = {
            name: place.name || placeName,
            address: place.formatted_address || placeAddress,
            placeId: place.place_id,
            lat: place.geometry?.location?.lat(),
            lng: place.geometry?.location?.lng(),
            type: getLocationType(place.types)
          }
          setSelectedPlace(location)
        } else {
          // Fallback
          const location = {
            name: placeName,
            address: placeAddress,
            placeId: placeId,
            type: 'place'
          }
          setSelectedPlace(location)
        }
      }
    )
  }, [])

  // Determine location type from Google Place types
  const getLocationType = (types) => {
    if (!types) return 'place'
    if (types.includes('locality') || types.includes('administrative_area_level_1')) return 'city'
    if (types.includes('country')) return 'country'
    if (types.includes('establishment')) return 'venue'
    if (types.includes('point_of_interest')) return 'venue'
    return 'place'
  }

  // Get location icon based on type
  const getLocationIcon = (types) => {
    if (!types) return <MapPin className="w-4 h-4" />
    if (types.includes('locality') || types.includes('administrative_area_level_1')) {
      return <Globe className="w-4 h-4" />
    }
    if (types.includes('establishment') || types.includes('point_of_interest')) {
      return <Building2 className="w-4 h-4" />
    }
    return <MapPin className="w-4 h-4" />
  }

  // Handle place selection
  const handleSelectPlace = (suggestion) => {
    getPlaceDetails(suggestion.placeId, suggestion.name, suggestion.address)
    setSearchQuery(suggestion.fullText)
    setSuggestions([])
  }

  // Get current location
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location not supported",
        description: "Your browser doesn't support geolocation",
        variant: "destructive"
      })
      return
    }

    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        
        // Reverse geocode to get place name
        if (window.google && window.google.maps) {
          const geocoder = new window.google.maps.Geocoder()
          geocoder.geocode(
            { location: { lat: latitude, lng: longitude } },
            (results, status) => {
              setLoading(false)
              if (status === 'OK' && results[0]) {
                const location = {
                  name: results[0].formatted_address.split(',')[0],
                  address: results[0].formatted_address,
                  lat: latitude,
                  lng: longitude,
                  placeId: results[0].place_id,
                  type: 'current'
                }
                setSelectedPlace(location)
                setSearchQuery(results[0].formatted_address)
              }
            }
          )
        } else {
          setLoading(false)
          const location = {
            name: "Current Location",
            address: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            lat: latitude,
            lng: longitude,
            type: 'current'
          }
          setSelectedPlace(location)
          setSearchQuery("Current Location")
        }
      },
      (error) => {
        setLoading(false)
        toast({
          title: "Location access denied",
          description: "Please enable location access to use this feature",
          variant: "destructive"
        })
      }
    )
  }

  // Handle confirm
  const handleConfirm = () => {
    if (selectedPlace) {
      onSelectLocation(selectedPlace)
      onClose()
    }
  }

  // Handle close
  const handleClose = () => {
    setSearchQuery('')
    setSuggestions([])
    setSelectedPlace(initialLocation)
    onClose()
  }

  // Reset selection
  const handleClearSelection = () => {
    setSelectedPlace(null)
    setSearchQuery('')
    setSuggestions([])
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-orange-600" />
            Add Location
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              ref={searchInputRef}
              type="text"
              placeholder="Search for a city, place, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('')
                  setSuggestions([])
                }}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Current Location Button */}
          <Button
            variant="outline"
            onClick={handleGetCurrentLocation}
            disabled={loading}
            className="w-full justify-start"
          >
            <Navigation className="w-4 h-4 mr-2" />
            Use Current Location
          </Button>

          {/* Search Results */}
          {suggestions.length > 0 && (
            <div className="border rounded-lg max-h-64 overflow-y-auto">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  onClick={() => handleSelectPlace(suggestion)}
                  className="w-full px-4 py-3 hover:bg-gray-50 flex items-start gap-3 text-left transition-colors"
                >
                  <div className="mt-1 text-gray-500">
                    {getLocationIcon(suggestion.types)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{suggestion.name}</div>
                    <div className="text-xs text-gray-500 truncate">{suggestion.address}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Selected Location Preview */}
          {selectedPlace && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <MapPinned className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <div className="font-medium text-sm text-blue-900">{selectedPlace.name}</div>
                    <div className="text-xs text-blue-700 mt-1">{selectedPlace.address}</div>
                  </div>
                </div>
                <button
                  onClick={handleClearSelection}
                  className="text-blue-600 hover:text-blue-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-4 text-sm text-gray-500">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-orange-600 mr-2"></div>
              Searching...
            </div>
          )}

          {/* No Results */}
          {!loading && searchQuery && suggestions.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No locations found</p>
              <p className="text-xs mt-1">Try a different search term</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleConfirm}
              disabled={!selectedPlace}
              className="bg-orange-600 hover:bg-orange-700"
            >
              Add Location
            </Button>
          </div>
        </div>
      </DialogContent>

      {/* Google Maps API Script */}
      {process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY && (
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&libraries=places`}
          onLoad={() => setGoogleMapsLoaded(true)}
          onError={(e) => {
            console.warn('⚠️ Google Maps failed to load - location features will be limited');
          }}
          strategy="afterInteractive"
        />
      )}
    </Dialog>
  )
}

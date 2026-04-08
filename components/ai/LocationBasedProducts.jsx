'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Navigation, Loader2 } from 'lucide-react'
import { AIRankingService } from '@/lib/services/ai-ranking-service'

export default function LocationBasedProducts({ limit = 8 }) {
  const router = useRouter()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [userLocation, setUserLocation] = useState(null)
  const [locationPermission, setLocationPermission] = useState('prompt')

  useEffect(() => {
    requestLocationAndLoadProducts()
  }, [])

  const requestLocationAndLoadProducts = async () => {
    setLoading(true)
    try {
      // Request user location
      const location = await getUserLocation()
      setUserLocation(location)

      // Load location-based products
      const result = await AIRankingService.getLocationBasedProducts(location, limit)
      
      if (result.success) {
        setProducts(result.data)
      }
    } catch (error) {
      console.error('Error loading location-based products:', error)
      setLocationPermission('denied')
    } finally {
      setLoading(false)
    }
  }

  const getUserLocation = async () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'))
        return
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          setLocationPermission('granted')
          
          // In a real app, you'd use a geocoding service to convert coordinates to address
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            country: 'IN', // Default
            state: 'Unknown',
            city: 'Unknown'
          }
          
          resolve(location)
        },
        (error) => {
          setLocationPermission('denied')
          // Fallback to default location
          resolve({
            country: 'IN',
            state: 'Unknown',
            city: 'Unknown'
          })
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      )
    })
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price)
  }

  const getLocationBadgeText = (locationScore) => {
    if (locationScore >= 50) return 'Same City'
    if (locationScore >= 30) return 'Same State'
    if (locationScore >= 10) return 'Same Country'
    return 'Nearby'
  }

  const getLocationBadgeColor = (locationScore) => {
    if (locationScore >= 50) return 'bg-green-100 text-green-800'
    if (locationScore >= 30) return 'bg-blue-100 text-blue-800'
    if (locationScore >= 10) return 'bg-yellow-100 text-yellow-800'
    return 'bg-gray-100 text-gray-800'
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-blue-600">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Finding products near you...</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="aspect-square bg-gray-200 rounded-t-lg" />
              <CardContent className="p-3">
                <div className="h-4 bg-gray-200 rounded mb-2" />
                <div className="h-3 bg-gray-200 rounded mb-2" />
                <div className="h-4 bg-gray-200 rounded w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (locationPermission === 'denied') {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-lg">
        <Navigation className="w-12 h-12 mx-auto mb-4 text-gray-400" />
        <h3 className="text-lg font-semibold mb-2">Location Access Needed</h3>
        <p className="text-gray-600 mb-4">
          Enable location access to see products from nearby shops
        </p>
        <Button onClick={requestLocationAndLoadProducts}>
          <MapPin className="w-4 h-4 mr-2" />
          Enable Location
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Location Header */}
      {userLocation && (
        <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 p-3 rounded-lg">
          <MapPin className="w-4 h-4" />
          <span>
            Showing products near {userLocation.city || 'your location'}
          </span>
        </div>
      )}

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map((product) => (
          <Card key={product.id} className="group hover:shadow-md transition-shadow">
            <div className="relative">
              <img
                src={product.image_url || '/placeholder.jpg'}
                alt={product.title}
                className="w-full aspect-square object-cover rounded-t-lg"
              />
              
              {/* Location Badge */}
              <div className="absolute top-2 right-2">
                <Badge 
                  variant="outline" 
                  className={`${getLocationBadgeColor(product.locationScore)} border-0`}
                >
                  <MapPin className="w-3 h-3 mr-1" />
                  {getLocationBadgeText(product.locationScore)}
                </Badge>
              </div>
            </div>

            <CardContent className="p-3">
              <h3 className="font-medium text-sm mb-1 line-clamp-2">
                {require('@/lib/utils/text-case').toTitleCaseStrict(product.title || '')}
              </h3>
              
              <p className="text-xs text-gray-600 mb-2 line-clamp-1">
                {product.shops?.shop_name}
              </p>

              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-green-600">
                  {formatPrice(product.price)}
                </span>

                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs px-2 py-1 h-auto"
                  onClick={() => router.push(`/product/${product.id}`)}
                >
                  View
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* No Products Message */}
      {products.length === 0 && (
        <div className="text-center py-8">
          <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600">No products found in your area</p>
          <Button 
            variant="outline" 
            className="mt-4"
            onClick={requestLocationAndLoadProducts}
          >
            Refresh
          </Button>
        </div>
      )}
    </div>
  )
}

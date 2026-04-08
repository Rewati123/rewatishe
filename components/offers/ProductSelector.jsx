/**
 * ProductSelector Component
 * Search and select products (listings) for discount linking
 * Supports multi-select
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Search, X, Package, Check } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import Image from 'next/image'
import { useListingsStore } from '@/stores/listingsStore'
import useShopStore from '@/stores/shopStore'
import { getCurrentShopUtils } from '@/lib/utils/currentShopUtils'

/**
 * ProductSelector Component
 * @param {Object} props
 * @param {string} props.shopId - Shop ID to fetch listings from
 * @param {Array<string>} props.selectedListingIds - Currently selected listing IDs
 * @param {Function} props.onSelectionChange - Callback when selection changes
 * @param {Function} [props.formatPrice] - Optional override for price formatting
 */
export default function ProductSelector({
  shopId,
  selectedListingIds = [],
  onSelectionChange = () => {},
  formatPrice = null,
}) {
  const { currentShop } = useShopStore()
  const shopUtils = getCurrentShopUtils(currentShop)
  const currencySymbol = shopUtils.currencySymbol

  const formatListingPrice = formatPrice
    ?? ((price) => `${currencySymbol}${Number(price).toFixed(2)}`)

  const [searchTerm, setSearchTerm] = useState('')
  const [localSelectedIds, setLocalSelectedIds] = useState(new Set(selectedListingIds))

  const {
    listings,
    isLoading,
    fetchShopListings,
  } = useListingsStore()

  // Fetch shop listings on mount
  useEffect(() => {
    if (shopId) {
      fetchShopListings(shopId, { limit: 200 }) // Get more for search
    }
  }, [shopId, fetchShopListings])

  // Sync with external selection
  useEffect(() => {
    setLocalSelectedIds(new Set(selectedListingIds))
  }, [selectedListingIds])

  // Filter listings by search term
  const filteredListings = useMemo(() => {
    if (!searchTerm.trim()) return listings

    const search = searchTerm.toLowerCase()
    return listings.filter(listing =>
      listing.title.toLowerCase().includes(search) ||
      (listing.sku && listing.sku.toLowerCase().includes(search))
    )
  }, [listings, searchTerm])

  // Toggle listing selection
  const toggleListing = useCallback((listingId) => {
    setLocalSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(listingId)) {
        next.delete(listingId)
      } else {
        next.add(listingId)
      }
      return next
    })
  }, [onSelectionChange])

  // Remove from selection
  const removeListing = useCallback((listingId) => {
    setLocalSelectedIds(prev => {
      const next = new Set(prev)
      next.delete(listingId)
      return next
    })
  }, [onSelectionChange])

  // Clear all selections
  const clearAll = useCallback(() => {
    setLocalSelectedIds(new Set())
  }, [onSelectionChange])

  // Get selected listings details
  const selectedListings = useMemo(() => {
    return listings.filter(listing => localSelectedIds.has(listing.id))
  }, [listings, localSelectedIds])

  // Notify parent when local selection changes, but avoid echoing prop-driven updates
  useEffect(() => {
    try {
      const localArr = Array.from(localSelectedIds || [])
      const propArr = Array.isArray(selectedListingIds) ? selectedListingIds : []

      // Quick equality check (order-insensitive)
      if (localArr.length === propArr.length) {
        const sortedLocal = [...localArr].sort()
        const sortedProp = [...propArr].sort()
        const same = sortedLocal.every((v, i) => v === sortedProp[i])
        if (same) return // nothing changed compared to prop
      }

      // Notify parent of the updated selection
      onSelectionChange(localArr)
    } catch (err) {
      // Fail silently to avoid crashing render
      console.error('ProductSelector: failed to notify parent selection change', err)
    }
  }, [localSelectedIds, selectedListingIds, onSelectionChange])

  return (
    <div className="space-y-4">
      {/* Selected products summary */}
      {selectedListings.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              Selected Products ({selectedListings.length})
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAll}
              className="text-xs"
            >
              Clear All
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedListings.map(listing => (
              <Badge
                key={listing.id}
                variant="secondary"
                className="flex items-center gap-1 pr-1"
              >
                <span className="max-w-[200px] truncate">{listing.title}</span>
                <button
                  onClick={() => removeListing(listing.id)}
                  className="ml-1 hover:bg-muted rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search products by name or SKU..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Products list */}
      <ScrollArea className="h-[300px] border rounded-md">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Package className="h-12 w-12 text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">
              {searchTerm ? 'No products match your search' : 'No products found'}
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {filteredListings.map(listing => {
              const isSelected = localSelectedIds.has(listing.id)
              const isActive = listing.is_active !== false
              return (
                <div
                  key={listing.id}
                  onClick={() => isActive && toggleListing(listing.id)}
                  className={`
                    flex items-center gap-3 p-3 rounded-md transition-colors
                    ${isActive
                      ? `cursor-pointer ${isSelected
                          ? 'bg-primary/10 border border-primary'
                          : 'hover:bg-muted border border-transparent'
                        }`
                      : 'cursor-not-allowed opacity-50 border border-transparent bg-muted/30'
                    }
                  `}
                >
                  {/* Checkbox indicator */}
                  <div className={`
                    flex-shrink-0 h-5 w-5 rounded border-2 flex items-center justify-center
                    ${isSelected && isActive
                      ? 'bg-primary border-primary'
                      : 'border-muted-foreground'
                    }
                  `}>
                    {isSelected && isActive && <Check className="h-3 w-3 text-white" />}
                  </div>

                  {/* Product image */}
                  <div className="flex-shrink-0 h-12 w-12 relative">
                    {listing.primary_image_url ? (
                      <Image
                        src={listing.primary_image_url}
                        alt={listing.title}
                        fill
                        className="rounded object-cover"
                        sizes="48px"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded bg-muted flex items-center justify-center">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Product details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground truncate">
                        {listing.title}
                      </p>
                      {!isActive && (
                        <Badge variant="outline" className="text-xs shrink-0 text-muted-foreground border-muted-foreground/40">
                          Inactive
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatListingPrice(listing.price)}</span>
                      {listing.sku && (
                        <>
                          <span>•</span>
                          <span>SKU: {listing.sku}</span>
                        </>
                      )}
                      <span>•</span>
                      <span className="capitalize">
                        {listing.listing_type.replace('_', ' ')}
                      </span>
                      {!isActive && (
                        <>
                          <span>•</span>
                          <span className="text-amber-600">Cannot be selected</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </ScrollArea>

      {/* Results info */}
      <div className="text-xs text-muted-foreground">
        {isLoading 
          ? 'Loading products...' 
          : `${filteredListings.length} product${filteredListings.length !== 1 ? 's' : ''} available`
        }
      </div>
    </div>
  )
}

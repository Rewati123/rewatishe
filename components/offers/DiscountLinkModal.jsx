/**
 * DiscountLinkModal Component
 * Modal for searching and linking discounts to product listings
 * Uses discount store for all operations
 */

import { useState, useEffect, useMemo, useCallback } from 'react'
import useShopStore from '@/stores/shopStore'
import { getCurrentShopUtils } from '@/lib/utils/currentShopUtils'
import { 
  Search,
  X, 
  Tag, 
  Percent, 
  DollarSign, 
  Truck,
  Gift,
  Calendar,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Link2,
  Check,
  Award,
  Lock,
} from 'lucide-react'
import { toast } from 'sonner'
import useDiscountStore, { DISCOUNT_TYPES, APPLIES_TO } from '@/stores/orders/discountStore'

// Shadcn UI Components
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get discount type icon and color
 */
const getDiscountTypeInfo = (type) => {
  const info = {
    [DISCOUNT_TYPES.PERCENTAGE]: {
      icon: Percent,
      label: 'Percentage',
      color: 'blue',
      bgColor: 'bg-blue-100',
      textColor: 'text-blue-700',
      borderColor: 'border-blue-300'
    },
    [DISCOUNT_TYPES.FIXED]: {
      icon: DollarSign,
      label: 'Fixed Amount',
      color: 'green',
      bgColor: 'bg-green-100',
      textColor: 'text-green-700',
      borderColor: 'border-green-300'
    },
    [DISCOUNT_TYPES.FREE_SHIPPING]: {
      icon: Truck,
      label: 'Free Shipping',
      color: 'purple',
      bgColor: 'bg-purple-100',
      textColor: 'text-purple-700',
      borderColor: 'border-purple-300'
    },
    [DISCOUNT_TYPES.BOGO]: {
      icon: Gift,
      label: 'BOGO',
      color: 'pink',
      bgColor: 'bg-pink-100',
      textColor: 'text-pink-700',
      borderColor: 'border-pink-300'
    }
  }
  return info[type] || info[DISCOUNT_TYPES.PERCENTAGE]
}

/**
 * Check if discount is active and valid
 */
const isDiscountValid = (discount) => {
  if (!discount.is_active) return false
  
  const now = new Date()
  const validFrom = discount.valid_from ? new Date(discount.valid_from) : null
  const validUntil = discount.valid_until ? new Date(discount.valid_until) : null
  
  if (validFrom && validFrom > now) return false
  if (validUntil && validUntil < now) return false
  
  return true
}

/**
 * Format discount display value
 */
const formatDiscountValue = (discount, currency = '$') => {
  const { formatDiscountDisplay } = useDiscountStore.getState()
  return formatDiscountDisplay(discount, 0, currency)
}

// ============================================================================
// DISCOUNT CARD COMPONENT
// ============================================================================

const DiscountCard = ({ 
  discount, 
  isSelected, 
  onSelect,
  currentLinkedDiscountId,
  currency = '$'
}) => {
  const typeInfo = getDiscountTypeInfo(discount.discount_type)
  const Icon = typeInfo.icon
  const isValid = isDiscountValid(discount)
  const isLinkable = discount.applies_to === APPLIES_TO.ITEM
  const isCurrentlyLinked = currentLinkedDiscountId === discount.id
  const displayValue = formatDiscountValue(discount, currency)
  const isEventDiscount = discount.source === 'event'
  const saleEvent = discount.event_offers?.sale_events
  const formatAppliesTo = (val) => {
    if (!val) return ''
    // Map enum values to a friendly, consistent label (Title case)
    switch (val) {
      case APPLIES_TO.ITEM:
        return 'Item'
      case APPLIES_TO.ORDER:
        return 'Order'
      case APPLIES_TO.SHIPPING:
        return 'Shipping'
      case APPLIES_TO.CATEGORY:
        return 'Category'
      default:
        return String(val)
    }
  }

  return (
    <div
  onClick={() => (isValid && isLinkable) && onSelect(discount)}
      className={`
        relative p-4 border-2 rounded-lg cursor-pointer transition-all
        ${isSelected 
          ? 'border-primary bg-primary/5 shadow-md' 
          : isEventDiscount
            ? 'border-amber-200 bg-amber-50/30 hover:border-amber-400 hover:shadow-sm'
            : isValid 
              ? 'border-border hover:border-primary/50 hover:shadow-sm' 
              : 'border-border bg-muted/50 cursor-not-allowed opacity-60'
        }
      `}
    >
      {/* Event discount badge */}
      {isEventDiscount && (
        <div className="absolute top-2 left-2">
          <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-xs font-medium py-0">
            <Award className="h-3 w-3 mr-1" />
            Event
          </Badge>
        </div>
      )}

      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute top-2 right-2">
          <CheckCircle2 className="h-5 w-5 text-primary" />
        </div>
      )}

      {/* Currently linked indicator */}
      {isCurrentlyLinked && !isSelected && (
        <div className="absolute top-2 right-2">
          <Badge variant="secondary" className="text-xs">
            <Link2 className="h-3 w-3 mr-1" />
            Linked
          </Badge>
        </div>
      )}

      {/* Spacing for event badge */}
      {isEventDiscount && <div className="mt-5" />}

      {/* Discount type badge */}
      <div className="flex items-center gap-2 mb-3">
        <div className={`p-1.5 rounded ${typeInfo.bgColor}`}>
          <Icon className={`h-4 w-4 ${typeInfo.textColor}`} />
        </div>
        <Badge variant="outline" className={typeInfo.textColor}>
          {typeInfo.label}
        </Badge>
      </div>

      {/* Discount name */}
      <h3 className="font-semibold text-foreground mb-1">
        {discount.discount_name}
      </h3>

      {/* Event context */}
      {isEventDiscount && saleEvent && (
        <div className="mb-2 flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">
          <Award className="h-3 w-3 flex-shrink-0" />
          <span className="font-medium">{saleEvent.event_name}</span>
          {saleEvent.start_date && saleEvent.end_date && (
            <span className="text-amber-600 ml-1">
              · {new Date(saleEvent.start_date).toLocaleDateString()} – {new Date(saleEvent.end_date).toLocaleDateString()}
            </span>
          )}
        </div>
      )}

      {/* Discount code */}
      {discount.discount_code && (
        <div className="flex items-center gap-1 mb-2">
          <Tag className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm font-mono text-muted-foreground">
            {discount.discount_code}
          </span>
        </div>
      )}

      {/* Discount value */}
      <div className="text-lg font-bold text-primary mb-2">
        {displayValue.display}
      </div>

      {/* Discount description */}
      {discount.description && (
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {discount.description}
        </p>
      )}

      {/* Validity period */}
      {(discount.valid_from || discount.valid_until) && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="h-3 w-3" />
          <span>
            {discount.valid_from && new Date(discount.valid_from).toLocaleDateString()}
            {' - '}
            {discount.valid_until 
              ? new Date(discount.valid_until).toLocaleDateString()
              : 'No end date'
            }
          </span>
        </div>
      )}

      {/* Status indicator */}
      {!isValid && (
        <div className="mt-2 flex items-center gap-1 text-xs text-destructive">
          <XCircle className="h-3 w-3" />
          <span>
            {!discount.is_active 
              ? 'Inactive' 
              : discount.valid_until && new Date(discount.valid_until) < new Date()
                ? 'Expired'
                : 'Not started'
            }
          </span>
        </div>
      )}

      {/* Always show what the discount applies to; if not item, show explanatory text */}
      {discount.applies_to && (
        <div className="mt-2 flex flex-col gap-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Badge variant="outline" className="text-xs">
              Applies to: {formatAppliesTo(discount.applies_to)}
            </Badge>
          </div>
          {!isLinkable && isValid && (
            <div className="flex items-center gap-1 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-1">
              <Lock className="h-3 w-3 flex-shrink-0" />
              <span>
                {isEventDiscount
                  ? 'Event discount — auto-applies to the entire order'
                  : 'Cannot link order-level discounts to a single product'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Usage info */}
      {discount.max_uses_total && (
        <div className="mt-2 text-xs text-muted-foreground">
          Used: {discount.total_uses || 0} / {discount.max_uses_total}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function DiscountLinkModal({
  isOpen,
  onClose,
  listing,
  shopId,
  onSuccess,
  currentLinkedDiscountId = null
}) {
  const { currentShop } = useShopStore()
  const shopUtils = getCurrentShopUtils(currentShop)
  const currency = shopUtils.currencySymbol
  
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all') // 'all' | 'manual' | 'event'
  const [selectedDiscount, setSelectedDiscount] = useState(null)
  const [isLinking, setIsLinking] = useState(false)

  const {
    discounts,
    isLoadingDiscounts,
    error,
    getShopDiscounts,
    linkDiscountToListings,
    unlinkDiscountFromListings,
    setFilters,
    formatDiscountDisplay
  } = useDiscountStore()

  // Fetch discounts when modal opens
  useEffect(() => {
    if (isOpen && shopId) {
      getShopDiscounts(shopId, { 
        active_only: false,
        limit: 100 // Load more for search
      })
    }
  }, [isOpen, shopId, getShopDiscounts])

  // Auto-select the currently linked discount when discounts load or modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (!currentLinkedDiscountId) {
      setSelectedDiscount(null);
      return;
    }

    const match = discounts.find((d) => d.id === currentLinkedDiscountId);
    if (match) setSelectedDiscount(match);
  }, [isOpen, currentLinkedDiscountId, discounts]);

  // Filter and search discounts
  const filteredDiscounts = useMemo(() => {
    let filtered = [...discounts]

    // Search by name or code
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase()
      filtered = filtered.filter(discount => 
        discount.discount_name.toLowerCase().includes(search) ||
        (discount.discount_code && discount.discount_code.toLowerCase().includes(search)) ||
        (discount.description && discount.description.toLowerCase().includes(search)) ||
        (discount.event_offers?.sale_events?.event_name?.toLowerCase().includes(search))
      )
    }

    // Filter by source
    if (sourceFilter === 'event') {
      filtered = filtered.filter(discount => discount.source === 'event')
    } else if (sourceFilter === 'manual') {
      filtered = filtered.filter(discount => discount.source !== 'event')
    }

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(discount => discount.discount_type === filterType)
    }

    // Sort: item-level (linkable) first, then by validity, then by date
    filtered.sort((a, b) => {
      const aLinkable = a.applies_to === APPLIES_TO.ITEM
      const bLinkable = b.applies_to === APPLIES_TO.ITEM
      if (aLinkable && !bLinkable) return -1
      if (!aLinkable && bLinkable) return 1

      const aValid = isDiscountValid(a)
      const bValid = isDiscountValid(b)
      if (aValid && !bValid) return -1
      if (!aValid && bValid) return 1
      
      // Then sort by creation date (newest first)
      return new Date(b.created_at) - new Date(a.created_at)
    })

    return filtered
  }, [discounts, searchTerm, filterType, sourceFilter])

  // Handle discount selection
  const handleSelectDiscount = useCallback((discount) => {
    // Validate active/valid and item-level applicability
    if (!isDiscountValid(discount)) {
      toast.error('Cannot select an inactive or expired discount')
      return
    }
    if (discount.applies_to !== APPLIES_TO.ITEM) {
      toast.error('This discount cannot be applied to a single product (applies to order-level)')
      return
    }
    setSelectedDiscount(discount)
  }, [])

  // Handle linking discount to listing
  const handleLinkDiscount = useCallback(async () => {
    if (!selectedDiscount || !listing) {
      toast.error('Please select a discount')
      return
    }

    setIsLinking(true)

    try {
      const result = await linkDiscountToListings(
        selectedDiscount.id,
        [listing.id]
      )

      if (result.success) {
        toast.success(`Discount "${selectedDiscount.discount_name}" linked to "${listing.title}"`)
        onSuccess?.()
        onClose()
      } else {
        toast.error(result.error || 'Failed to link discount')
      }
    } catch (error) {
      console.error('Error linking discount:', error)
      toast.error('Failed to link discount')
    } finally {
      setIsLinking(false)
    }
  }, [selectedDiscount, listing, linkDiscountToListings, onSuccess, onClose])

  // Handle unlinking discount from listing
  const handleUnlinkDiscount = useCallback(async () => {
    // Determine discount id to unlink: selected or currentLinked
    const discountId = selectedDiscount?.id || currentLinkedDiscountId;
    if (!discountId || !listing) {
      toast.error('No discount selected to unlink');
      return;
    }

    if (!window.confirm(`Remove discount from "${listing.title}"?`)) return;

    setIsLinking(true);
    try {
      const result = await unlinkDiscountFromListings(discountId, [listing.id]);

      if (result.success) {
        toast.success('Discount unlinked successfully');
        onSuccess?.();
        onClose();
      } else {
        toast.error(result.error || 'Failed to unlink discount');
      }
    } catch (error) {
      console.error('Error unlinking discount:', error);
      toast.error('Failed to unlink discount');
    } finally {
      setIsLinking(false);
    }
  }, [selectedDiscount, currentLinkedDiscountId, listing, unlinkDiscountFromListings, onSuccess, onClose]);

  // Handle clear selection
  const handleClearSelection = useCallback(() => {
    setSelectedDiscount(null)
  }, [])

  // Handle updating the linked discount (replace existing linked discount with selected)
  const handleUpdateLinked = useCallback(async () => {
    if (!selectedDiscount || !currentLinkedDiscountId || !listing) {
      toast.error('Select a discount to update the linked discount');
      return;
    }

    setIsLinking(true);
    try {
      // First link the new discount
      const linkResult = await linkDiscountToListings(selectedDiscount.id, [listing.id]);
      if (!linkResult.success) {
        toast.error(linkResult.error || 'Failed to link new discount');
        return;
      }

      // Then remove the previous link
      const unlinkResult = await unlinkDiscountFromListings(currentLinkedDiscountId, [listing.id]);
      if (!unlinkResult.success) {
        // The new discount is linked but old unlink failed — inform user
        toast.success('New discount linked, but failed to remove previous link');
        console.error('Failed to unlink previous discount after linking new one:', unlinkResult);
        onSuccess?.();
        onClose();
        return;
      }

      toast.success('Linked discount updated successfully');
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Error updating linked discount:', error);
      toast.error('Failed to update linked discount');
    } finally {
      setIsLinking(false);
    }
  }, [selectedDiscount, currentLinkedDiscountId, listing, linkDiscountToListings, unlinkDiscountFromListings, onSuccess, onClose]);

  // Handle close
  const handleClose = useCallback(() => {
    setSearchTerm('')
    setFilterType('all')
    setSourceFilter('all')
    setSelectedDiscount(null)
    onClose()
  }, [onClose])

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Link Discount to Product</DialogTitle>
          <DialogDescription>
            Select a discount offer to apply to <strong>{listing?.title}</strong>
          </DialogDescription>
        </DialogHeader>

        {/* Source filter tabs */}
        <div className="flex gap-0 border-b pt-2">
          {[
            { value: 'all', label: 'All' },
            { value: 'manual', label: 'Manual' },
            { value: 'event', label: 'Event', icon: true },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setSourceFilter(tab.value)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                sourceFilter === tab.value
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon && <Award className="w-3.5 h-3.5 inline mr-1 text-amber-500" />}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search and Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {/* Search input */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Type filter */}
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value={DISCOUNT_TYPES.PERCENTAGE}>Percentage</SelectItem>
              <SelectItem value={DISCOUNT_TYPES.FIXED}>Fixed Amount</SelectItem>
              <SelectItem value={DISCOUNT_TYPES.FREE_SHIPPING}>Free Shipping</SelectItem>
              <SelectItem value={DISCOUNT_TYPES.BOGO}>BOGO</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Selected discount preview */}
        {selectedDiscount && (
          <div className="bg-primary/5 border border-primary rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Check className="h-5 w-5 text-primary" />
              <div>
                <p className="font-semibold text-sm">
                  {selectedDiscount.discount_name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDiscountDisplay(selectedDiscount, 0, currency).display}
                  {selectedDiscount.discount_code && ` • Code: ${selectedDiscount.discount_code}`}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearSelection}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Results info */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {isLoadingDiscounts 
              ? 'Loading discounts...' 
              : `${filteredDiscounts.length} discount${filteredDiscounts.length !== 1 ? 's' : ''} found`
            }
          </span>
          {searchTerm && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSearchTerm('')}
            >
              Clear search
            </Button>
          )}
        </div>

        {/* Discounts Grid */}
        <div className="flex-1 overflow-y-auto pr-2">
          {isLoadingDiscounts ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-48 rounded-lg" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-12 w-12 text-destructive mb-4" />
              <p className="text-foreground font-medium mb-2">Failed to load discounts</p>
              <p className="text-sm text-muted-foreground mb-4">{error}</p>
              <Button onClick={() => getShopDiscounts(shopId)}>
                Try Again
              </Button>
            </div>
          ) : filteredDiscounts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Tag className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-foreground font-medium mb-2">
                {searchTerm ? 'No discounts match your search' : 'No discounts available'}
              </p>
              <p className="text-sm text-muted-foreground">
                {searchTerm 
                  ? 'Try adjusting your search terms or filters' 
                  : 'Create a discount offer to get started'
                }
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDiscounts.map(discount => (
                <DiscountCard
                  key={discount.id}
                  discount={discount}
                  isSelected={selectedDiscount?.id === discount.id}
                  onSelect={handleSelectDiscount}
                  currentLinkedDiscountId={currentLinkedDiscountId}
                />
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isLinking}
          >
            Cancel
          </Button>

          {/* If the selected discount is the one currently linked, show Unlink */}
          {selectedDiscount?.id === currentLinkedDiscountId && (
            <Button
              variant="destructive"
              onClick={handleUnlinkDiscount}
              disabled={isLinking}
            >
              {isLinking ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Working...
                </>
              ) : (
                <>
                  <X className="h-4 w-4 mr-2" />
                  Unlink
                </>
              )}
            </Button>
          )}

          {/* If there's already a linked discount and the user selected a different one, show Update */}
          {currentLinkedDiscountId && selectedDiscount && selectedDiscount.id !== currentLinkedDiscountId && (
            <Button
              onClick={handleUpdateLinked}
              disabled={isLinking}
            >
              {isLinking ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4 mr-2" />
                  Update Linked
                </>
              )}
            </Button>
          )}

          {/* Default: Link new discount (only show when listing has no linked discount) */}
          {!currentLinkedDiscountId && (
            <Button
              onClick={handleLinkDiscount}
              disabled={!selectedDiscount || isLinking}
            >
              {isLinking ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Linking...
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4 mr-2" />
                  Link Discount
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

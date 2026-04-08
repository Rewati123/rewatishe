/**
 * DiscountList Component
 * Display and manage shop discounts with filtering, sorting, and bulk actions
 * Using Shadcn UI components
 */

import { useState, useEffect } from 'react'
import useShopStore from '@/stores/shopStore'
import { getCurrentShopUtils } from '@/lib/utils/currentShopUtils'
import { 
  Search, Filter, Plus, Edit2, Trash2, Eye, EyeOff, 
  MoreVertical, RefreshCw, Percent, Calendar, Award, Lock,
  ExternalLink,
} from 'lucide-react'
import useDiscountStore from '@/stores/orders/discountStore'
import { 
  DISCOUNT_TYPES, 
  APPLIES_TO, 
} from '@/lib/schemas/discounts-schema.js'
import { formatDiscountDisplay } from '@/lib/utils/orders/discountUtils'

// Shadcn UI Components
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export default function DiscountList({ 
  shopId,
  onCreate,
  onEdit,
  onViewDetails
}) {
  const { currentShop } = useShopStore()
  const shopUtils = getCurrentShopUtils(currentShop)
  const currency = shopUtils.currencySymbol
  
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDiscounts, setSelectedDiscounts] = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [sourceFilter, setSourceFilter] = useState('all') // 'all' | 'manual' | 'event'

  const {
    discounts,
    isLoadingDiscounts,
    pagination,
    filters,
    error,
    getShopDiscounts,
    deleteDiscountProfile,
    bulkUpdateDiscountStatus,
    bulkDeleteDiscounts,
    setFilters,
    setPage,
  } = useDiscountStore()

  useEffect(() => {
    if (shopId) {
      loadDiscounts()
    }
  }, [shopId, filters, pagination.page, sourceFilter])

  const loadDiscounts = () => {
    getShopDiscounts(shopId, {
      ...filters,
      search: searchTerm,
      page: pagination.page,
      source: sourceFilter !== 'all' ? sourceFilter : undefined,
    })
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setFilters({ search: searchTerm })
    setPage(1)
  }

  const handleFilterChange = (key, value) => {
    setFilters({ [key]: value })
    setPage(1)
  }

  const handleDelete = async (discountId) => {
    if (window.confirm('Are you sure you want to delete this discount?')) {
      const result = await deleteDiscountProfile(discountId)
      if (result.success) {
        loadDiscounts()
      }
    }
  }

  const handleBulkActivate = async () => {
    if (selectedDiscounts.length === 0) return
    const result = await bulkUpdateDiscountStatus(selectedDiscounts, true)
    if (result.success) {
      setSelectedDiscounts([])
      loadDiscounts()
    }
  }

  const handleBulkDeactivate = async () => {
    if (selectedDiscounts.length === 0) return
    const result = await bulkUpdateDiscountStatus(selectedDiscounts, false)
    if (result.success) {
      setSelectedDiscounts([])
      loadDiscounts()
    }
  }

  const handleBulkDelete = async () => {
    if (selectedDiscounts.length === 0) return
    if (window.confirm(`Delete ${selectedDiscounts.length} discounts? This cannot be undone.`)) {
      const result = await bulkDeleteDiscounts(selectedDiscounts)
      if (result.success) {
        setSelectedDiscounts([])
        loadDiscounts()
      }
    }
  }

  const toggleSelection = (discountId) => {
    setSelectedDiscounts(prev =>
      prev.includes(discountId)
        ? prev.filter(id => id !== discountId)
        : [...prev, discountId]
    )
  }

  const toggleSelectAll = () => {
    if (selectedDiscounts.length === discounts.length) {
      setSelectedDiscounts([])
    } else {
      setSelectedDiscounts(discounts.map(d => d.id))
    }
  }

  const getDiscountDisplay = (discount) => {
    const display = formatDiscountDisplay(discount, 0, currency)
    return display.display_value
  }

  const getStatusBadge = (discount) => {
    const now = new Date()
    const validUntil = discount.valid_until ? new Date(discount.valid_until) : null
    const validFrom = new Date(discount.valid_from)

    if (!discount.is_active) {
      return <Badge variant="secondary">Inactive</Badge>
    }
    if (validUntil && validUntil < now) {
      return <Badge variant="destructive">Expired</Badge>
    }
    if (validFrom > now) {
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Scheduled</Badge>
    }
    return <Badge variant="default" className="bg-green-50 text-green-700 border-green-200">Active</Badge>
  }

  // ─── Shared action menu (used in both table row and mobile card) ────────────
  const DiscountActions = ({ discount }) => {
    const isEventDiscount = discount.source === 'event'
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onViewDetails?.(discount)}>
            <Eye className="w-4 h-4 mr-2" />
            View Details
          </DropdownMenuItem>
          {isEventDiscount ? (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="block">
                    <DropdownMenuItem disabled className="text-gray-400 cursor-not-allowed opacity-60">
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p className="max-w-xs text-xs">This is a Sale Event discount. You cannot update or delete it after enrolling in the offer.</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="block">
                    <DropdownMenuItem disabled className="text-gray-400 cursor-not-allowed opacity-60">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p className="max-w-xs text-xs">This is a Sale Event discount. You cannot update or delete it after enrolling in the offer.</p>
                </TooltipContent>
              </Tooltip>
            </>
          ) : (
            <>
              <DropdownMenuItem onClick={() => onEdit?.(discount)}>
                <Edit2 className="w-4 h-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => handleDelete(discount.id)}
                className="text-red-600 focus:text-red-600"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  const LoadingSkeleton = () => (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      ))}
    </div>
  )

  // ─── Mobile card view (< md) ────────────────────────────────────────────────
  const MobileDiscountCard = ({ discount }) => {
    const isEventDiscount = discount.source === 'event'
    const eventOffer = discount.event_offers
    const saleEvent = eventOffer?.sale_events

    return (
      <div className={`p-4 border-b last:border-b-0 ${isEventDiscount ? 'bg-amber-50/30' : ''}`}>
        <div className="flex items-start justify-between gap-2">
          {/* Left: checkbox + name */}
          <div className="flex items-start gap-3 min-w-0">
            <Checkbox
              checked={selectedDiscounts.includes(discount.id)}
              onCheckedChange={() => toggleSelection(discount.id)}
              disabled={isEventDiscount}
              className="mt-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-medium text-gray-900 text-sm leading-snug truncate">
                {discount.discount_name}
              </p>
              {isEventDiscount && saleEvent && (
                <p className="text-xs text-amber-700 font-medium mt-0.5 flex items-center gap-1">
                  <Award className="w-3 h-3 shrink-0" />
                  <span className="truncate">{saleEvent.event_name}</span>
                </p>
              )}
              {discount.description && (
                <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                  {discount.description}
                </p>
              )}
            </div>
          </div>
          {/* Right: action menu */}
          <div className="shrink-0">
            <DiscountActions discount={discount} />
          </div>
        </div>

        {/* Meta row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 pl-7">
          {/* Source badge */}
          {isEventDiscount ? (
            <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs font-medium">
              <Award className="w-3 h-3 mr-1" />
              Event
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs text-gray-600">
              Manual
            </Badge>
          )}

          {/* Status */}
          {getStatusBadge(discount)}

          {/* Discount value */}
          <span className={`text-sm font-semibold ${
            discount.discount_type === 'bogo' ? 'text-purple-600' : 'text-blue-600'
          }`}>
            {getDiscountDisplay(discount)}
          </span>

          {/* Code */}
          {discount.discount_code ? (
            <code className="px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono">
              {discount.discount_code}
            </code>
          ) : (
            <span className="text-xs text-gray-400">Auto-apply</span>
          )}
        </div>

        {/* Footer row */}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pl-7 text-xs text-gray-500">
          {/* Usage */}
          <span>
            Used: <span className="font-medium text-gray-700">{discount.total_uses || 0}</span>
            {discount.max_uses_total && (
              <span> / {discount.max_uses_total}</span>
            )}
          </span>
          {/* Validity */}
          {discount.valid_until ? (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Expires {new Date(discount.valid_until).toLocaleDateString()}
            </span>
          ) : (
            <span className="text-gray-400">No expiry</span>
          )}
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider>
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-semibold text-gray-900">
            Discounts & Promotional Offers
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Manage discounts and promotional campaigns for your shop.
          </p>
        </div>
        <Button
          onClick={() => onCreate?.()}
          size="sm"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm w-fit self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Create Discount
        </Button>
      </div>

      {/* Source filter tabs */}
      <div className="flex gap-1 border-b pb-0 overflow-x-auto">
        {[
          { value: 'all', label: 'All Discounts' },
          { value: 'manual', label: 'Manual' },
          { value: 'event', label: 'Event Discounts' },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setSourceFilter(tab.value)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              sourceFilter === tab.value
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.value === 'event' && <Award className="w-3.5 h-3.5 inline mr-1 text-amber-500" />}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <form onSubmit={handleSearch} className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name or code..."
                  className="pl-10"
                />
              </div>
            </form>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </Button>
            <Button
              variant="outline"
              onClick={loadDiscounts}
              disabled={isLoadingDiscounts}
              size="icon"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingDiscounts ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select
                  value={filters.active_only ? 'active' : 'all'}
                  onValueChange={(value) => handleFilterChange('active_only', value === 'active')}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="active">Active Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Type</label>
                <Select
                  value={filters.discount_type || 'all'}
                  onValueChange={(value) => handleFilterChange('discount_type', value === 'all' ? null : value)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value={DISCOUNT_TYPES.PERCENTAGE}>Percentage</SelectItem>
                    <SelectItem value={DISCOUNT_TYPES.FIXED}>Fixed Amount</SelectItem>
                    <SelectItem value={DISCOUNT_TYPES.BOGO}>BOGO</SelectItem>
                    <SelectItem value={DISCOUNT_TYPES.FREE_SHIPPING}>Free Shipping</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Applies To</label>
                <Select
                  value={filters.applies_to || 'all'}
                  onValueChange={(value) => handleFilterChange('applies_to', value === 'all' ? null : value)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Scopes</SelectItem>
                    <SelectItem value={APPLIES_TO.ORDER}>Entire Order</SelectItem>
                    <SelectItem value={APPLIES_TO.ITEM}>Specific Items</SelectItem>
                    <SelectItem value={APPLIES_TO.CATEGORY}>Categories</SelectItem>
                    <SelectItem value={APPLIES_TO.SHIPPING}>Shipping</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Sort By</label>
                <Select
                  value={filters.sort_by || 'created_at'}
                  onValueChange={(value) => handleFilterChange('sort_by', value)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created_at">Created Date</SelectItem>
                    <SelectItem value="discount_name">Name</SelectItem>
                    <SelectItem value="total_uses">Usage Count</SelectItem>
                    <SelectItem value="valid_until">Expiry Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {selectedDiscounts.length > 0 && (
        <Alert className="bg-blue-50 border-blue-200">
          <AlertDescription>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium text-blue-900">
                {selectedDiscounts.length} discount{selectedDiscounts.length > 1 ? 's' : ''} selected
              </span>
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleBulkActivate} size="sm" className="bg-green-600 hover:bg-green-700">
                  <Eye className="w-4 h-4 mr-1" />
                  Activate
                </Button>
                <Button onClick={handleBulkDeactivate} size="sm" variant="secondary">
                  <EyeOff className="w-4 h-4 mr-1" />
                  Deactivate
                </Button>
                <Button onClick={handleBulkDelete} size="sm" variant="destructive">
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Discount Table / Cards */}
      <Card>
        <CardContent className="p-0">

          {/* ── MOBILE card layout (hidden on md+) ── */}
          <div className="md:hidden">
            {isLoadingDiscounts ? (
              <div className="p-4 space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <div className="flex gap-2">
                      <Skeleton className="h-5 w-16" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                  </div>
                ))}
              </div>
            ) : discounts.length === 0 ? (
              <div className="py-12 text-center text-gray-500">
                <Percent className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                <p className="font-medium text-sm">No discounts found</p>
                <p className="text-xs mt-1">
                  {sourceFilter === 'event'
                    ? 'No event discounts found. Join a sale event to receive event discounts.'
                    : 'Create your first discount to get started'}
                </p>
              </div>
            ) : (
              <>
                {/* Select-all bar */}
                <div className="flex items-center gap-3 px-4 py-2.5 border-b bg-gray-50/60">
                  <Checkbox
                    checked={selectedDiscounts.length === discounts.length && discounts.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                  <span className="text-xs text-gray-500 font-medium">Select all</span>
                </div>
                {discounts.map((discount) => (
                  <MobileDiscountCard key={discount.id} discount={discount} />
                ))}
              </>
            )}
          </div>

          {/* ── DESKTOP table layout (hidden below md) ── */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      checked={selectedDiscounts.length === discounts.length && discounts.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  {/* Fixed widths on tight columns, min-w on name to keep it readable */}
                  <TableHead className="min-w-[160px]">Discount</TableHead>
                  <TableHead className="w-24">Source</TableHead>
                  <TableHead className="w-32">Code</TableHead>
                  <TableHead className="w-28">Value</TableHead>
                  <TableHead className="w-20">Usage</TableHead>
                  <TableHead className="w-24">Status</TableHead>
                  <TableHead className="w-28">Validity</TableHead>
                  <TableHead className="w-12 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingDiscounts ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      <div className="flex items-center justify-center gap-2 text-gray-500">
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Loading discounts...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : discounts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-32 text-center">
                      <div className="text-gray-500">
                        <Percent className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                        <p className="font-medium">No discounts found</p>
                        <p className="text-sm mt-1">
                          {sourceFilter === 'event'
                            ? 'No event discounts found. Join a sale event to receive event discounts.'
                            : 'Create your first discount to get started'}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  discounts.map((discount) => {
                    const isEventDiscount = discount.source === 'event'
                    const eventOffer = discount.event_offers
                    const saleEvent = eventOffer?.sale_events

                    return (
                      <TableRow key={discount.id} className={`hover:bg-gray-50/50 ${isEventDiscount ? 'bg-amber-50/30' : ''}`}>
                        <TableCell>
                          <Checkbox
                            checked={selectedDiscounts.includes(discount.id)}
                            onCheckedChange={() => toggleSelection(discount.id)}
                            disabled={isEventDiscount}
                          />
                        </TableCell>
                        <TableCell className="max-w-[220px]">
                          <div>
                            <p className="font-medium text-gray-900 truncate">{discount.discount_name}</p>
                            {isEventDiscount && saleEvent && (
                              <p className="text-xs text-amber-700 font-medium mt-0.5 flex items-center gap-1">
                                <Award className="w-3 h-3 shrink-0" />
                                <span className="truncate">{saleEvent.event_name}</span>
                              </p>
                            )}
                            {discount.description && (
                              <p className="text-sm text-gray-500 truncate">
                                {discount.description}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {isEventDiscount ? (
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs font-medium whitespace-nowrap">
                              <Award className="w-3 h-3 mr-1" />
                              Event
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs text-gray-600">
                              Manual
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {discount.discount_code ? (
                            <code className="px-2 py-1 bg-gray-100 rounded text-sm font-mono block truncate max-w-[110px]">
                              {discount.discount_code}
                            </code>
                          ) : (
                            <span className="text-sm text-gray-400">Auto-apply</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className={`font-medium ${
                            discount.discount_type === 'bogo' ? 'text-purple-600' : 'text-blue-600'
                          }`}>
                            {getDiscountDisplay(discount)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p className="font-medium">{discount.total_uses || 0}</p>
                            {discount.max_uses_total && (
                              <p className="text-gray-500">of {discount.max_uses_total}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(discount)}
                        </TableCell>
                        <TableCell className="text-sm text-gray-600 whitespace-nowrap">
                          {discount.valid_until ? (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4 shrink-0" />
                              {new Date(discount.valid_until).toLocaleDateString()}
                            </div>
                          ) : (
                            <span className="text-gray-400">No expiry</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DiscountActions discount={discount} />
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>

        </CardContent>
      </Card>

      {/* Pagination */}
      {pagination.total_pages > 1 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-sm text-gray-600">
                Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                {pagination.total} discounts
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setPage(pagination.page - 1)}
                      className={pagination.page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  {[...Array(pagination.total_pages)].map((_, i) => (
                    <PaginationItem key={i + 1}>
                      <PaginationLink
                        onClick={() => setPage(i + 1)}
                        isActive={pagination.page === i + 1}
                        className="cursor-pointer"
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setPage(pagination.page + 1)}
                      className={pagination.page === pagination.total_pages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
    </TooltipProvider>
  )
}
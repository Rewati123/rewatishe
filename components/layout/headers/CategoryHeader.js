'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowLeft, Search, Filter, Grid, List, Heart, ShoppingCart, Bell, ChevronDown, User } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import GlobalSearchBar from '@/components/search/GlobalSearchBar'
import NotificationIcon from './NotificationIcon'
import CartSidebar from '@/components/cart-sidebar'
import WishlistSidebar from '@/components/wishlist-sidebar'
import NotificationSidebar from '@/components/notification-sidebar'
import LoginModal from '@/components/login-modal'
import UserMenu from '@/components/user-menu'
import { useAuth } from '@/hooks/useAuth'
import { useStoreStats, useUnreadCounts } from '@/stores/realtime-store-provider'


const CategoryHeader = ({
  categoryName,
  itemCount = 0,
  viewMode = 'grid',
  onViewModeChange,
  onSearch,
  filters = {
    priceRange: [0, 10000],
    rating: [],
    itemType: [],
    tags: [],
    featured: null,
    sortBy: 'featured',
  },
  onFiltersChange,
  availableTags = [],
  availableCategories = [],
  variantOptions = {},
  onSortChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showCartSidebar, setShowCartSidebar] = useState(false)
  const [showWishlistSidebar, setShowWishlistSidebar] = useState(false)
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false)
  const [showAccountDropdown, setShowAccountDropdown] = useState(false)
  const router = useRouter()
  const { isAuthenticated, isLoading } = useAuth()
  const storeStats = useStoreStats()
  const unreadCounts = useUnreadCounts()
  const cartItemCount = storeStats.cart?.count || 0
  const wishlistItemCount = storeStats.wishlist?.count || 0

  const updateFilter = (key, value) => {
    const newFilters = { ...filters, [key]: value }
    onFiltersChange?.(newFilters)
  }

  const clearAllFilters = () => {
    const clearedFilters = {
      priceRange: [0, 10000],
      rating: [],
      itemType: [],
      tags: [],
      featured: null,
      sortBy: 'featured',
    }
    onFiltersChange?.(clearedFilters)
  }

  const handleSearchSubmit = () => {
    if (searchQuery.trim()) {
      onSearch?.(searchQuery.trim())
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearchSubmit()
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      {/* Desktop Layout */}
      <div className="hidden md:flex items-center justify-between h-14">
        {/* Left */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-gray-900 truncate">{categoryName}</h1>
            {itemCount > 0 && (
              <p className="text-sm text-gray-600 truncate">{itemCount} items</p>
            )}
          </div>
        </div>

        {/* Middle - Search */}
        <div className="flex-1 mx-3">
          <div className="relative">
            <GlobalSearchBar compact placeholder={`Search in ${categoryName}...`} showDropdownOnEmpty={false} />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {/* Sort */}
          {/* <Select
            value={filters.sortBy}
            onValueChange={(value) => {
              updateFilter('sortBy', value)
              onSortChange?.(value)
            }}
          >
            <SelectTrigger className="w-40 h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="price-low">Price: Low to High</SelectItem>
              <SelectItem value="price-high">Price: High to Low</SelectItem>
              <SelectItem value="rating">Customer Rating</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
            </SelectContent>
          </Select> */}

          {/* Filter */}
          <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="flex items-center gap-2 px-3 h-10">
                <Filter className="w-4 h-4" />
                <span>Filter</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>

              <div className="space-y-6 mt-6">
                {/* Price Range */}
                <div>
                  <h3 className="font-medium mb-3">Price Range</h3>
                  <Slider
                    value={filters.priceRange}
                    onValueChange={(value) => updateFilter('priceRange', value)}
                    max={10000}
                    step={100}
                    className="mb-2"
                  />
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>₹{filters.priceRange[0]}</span>
                    <span>₹{filters.priceRange[1]}</span>
                  </div>
                </div>

                {/* Item Type */}
                <div>
                  <h3 className="font-medium mb-3">Item Type</h3>
                  <div className="space-y-2">
                    {['product', 'service'].map((type) => (
                      <div key={type} className="flex items-center space-x-2">
                        <Checkbox
                          id={type}
                          checked={filters.itemType.includes(type)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              updateFilter('itemType', [...filters.itemType, type])
                            } else {
                              updateFilter(
                                'itemType',
                                filters.itemType.filter((t) => t !== type)
                              )
                            }
                          }}
                        />
                        <label htmlFor={type} className="text-sm capitalize">
                          {type}s
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rating */}
                <div>
                  <h3 className="font-medium mb-3">Customer Rating</h3>
                  <div className="space-y-2">
                    {[4, 3, 2, 1].map((rating) => (
                      <div key={rating} className="flex items-center space-x-2">
                        <Checkbox
                          id={`rating-${rating}`}
                          checked={filters.rating.includes(rating)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              updateFilter('rating', [...filters.rating, rating])
                            } else {
                              updateFilter(
                                'rating',
                                filters.rating.filter((r) => r !== rating)
                              )
                            }
                          }}
                        />
                        <label
                          htmlFor={`rating-${rating}`}
                          className="text-sm flex items-center"
                        >
                          {'★'.repeat(rating)} & Up
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Categories */}
                {availableCategories.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-3">Categories</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {availableCategories.slice(0, 12).map((cat) => (
                        <div key={cat.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`cat-${cat.id}`}
                            checked={filters.categories.includes(cat.id)}
                            onCheckedChange={(checked) => {
                              const next = checked
                                ? [...filters.categories, cat.id]
                                : filters.categories.filter((c) => c !== cat.id)
                              updateFilter('categories', next)
                            }}
                          />
                          <label htmlFor={`cat-${cat.id}`} className="text-sm">
                            {cat.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Variants */}
                {Object.keys(variantOptions).length > 0 && (
                  <div>
                    <h3 className="font-medium mb-3">Variants</h3>
                    <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                      {Object.entries(variantOptions).slice(0, 4).map(([name, values]) => (
                        <div key={name}>
                          <p className="text-sm font-medium mb-2">{name}</p>
                          <div className="grid grid-cols-2 gap-2">
                            {values.slice(0, 10).map((val) => {
                              const selected = (filters.variants?.[name] || []).includes(val)
                              return (
                                <label key={`${name}-${val}`} className={`text-xs border rounded px-2 py-1 cursor-pointer ${selected ? 'bg-blue-50 border-blue-400' : 'bg-gray-50'}`}>
                                  <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={selected}
                                    onChange={(e) => {
                                      const current = filters.variants?.[name] || []
                                      const nextVals = e.target.checked
                                        ? [...current, val]
                                        : current.filter((v) => v !== val)
                                      updateFilter('variants', { ...filters.variants, [name]: nextVals })
                                    }}
                                  />
                                  {val}
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tags */}
                {availableTags.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-3">Tags</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {availableTags.slice(0, 10).map((tag) => (
                        <div key={tag} className="flex items-center space-x-2">
                          <Checkbox
                            id={tag}
                            checked={filters.tags.includes(tag)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateFilter('tags', [...filters.tags, tag])
                              } else {
                                updateFilter(
                                  'tags',
                                  filters.tags.filter((t) => t !== tag)
                                )
                              }
                            }}
                          />
                          <label htmlFor={tag} className="text-sm">
                            {tag}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}



                {/* Clear */}
                <Button variant="outline" className="w-full" onClick={clearAllFilters}>
                  Clear All Filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          {/* View Mode */}
          <div className="flex border rounded-md">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange?.('grid')}
              className="p-2 rounded-r-none border-0"
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange?.('list')}
              className="p-2 rounded-l-none border-0"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>

          {/* Wishlist */}
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setShowWishlistSidebar(true)}
            className="flex flex-col items-center gap-1 py-2 px-3 hover:bg-gray-100 relative min-w-[70px]"
          >
            <Heart className="w-6 h-6" />
            <span className="text-xs font-medium">Wishlist</span>
            {wishlistItemCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500">
                {wishlistItemCount > 99 ? '99+' : wishlistItemCount}
              </Badge>
            )}
          </Button>

          {/* Cart */}
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setShowCartSidebar(true)}
            className="flex flex-col items-center gap-1 py-2 px-3 hover:bg-gray-100 relative min-w-[70px]"
          >
            <ShoppingCart className="w-6 h-6" />
            <span className="text-xs font-medium">Cart</span>
            {cartItemCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-brand">
                {cartItemCount > 99 ? '99+' : cartItemCount}
              </Badge>
            )}
          </Button>

          {/* Notifications */}
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setShowNotificationSidebar(true)}
            className="flex flex-col items-center gap-1 py-2 px-3 hover:bg-gray-100 relative min-w-[70px]"
          >
            <Bell className="w-6 h-6" />
            <span className="text-xs font-medium">Notifications</span>
            {unreadCounts.notifications > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-brand">
                {unreadCounts.notifications > 99 ? '99+' : unreadCounts.notifications}
              </Badge>
            )}
          </Button>

          {/* Auth Section */}
          {!isAuthenticated ? (
            <div className="relative">
              <button
                onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                className="text-sm hover:bg-muted/50 flex flex-col items-start leading-tight p-2 rounded-lg transition-all duration-200 min-w-0"
                disabled={isLoading}
              >
                <span className="text-xs text-muted-foreground">Hello, sign in</span>
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-foreground text-xs truncate">Account</span>
                  <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${showAccountDropdown ? "rotate-180" : ""}`} />
                </div>
              </button>

              {showAccountDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowAccountDropdown(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white border rounded-lg shadow-xl z-50 overflow-hidden">
                    <div className="p-6">
                      <div className="text-center mb-6">
                        <h3 className="text-lg font-semibold mb-1 text-gray-900">Welcome To SHEconomy</h3>
                        <p className="text-sm text-gray-600">Sign In To Access Your Account</p>
                      </div>
                      <div className="space-y-4">
                        <button
                          onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
                          className="w-full h-12 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                        >
                          Sign In
                        </button>
                        <div className="text-center">
                          <p className="text-sm text-gray-600 mb-3">New To SHEconomy?</p>
                          <button
                            onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
                            className="w-full h-12 border-2 border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold rounded-lg transition-all duration-200"
                          >
                            Create Account
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <UserMenu />
          )}
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="md:hidden">
        {/* Top Row */}
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.back()}
              className="p-2 hover:bg-gray-100 flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>

            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-semibold text-gray-900 truncate">{categoryName}</h1>
              {itemCount > 0 && (
                <p className="text-sm text-gray-600 truncate">{itemCount} items</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowWishlistSidebar(true)}
              className="flex flex-col items-center gap-1 py-2 px-2 hover:bg-gray-100 relative min-w-[60px]"
            >
              <Heart className="w-6 h-6" />
              <span className="text-xs font-medium">Wishlist</span>
              {wishlistItemCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500">
                  {wishlistItemCount > 9 ? '9+' : wishlistItemCount}
                </Badge>
              )}
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowCartSidebar(true)}
              className="flex flex-col items-center gap-1 py-2 px-2 hover:bg-gray-100 relative min-w-[60px]"
            >
              <ShoppingCart className="w-6 h-6" />
              <span className="text-xs font-medium">Cart</span>
              {cartItemCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-brand">
                  {cartItemCount > 9 ? '9+' : cartItemCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="flex items-center gap-3 h-12 px-4 border-t border-gray-100">
          <div className="flex-1 relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder={`Search in ${categoryName}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                className={`pl-10 pr-4 h-9 border-2 transition-colors ${
                  isSearchFocused ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-50'
                }`}
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('')
                    onSearch?.('')
                  }}
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 p-1 h-7 w-7"
                >
                  ✕
                </Button>
              )}
            </div>
          </div>

          {/* Mobile Filter */}
          <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2 px-3 h-9 flex-shrink-0"
              >
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">Filter</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="space-y-6 mt-6">
                <div>
                  <h3 className="font-medium mb-3">Price Range</h3>
                  <Slider
                    value={filters.priceRange}
                    onValueChange={(value) => updateFilter('priceRange', value)}
                    max={10000}
                    step={100}
                    className="mb-2"
                  />
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>₹{filters.priceRange[0]}</span>
                    <span>₹{filters.priceRange[1]}</span>
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-3">Item Type</h3>
                  <div className="space-y-2">
                    {['product', 'service'].map((type) => (
                      <div key={type} className="flex items-center space-x-2">
                        <Checkbox
                          id={`m-${type}`}
                          checked={filters.itemType.includes(type)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              updateFilter('itemType', [...filters.itemType, type])
                            } else {
                              updateFilter('itemType', filters.itemType.filter((t) => t !== type))
                            }
                          }}
                        />
                        <label htmlFor={`m-${type}`} className="text-sm capitalize">
                          {type}s
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-3">Customer Rating</h3>
                  <div className="space-y-2">
                    {[4, 3, 2, 1].map((rating) => (
                      <div key={rating} className="flex items-center space-x-2">
                        <Checkbox
                          id={`m-rating-${rating}`}
                          checked={filters.rating.includes(rating)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              updateFilter('rating', [...filters.rating, rating])
                            } else {
                              updateFilter('rating', filters.rating.filter((r) => r !== rating))
                            }
                          }}
                        />
                        <label htmlFor={`m-rating-${rating}`} className="text-sm flex items-center">
                          {'★'.repeat(rating)} & Up
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Categories */}
                {availableCategories.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-3">Categories</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {availableCategories.slice(0, 12).map((cat) => (
                        <div key={cat.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`m-cat-${cat.id}`}
                            checked={filters.categories.includes(cat.id)}
                            onCheckedChange={(checked) => {
                              const next = checked
                                ? [...filters.categories, cat.id]
                                : filters.categories.filter((c) => c !== cat.id)
                              updateFilter('categories', next)
                            }}
                          />
                          <label htmlFor={`m-cat-${cat.id}`} className="text-sm">
                            {cat.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Variants */}
                {Object.keys(variantOptions).length > 0 && (
                  <div>
                    <h3 className="font-medium mb-3">Variants</h3>
                    <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                      {Object.entries(variantOptions).slice(0, 4).map(([name, values]) => (
                        <div key={`m-${name}`}>
                          <p className="text-sm font-medium mb-2">{name}</p>
                          <div className="grid grid-cols-2 gap-2">
                            {values.slice(0, 10).map((val) => {
                              const selected = (filters.variants?.[name] || []).includes(val)
                              return (
                                <label key={`m-${name}-${val}`} className={`text-xs border rounded px-2 py-1 cursor-pointer ${selected ? 'bg-blue-50 border-blue-400' : 'bg-gray-50'}`}>
                                  <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={selected}
                                    onChange={(e) => {
                                      const current = filters.variants?.[name] || []
                                      const nextVals = e.target.checked
                                        ? [...current, val]
                                        : current.filter((v) => v !== val)
                                      updateFilter('variants', { ...filters.variants, [name]: nextVals })
                                    }}
                                  />
                                  {val}
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {availableTags.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-3">Tags</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {availableTags.slice(0, 10).map((tag) => (
                        <div key={tag} className="flex items-center space-x-2">
                          <Checkbox
                            id={`m-${tag}`}
                            checked={filters.tags.includes(tag)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateFilter('tags', [...filters.tags, tag])
                              } else {
                                updateFilter('tags', filters.tags.filter((t) => t !== tag))
                              }
                            }}
                          />
                          <label htmlFor={`m-${tag}`} className="text-sm">
                            {tag}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}



                <Button variant="outline" className="w-full" onClick={clearAllFilters}>
                  Clear All Filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          {/* View Mode */}
          <div className="flex border rounded-md flex-shrink-0">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange?.('grid')}
              className="p-1.5 rounded-r-none border-0"
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange?.('list')}
              className="p-1.5 rounded-l-none border-0"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Modals and Sidebars */}
      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
      <CartSidebar isOpen={showCartSidebar} onClose={() => setShowCartSidebar(false)} />
      <WishlistSidebar isOpen={showWishlistSidebar} onClose={() => setShowWishlistSidebar(false)} />
      <NotificationSidebar isOpen={showNotificationSidebar} onClose={() => setShowNotificationSidebar(false)} />
    </header>
  )
}

export default CategoryHeader

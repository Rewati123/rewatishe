/**
 * PromotionalMediaFilters Component
 * Filter controls for promotional media
 */

"use client"

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Video, Package, Grid3x3 } from 'lucide-react'

export default function PromotionalMediaFilters({ filter, onFilterChange }) {
  return (
    <Tabs value={filter} onValueChange={onFilterChange} className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="all" className="flex items-center gap-2">
          <Grid3x3 className="h-4 w-4" />
          <span className="hidden sm:inline">All Media</span>
          <span className="sm:hidden">All</span>
        </TabsTrigger>
        <TabsTrigger value="shop_video" className="flex items-center gap-2">
          <Video className="h-4 w-4" />
          <span className="hidden sm:inline">Shop Videos</span>
          <span className="sm:hidden">Shop</span>
        </TabsTrigger>
        <TabsTrigger value="product_video" className="flex items-center gap-2">
          <Package className="h-4 w-4" />
          <span className="hidden sm:inline">Product Videos</span>
          <span className="sm:hidden">Product</span>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

"use client"

import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/**
 * Base Product Card Component with consistent sizing
 * Ensures all product cards have the same dimensions and layout structure
 */
export function ProductCardBase({ 
  children, 
  className = "", 
  contentClassName = "",
  imageSlot,
  contentHeight = "h-48"
}) {
  return (
    <Card className={cn("group hover:shadow-lg transition-all duration-300 bg-white", className)}>
      <div className="relative">
        {/* Standardized Image Container */}
        <div className="relative aspect-square overflow-hidden rounded-t-lg">
          {imageSlot}
        </div>

        {/* Standardized Content Container */}
        <CardContent className={cn("p-4 flex flex-col", contentHeight, contentClassName)}>
          {children}
        </CardContent>
      </div>
    </Card>
  )
}

/**
 * Product Card Title with consistent height
 */
export function ProductCardTitle({ children, className = "", href, onClick }) {
  const titleContent = (
    <h3 className={cn(
      "font-medium text-gray-900 text-sm leading-5 mb-2 line-clamp-2 transition-colors flex-shrink-0 h-10",
      className
    )}>
      {require('@/lib/utils/text-case').toTitleCaseStrict(typeof children === 'string' ? children : String(children ?? ''))}
    </h3>
  )

  if (href) {
    return (
      <a href={href} onClick={onClick} className="hover:text-brand transition-colors">
        {titleContent}
      </a>
    )
  }

  return titleContent
}

/**
 * Product Card Actions with consistent positioning
 */
export function ProductCardActions({ children, className = "" }) {
  return (
    <div className={cn("mt-auto", className)}>
      {children}
    </div>
  )
}

/**
 * Card height constants for consistency
 */
export const CARD_HEIGHTS = {
  compact: "h-40",    // For compact layouts
  standard: "h-48",   // Standard product cards
  service: "h-52",    // Service cards with more content
  extended: "h-56"    // Cards with lots of metadata
}

/**
 * Standard card wrapper with consistent dimensions
 */
export function StandardCardWrapper({ children, type = "standard", className = "" }) {
  const height = CARD_HEIGHTS[type] || CARD_HEIGHTS.standard
  
  return (
    <div className={cn("w-full", className)}>
      <Card className="group hover:shadow-lg transition-all duration-300 bg-white h-full">
        <div className="relative h-full flex flex-col">
          {/* Image area */}
          <div className="relative aspect-square overflow-hidden rounded-t-lg flex-shrink-0">
            {children.image}
          </div>
          
          {/* Content area with fixed height */}
          <CardContent className={cn("p-4 flex flex-col", height)}>
            {/* Title with fixed height */}
            <div className="flex-shrink-0 h-10 mb-2">
              {children.title}
            </div>
            
            {/* Flexible content area */}
            <div className="flex-1 flex flex-col justify-between">
              <div className="flex-1">
                {children.content}
              </div>
              
              {/* Actions always at bottom */}
              <div className="mt-auto">
                {children.actions}
              </div>
            </div>
          </CardContent>
        </div>
      </Card>
    </div>
  )
}

export default ProductCardBase

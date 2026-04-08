/**
 * ConvertedPrice Component
 * Advanced price display with automatic currency conversion
 * Shows prices in user's local currency with option to show original
 */

"use client";

import { useState, useEffect } from 'react';
import { useConvertedPrice } from '@/hooks/useCurrencyConversion';
import { getCurrencySymbol, formatCurrency } from '@/lib/utils/price-utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

/**
 * ConvertedPrice Component
 * Displays price with automatic conversion to user's currency
 * 
 * @param {number} price - Price to display
 * @param {string} shopCurrency - Original shop currency
 * @param {Object} options - Display options
 */
export function ConvertedPrice({ 
  price, 
  shopCurrency,
  className = "",
  showOriginal = false,
  showBoth = false,
  showTooltip = true,
  size = 'base',
  minimumFractionDigits = 0,
  maximumFractionDigits = 2
}) {
  const { convertedPrice, isConverting, userCurrency } = useConvertedPrice(
    price, 
    shopCurrency,
    { showOriginal: true, autoDetect: true }
  );

  // Size classes
  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl'
  };

  // Show loading state
  if (isConverting || !convertedPrice) {
    return (
      <span className={`${sizeClasses[size]} ${className}`}>
        {formatCurrency(price, shopCurrency, { 
          minimumFractionDigits, 
          maximumFractionDigits 
        })}
      </span>
    );
  }

  // No conversion needed
  if (!convertedPrice.needsConversion) {
    return (
      <span className={`${sizeClasses[size]} ${className}`}>
        {formatCurrency(price, shopCurrency, { 
          minimumFractionDigits, 
          maximumFractionDigits 
        })}
      </span>
    );
  }

  // Format converted price
  const convertedFormatted = formatCurrency(
    convertedPrice.convertedAmount,
    convertedPrice.targetCurrency,
    { minimumFractionDigits, maximumFractionDigits }
  );

  const originalFormatted = convertedPrice.originalFormatted || 
    formatCurrency(price, shopCurrency, { minimumFractionDigits, maximumFractionDigits });

  // Show both prices
  if (showBoth) {
    return (
      <span className={`${className}`}>
        <span className={`font-bold ${sizeClasses[size]}`}>
          {convertedFormatted}
        </span>
        <span className={`text-gray-500 ml-2 ${sizeClasses[size === 'xs' ? 'xs' : 'sm']}`}>
          (≈ {originalFormatted})
        </span>
      </span>
    );
  }

  // Show with tooltip
  if (showTooltip && showOriginal) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className={`${sizeClasses[size]} ${className} cursor-help`}>
              {convertedFormatted}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">
              Original: {originalFormatted}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Just show converted price
  return (
    <span className={`${sizeClasses[size]} ${className}`} title={showOriginal ? `Original: ${originalFormatted}` : undefined}>
      {convertedFormatted}
    </span>
  );
}

/**
 * PriceDisplay Component
 * Displays price with optional sale price and discount
 * Includes automatic currency conversion
 */
export function PriceDisplay({
  price,
  salePrice,
  shopCurrency,
  className = "",
  showDiscount = true,
  size = 'base',
  layout = 'horizontal' // 'horizontal' or 'vertical'
}) {
  const hasDiscount = salePrice && parseFloat(salePrice) < parseFloat(price);
  const displayPrice = hasDiscount ? salePrice : price;
  const originalPrice = hasDiscount ? price : null;

  // Calculate discount percentage
  const discountPercent = hasDiscount 
    ? Math.round(((parseFloat(price) - parseFloat(salePrice)) / parseFloat(price)) * 100)
    : 0;

  const sizeClasses = {
    xs: { main: 'text-xs', secondary: 'text-xs', badge: 'text-xs px-1 py-0.5' },
    sm: { main: 'text-sm', secondary: 'text-xs', badge: 'text-xs px-1.5 py-0.5' },
    base: { main: 'text-base', secondary: 'text-sm', badge: 'text-xs px-2 py-1' },
    lg: { main: 'text-lg', secondary: 'text-sm', badge: 'text-sm px-2 py-1' },
    xl: { main: 'text-xl', secondary: 'text-base', badge: 'text-sm px-2.5 py-1' }
  };

  const sizes = sizeClasses[size] || sizeClasses.base;

  if (layout === 'vertical') {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        {/* Main Price */}
        <ConvertedPrice
          price={displayPrice}
          shopCurrency={shopCurrency}
          className={`font-bold text-gray-900 ${sizes.main}`}
          size={size}
        />

        {/* Original Price & Discount */}
        {hasDiscount && (
          <div className="flex items-center gap-2">
            <ConvertedPrice
              price={originalPrice}
              shopCurrency={shopCurrency}
              className={`text-gray-500 line-through ${sizes.secondary}`}
              size={size === 'xs' ? 'xs' : 'sm'}
            />
            {showDiscount && discountPercent > 0 && (
              <span className={`bg-red-100 text-red-700 font-semibold rounded ${sizes.badge}`}>
                -{discountPercent}%
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Horizontal layout (default)
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Main Price */}
      <ConvertedPrice
        price={displayPrice}
        shopCurrency={shopCurrency}
        className={`font-bold text-gray-900 ${sizes.main}`}
        size={size}
      />

      {/* Original Price */}
      {hasDiscount && originalPrice && (
        <ConvertedPrice
          price={originalPrice}
          shopCurrency={shopCurrency}
          className={`text-gray-500 line-through ${sizes.secondary}`}
          size={size === 'xs' ? 'xs' : 'sm'}
        />
      )}

      {/* Discount Badge */}
      {hasDiscount && showDiscount && discountPercent > 0 && (
        <span className={`bg-red-100 text-red-700 font-semibold rounded ${sizes.badge}`}>
          -{discountPercent}%
        </span>
      )}
    </div>
  );
}

/**
 * CurrencyIndicator Component
 * Shows a small indicator of which currency is being displayed
 */
export function CurrencyIndicator({ currency, className = "" }) {
  if (!currency) return null;

  const symbol = getCurrencySymbol(currency);

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs ${className}`}>
      <span className="font-semibold">{symbol}</span>
      <span className="uppercase">{currency}</span>
    </span>
  );
}

export default ConvertedPrice;

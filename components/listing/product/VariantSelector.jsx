"use client";

import { useState, useEffect, useCallback } from 'react';
import { Badge } from "@/components/ui/badge";
import { useCurrencyConversion } from '@/hooks/useCurrencyConversion';

/**
 * Interactive variant selector component
 * Groups variants by variation_name and allows selection
 */
export function VariantSelector({ 
  variations = [], 
  basePrice = 0, 
  currency = 'INR',
  onVariantChange,
  defaultVariant = null 
}) {
  const [selectedVariant, setSelectedVariant] = useState(null);
  // Local cache for converted prices: key -> convertedAmount
  const [convertedPrices, setConvertedPrices] = useState({});

  const { userCurrency, formatPrice, convertPrice, isDetecting } = useCurrencyConversion();

  // Group variations by variation_name (e.g., Color, Size, Material)
  const groupedVariations = variations.reduce((groups, variation) => {
    const name = variation.variation_name;
    if (!groups[name]) {
      groups[name] = [];
    }
    groups[name].push(variation);
    return groups;
  }, {});

  const variantGroups = Object.keys(groupedVariations);

  // Set default variant (first available variant)
  useEffect(() => {
    if (variations.length > 0 && !selectedVariant) {
      const firstVariant = defaultVariant || variations.find(v => v.is_available) || variations[0];
      setSelectedVariant(firstVariant);
      if (onVariantChange) {
        onVariantChange(firstVariant);
      }
    }
  }, [variations, defaultVariant, selectedVariant, onVariantChange]);

  const handleVariantSelection = (variant) => {
    setSelectedVariant(variant);
    if (onVariantChange) {
      onVariantChange(variant);
    }
  };

  const calculatePrice = (variant) => {
    if (!variant) return basePrice;
    return basePrice + (variant.price_adjustment || 0);
  };

  // Convert and cache a single variant's shop price -> user currency
  const ensureConverted = useCallback(async (variant) => {
    if (!variant) return;
    const shopPrice = calculatePrice(variant);
    const key = `${variant.id}_${shopPrice}`;
    // if already converted or currencies match, skip
    if (convertedPrices[key] || currency === userCurrency) return;

    try {
      const converted = await convertPrice(shopPrice, currency);
      setConvertedPrices((prev) => ({ ...prev, [key]: converted }));
    } catch (err) {
      // hook already logs errors; noop here
    }
  }, [convertPrice, convertedPrices, currency, userCurrency]);

  // Pre-warm conversion cache for the visible variants (non-blocking)
  useEffect(() => {
    if (!variations || variations.length === 0) return;
    variations.forEach((v) => {
      // fire and forget
      ensureConverted(v);
    });
  }, [variations, ensureConverted]);

  const getVariantKey = (variant) => {
    return `${variant.variation_name}-${variant.variation_value}`;
  };

  // If no variations, return null
  if (!variations || variations.length === 0) {
    return null;
  }

  // Single variation - show as info
  if (variations.length === 1) {
    const variant = variations[0];
    const shopPrice = calculatePrice(variant);
    const key = `${variant.id}_${shopPrice}`;
    const converted = convertedPrices[key];

    return (
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Product Details</h3>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">{variant.variation_name}:</span>
          <Badge variant="outline">{variant.variation_value}</Badge>
          <span className="text-sm text-gray-600">
            ({converted ? formatPrice(converted, userCurrency) : formatPrice(shopPrice, currency)})
          </span>
        </div>
        {variant.stock && (
          <p className="text-xs text-gray-500 mt-1">{variant.stock} in stock</p>
        )}
      </div>
    );
  }

  return (
    <div className="mb-6 space-y-4">
      <h3 className="text-sm font-medium text-gray-700">Select Options</h3>
      
      {/* Render each variation group */}
      {variantGroups.map((groupName) => (
        <div key={groupName} className="space-y-2">
          <label className="text-sm font-medium text-gray-600">{groupName}</label>
          <div className="flex flex-wrap gap-2">
            {groupedVariations[groupName].map((variant) => {
              const isSelected = selectedVariant && getVariantKey(selectedVariant) === getVariantKey(variant);
              const isAvailable = variant.is_available && (variant.stock === null || variant.stock > 0);

              const shopPrice = calculatePrice(variant);
              const key = `${variant.id}_${shopPrice}`;
              const converted = convertedPrices[key];

              return (
                <button
                  key={variant.id}
                  onClick={() => isAvailable && handleVariantSelection(variant)}
                  disabled={!isAvailable}
                  className={`
                    px-3 py-2 text-sm border rounded-lg transition-colors
                    ${isSelected 
                      ? 'bg-brand text-white border-brand' 
                      : isAvailable 
                        ? 'bg-white text-gray-700 border-gray-300 hover:border-gray-400' 
                        : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                    }
                  `}
                >
                  <div className="flex flex-col items-center">
                    <span>{variant.variation_value}</span>
                    <span className={`text-xs ${isSelected ? 'text-white/80' : 'text-gray-500'}`}>
                      {converted ? formatPrice(converted, userCurrency) : formatPrice(shopPrice, currency)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Selected variant summary */}
      {selectedVariant && (
        <div className="p-3 bg-blue-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Selected:</span>
              <Badge variant="outline">
                {selectedVariant.variation_name}: {selectedVariant.variation_value}
              </Badge>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-gray-900">
                {(() => {
                  const shopPrice = calculatePrice(selectedVariant);
                  const key = `${selectedVariant.id}_${shopPrice}`;
                  const converted = convertedPrices[key];
                  return converted ? formatPrice(converted, userCurrency) : formatPrice(shopPrice, currency);
                })()}
              </div>
              <div className="text-xs text-gray-600">
                Price for this variant
              </div>
            </div>
          </div>
          
          {/* Stock info */}
          {selectedVariant.stock !== null && (
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-blue-200">
              <span className="text-sm text-gray-600">Stock:</span>
              <span className={`text-sm font-medium ${
                selectedVariant.stock > 10 ? 'text-green-600' :
                selectedVariant.stock > 0 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {selectedVariant.stock > 0 ? `${selectedVariant.stock} available` : 'Out of stock'}
              </span>
            </div>
          )}

          {/* SKU info */}
          {selectedVariant.sku && (
            <div className="flex items-center justify-between mt-1">
              <span className="text-sm text-gray-600">SKU:</span>
              <span className="text-sm font-mono text-gray-800">{selectedVariant.sku}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

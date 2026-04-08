"use client";

import React from "react";
import { getCurrencySymbol } from "@/lib/utils/shop-utils";

/**
 * PricingAndInventory Component
 * Pricing and inventory fields for all listing types
 */
const PricingAndInventory = ({
  formData,
  onFieldChange,
  onFieldsChange,
  validationErrors = {},
  isDisabled = false,
  shopData = null,
}) => {
  const handleChange = (field, value) => {
    onFieldChange(field, value);
  };

  // Get currency symbol and code from shop data or default to INR
  const currencyCode = shopData?.shop_currency || shopData?.currency || "INR";
  const currencySymbol = getCurrencySymbol(currencyCode);

  const isPhysical = formData.listing_type === "physical";
  const isDigital = formData.listing_type === "digital";
  const isService = formData.listing_type === "service";

  return (
    <div className="space-y-6">
      {/* Price */}
      <div>
        <label
          htmlFor="price"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Price ({currencyCode}) * {isService && "(per session)"}
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-500 sm:text-sm">{currencySymbol}</span>
          </div>
          <input
            type="number"
            id="price"
            value={formData.price || ""}
            onChange={(e) =>
              handleChange("price", parseFloat(e.target.value) || "")
            }
            placeholder="0.00"
            disabled={isDisabled}
            min="0"
            step="0.01"
            className={`w-full pl-8 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
              validationErrors.price
                ? "border-red-300 bg-red-50"
                : "border-gray-300"
            }`}
          />
        </div>
        {validationErrors.price && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.price}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          {isService
            ? "Price per booking session"
            : isDigital
            ? "One-time purchase price for digital product"
            : "Price per unit"}
        </p>
      </div>

      {/* Quantity (different meaning per type) */}
      <div>
        <label
          htmlFor="quantity"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          {isService
            ? "Available Sessions"
            : isDigital
            ? "License Quantity"
            : "Quantity Available"}{" "}
          *
        </label>
        <input
          type="number"
          id="quantity"
          value={formData.quantity || 1}
          onChange={(e) =>
            handleChange("quantity", parseInt(e.target.value) || 1)
          }
          placeholder="1"
          disabled={isDisabled}
          min="1"
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.quantity
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
        />
        {validationErrors.quantity && (
          <p className="mt-1 text-sm text-red-600">
            {validationErrors.quantity}
          </p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          {isService
            ? "How many booking slots are available?"
            : isDigital
            ? "How many licenses/copies can be sold?"
            : "How many units are available for sale?"}
        </p>
      </div>

      {/* Pricing Options */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="text-sm font-medium text-gray-700 mb-3">
          Pricing Options
        </h3>
        <div className="space-y-3">
          {!isService && (
            <div className="flex items-center">
              <input
                type="checkbox"
                id="allow_offers"
                checked={formData.listing_metadata?.allow_offers || false}
                onChange={(e) =>
                  handleChange("listing_metadata", {
                    ...formData.listing_metadata,
                    allow_offers: e.target.checked,
                  })
                }
                disabled={isDisabled}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
              />
              <label
                htmlFor="allow_offers"
                className="ml-2 text-sm text-gray-700"
              >
                Accept offers from buyers
              </label>
            </div>
          )}

          <div className="flex items-center">
            <input
              type="checkbox"
              id="bulk_discount"
              checked={formData.listing_metadata?.bulk_discount || false}
              onChange={(e) =>
                handleChange("listing_metadata", {
                  ...formData.listing_metadata,
                  bulk_discount: e.target.checked,
                })
              }
              disabled={isDisabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label
              htmlFor="bulk_discount"
              className="ml-2 text-sm text-gray-700"
            >
              Offer bulk discounts
            </label>
          </div>

          {isService && (
            <div className="flex items-center">
              <input
                type="checkbox"
                id="package_deals"
                checked={formData.listing_metadata?.package_deals || false}
                onChange={(e) =>
                  handleChange("listing_metadata", {
                    ...formData.listing_metadata,
                    package_deals: e.target.checked,
                  })
                }
                disabled={isDisabled}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
              />
              <label
                htmlFor="package_deals"
                className="ml-2 text-sm text-gray-700"
              >
                Offer package deals (multiple sessions)
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Minimum Order Quantity */}
      {isPhysical && (
        <div>
          <label
            htmlFor="min_order_quantity"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Minimum Order Quantity
          </label>
          <input
            type="number"
            id="min_order_quantity"
            value={formData.listing_metadata?.min_order_quantity || 1}
            onChange={(e) =>
              handleChange("listing_metadata", {
                ...formData.listing_metadata,
                min_order_quantity: parseInt(e.target.value) || 1,
              })
            }
            placeholder="1"
            disabled={isDisabled}
            min="1"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
          />
          <p className="mt-1 text-sm text-gray-500">
            Minimum quantity customers must purchase
          </p>
        </div>
      )}

      {/* Special Pricing Notes */}
      <div>
        <label
          htmlFor="pricing_notes"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Pricing Notes
        </label>
        <textarea
          id="pricing_notes"
          rows={3}
          value={formData.listing_metadata?.pricing_notes || ""}
          onChange={(e) =>
            handleChange("listing_metadata", {
              ...formData.listing_metadata,
              pricing_notes: e.target.value,
            })
          }
          placeholder="Any special pricing information, discounts, or payment terms..."
          disabled={isDisabled}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none"
        />
        <p className="mt-1 text-sm text-gray-500">
          Additional pricing information for customers (optional)
        </p>
      </div>

      {/* Low Stock Warning (Physical products only) */}
      {isPhysical && (
        <div>
          <label
            htmlFor="low_stock_threshold"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Low Stock Alert Threshold
          </label>
          <input
            type="number"
            id="low_stock_threshold"
            value={formData.listing_metadata?.low_stock_threshold || 5}
            onChange={(e) =>
              handleChange("listing_metadata", {
                ...formData.listing_metadata,
                low_stock_threshold: parseInt(e.target.value) || 5,
              })
            }
            placeholder="5"
            disabled={isDisabled}
            min="0"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
          />
          <p className="mt-1 text-sm text-gray-500">
            Get notified when stock falls below this number
          </p>
        </div>
      )}
    </div>
  );
};

export default PricingAndInventory;

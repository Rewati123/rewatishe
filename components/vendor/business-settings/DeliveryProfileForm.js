/**
 * Delivery Profile Form Component
 * Updated for shipping_rate_type + fixed_fee DB schema
 * Profile Name input removed from UI
 */

"use client";

import React, { useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Package, Truck, Gift, DollarSign } from "lucide-react";
import ShippingZoneManager from "./ShippingZoneManager";

// Processing time options
const PROCESSING_TIME_OPTIONS = [
  { value: "1-3", label: "1-3 Days", min: 1, max: 3 },
  { value: "3-7", label: "3-7 Days", min: 3, max: 7 },
  { value: "7-12", label: "7-12 Days", min: 7, max: 12 },
];

// Shipping rate type options (DB field names)
const SHIPPING_RATE_TYPE_OPTIONS = [
  {
    value: "fixed",
    label: "Fixed Rate",
    description: "Single delivery fee for all orders",
  },
  {
    value: "variable",
    label: "Variable Rate",
    description: "Different fees based on zones/countries",
  },
];

export default function DeliveryProfileForm({
  formData,
  onInputChange,
  onShippingZonesChange,
  onSubmit,
  onCancel,
  isLoading = false,
  isEditing = false,
  errors = [],
  currency = "$",
  currencyCode = "USD",
  shopCountry = null,
}) {
  // Set default profile name and shipping rate type on mount
  useEffect(() => {
    if (!formData.profile_name) {
      onInputChange(
        "profile_name",
        isEditing ? formData.profile_name : "Shop Level Shipping"
      );
    }
    // Default to fixed mode if not set
    if (!formData.shipping_rate_type) {
      onInputChange("shipping_rate_type", "fixed");
    }
  }, [isEditing]);

  // Current shipping rate type (DB field)
  const shippingRateType = formData.shipping_rate_type || "fixed";

  // Calculate free shipping threshold from rates (where fee = 0) for variable mode
  const calculatedFreeShippingThreshold = useMemo(() => {
    if (shippingRateType === "fixed") {
      return formData.free_shipping_threshold;
    }
    const zones = formData.shipping_zones || [];
    for (const zone of zones) {
      if (zone.rates && zone.rates.length > 0) {
        const freeRate = zone.rates.find((rate) => rate.fee === 0);
        if (freeRate) {
          return freeRate.min_order;
        }
      }
    }
    return null;
  }, [
    formData.shipping_zones,
    formData.free_shipping_threshold,
    shippingRateType,
  ]);

  // Sync free_shipping_threshold to formData when calculated from variable rates
  useEffect(() => {
    if (
      shippingRateType === "variable" &&
      calculatedFreeShippingThreshold !== formData.free_shipping_threshold
    ) {
      onInputChange("free_shipping_threshold", calculatedFreeShippingThreshold);
    }
  }, [calculatedFreeShippingThreshold, shippingRateType]);

  // Handle shipping rate type change (DB field)
  const handleShippingRateTypeChange = (rateType) => {
    onInputChange("shipping_rate_type", rateType);

    if (rateType === "fixed") {
      // Clear variable rates and set up fixed mode structure
      const fixedZone = {
        zone: "shop",
        zone_name: "Shop Shipping",
        countries: [shopCountry || "IN"],
        rates: formData.fixed_fee
          ? [{ fee: formData.fixed_fee, min_order: 0, max_order: null }]
          : [],
      };
      onShippingZonesChange([fixedZone]);
    }
  };

  // Handle fixed fee change (DB field)
  const handleFixedFeeChange = (value) => {
    const fee = value === "" ? 0 : parseFloat(value) || 0;
    onInputChange("fixed_fee", fee);

    // Update shipping zones with fixed rate
    const fixedZone = {
      zone: "shop",
      zone_name: "Shop Shipping",
      countries: [shopCountry || "IN"],
      rates: [{ fee: fee, min_order: 0, max_order: null }],
    };
    onShippingZonesChange([fixedZone]);
  };

  // Handle free shipping threshold change for fixed mode
  const handleFreeThresholdChange = (value) => {
    const threshold = value === "" ? null : parseFloat(value) || null;
    onInputChange("free_shipping_threshold", threshold);

    // Update shipping zones to include free shipping rate if threshold is set
    const currentFee = formData.fixed_fee || 0;
    const rates = [
      {
        fee: currentFee,
        min_order: 0,
        max_order: threshold ? threshold - 0.01 : null,
      },
    ];

    if (threshold) {
      rates.push({ fee: 0, min_order: threshold, max_order: null });
    }

    const fixedZone = {
      zone: "shop",
      zone_name: "Shop Shipping",
      countries: [shopCountry || "IN"],
      rates: rates,
    };
    onShippingZonesChange([fixedZone]);
  };

  // Get current processing time value for dropdown
  const currentProcessingTime = useMemo(() => {
    const min = formData.processing_time_min;
    const max = formData.processing_time_max;
    const found = PROCESSING_TIME_OPTIONS.find(
      (opt) => opt.min === min && opt.max === max
    );
    return found ? found.value : "1-3";
  }, [formData.processing_time_min, formData.processing_time_max]);

  // Handle processing time change
  const handleProcessingTimeChange = (value) => {
    const option = PROCESSING_TIME_OPTIONS.find((opt) => opt.value === value);
    if (option) {
      onInputChange("processing_time_min", option.min);
      onInputChange("processing_time_max", option.max);
    }
  };

  // Helper function to check for field errors
  const hasFieldError = (fieldName) =>
    errors.some((error) =>
      error.toLowerCase().includes(fieldName.toLowerCase())
    );

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Shop Level Shipping Header */}
      <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-full bg-blue-100">
            <Truck className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-blue-900">
              {formData.profile_name || "Shop Level Shipping"}
            </h3>
            <p className="text-sm text-blue-700">
              Configure shipping rates for your store
            </p>
          </div>
        </div>

        {/* Shipping Rate Type Selection (DB field) */}
        <div className="space-y-2 mt-4">
          <Label className="text-blue-800">Shipping Rate Type *</Label>
          <Select
            value={shippingRateType}
            onValueChange={handleShippingRateTypeChange}
          >
            <SelectTrigger className="bg-white">
              <SelectValue placeholder="Select shipping type" />
            </SelectTrigger>
            <SelectContent>
              {SHIPPING_RATE_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex flex-col text-left">
                    <span>{option.label}</span>
                    <span className="text-xs text-gray-500">
                      {option.description}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-blue-600">
            {shippingRateType === "fixed"
              ? "Same delivery fee for all orders, with optional free shipping above a threshold"
              : "Different delivery fees based on zones/countries"}
          </p>
        </div>
      </div>

      {/* Fixed Mode - Simple Fee + Threshold */}
      {shippingRateType === "fixed" && (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-4">
              <div className="flex items-center space-x-2 mb-2">
                <DollarSign className="w-4 h-4 text-gray-600" />
                <Label className="font-medium">Fixed Shipping Rate</Label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Delivery Fee ({currency}) *</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Enter delivery fee"
                    value={formData.fixed_fee || ""}
                    onChange={(e) => handleFixedFeeChange(e.target.value)}
                    className={
                      hasFieldError("fixed fee") ? "border-red-500" : ""
                    }
                  />
                  <p className="text-xs text-gray-500">
                    Standard delivery charge for all orders
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">
                    Free Shipping Above ({currency})
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Optional - Leave empty for no free shipping"
                    value={formData.free_shipping_threshold || ""}
                    onChange={(e) => handleFreeThresholdChange(e.target.value)}
                  />
                  <p className="text-xs text-gray-500">
                    Orders above this value get free shipping
                  </p>
                </div>
              </div>

              {/* Display Summary */}
              <div className="mt-4 p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Summary:
                </p>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li className="flex items-center space-x-2">
                    <Package className="w-4 h-4 text-blue-500" />
                    <span>
                      Delivery fee: {currency} {formData.fixed_fee || 0}
                    </span>
                  </li>
                  {formData.free_shipping_threshold && (
                    <li className="flex items-center space-x-2">
                      <Gift className="w-4 h-4 text-green-500" />
                      <span>
                        Free shipping on orders above {currency}{" "}
                        {formData.free_shipping_threshold}
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Variable Mode - Rate Ranges */}
      {shippingRateType === "variable" && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center space-x-2">
            <Package className="w-5 h-5 text-gray-600" />
            <span>Shipping Zones & Rates</span>
          </h3>

          {/* Free Shipping Info */}
          <div className="flex items-center space-x-2 p-3 bg-green-50 rounded-md border border-green-200">
            {calculatedFreeShippingThreshold !== null ? (
              <>
                <Gift className="w-4 h-4 text-green-600" />
                <span className="text-green-700 font-medium">
                  Free shipping on orders above {currency}{" "}
                  {calculatedFreeShippingThreshold}
                </span>
              </>
            ) : (
              <span className="text-gray-500 text-sm">
                Add a rate with Fee = 0 to enable free shipping
              </span>
            )}
          </div>

          <ShippingZoneManager
            zones={formData.shipping_zones}
            onZonesChange={onShippingZonesChange}
            currency={currency}
            shopCountry={shopCountry}
          />
          {hasFieldError("shipping zone") && (
            <p className="text-red-500 text-sm">
              At least one shipping zone with rates must be configured
            </p>
          )}
        </div>
      )}

      {/* Processing Time */}
      <div className="space-y-2 p-1">
        <Label className="text-blue-800">Processing Time *</Label>
        <Select
          value={currentProcessingTime}
          onValueChange={handleProcessingTimeChange}
        >
          <SelectTrigger className="bg-white">
            <SelectValue placeholder="Select processing time" />
          </SelectTrigger>
          <SelectContent>
            {PROCESSING_TIME_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-blue-600">
          Time to prepare orders before shipping
        </p>
      </div>

      {/* Profile Settings Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">Profile Settings</h3>
        <div className="space-y-3">
          <SettingToggle
            id="is_default"
            label="Set as Default Profile"
            description="Make this the default shipping profile for new listings"
            checked={formData.is_default || false}
            onChange={(checked) => onInputChange("is_default", checked)}
          />
          <SettingToggle
            id="is_active"
            label="Active Profile"
            description="Profile is active and can be used for orders"
            checked={formData.is_active}
            onChange={(checked) => onInputChange("is_active", checked)}
          />
        </div>
      </div>

      {/* Form Errors */}
      {errors.length > 0 && <ErrorDisplay errors={errors} />}

      {/* Form Actions */}
      <FormActions
        onCancel={onCancel}
        isLoading={isLoading}
        isEditing={isEditing}
      />
    </form>
  );
}

// Reusable setting toggle component
function SettingToggle({ id, label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex-1">
        <Label htmlFor={id} className="font-medium cursor-pointer">
          {label}
        </Label>
        <p className="text-sm text-gray-600 mt-1">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

// Error display component
function ErrorDisplay({ errors }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-start space-x-2">
        <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-red-600 text-xs font-bold">!</span>
        </div>
        <div className="flex-1">
          <p className="text-red-800 font-medium text-sm mb-2">
            Please fix the following errors:
          </p>
          <ul className="text-red-700 text-sm space-y-1">
            {errors.map((error, index) => (
              <li key={index} className="flex items-start space-x-1">
                <span className="text-red-500 mt-1">•</span>
                <span>{error}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// Form actions component
function FormActions({ onCancel, isLoading, isEditing }) {
  return (
    <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={isLoading}
      >
        Cancel
      </Button>
      <Button type="submit" disabled={isLoading}>
        {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {isEditing ? "Update Profile" : "Create Profile"}
      </Button>
    </div>
  );
}

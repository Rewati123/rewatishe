/**
 * Shipping Zone Manager Component
 * Simplified shop-level shipping rates management
 */

"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  X,
  DollarSign,
  Gift,
  Package,
  Info,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { validateShippingRate } from "@/lib/utils/shippingZoneUtils";

export default function ShippingZoneManager({
  zones = [],
  onZonesChange,
  className = "",
  currency = "INR",
  shopCountry = null,
}) {
  const [newRate, setNewRate] = useState({
    fee: 0,
    min_order: 0,
    max_order: null,
  });

  const [errors, setErrors] = useState([]);
  const [suggestedMinOrder, setSuggestedMinOrder] = useState(0);
  const [suggestedMaxOrder, setSuggestedMaxOrder] = useState(null);

  // Initialize with a default zone if none exists
  useEffect(() => {
    if (zones.length === 0) {
      onZonesChange([
        {
          zone: "shop",
          zone_name: "Shop Shipping",
          countries: [shopCountry || "IN"],
          rates: [],
        },
      ]);
    }
  }, []);

  // Get the shop zone (first zone)
  const shopZone = zones[0] || { rates: [] };
  const rates = shopZone.rates || [];

  // Calculate suggested min and max orders based on where the new rate fits
  useEffect(() => {
    if (rates.length === 0) {
      setSuggestedMinOrder(0);
      setSuggestedMaxOrder(null);

      // Auto-fill the inputs with suggestions for empty state
      setNewRate((prev) => ({
        ...prev,
        min_order: 0,
        max_order: null,
      }));
      return;
    }

    // Sort rates by min_order
    const sortedRates = [...rates].sort((a, b) => a.min_order - b.min_order);

    // Find where the new rate would fit
    const newMin = newRate.min_order;

    // Find the rate that would come before and after this new rate
    let prevRate = null;
    let nextRate = null;

    for (let i = 0; i < sortedRates.length; i++) {
      const rate = sortedRates[i];
      if (rate.min_order <= newMin) {
        prevRate = rate;
      }
      if (rate.min_order > newMin) {
        nextRate = rate;
        break;
      }
    }

    // Calculate suggestions
    let newSuggestedMin = 0;
    let newSuggestedMax = null;

    if (prevRate && nextRate) {
      // Rate would be inserted in the middle
      newSuggestedMin = prevRate.max_order
        ? prevRate.max_order + 0.01
        : prevRate.min_order;
      newSuggestedMax = nextRate.min_order - 0.01;
    } else if (prevRate && !nextRate) {
      // Rate would be at the end
      newSuggestedMin = prevRate.max_order
        ? prevRate.max_order + 0.01
        : prevRate.min_order;
      newSuggestedMax = null;
    } else if (!prevRate && nextRate) {
      // Rate would be at the beginning
      newSuggestedMin = 0;
      newSuggestedMax = nextRate.min_order - 0.01;
    }

    setSuggestedMinOrder(newSuggestedMin);
    setSuggestedMaxOrder(newSuggestedMax);

    // Auto-fill the inputs with suggestions
    setNewRate((prev) => ({
      ...prev,
      min_order: newSuggestedMin,
      max_order: newSuggestedMax,
    }));
  }, [rates]); // Only recalculate when rates change

  // Validate rate ranges don't overlap
  const validateRateRanges = (ratesList) => {
    const rangeErrors = [];
    if (!ratesList || ratesList.length < 2) return rangeErrors;

    const sortedRates = [...ratesList].sort(
      (a, b) => a.min_order - b.min_order
    );

    for (let i = 0; i < sortedRates.length - 1; i++) {
      const current = sortedRates[i];
      const next = sortedRates[i + 1];

      if (current.max_order !== null && current.max_order !== undefined) {
        if (next.min_order <= current.max_order) {
          rangeErrors.push(
            `Rate ranges overlap: Max Order ${currency} ${current.max_order} conflicts with Min Order ${currency} ${next.min_order}. Use Max Order less than ${next.min_order}.`
          );
        }
      }
    }
    return rangeErrors;
  };

  // Validate the new rate against existing rates
  const validateNewRate = () => {
    const newErrors = [];

    if (rates.length > 0) {
      // Sort rates by min_order
      const sortedRates = [...rates].sort((a, b) => a.min_order - b.min_order);

      // Find where this new rate fits
      let prevRate = null;
      let nextRate = null;

      for (let i = 0; i < sortedRates.length; i++) {
        const rate = sortedRates[i];
        if (rate.min_order <= newRate.min_order) {
          prevRate = rate;
        }
        if (rate.min_order > newRate.min_order) {
          nextRate = rate;
          break;
        }
      }

      // Check against previous rate
      if (
        prevRate &&
        prevRate.max_order !== null &&
        prevRate.max_order !== undefined
      ) {
        if (newRate.min_order <= prevRate.max_order) {
          newErrors.push(
            `Min Order ${currency} ${newRate.min_order.toFixed(
              2
            )} must be greater than previous rate's Max Order ${currency} ${prevRate.max_order.toFixed(
              2
            )}`
          );
        }
      }

      // Check against next rate
      if (
        nextRate &&
        newRate.max_order !== null &&
        newRate.max_order !== undefined
      ) {
        if (newRate.max_order >= nextRate.min_order) {
          newErrors.push(
            `Max Order ${currency} ${newRate.max_order.toFixed(
              2
            )} must be less than next rate's Min Order ${currency} ${nextRate.min_order.toFixed(
              2
            )}`
          );
        }
      }

      // Prevent multiple free shipping rates that could overlap
      if (newRate.fee === 0) {
        const existingFreeRates = sortedRates.filter((rate) => rate.fee === 0);
        if (existingFreeRates.length > 0) {
          // Check if this free shipping rate would overlap with existing free shipping
          for (const freeRate of existingFreeRates) {
            const wouldOverlap =
              (newRate.max_order === null ||
                newRate.max_order >= freeRate.min_order) &&
              (freeRate.max_order === null ||
                freeRate.max_order >= newRate.min_order);

            if (wouldOverlap) {
              newErrors.push(
                `Cannot add overlapping free shipping rate. Existing free shipping covers ${currency} ${freeRate.min_order.toFixed(
                  2
                )} to ${
                  freeRate.max_order
                    ? currency + " " + freeRate.max_order.toFixed(2)
                    : "No limit"
                }.`
              );
              break;
            }
          }
        }
      }
    }

    return newErrors;
  };

  const handleAddRate = () => {
    // First validate basic rate requirements
    const validation = validateShippingRate(newRate);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    // Validate against existing rates
    const rateValidationErrors = validateNewRate();
    if (rateValidationErrors.length > 0) {
      setErrors(rateValidationErrors);
      return;
    }

    // Check for overlapping ranges in the new combined list
    const newRates = [...rates, { ...newRate }];
    const overlapErrors = validateRateRanges(newRates);

    if (overlapErrors.length > 0) {
      setErrors(overlapErrors);
      return;
    }

    // Update the zone with new rate
    const updatedZones =
      zones.length > 0
        ? zones.map((zone, index) =>
            index === 0 ? { ...zone, rates: newRates } : zone
          )
        : [
            {
              zone: "shop",
              zone_name: "Shop Shipping",
              countries: [shopCountry || "IN"],
              rates: newRates,
            },
          ];

    onZonesChange(updatedZones);
    // Reset to empty values instead of 0 to show placeholder
    setNewRate({
      fee: "",
      min_order: "",
      max_order: "",
    });
    setErrors([]);
  };

  const handleRemoveRate = (rateIndex) => {
    const updatedRates = rates.filter((_, i) => i !== rateIndex);
    const updatedZones = zones.map((zone, index) =>
      index === 0 ? { ...zone, rates: updatedRates } : zone
    );
    onZonesChange(updatedZones);
  };

  // Sort rates by min_order for display
  const sortedRates = [...rates].sort((a, b) => a.min_order - b.min_order);

  // Check if current inputs match suggestions
  const isMinOrderSuggested = newRate.min_order === suggestedMinOrder;
  const isMaxOrderSuggested = newRate.max_order === suggestedMaxOrder;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Add New Rate */}
      <Card>
        <CardContent className="p-4">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-2">
              <DollarSign className="w-4 h-4 text-gray-600" />
              <Label className="font-medium">Add Shipping Rate</Label>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 items-end p-2">
              <div>
                <Label className="text-xs">Fee ({currency}) *</Label>
                <div className="relative">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={newRate.fee}
                    onChange={(e) =>
                      setNewRate((prev) => ({
                        ...prev,
                        fee:
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value) || 0,
                      }))
                    }
                    className={newRate.fee === 0 ? "border-green-300" : ""}
                  />
                  {/* {newRate.fee === 0 && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <Gift className="w-4 h-4 text-green-600" />
                    </div>
                  )} */}
                </div>
                {/* {newRate.fee === 0 && (
                  <p className="text-xs text-green-600 mt-1 flex items-center">
                    <CheckCircle className="w-3 h-3 mr-1" /> Free shipping
                  </p>
                )} */}
              </div>
              <div>
                <Label className="text-xs">Min Order ({currency}) *</Label>
                <div className="relative">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={newRate.min_order}
                    onChange={(e) =>
                      setNewRate((prev) => ({
                        ...prev,
                        min_order:
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value) || 0,
                      }))
                    }
                    className={isMinOrderSuggested ? "border-blue-300" : ""}
                  />
                  {/* {isMinOrderSuggested && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <CheckCircle className="w-4 h-4 text-blue-600" />
                    </div>
                  )} */}
                </div>
                {/* {suggestedMinOrder !== null &&
                  suggestedMinOrder !== undefined && (
                    <p className="text-xs text-blue-600 mt-1 flex items-center">
                      <Info className="w-3 h-3 mr-1" />
                      Suggested value pre-filled
                    </p>
                  )} */}
              </div>
              <div>
                <Label className="text-xs">Max Order ({currency})</Label>
                <div className="relative">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder={
                      suggestedMaxOrder === null
                        ? "No limit"
                        : suggestedMaxOrder.toFixed(2)
                    }
                    value={
                      newRate.max_order === null || newRate.max_order === ""
                        ? ""
                        : newRate.max_order
                    }
                    onChange={(e) =>
                      setNewRate((prev) => ({
                        ...prev,
                        max_order:
                          e.target.value === ""
                            ? null
                            : parseFloat(e.target.value) || 0,
                      }))
                    }
                    className={isMaxOrderSuggested ? "border-blue-300" : ""}
                  />
                  {/* {isMaxOrderSuggested && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <CheckCircle className="w-4 h-4 text-blue-600" />
                    </div>
                  )} */}
                </div>
                {/* {suggestedMaxOrder !== null &&
                  suggestedMaxOrder !== undefined && (
                    <p className="text-xs text-blue-600 mt-1 flex items-center">
                      <Info className="w-3 h-3 mr-1" />
                      Suggested value pre-filled
                    </p>
                  )} */}
              </div>
              <div className="space-y-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddRate}
                  className="w-full"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add Rate
                </Button>
              </div>
            </div>

            {/* Rate Position Helper */}
            {rates.length > 0 && (
              <div className="text-xs text-gray-600 p-2 bg-blue-50 rounded border border-blue-100">
                <div className="flex items-start">
                  <Info className="w-3 h-3 mr-2 mt-0.5 flex-shrink-0 text-blue-600" />
                  <div>
                    <p className="font-medium text-blue-800 mb-1">
                      Rate Position Information:
                    </p>
                    <p className="mb-1">
                      This rate will be placed{" "}
                      {(() => {
                        const sorted = [...rates].sort(
                          (a, b) => a.min_order - b.min_order
                        );
                        const lastRate = sorted[sorted.length - 1];
                        const firstRate = sorted[0];

                        if (newRate.min_order < firstRate.min_order) {
                          return "at the beginning (before all existing rates)";
                        } else if (newRate.min_order > lastRate.min_order) {
                          return "at the end (after all existing rates)";
                        } else {
                          return "between existing rates";
                        }
                      })()}
                    </p>
                    {/* <div className="mt-2 p-2 bg-white rounded border">
                      <p className="font-medium text-blue-700 mb-1">
                        Quick Tips:
                      </p>
                      <ul className="space-y-1">
                        <li className="flex items-start">
                          <CheckCircle className="w-3 h-3 text-green-600 mr-1 mt-0.5 flex-shrink-0" />
                          <span>Blue checkmarks indicate suggested values</span>
                        </li>
                        <li className="flex items-start">
                          <Gift className="w-3 h-3 text-green-600 mr-1 mt-0.5 flex-shrink-0" />
                          <span>Green icon indicates free shipping</span>
                        </li>
                        <li className="flex items-start">
                          <AlertCircle className="w-3 h-3 text-amber-600 mr-1 mt-0.5 flex-shrink-0" />
                          <span>
                            Overlapping free shipping rates are not allowed
                          </span>
                        </li>
                      </ul>
                    </div> */}
                  </div>
                </div>
              </div>
            )}

            {errors.length > 0 && (
              <div className="text-red-600 text-sm space-y-1 mt-2">
                {errors.map((error, index) => (
                  <p key={index} className="flex items-start">
                    <AlertCircle className="w-4 h-4 mr-1 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Existing Rates */}
      {sortedRates.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <Label className="font-medium mb-3 block">Current Rates</Label>
            <div className="space-y-2">
              {sortedRates.map((rate, rateIndex) => (
                <div
                  key={rateIndex}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    rate.fee === 0
                      ? "bg-green-50 border border-green-200"
                      : "bg-gray-50"
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 text-sm w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <Package className="w-4 h-4 text-gray-500" />
                      <span className="font-medium whitespace-nowrap">
                        Fee: {currency} {parseFloat(rate.fee).toFixed(2)}
                      </span>
                      {rate.fee === 0 && (
                        <Badge
                          variant="outline"
                          className="bg-green-100 text-green-800 border-green-200 ml-1"
                        >
                          <Gift className="w-3 h-3 mr-1" />
                          Free Shipping
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <span className="whitespace-nowrap">Order Range:</span>
                      <span className="font-medium">
                        {currency} {parseFloat(rate.min_order).toFixed(2)}
                      </span>
                      <span>to</span>
                      <span className="font-medium">
                        {rate.max_order
                          ? `${currency} ${parseFloat(rate.max_order).toFixed(
                              2
                            )}`
                          : `No limit`}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ml-2 flex-shrink-0"
                    onClick={() => handleRemoveRate(rateIndex)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Rate Sequence Info */}
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-start">
                <Info className="w-4 h-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-blue-800 font-medium">
                    Rate Sequence Rules
                  </p>
                  <ul className="text-xs text-blue-700 mt-1 space-y-1">
                    <li>
                      • Rates are automatically sorted by minimum order value
                    </li>
                    <li>
                      • Each rate's Max Order must be less than the next rate's
                      Min Order
                    </li>
                    <li>• Overlapping free shipping rates are not allowed</li>
                    <li>• Last rate can have "No limit" as Max Order</li>
                    <li className="text-green-700 font-medium">
                      • Suggestions are pre-filled to prevent overlap
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {rates.length === 0 && (
        <div className="text-center p-6 border-2 border-dashed rounded-lg">
          <DollarSign className="w-10 h-10 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-600">No shipping rates configured</p>
          <p className="text-sm text-gray-500">
            Add your first rate above to get started
          </p>
        </div>
      )}
    </div>
  );
}

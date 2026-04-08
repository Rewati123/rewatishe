/**
 * Shipping Template Selector Modal
 * Modal to select pre-configured shipping templates by country
 */

"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Globe, Package, Zap, Gift, ChevronRight } from "lucide-react";
import shippingTemplates from "@/data/shipping-templates.json";

// Helper function to get currency symbol
const getCurrencySymbol = (currencyCode) => {
  const symbols = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
    AED: "د.إ",
    SGD: "S$",
    JPY: "¥",
    BRL: "R$",
  };
  return symbols[currencyCode] || currencyCode + " ";
};

export default function ShippingTemplateSelector({
  isOpen,
  onClose,
  onSelectTemplate,
  userCountry = null,
  shopCurrency = null,
  shopCurrencySymbol = null,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(userCountry || "IN");

  // Get the display currency - prioritize shop currency, then selected country's currency
  const selectedCountryData =
    shippingTemplates.shipping_templates_by_country[selectedCountry];
  const displayCurrency =
    shopCurrency || selectedCountryData?.currency || "USD";
  const displayCurrencySymbol =
    shopCurrencySymbol || getCurrencySymbol(displayCurrency);

  // Filter and sort countries
  const filteredCountries = useMemo(() => {
    const countries = Object.entries(
      shippingTemplates.shipping_templates_by_country
    ).filter(([countryCode, countryData]) => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        countryData.country_name.toLowerCase().includes(searchLower) ||
        countryCode.toLowerCase().includes(searchLower)
      );
    });

    // Sort: selected country first, then alphabetical
    return countries.sort(([codeA, dataA], [codeB, dataB]) => {
      if (codeA === selectedCountry) return -1;
      if (codeB === selectedCountry) return 1;
      return dataA.country_name.localeCompare(dataB.country_name);
    });
  }, [searchTerm, selectedCountry]);

  const currentCountryTemplates = useMemo(
    () =>
      shippingTemplates.shipping_templates_by_country[selectedCountry]
        ?.templates || [],
    [selectedCountry]
  );

  const handleTemplateSelect = (template) => {
    onSelectTemplate(template);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-4 sm:px-6 py-4 border-b flex-shrink-0">
          <DialogTitle className="flex items-center space-x-2">
            <Globe className="w-5 h-5 text-blue-600" />
            <span>Select Shipping Template</span>
          </DialogTitle>
          <DialogDescription>
            Choose a pre-configured shipping template for your delivery profile
          </DialogDescription>
        </DialogHeader>

        {/* Search Bar */}
        <div className="px-4 sm:px-6 py-3 border-b flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search by country name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-1 overflow-hidden min-h-0">
          {/* Country List - Mobile: Hidden, Desktop: Sidebar */}
          <div className="hidden sm:block w-56 lg:w-64 border-r overflow-hidden flex-shrink-0">
            <div className="h-full flex flex-col">
              <div className="px-4 py-3 border-b flex-shrink-0">
                <h3 className="text-sm font-medium text-gray-700">
                  Select Country
                </h3>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-2 space-y-1">
                  {filteredCountries.map(([countryCode, countryData]) => (
                    <button
                      key={countryCode}
                      onClick={() => setSelectedCountry(countryCode)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center justify-between transition-colors ${
                        selectedCountry === countryCode
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "hover:bg-gray-50 text-gray-700"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                            selectedCountry === countryCode
                              ? "bg-blue-100 text-blue-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {countryData.currency}
                        </div>
                        <span className="font-medium">
                          {countryData.country_name}
                        </span>
                      </div>
                      {selectedCountry === countryCode && (
                        <ChevronRight className="w-4 h-4 text-blue-600" />
                      )}
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>

          {/* Country Tabs - Mobile Only */}
          <div className="sm:hidden border-b">
            <Tabs
              value={selectedCountry}
              onValueChange={setSelectedCountry}
              className="w-full"
            >
              <ScrollArea className="w-full" orientation="horizontal">
                <TabsList className="inline-flex h-12 p-1 bg-transparent">
                  {filteredCountries.map(([countryCode, countryData]) => (
                    <TabsTrigger
                      key={countryCode}
                      value={countryCode}
                      className="flex items-center space-x-2 px-4 py-2 whitespace-nowrap data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border-blue-200"
                    >
                      <span className="text-xs font-medium">
                        {countryData.currency}
                      </span>
                      <span className="text-sm">
                        {countryData.country_name.length > 10
                          ? countryData.country_code
                          : countryData.country_name}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </ScrollArea>
            </Tabs>
          </div>

          {/* Templates Section */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-3 border-b flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="text-sm font-medium text-gray-900">
                  {shippingTemplates.shipping_templates_by_country[
                    selectedCountry
                  ]?.country_name || "Select Country"}
                </h3>
                <p className="text-xs text-gray-500">
                  {currentCountryTemplates.length} templates available
                </p>
              </div>
              <div className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded font-medium">
                Prices in {displayCurrencySymbol} ({displayCurrency})
              </div>
            </div>

            <ScrollArea className="flex-1 p-4 sm:p-6">
              {currentCountryTemplates.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {currentCountryTemplates.map((template) => (
                    <TemplateCard
                      key={template.template_id}
                      template={template}
                      templateCurrency={
                        shippingTemplates.shipping_templates_by_country[
                          selectedCountry
                        ].currency
                      }
                      displayCurrency={displayCurrency}
                      displayCurrencySymbol={displayCurrencySymbol}
                      onSelect={() => handleTemplateSelect(template)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <Globe className="w-12 h-12 text-gray-300 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No templates found
                  </h3>
                  <p className="text-sm text-gray-500 max-w-md">
                    {searchTerm
                      ? `No shipping templates found for "${searchTerm}". Try a different search term.`
                      : "No shipping templates available for this country."}
                  </p>
                </div>
              )}
            </ScrollArea>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-4 border-t flex-shrink-0">
          <div className="flex flex-col sm:flex-row items-center justify-between space-y-3 sm:space-y-0">
            <div className="text-sm text-gray-600">
              <span className="font-semibold text-blue-700">
                {displayCurrencySymbol} ({displayCurrency})
              </span>{" "}
              prices will be used in your delivery profile
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Template Card Component
function TemplateCard({
  template,
  templateCurrency,
  displayCurrency,
  displayCurrencySymbol,
  onSelect,
}) {
  const getIcon = (icon) => {
    switch (icon) {
      case "🚚":
        return <Package className="w-5 h-5 text-blue-500" />;
      case "⚡":
        return <Zap className="w-5 h-5 text-orange-500" />;
      case "🎁":
        return <Gift className="w-5 h-5 text-green-500" />;
      default:
        return <Package className="w-5 h-5 text-gray-500" />;
    }
  };

  const formatShippingFee = (fee) => {
    if (fee === 0) return "Free";
    return `${displayCurrencySymbol}${fee}`;
  };

  const formatThreshold = (value) => {
    return `${displayCurrencySymbol}${value}`;
  };

  const minFee = template.shipping_zones.reduce((min, zone) => {
    const zoneMin = Math.min(...zone.rates.map((rate) => rate.fee));
    return zoneMin < min ? zoneMin : min;
  }, Infinity);

  const maxFee = template.shipping_zones.reduce((max, zone) => {
    const zoneMax = Math.max(...zone.rates.map((rate) => rate.fee));
    return zoneMax > max ? zoneMax : max;
  }, 0);

  const deliveryDays = template.delivery_metadata.estimated_delivery_days;

  return (
    <div className="h-full flex flex-col border rounded-lg p-4 hover:border-blue-300 hover:bg-blue-50 transition-all duration-200 hover:shadow-sm group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-2">
          {getIcon(template.icon)}
          <h4 className="font-medium text-gray-900 text-sm sm:text-base">
            {template.profile_name}
          </h4>
        </div>
        <span className="text-xs font-medium bg-blue-100 text-blue-800 px-2 py-1 rounded whitespace-nowrap">
          {template.free_shipping_threshold > 0
            ? `Free > ${formatThreshold(template.free_shipping_threshold)}`
            : "No Free Shipping"}
        </span>
      </div>

      <p className="text-xs sm:text-sm text-gray-600 mb-3 flex-1">
        {template.description}
      </p>

      {/* Shipping Fee Range */}
      <div className="mb-3">
        <span className="text-xs text-gray-500">Shipping Fee:</span>
        <div className="flex items-center space-x-2 mt-1">
          <span className="font-semibold text-sm sm:text-base text-gray-900">
            {minFee === maxFee
              ? formatShippingFee(minFee)
              : `${formatShippingFee(minFee)} - ${formatShippingFee(maxFee)}`}
          </span>
          {minFee !== maxFee && minFee > 0 && (
            <span className="text-xs text-gray-500">(varies by region)</span>
          )}
        </div>
      </div>

      {/* Delivery Time */}
      <div className="mb-3">
        <span className="text-xs text-gray-500">Delivery Time:</span>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
          <span className="font-semibold text-sm sm:text-base text-gray-900">
            {deliveryDays === "1" || deliveryDays === "Same Day"
              ? deliveryDays === "Same Day"
                ? "Same day"
                : "Next day"
              : `${deliveryDays} days`}
          </span>
          <span className="text-xs text-gray-500">
            ({template.processing_time_min}-{template.processing_time_max} day
            processing)
          </span>
        </div>
      </div>

      {/* Carriers */}
      <div className="mb-4">
        <span className="text-xs text-gray-500">Carriers:</span>
        <div className="flex flex-wrap gap-1 mt-1">
          {template.delivery_metadata.carriers
            .slice(0, 2)
            .map((carrier, index) => (
              <span
                key={index}
                className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded"
              >
                {carrier}
              </span>
            ))}
          {template.delivery_metadata.carriers.length > 2 && (
            <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
              +{template.delivery_metadata.carriers.length - 2} more
            </span>
          )}
        </div>
      </div>

      {/* Select Button */}
      <div className="mt-auto pt-3 border-t border-gray-100">
        <Button
          size="sm"
          className="w-full"
          variant="outline"
          onClick={onSelect}
        >
          Select Template
        </Button>
      </div>
    </div>
  );
}

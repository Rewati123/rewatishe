/**
 * CurrencySettings Component
 * Allows users to configure their currency display preferences
 */

"use client";

import { useState, useEffect } from 'react';
import { Globe, Check, RefreshCw } from 'lucide-react';
import { useCurrency } from '@/components/providers/CurrencyProvider';
import { getSupportedCurrencies, getCurrencySymbol } from '@/lib/utils/price-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function CurrencySettings({ className = "" }) {
  const {
    userCurrency,
    userCountry,
    isDetecting,
    isAutoConvertEnabled,
    showOriginalPrices,
    setCurrency,
    toggleAutoConvert,
    toggleShowOriginal,
    resetToDetected
  } = useCurrency();

  const [availableCurrencies, setAvailableCurrencies] = useState([]);

  useEffect(() => {
    const currencies = getSupportedCurrencies();
    setAvailableCurrencies(currencies);
  }, []);

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5" />
          <CardTitle>Currency Preferences</CardTitle>
        </div>
        <CardDescription>
          Configure how prices are displayed based on your location
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Currency Selection */}
        <div className="space-y-2">
          <Label htmlFor="currency-select">Display Currency</Label>
          <div className="flex gap-2">
            <Select value={userCurrency} onValueChange={setCurrency}>
              <SelectTrigger id="currency-select" className="flex-1">
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {availableCurrencies.map((currency) => (
                  <SelectItem key={currency.code} value={currency.code}>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{currency.symbol}</span>
                      <span>{currency.code}</span>
                      <span className="text-gray-500 text-sm">- {currency.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              size="icon"
              onClick={resetToDetected}
              disabled={isDetecting}
              title="Detect from location"
            >
              <RefreshCw className={`w-4 h-4 ${isDetecting ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          {userCountry && (
            <p className="text-xs text-gray-500">
              Detected location: {userCountry}
            </p>
          )}
        </div>

        {/* Auto-conversion Toggle */}
        <div className="flex items-center justify-between space-x-2">
          <div className="space-y-0.5">
            <Label htmlFor="auto-convert">Auto-convert prices</Label>
            <p className="text-sm text-gray-500">
              Automatically convert prices to your currency
            </p>
          </div>
          <Switch
            id="auto-convert"
            checked={isAutoConvertEnabled}
            onCheckedChange={toggleAutoConvert}
          />
        </div>

        {/* Show Original Prices Toggle */}
        {isAutoConvertEnabled && (
          <div className="flex items-center justify-between space-x-2">
            <div className="space-y-0.5">
              <Label htmlFor="show-original">Show original prices</Label>
              <p className="text-sm text-gray-500">
                Display shop's original currency alongside converted price
              </p>
            </div>
            <Switch
              id="show-original"
              checked={showOriginalPrices}
              onCheckedChange={toggleShowOriginal}
            />
          </div>
        )}

        {/* Current Settings Display */}
        <div className="pt-4 border-t">
          <h4 className="text-sm font-medium mb-2">Current Settings</h4>
          <div className="space-y-1 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-600" />
              <span>
                Displaying prices in <strong>{getCurrencySymbol(userCurrency)} {userCurrency}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-600" />
              <span>
                Auto-conversion: <strong>{isAutoConvertEnabled ? 'On' : 'Off'}</strong>
              </span>
            </div>
            {isAutoConvertEnabled && (
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-600" />
                <span>
                  Original prices: <strong>{showOriginalPrices ? 'Shown' : 'Hidden'}</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Info Box */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm">
          <p className="text-blue-900">
            <strong>Note:</strong> Exchange rates are updated daily. Actual checkout prices may vary based on the shop's currency and payment processor.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Compact Currency Selector
 * A smaller version for headers/toolbars
 */
export function CompactCurrencySelector({ className = "" }) {
  const { userCurrency, setCurrency, isDetecting } = useCurrency();
  const [availableCurrencies, setAvailableCurrencies] = useState([]);

  useEffect(() => {
    const currencies = getSupportedCurrencies();
    // Show only popular currencies in compact view
    const popular = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD', 'SGD', 'AED', 'JPY'];
    setAvailableCurrencies(
      currencies.filter(c => popular.includes(c.code))
    );
  }, []);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Globe className="w-4 h-4 text-gray-500" />
      <Select value={userCurrency} onValueChange={setCurrency} disabled={isDetecting}>
        <SelectTrigger className="w-[120px] h-8 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {availableCurrencies.map((currency) => (
            <SelectItem key={currency.code} value={currency.code}>
              <span className="font-semibold">{currency.symbol}</span> {currency.code}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default CurrencySettings;

# Currency System - Quick Reference Card

## 🚀 Quick Start

### Import Required Utilities

```javascript
import { getUserCurrency, getUserCountry } from "@/lib/utils/location-detector";
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";
```

### Detect Customer Currency

```javascript
const [customerCurrency, setCustomerCurrency] = useState(null);

useEffect(() => {
  const detect = async () => {
    const currency = await getUserCurrency(); // "USD", "EUR", "INR"
    setCustomerCurrency(currency);
  };
  detect();
}, []);
```

### Display Price with Auto-Conversion

```jsx
<ShopCurrency currency="INR" price={1000} convertToUserCurrency={true} />
// Output: $11.98 (if customer is in US)
```

### Pass Currency in Order

```javascript
const orderPayload = {
  cart_items: [...],
  currency: "INR",                    // Shop's currency
  customer_currency: customerCurrency, // Customer's detected currency
  customer_country: customerCountry,   // Customer's country
};
```

---

## 📋 Common Patterns

### Pattern 1: Display Product Price

```jsx
<ShopCurrency
  currency={product.shop_currency}
  price={product.price}
  className="text-brand font-bold"
/>
```

### Pattern 2: Show Both Currencies

```jsx
<ShopCurrency
  currency="INR"
  price={1000}
  showBoth={true}
  // Output: $11.98 (≈ ₹1,000)
/>
```

### Pattern 3: Disable Conversion

```jsx
<ShopCurrency
  currency="INR"
  price={1000}
  convertToUserCurrency={false}
  // Output: ₹1,000 (always)
/>
```

### Pattern 4: Custom Decimal Places

```jsx
<ShopCurrency
  currency="BTC"
  price={0.00012345}
  minimumFractionDigits={8}
  maximumFractionDigits={8}
  // Output: 0.00012345 BTC
/>
```

---

## 🔍 Detection Methods

### Method 1: Get Currency Only

```javascript
import { getUserCurrency } from "@/lib/utils/location-detector";

const currency = await getUserCurrency();
console.log(currency); // "USD"
```

### Method 2: Get Country Only

```javascript
import { getUserCountry } from "@/lib/utils/location-detector";

const country = await getUserCountry();
console.log(country); // "US"
```

### Method 3: Get Full Location Info

```javascript
import { detectUserLocation } from "@/lib/utils/location-detector";

const location = await detectUserLocation();
console.log(location);
// {
//   country: "US",
//   countryName: "United States",
//   currency: "USD",
//   city: "New York",
//   timezone: "America/New_York",
//   method: "intl_timezone"
// }
```

### Method 4: Force Refresh Detection

```javascript
const location = await detectUserLocation(true); // Force refresh
```

### Method 5: Clear Cache

```javascript
import { getLocationDetector } from "@/lib/utils/location-detector";

const detector = getLocationDetector();
detector.clearCache(); // Clear 7-day cache
```

---

## 💱 Currency Conversion

### Convert Price

```javascript
import { convertCurrency } from "@/lib/utils/currency-converter";

const usdPrice = convertCurrency(1000, "INR", "USD");
console.log(usdPrice); // 11.98
```

### Convert with Formatting

```javascript
import { convertAndFormatPrice } from "@/lib/utils/currency-converter";

const result = await convertAndFormatPrice(1000, "INR", "USD");
console.log(result);
// {
//   originalAmount: 1000,
//   originalCurrency: "INR",
//   convertedAmount: 11.98,
//   targetCurrency: "USD",
//   formatted: "$11.98",
//   symbol: "$"
// }
```

### Show Original Price

```javascript
const result = await convertAndFormatPrice(1000, "INR", "USD", {
  showOriginal: true,
});
console.log(result.originalFormatted); // "₹1,000"
```

---

## 🎨 ShopCurrency Component Props

| Prop                    | Type    | Default  | Description                           |
| ----------------------- | ------- | -------- | ------------------------------------- |
| `currency`              | string  | required | Shop's currency code ("INR", "USD")   |
| `price`                 | number  | required | Price in shop currency                |
| `convertToUserCurrency` | boolean | `true`   | Enable auto-conversion                |
| `showBoth`              | boolean | `false`  | Show converted + original             |
| `showTooltip`           | boolean | `true`   | Show original on hover                |
| `minimumFractionDigits` | number  | `0`      | Min decimal places                    |
| `maximumFractionDigits` | number  | `2`      | Max decimal places                    |
| `size`                  | string  | `"base"` | Text size (xs, sm, base, lg, xl, 2xl) |
| `className`             | string  | `""`     | Additional CSS classes                |

---

## 🏷️ Supported Currencies

### Major Currencies

```
USD - US Dollar
EUR - Euro
GBP - British Pound
JPY - Japanese Yen
CNY - Chinese Yuan
INR - Indian Rupee
CAD - Canadian Dollar
AUD - Australian Dollar
CHF - Swiss Franc
```

### 100+ Total Currencies Supported

See `lib/utils/location-detector.js` for full list

---

## 🌍 Country-Currency Mapping

```javascript
const COUNTRY_TO_CURRENCY = {
  US: "USD",
  GB: "GBP",
  IN: "INR",
  CA: "CAD",
  AU: "AUD",
  JP: "JPY",
  CN: "CNY",
  // ... 100+ countries
};
```

---

## ⚡ Performance Tips

### 1. Cache Location Data

```javascript
// Automatically cached for 7 days
const currency = await getUserCurrency(); // Fast on subsequent calls
```

### 2. Use Static Exchange Rates

```javascript
// No API calls - reads from static JSON
import rates from "@/data/exchange-rates.json";
```

### 3. Batch Currency Detection

```javascript
const [currency, country] = await Promise.all([
  getUserCurrency(),
  getUserCountry(),
]); // Parallel execution
```

---

## 🐛 Debugging

### Check Current Location

```javascript
import { detectUserLocation } from "@/lib/utils/location-detector";

const location = await detectUserLocation();
console.log("Detected:", location);
```

### Check Exchange Rates

```javascript
import rates from "@/data/exchange-rates.json";

console.log("Last updated:", rates.last_updated);
console.log("USD to INR:", rates.rates.INR);
```

### Test Currency Display

```jsx
<ShopCurrency currency="INR" price={1000} showBoth={true} showTooltip={false} />
// See both currencies at once for testing
```

### Force Detection Method

```javascript
// Test browser timezone detection
const detector = getLocationDetector();
const location = detector.detectFromIntl();
console.log("Timezone method:", location);

// Test IP geolocation
const ipLocation = await detector.detectFromIP();
console.log("IP method:", ipLocation);
```

---

## ⚠️ Common Issues

### Issue 1: Wrong Currency Detected

```javascript
// Solution: Clear cache
import { getLocationDetector } from "@/lib/utils/location-detector";
getLocationDetector().clearCache();
```

### Issue 2: Conversion Not Working

```jsx
// Check if conversion is enabled
<ShopCurrency
  convertToUserCurrency={true} // Must be true
  currency="INR"
  price={1000}
/>
```

### Issue 3: Stale Exchange Rates

```javascript
// Check last update
import rates from "@/data/exchange-rates.json";
console.log(rates.last_updated); // Should be within 24 hours
```

---

## 📦 Order Payload Template

```javascript
const orderPayload = {
  // Required fields
  cart_items: [
    {
      listing_id: "uuid",
      quantity: 1,
      unit_price: 1000,
    },
  ],
  shipping_address_id: "uuid",

  // Currency fields
  currency: "INR", // Shop's currency
  customer_currency: "USD", // Customer's currency
  customer_country: "US", // Customer's country

  // Metadata
  order_metadata: {
    currency_info: {
      shop_currency: "INR",
      customer_currency: "USD",
      customer_country: "US",
      currency_conversion_applied: true,
      detected_at: "2025-11-25T10:30:00Z",
    },
  },
};
```

---

## 🧪 Testing Snippets

### Test Currency Detection

```javascript
// In browser console
import { getUserCurrency } from "@/lib/utils/location-detector";

console.log("Your currency:", await getUserCurrency());
```

### Test Price Conversion

```javascript
// In browser console
import { convertCurrency } from "@/lib/utils/currency-converter";

console.log("1000 INR =", convertCurrency(1000, "INR", "USD"), "USD");
```

### Test Component Rendering

```jsx
// In your component
<div style={{ border: "1px solid red" }}>
  <ShopCurrency currency="INR" price={1000} showBoth={true} />
</div>
```

---

## 📞 API Reference

### Location Detector API

```typescript
class LocationDetector {
  async detectLocation(forceRefresh?: boolean): Promise<Location>;
  async getUserCurrency(): Promise<string>;
  async getUserCountry(): Promise<string>;
  clearCache(): void;
  getCurrencyForCountry(countryCode: string): string;
}
```

### Currency Converter API

```typescript
class CurrencyConverter {
  convert(amount: number, from: string, to: string): number;
  async convertAndFormat(
    amount: number,
    from: string,
    to: string,
    options?: FormatOptions
  ): Promise<ConversionResult>;
  getLastUpdated(): string;
  getAvailableCurrencies(): string[];
}
```

---

## 🔗 Related Files

- `lib/utils/location-detector.js` - Location & currency detection
- `lib/utils/currency-converter.js` - Currency conversion
- `lib/utils/price-utils.js` - Price formatting
- `data/exchange-rates.json` - Exchange rates data
- `components/shop/ShopInfoComponents.jsx` - ShopCurrency component
- `components/checkout/ReviewStep.jsx` - Order review with currency
- `CURRENCY_CONVERSION_IMPLEMENTATION.md` - Full documentation

---

## 💡 Pro Tips

1. **Always use ShopCurrency component** for displaying prices
2. **Cache location data** - it's automatically cached for 7 days
3. **Show original price** in tooltips for transparency
4. **Test with VPN** to verify different currencies
5. **Check exchange rates daily** - updated at 2 AM UTC
6. **Include currency in order metadata** for audit trail
7. **Handle fallback gracefully** - default to INR if detection fails

---

**Quick Links**:

- 📖 [Full Documentation](./CURRENCY_CONVERSION_IMPLEMENTATION.md)
- 🎨 [UI Guide](./CURRENCY_UI_GUIDE.md)
- 📝 [Changes Summary](./CURRENCY_CHANGES_SUMMARY.md)

---

**Last Updated**: November 25, 2025  
**Version**: 1.0.0

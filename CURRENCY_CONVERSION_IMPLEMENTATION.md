# Currency Conversion Implementation Guide

## Overview

This document explains how the multi-currency system works across the entire checkout flow, ensuring customers see prices in their local currency while maintaining accurate order records.

---

## System Architecture

### 1. **Currency Detection & Conversion Flow**

```
Shop Product (INR)
    ↓
ShopCurrency Component (Auto-detect customer location)
    ↓
Display in Customer Currency (USD, EUR, etc.)
    ↓
Order Placement (Track both currencies)
    ↓
Backend Processing (Original shop currency + customer currency)
```

---

## Core Components

### 1. Location Detection (`lib/utils/location-detector.js`)

**Purpose**: Automatically detect customer's country and preferred currency

**Methods**:

- `getUserCurrency()` - Get customer's local currency (e.g., "USD", "EUR", "INR")
- `getUserCountry()` - Get customer's country code (e.g., "US", "IN", "GB")
- `detectUserLocation()` - Full location info with fallback mechanisms

**Detection Strategy** (in priority order):

1. **Browser Timezone** (Most reliable - detects actual location)
2. **IP Geolocation** (More accurate but requires API call)
3. **Fallback to INR** (Default if detection fails)

**Caching**:

- Location data cached for 7 days in localStorage
- Reduces API calls and improves performance

**Example Usage**:

```javascript
import { getUserCurrency, getUserCountry } from "@/lib/utils/location-detector";

const currency = await getUserCurrency(); // "USD"
const country = await getUserCountry(); // "US"
```

---

### 2. Currency Converter (`lib/utils/currency-converter.js`)

**Purpose**: Convert prices between currencies using daily updated exchange rates

**Features**:

- Uses static JSON file (`data/exchange-rates.json`) updated daily by GitHub Action
- No runtime API calls - production-safe and scalable
- USD as base currency for all conversions

**Methods**:

- `convert(amount, fromCurrency, toCurrency)` - Convert price
- `convertAndFormat(amount, from, to, options)` - Convert + format with symbol

**Example Usage**:

```javascript
import { convertCurrency } from "@/lib/utils/currency-converter";

const priceInUSD = convertCurrency(1000, "INR", "USD"); // 11.98
```

**Conversion Logic**:

```
1000 INR → USD: 1000 / 83.5 = 11.98 USD
11.98 USD → EUR: 11.98 * 0.92 = 11.02 EUR
```

---

### 3. ShopCurrency Component (`components/shop/ShopInfoComponents.jsx`)

**Purpose**: Smart currency display component with automatic conversion

**Features**:

- Automatically detects customer's currency
- Converts shop currency to customer currency
- Shows tooltip with original price on hover
- Optional dual display (converted + original)

**Props**:

```javascript
<ShopCurrency
  currency="INR" // Shop's currency
  price={1000} // Price in shop currency
  convertToUserCurrency={true} // Enable auto-conversion (default: true)
  showBoth={false} // Show both converted + original
  showTooltip={true} // Show original in tooltip (default: true)
  minimumFractionDigits={0} // Min decimal places
  maximumFractionDigits={2} // Max decimal places
  size="base" // Text size
  className="custom-class" // Additional CSS
/>
```

**Real-world Example**:

```jsx
// Shop lists product at ₹1000 INR
<ShopCurrency currency="INR" price={1000} />

// US customer sees: $11.98 (hover shows: ₹1000)
// Indian customer sees: ₹1,000 (no conversion needed)
```

---

## Checkout Flow Integration

### Step 1: Product Display

```jsx
// components/checkout/OrderSummary.jsx
<ShopCurrency
  currency={item.shops?.shop_currency || "INR"}
  price={item.price * item.quantity}
  className="text-brand"
/>
```

**Result**: Customer sees prices in their local currency automatically

---

### Step 2: Discount Calculation

```jsx
// components/checkout/DiscountSection.jsx
<ShopCurrency
  currency={currency}
  price={discountAmount}
  className="text-green-600"
/>
```

**Result**: Discounts displayed in customer's currency

---

### Step 3: Order Review & Placement

```jsx
// components/checkout/ReviewStep.jsx

// Detect customer currency
const [customerCurrency, setCustomerCurrency] = useState(null);
const [customerCountry, setCustomerCountry] = useState(null);

useEffect(() => {
  const detectCustomerLocation = async () => {
    const [currency, country] = await Promise.all([
      getUserCurrency(),
      getUserCountry()
    ]);
    setCustomerCurrency(currency);
    setCustomerCountry(country);
  };
  detectCustomerLocation();
}, []);

// Build order payload with currency info
const orderPayload = {
  cart_items: [...],
  currency: shopCurrency,              // Shop's listing currency (INR)
  customer_currency: customerCurrency, // Customer's detected currency (USD)
  customer_country: customerCountry,   // Customer's country (US)
  order_metadata: {
    currency_info: {
      shop_currency: shopCurrency,
      customer_currency: customerCurrency,
      customer_country: customerCountry,
      currency_conversion_applied: shopCurrency !== customerCurrency,
      detected_at: new Date().toISOString()
    }
  }
};
```

**Key Points**:

1. **`currency`**: Original shop currency (for vendor payout)
2. **`customer_currency`**: Currency customer saw during checkout
3. **`customer_country`**: Customer's location for compliance/tax
4. **`order_metadata.currency_info`**: Full audit trail

---

## Backend Integration

### Database Schema Additions

#### Orders Table

```sql
ALTER TABLE orders ADD COLUMN customer_currency VARCHAR(3);
ALTER TABLE orders ADD COLUMN customer_country VARCHAR(2);
ALTER TABLE orders ADD COLUMN currency_conversion_rate NUMERIC(10,6);
```

#### Expected Order Payload

```json
{
  "cart_items": [...],
  "shipping_address_id": "uuid",
  "currency": "INR",
  "customer_currency": "USD",
  "customer_country": "US",
  "order_metadata": {
    "currency_info": {
      "shop_currency": "INR",
      "customer_currency": "USD",
      "customer_country": "US",
      "currency_conversion_applied": true,
      "detected_at": "2025-11-25T10:30:00Z"
    }
  }
}
```

---

## Use Cases & Examples

### Use Case 1: US Customer Buying from Indian Shop

**Scenario**:

- Shop lists product at ₹1,000 INR
- US customer views the product
- Exchange rate: 1 USD = 83.50 INR

**Customer View**:

```
Product Price: $11.98 (hover shows ₹1,000)
Subtotal: $11.98
Total: $11.98
```

**Order Payload**:

```json
{
  "currency": "INR",
  "customer_currency": "USD",
  "customer_country": "US",
  "cart_items": [
    {
      "listing_id": "uuid",
      "quantity": 1,
      "unit_price": 1000 // Original INR price
    }
  ]
}
```

---

### Use Case 2: Multi-Vendor Cart (Future Enhancement)

**Scenario**:

- Vendor A (India) - Lists in INR
- Vendor B (USA) - Lists in USD
- UK customer viewing cart

**Customer View**:

```
Vendor A: £8.50 (converted from ₹1,000 INR)
Vendor B: £7.92 (converted from $10 USD)
Total: £16.42 GBP
```

**Order Payload** (per vendor):

```json
{
  "vendor_a_order": {
    "currency": "INR",
    "customer_currency": "GBP"
  },
  "vendor_b_order": {
    "currency": "USD",
    "customer_currency": "GBP"
  }
}
```

---

## Testing Checklist

### Frontend Testing

✅ **Currency Detection**

- [ ] Test from different countries (use VPN)
- [ ] Verify fallback to INR if detection fails
- [ ] Check localStorage caching (7-day expiry)

✅ **Price Display**

- [ ] Verify automatic conversion in ProductCard
- [ ] Check tooltip shows original price
- [ ] Test dual display mode (showBoth prop)

✅ **Checkout Flow**

- [ ] Prices consistent across all checkout steps
- [ ] Discount calculations in correct currency
- [ ] Order summary matches item totals
- [ ] Currency banner shows when conversion applied

✅ **Order Placement**

- [ ] Customer currency included in payload
- [ ] Customer country tracked
- [ ] Metadata includes currency_info
- [ ] Loading state during location detection

---

### Backend Testing

✅ **Order Processing**

- [ ] Accept customer_currency field
- [ ] Accept customer_country field
- [ ] Store order_metadata.currency_info
- [ ] Calculate vendor payout in shop currency

✅ **Payment Integration**

- [ ] Charge customer in their currency
- [ ] Convert to shop currency for vendor payout
- [ ] Track conversion rate at time of order
- [ ] Handle refunds with original conversion rate

---

## Troubleshooting

### Issue: Prices not converting

**Diagnosis**:

```javascript
// Check if ShopCurrency has convertToUserCurrency enabled
<ShopCurrency
  currency="INR"
  price={1000}
  convertToUserCurrency={true} // Must be true
/>
```

**Solution**: Ensure `convertToUserCurrency={true}` (default) is set

---

### Issue: Wrong currency detected

**Diagnosis**:

```javascript
// Clear cache and force refresh
import { getLocationDetector } from "@/lib/utils/location-detector";

const detector = getLocationDetector();
detector.clearCache();
const location = await detector.detectLocation(true); // Force refresh
```

**Solution**: Clear localStorage or wait for 7-day cache expiry

---

### Issue: Exchange rates outdated

**Diagnosis**:

```javascript
// Check last update time
import { getCurrencyConverter } from "@/lib/utils/currency-converter";

const converter = getCurrencyConverter();
console.log("Last updated:", converter.getLastUpdated());
```

**Solution**:

1. GitHub Action updates daily at 2 AM UTC
2. Check `data/exchange-rates.json` timestamp
3. Manually trigger GitHub Action if needed

---

## Performance Optimization

### 1. Location Detection Caching

- 7-day cache reduces API calls
- Instant currency detection for return visitors

### 2. Static Exchange Rates

- No runtime API calls
- Zero latency for conversions
- Daily updates via GitHub Action

### 3. Component Optimization

- ShopCurrency uses React hooks efficiently
- Conversion happens once per component mount
- Results cached during component lifetime

---

## Future Enhancements

### 1. Multi-Currency Payment Support

- Accept payment in customer's currency
- Auto-convert to shop currency for payout
- Store conversion rate with order

### 2. Currency Preference Override

- Allow users to manually select currency
- Save preference in user profile
- Override auto-detection

### 3. Advanced Currency Display

- Show price range in multiple currencies
- Historical price trends in customer currency
- Currency comparison widget

### 4. Analytics & Reporting

- Track popular customer currencies
- Monitor conversion rates impact on sales
- Currency-specific pricing strategies

---

## Related Files

### Core Utilities

- `lib/utils/location-detector.js` - Location & currency detection
- `lib/utils/currency-converter.js` - Currency conversion logic
- `lib/utils/price-utils.js` - Price formatting utilities
- `data/exchange-rates.json` - Static exchange rates (updated daily)

### Components

- `components/shop/ShopInfoComponents.jsx` - ShopCurrency component
- `components/checkout/OrderSummary.jsx` - Order totals with conversion
- `components/checkout/DiscountSection.jsx` - Discount display
- `components/checkout/ReviewStep.jsx` - Final review with currency tracking
- `components/checkout/VendorPaymentMethods.jsx` - Payment options display

### Checkout Pages

- `app/checkout/page.js` - Main checkout flow orchestration

---

## Support & Maintenance

### Daily Tasks

- Monitor GitHub Action for exchange rate updates
- Check error logs for failed conversions

### Weekly Tasks

- Review currency detection accuracy
- Analyze customer currency distribution

### Monthly Tasks

- Update currency support list
- Review and optimize conversion logic
- Test edge cases (new currencies, rate changes)

---

## Conclusion

The currency conversion system provides a seamless multi-currency experience:

1. ✅ **Automatic Detection** - No user input required
2. ✅ **Real-time Conversion** - Instant price updates
3. ✅ **Accurate Tracking** - Both currencies stored
4. ✅ **Production-Safe** - No runtime API calls
5. ✅ **Scalable** - Handles millions of conversions

**Key Principle**: Always track both shop currency (for vendor) and customer currency (for transparency).

---

**Last Updated**: November 25, 2025  
**Version**: 1.0.0  
**Maintained By**: Sheconomy Development Team

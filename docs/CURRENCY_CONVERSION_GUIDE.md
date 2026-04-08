# Currency Conversion System - Implementation Guide

## Overview

This multi-vendor platform now features automatic currency conversion that displays product prices in the user's local currency based on their browser location/country. Each shop can set their own currency, and prices are automatically converted to show users prices in their preferred currency.

## Features

✅ **Real-time Currency Conversion** - Uses free API (exchangerate-api.com) with daily updates
✅ **Automatic Location Detection** - Detects user's country via browser API, timezone, or IP
✅ **Smart Caching** - 24-hour cache for exchange rates, 7-day cache for location
✅ **Multi-vendor Support** - Each shop has its own currency, all products convert correctly
✅ **Fallback Rates** - Built-in fallback exchange rates if API is unavailable
✅ **User Preferences** - Users can manually select their preferred currency
✅ **Show Original Prices** - Option to display both converted and original prices

## Architecture

### Core Utilities

1. **Currency Converter** (`lib/utils/currency-converter.js`)

   - Fetches real-time exchange rates
   - Caches rates for 24 hours
   - Provides conversion methods
   - Fallback rates for reliability

2. **Location Detector** (`lib/utils/location-detector.js`)

   - Detects user's country and currency
   - Uses browser Intl API (privacy-friendly)
   - Fallback to IP geolocation
   - Caches location for 7 days

3. **React Hooks** (`hooks/useCurrencyConversion.js`)
   - `useCurrencyConversion()` - Main hook for currency operations
   - `useConvertedPrice()` - Hook for single price conversion
   - `useBatchConversion()` - Hook for converting multiple prices

### Components

1. **CurrencyProvider** (`components/providers/CurrencyProvider.js`)

   - Global context for currency settings
   - Manages user preferences
   - Auto-detects location on load

2. **ShopCurrency** (Enhanced in `components/shop/ShopInfoComponents.jsx`)

   - Existing component now supports auto-conversion
   - Backward compatible with existing code

3. **ConvertedPrice** (`components/common/ConvertedPrice.jsx`)

   - New advanced component for price display
   - Supports tooltips and multiple layouts
   - `PriceDisplay` for sale prices with discounts

4. **CurrencySettings** (`components/settings/CurrencySettings.jsx`)
   - User settings panel
   - Currency selector
   - Toggle auto-conversion
   - Show/hide original prices

## Setup & Integration

### Step 1: Add CurrencyProvider to App Layout

Add the provider to your root layout to enable currency conversion app-wide:

```javascript
// app/layout.js or app/ClientLayout.js
import CurrencyProvider from "@/components/providers/CurrencyProvider";

export default function Layout({ children }) {
  return (
    <html>
      <body>
        <CurrencyProvider defaultCurrency="INR">
          {/* Other providers */}
          {children}
        </CurrencyProvider>
      </body>
    </html>
  );
}
```

### Step 2: Using the Enhanced ShopCurrency Component

The existing `ShopCurrency` component now supports auto-conversion. **No changes required** to existing code - it works automatically!

```javascript
// Existing usage - works automatically with conversion
<ShopCurrency
  currency={product.shops?.shop_currency || 'INR'}
  price={product.price}
  className="text-lg font-bold"
/>

// Advanced usage - show both original and converted
<ShopCurrency
  currency={product.shops?.shop_currency || 'INR'}
  price={product.price}
  className="text-lg font-bold"
  showBoth={true}  // Shows: "$50 (₹4,156)"
/>

// Disable conversion for specific instances
<ShopCurrency
  currency={product.shops?.shop_currency || 'INR'}
  price={product.price}
  convertToUserCurrency={false}  // Show original only
/>
```

### Step 3: Using the New ConvertedPrice Component

For more advanced price displays with sale prices and discounts:

```javascript
import { ConvertedPrice, PriceDisplay } from '@/components/common/ConvertedPrice';

// Simple price
<ConvertedPrice
  price={product.price}
  shopCurrency={product.shops?.shop_currency || 'INR'}
  className="text-xl font-bold"
  size="xl"
/>

// Price with sale price and discount
<PriceDisplay
  price={product.price}
  salePrice={product.sale_price}
  shopCurrency={product.shops?.shop_currency || 'INR'}
  showDiscount={true}
  layout="horizontal"  // or "vertical"
/>
```

### Step 4: Add Currency Settings to User Settings

Add to your settings page so users can control their preferences:

```javascript
import CurrencySettings, { CompactCurrencySelector } from '@/components/settings/CurrencySettings';

// Full settings panel
<CurrencySettings className="max-w-2xl" />

// Compact selector for header/toolbar
<CompactCurrencySelector />
```

### Step 5: Using Currency Hooks (Advanced)

For custom implementations:

```javascript
import {
  useCurrencyConversion,
  useConvertedPrice,
} from "@/hooks/useCurrencyConversion";

function MyComponent() {
  // Full hook with all utilities
  const { userCurrency, userCountry, isDetecting, convertPrice, formatPrice } =
    useCurrencyConversion();

  // Convert a single price
  const { convertedPrice, isConverting } = useConvertedPrice(
    product.price,
    product.shops?.shop_currency
  );

  return (
    <div>
      <p>Your currency: {userCurrency}</p>
      <p>Price: {convertedPrice?.formatted}</p>
    </div>
  );
}
```

## API Configuration

### Exchange Rate API (Free)

The system uses `exchangerate-api.com` which offers:

- **Free tier**: 1,500 requests/month (sufficient for caching strategy)
- **With free API key**: 100,000 requests/month

To add API key (optional, for higher limits):

1. Sign up at https://www.exchangerate-api.com/
2. Get your free API key
3. Add to environment variables:

```bash
# .env.local
NEXT_PUBLIC_EXCHANGE_RATE_API_KEY=your_api_key_here
```

Without API key, the system uses the public endpoint with lower limits but works perfectly with caching.

## Where Prices Are Displayed

The currency conversion should work in all these places (list for testing):

### Product Display

- ✅ Product cards (`components/home/ProductCard.js`)
- ✅ Product detail page (`app/product/[id]/page.js`)
- ✅ Physical product cards (`components/Cards/PhysicalCard.js`)
- ✅ Digital product cards (`components/Cards/DigitalCard.js`)
- ✅ Service cards (`components/Cards/ServiceCard.js`)
- ✅ Realtime product cards (`components/realtime/realtime-product-card.jsx`)

### Commerce Pages

- ✅ Cart page (`app/cart/page.js`)
- ✅ Wishlist page (`app/wishlist/page.js`)
- ✅ Checkout page
- ✅ Order history

### Shop Pages

- ✅ Shop cards (`components/shop/ShopCard.jsx`)
- ✅ Shop detail pages

## Testing Checklist

### Basic Functionality

- [ ] Auto-detect user location on first visit
- [ ] Display correct currency symbol based on location
- [ ] Convert prices from shop currency to user currency
- [ ] Cache exchange rates (check localStorage)
- [ ] Cache location data (check localStorage)

### Multi-Vendor Scenarios

- [ ] Products from Shop A (USD) convert to user currency
- [ ] Products from Shop B (INR) convert to user currency
- [ ] Products from Shop C (EUR) convert to user currency
- [ ] All conversions on same page work correctly

### User Preferences

- [ ] User can manually select preferred currency
- [ ] User can toggle auto-conversion on/off
- [ ] User can toggle show/hide original prices
- [ ] Preferences persist across sessions

### Edge Cases

- [ ] Works when API is unavailable (uses fallback rates)
- [ ] Works when location detection fails (uses default)
- [ ] Works when user blocks geolocation
- [ ] No conversion when shop currency = user currency

## Customization

### Adding More Currencies

Edit `lib/utils/location-detector.js` and add to `COUNTRY_TO_CURRENCY`:

```javascript
const COUNTRY_TO_CURRENCY = {
  // ... existing mappings
  XX: "XYZ", // Add new country code -> currency mapping
};
```

### Updating Fallback Exchange Rates

Edit `lib/utils/currency-converter.js` and update `FALLBACK_RATES`:

```javascript
const FALLBACK_RATES = {
  USD: {
    INR: 83.12, // Update with current rates
    EUR: 0.92,
    // ... more rates
  },
};
```

### Customizing Display Format

Modify `ConvertedPrice` component or create custom components:

```javascript
// Custom format example
<ConvertedPrice
  price={price}
  shopCurrency={currency}
  className="custom-class"
  minimumFractionDigits={0} // No decimals
  maximumFractionDigits={0}
  size="2xl" // Large text
  showBoth={true} // Show original too
/>
```

## Performance Considerations

1. **Caching Strategy**

   - Exchange rates: 24 hours
   - Location data: 7 days
   - Conversion results: Session-based

2. **API Calls**

   - Max 1 location detection per 7 days per user
   - Max 1 exchange rate fetch per 24 hours per user
   - Fallback rates ensure no API dependency

3. **Component Optimization**
   - Use `useMemo` for converted values
   - Batch conversions where possible
   - Lazy load conversion utilities

## Troubleshooting

### Prices Not Converting

- Check browser console for errors
- Verify CurrencyProvider is in app layout
- Check localStorage for cached data
- Verify shop has `shop_currency` field

### Wrong Currency Detected

- Clear localStorage cache
- Use currency settings to manually select
- Check browser timezone settings

### API Rate Limits

- Add API key for higher limits
- Check if fallback rates are being used
- Verify cache is working (shouldn't hit API often)

### Conversion Accuracy

- Exchange rates update daily
- Rates are approximate
- Note: Actual payment may differ based on payment processor

## Migration Guide

For existing components using price display:

### Before

```javascript
<span className="price">₹{product.price}</span>
```

### After (Automatic)

```javascript
<ShopCurrency
  currency={product.shops?.shop_currency || "INR"}
  price={product.price}
  className="price"
/>
```

The existing `ShopCurrency` components will automatically start converting prices once `CurrencyProvider` is added to the layout!

## Best Practices

1. **Always pass shop currency** - Don't hardcode 'INR' everywhere
2. **Use ShopCurrency component** - Don't format prices manually
3. **Let users control preferences** - Add CurrencySettings to user menu
4. **Test with different currencies** - Check multi-vendor scenarios
5. **Monitor API usage** - Add API key if needed
6. **Update fallback rates periodically** - Every few months

## Support & Maintenance

- Exchange rates: Updated automatically via API
- Location data: Browser-based, no maintenance needed
- Fallback rates: Update manually every 3-6 months
- New currencies: Add to mapping files as needed

## Future Enhancements

- [ ] Add more currency APIs as fallback
- [ ] Historical exchange rate tracking
- [ ] Price change notifications
- [ ] Cryptocurrency support
- [ ] Custom exchange rate overrides for shops
- [ ] Analytics on currency preferences

---

## Quick Reference

### Most Common Usage

```javascript
// In product cards - most common usage
<ShopCurrency
  currency={product.shops?.shop_currency || 'INR'}
  price={product.price}
  className="text-lg font-bold"
/>

// With sale price
<PriceDisplay
  price={product.price}
  salePrice={product.sale_price}
  shopCurrency={product.shops?.shop_currency || 'INR'}
/>

// In settings page
<CurrencySettings />
```

### Key Files to Know

- `lib/utils/currency-converter.js` - Conversion logic
- `lib/utils/location-detector.js` - Location detection
- `hooks/useCurrencyConversion.js` - React hooks
- `components/providers/CurrencyProvider.js` - Global state
- `components/common/ConvertedPrice.jsx` - Display components
- `components/shop/ShopInfoComponents.jsx` - Enhanced ShopCurrency

---

**Need Help?** Check the inline comments in each file for detailed documentation.

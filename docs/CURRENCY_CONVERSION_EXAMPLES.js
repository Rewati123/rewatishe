/**
 * Currency Conversion System - Quick Start Examples
 * Copy and use these examples to integrate currency conversion
 */

/* ============================================
   EXAMPLE 1: Update App Layout
   ============================================ */

// File: app/ClientLayout.js or app/layout.js
import CurrencyProvider from '@/components/providers/CurrencyProvider';

export default function ClientLayout({ children }) {
  return (
    <CurrencyProvider defaultCurrency="INR">
      {/* Your existing providers */}
      {children}
    </CurrencyProvider>
  );
}


/* ============================================
   EXAMPLE 2: Product Card with Conversion
   ============================================ */

// Any product card component
import { ShopCurrency } from '@/components/shop/ShopInfoComponents';
// or
import { PriceDisplay } from '@/components/common/ConvertedPrice';

function ProductCard({ product }) {
  return (
    <div className="product-card">
      <h3>{product.title}</h3>
      
      {/* Method 1: Using enhanced ShopCurrency (Recommended) */}
      <div className="price">
        <ShopCurrency
          currency={product.shops?.shop_currency || 'INR'}
          price={product.price}
          className="text-xl font-bold"
          showBoth={false}  // Set true to show original price too
        />
      </div>

      {/* Method 2: Using PriceDisplay with sale price */}
      <PriceDisplay
        price={product.price}
        salePrice={product.sale_price}
        shopCurrency={product.shops?.shop_currency || 'INR'}
        showDiscount={true}
        layout="horizontal"
      />
    </div>
  );
}


/* ============================================
   EXAMPLE 3: Cart Page with Multi-Vendor
   ============================================ */

// File: app/cart/page.js
import { ShopCurrency } from '@/components/shop/ShopInfoComponents';

export default function CartPage() {
  const cartItems = [
    { id: 1, title: 'Product from Shop A', price: 50, shop_currency: 'USD', quantity: 2 },
    { id: 2, title: 'Product from Shop B', price: 1000, shop_currency: 'INR', quantity: 1 },
    { id: 3, title: 'Product from Shop C', price: 30, shop_currency: 'EUR', quantity: 1 }
  ];

  return (
    <div className="cart">
      {cartItems.map(item => (
        <div key={item.id} className="cart-item">
          <h4>{item.title}</h4>
          <div className="flex gap-2">
            <span>Quantity: {item.quantity}</span>
            {/* Each item converts from its shop's currency to user's currency */}
            <ShopCurrency
              currency={item.shop_currency}
              price={item.price * item.quantity}
              className="font-semibold"
            />
          </div>
        </div>
      ))}
    </div>
  );
}


/* ============================================
   EXAMPLE 4: Product Detail Page
   ============================================ */

// File: app/product/[id]/page.js
import { ShopCurrency } from '@/components/shop/ShopInfoComponents';
import { ConvertedPrice } from '@/components/common/ConvertedPrice';

export default function ProductDetailPage({ product }) {
  return (
    <div className="product-detail">
      <h1>{product.title}</h1>
      
      {/* Main price display */}
      <div className="price-section">
        {product.sale_price ? (
          <>
            <ConvertedPrice
              price={product.sale_price}
              shopCurrency={product.shops?.shop_currency}
              className="text-3xl font-bold text-brand"
              size="3xl"
            />
            <ConvertedPrice
              price={product.price}
              shopCurrency={product.shops?.shop_currency}
              className="text-xl text-gray-500 line-through ml-3"
              size="xl"
            />
          </>
        ) : (
          <ConvertedPrice
            price={product.price}
            shopCurrency={product.shops?.shop_currency}
            className="text-3xl font-bold"
            size="3xl"
            showTooltip={true}  // Shows original price on hover
          />
        )}
      </div>
    </div>
  );
}


/* ============================================
   EXAMPLE 5: User Settings Page
   ============================================ */

// File: app/settings/page.js
import CurrencySettings from '@/components/settings/CurrencySettings';

export default function SettingsPage() {
  return (
    <div className="settings-page">
      <h1>Settings</h1>
      
      {/* Add currency settings panel */}
      <CurrencySettings className="mt-6" />
      
      {/* Other settings sections */}
    </div>
  );
}


/* ============================================
   EXAMPLE 6: Header with Currency Selector
   ============================================ */

// File: components/header.js
import { CompactCurrencySelector } from '@/components/settings/CurrencySettings';

export default function Header() {
  return (
    <header>
      <div className="header-content">
        <Logo />
        <Navigation />
        
        {/* Add compact currency selector to header */}
        <div className="header-right">
          <CompactCurrencySelector />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}


/* ============================================
   EXAMPLE 7: Using Hooks Directly (Advanced)
   ============================================ */

// Custom component with currency conversion
import { useCurrencyConversion } from '@/hooks/useCurrencyConversion';
import { useEffect, useState } from 'react';

function CustomPriceComponent({ price, shopCurrency }) {
  const {
    userCurrency,
    convertPrice,
    formatPrice,
    isDetecting
  } = useCurrencyConversion();

  const [convertedAmount, setConvertedAmount] = useState(null);

  useEffect(() => {
    const convert = async () => {
      const converted = await convertPrice(price, shopCurrency);
      setConvertedAmount(converted);
    };
    convert();
  }, [price, shopCurrency]);

  if (isDetecting) return <span>Loading...</span>;

  return (
    <div>
      <p>Original: {formatPrice(price, shopCurrency)}</p>
      <p>Converted: {formatPrice(convertedAmount, userCurrency)}</p>
    </div>
  );
}


/* ============================================
   EXAMPLE 8: Batch Conversion for Lists
   ============================================ */

// Product list with batch conversion
import { useBatchConversion } from '@/hooks/useCurrencyConversion';

function ProductList({ products }) {
  // Prepare items for batch conversion
  const items = products.map(p => ({
    id: p.id,
    price: p.price,
    currency: p.shops?.shop_currency || 'INR',
    ...p
  }));

  const { convertedItems, isConverting } = useBatchConversion(items);

  if (isConverting) return <div>Loading prices...</div>;

  return (
    <div className="product-grid">
      {convertedItems.map(product => (
        <div key={product.id} className="product-card">
          <h3>{product.title}</h3>
          <p className="price">
            {product.needsConversion 
              ? `Converted: ${product.convertedPrice}` 
              : `${product.price}`}
          </p>
        </div>
      ))}
    </div>
  );
}


/* ============================================
   EXAMPLE 9: Wishlist with Different Currencies
   ============================================ */

// File: app/wishlist/page.js
import { ShopCurrency } from '@/components/shop/ShopInfoComponents';

export default function WishlistPage({ items }) {
  return (
    <div className="wishlist">
      {items.map(item => (
        <div key={item.id} className="wishlist-item">
          <img src={item.image} alt={item.title} />
          <div className="item-details">
            <h3>{item.title}</h3>
            <p className="shop-name">{item.shops?.shop_name}</p>
            
            {/* Price automatically converts from shop's currency */}
            <div className="price-section">
              <ShopCurrency
                currency={item.shops?.shop_currency || 'INR'}
                price={item.sale_price || item.price}
                className="font-bold text-brand"
              />
              {item.sale_price && (
                <ShopCurrency
                  currency={item.shops?.shop_currency || 'INR'}
                  price={item.price}
                  className="text-sm text-gray-500 line-through ml-2"
                />
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}


/* ============================================
   EXAMPLE 10: Manual Currency Selection
   ============================================ */

// Let users pick currency in a dropdown
import { useCurrency } from '@/components/providers/CurrencyProvider';
import { getSupportedCurrencies } from '@/lib/utils/price-utils';

function ManualCurrencyPicker() {
  const { userCurrency, setCurrency } = useCurrency();
  const currencies = getSupportedCurrencies();

  return (
    <select 
      value={userCurrency} 
      onChange={(e) => setCurrency(e.target.value)}
    >
      {currencies.map(c => (
        <option key={c.code} value={c.code}>
          {c.symbol} {c.code} - {c.name}
        </option>
      ))}
    </select>
  );
}


/* ============================================
   EXAMPLE 11: Disable Conversion for Specific Cases
   ============================================ */

// When you want to show original price only (e.g., vendor dashboard)
function VendorDashboard({ products }) {
  return (
    <div>
      {products.map(product => (
        <div key={product.id}>
          <h3>{product.title}</h3>
          {/* Disable conversion - show shop's original price */}
          <ShopCurrency
            currency={product.shops?.shop_currency}
            price={product.price}
            convertToUserCurrency={false}  // Important!
            className="font-bold"
          />
        </div>
      ))}
    </div>
  );
}


/* ============================================
   EXAMPLE 12: Show Both Prices
   ============================================ */

// Show converted price with original in parentheses
function ProductCardWithBothPrices({ product }) {
  return (
    <div className="product-card">
      <h3>{product.title}</h3>
      <ShopCurrency
        currency={product.shops?.shop_currency || 'INR'}
        price={product.price}
        className="text-lg font-bold"
        showBoth={true}  // Shows: "$83 (₹1,000)"
      />
    </div>
  );
}


/* ============================================
   TESTING CHECKLIST
   ============================================ */

/*
  To test the currency conversion:

  1. Open browser DevTools -> Console
  2. Run these commands:

  // Check detected location
  localStorage.getItem('user_location_data')

  // Check cached exchange rates
  localStorage.getItem('currency_exchange_rates')

  // Clear cache for testing
  localStorage.removeItem('user_location_data')
  localStorage.removeItem('currency_exchange_rates')

  3. Test scenarios:
     - Visit from different countries (use VPN or browser locale)
     - Add products from different shops (different currencies)
     - Go to cart with mixed currencies
     - Change currency manually in settings
     - Check that prices convert correctly

  4. Verify:
     - Currency symbol changes based on user location
     - Prices convert correctly (check calculation)
     - Cache works (no repeated API calls)
     - Fallback works (disable network and check)
*/

export {};

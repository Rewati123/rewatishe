# 💰 ShopCurrency Component - Usage Guide

## 🎉 What's New?

The `ShopCurrency` component now has **automatic currency conversion** built-in! No need to use separate components - just use `ShopCurrency` everywhere and prices will automatically convert to the user's local currency.

## ✨ Features

✅ **Automatic Conversion** - Detects user location and converts prices
✅ **Backward Compatible** - Works with existing code (no breaking changes)
✅ **Show Both Prices** - Option to display converted + original
✅ **Tooltip Support** - Hover to see original price
✅ **Disable Option** - Can turn off conversion when needed
✅ **Smart Caching** - Fast performance with cached rates
✅ **Fallback Support** - Works even if API fails

---

## 🚀 Quick Start

### Basic Usage (Auto-converts!)

```javascript
import { ShopCurrency } from "@/components/shop/ShopInfoComponents";

// Simplest usage - auto-converts to user's currency
<ShopCurrency
  currency={product.shops?.shop_currency || "INR"}
  price={product.price}
/>;
```

**Example Output:**

- Shop currency: USD $50
- User in India: Shows **₹4,156** (auto-converted!)
- User in UK: Shows **£39** (auto-converted!)
- User in USA: Shows **$50** (no conversion, same currency)

---

## 📚 Usage Examples

### 1. Product Card Price

```javascript
// Product card with auto-conversion
function ProductCard({ product }) {
  return (
    <div className="product-card">
      <img src={product.image} alt={product.title} />
      <h3>{product.title}</h3>

      {/* Price auto-converts to user's currency */}
      <ShopCurrency
        currency={product.shops?.shop_currency}
        price={product.price}
        className="text-2xl text-brand"
        size="xl"
      />
    </div>
  );
}
```

### 2. Show Both Prices (Converted + Original)

```javascript
// Great for transparency - show both prices
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  showBoth={true} // 👈 Show both!
  className="text-lg"
/>
```

**Output:** `₹4,156 (≈ $50)`

### 3. With Tooltip (Hover for Original)

```javascript
// Show converted price, hover to see original
<ShopCurrency
  currency={product.shops?.shop_currency}
  price={product.price}
  showTooltip={true} // 👈 Default is true
  className="text-xl font-bold"
/>
```

**Behavior:** Shows `₹4,156`, hover shows "Original price: $50"

### 4. Disable Conversion (Show Original Only)

```javascript
// For vendor dashboard or when you want original price only
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  convertToUserCurrency={false} // 👈 Disable conversion
  className="text-lg"
/>
```

**Output:** Always shows `$50` (no conversion)

### 5. Custom Decimal Places

```javascript
// Control decimal precision
<ShopCurrency
  currency={product.shops?.shop_currency}
  price={product.price}
  minimumFractionDigits={0} // No decimals for INR
  maximumFractionDigits={2} // Max 2 decimals for cents
/>
```

### 6. Different Sizes

```javascript
// Extra small
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  size="xs"
  className="text-gray-600"
/>

// Large
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  size="xl"
  className="text-brand font-bold"
/>

// Extra large (for hero sections)
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  size="2xl"
  className="text-brand font-extrabold"
/>
```

**Available sizes:** `xs`, `sm`, `base`, `lg`, `xl`, `2xl`

### 7. Cart Items (Multi-Vendor)

```javascript
// Cart with products from different shops/currencies
function CartItem({ item }) {
  return (
    <div className="cart-item">
      <img src={item.image} alt={item.title} />
      <div>
        <h4>{item.title}</h4>
        <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
      </div>

      {/* Each item converts from its shop's currency */}
      <ShopCurrency
        currency={item.shop_currency} // Each shop can have different currency!
        price={item.price * item.quantity}
        className="text-lg font-semibold"
      />
    </div>
  );
}
```

### 8. Product Detail Page

```javascript
function ProductDetailPage({ product }) {
  const hasSale = product.sale_price && product.sale_price < product.price;

  return (
    <div className="product-detail">
      <h1>{product.title}</h1>

      <div className="price-section mt-4">
        {hasSale ? (
          <div className="flex items-center gap-4">
            {/* Sale Price */}
            <ShopCurrency
              currency={product.shops?.shop_currency}
              price={product.sale_price}
              className="text-brand"
              size="2xl"
              showTooltip={true}
            />

            {/* Original Price (crossed out) */}
            <ShopCurrency
              currency={product.shops?.shop_currency}
              price={product.price}
              className="text-gray-500 line-through"
              size="xl"
            />

            {/* Discount Badge */}
            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-lg font-semibold">
              {Math.round(
                ((product.price - product.sale_price) / product.price) * 100
              )}
              % OFF
            </span>
          </div>
        ) : (
          <ShopCurrency
            currency={product.shops?.shop_currency}
            price={product.price}
            className="text-brand"
            size="2xl"
            showBoth={true} // Show both for transparency
          />
        )}
      </div>
    </div>
  );
}
```

### 9. Wishlist Page

```javascript
function WishlistPage() {
  const { wishlistItems } = useWishlistStore();

  return (
    <div className="wishlist-page">
      <h1>My Wishlist</h1>

      <div className="wishlist-grid">
        {wishlistItems.map((item) => (
          <div key={item.id} className="wishlist-card">
            <img src={item.image} alt={item.title} />
            <h3>{item.title}</h3>

            {/* Each item converts from its shop currency */}
            <ShopCurrency
              currency={item.shop_currency}
              price={item.price}
              className="text-lg font-bold text-brand"
              showTooltip={true}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 10. Shop Product Grid

```javascript
function ShopProductGrid({ shop, products }) {
  return (
    <div>
      <h2>{shop.shop_name} - Products</h2>
      <p className="text-sm text-gray-600">
        Shop Currency: {shop.shop_currency}
      </p>

      <div className="product-grid">
        {products.map((product) => (
          <div key={product.id} className="product-card">
            <img src={product.image} alt={product.title} />
            <h3>{product.title}</h3>

            {/* All products from this shop use same currency */}
            <ShopCurrency
              currency={shop.shop_currency}
              price={product.price}
              className="text-xl font-bold"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## 🎯 Props Reference

| Prop                    | Type      | Default      | Description                                      |
| ----------------------- | --------- | ------------ | ------------------------------------------------ |
| `currency`              | `string`  | **required** | Shop's currency code (e.g., 'USD', 'INR', 'EUR') |
| `price`                 | `number`  | **required** | Price in shop's currency                         |
| `className`             | `string`  | `""`         | Additional CSS classes                           |
| `convertToUserCurrency` | `boolean` | `true`       | Enable auto-conversion                           |
| `showBoth`              | `boolean` | `false`      | Show converted + original prices                 |
| `showTooltip`           | `boolean` | `true`       | Show original price on hover                     |
| `minimumFractionDigits` | `number`  | `0`          | Minimum decimal places                           |
| `maximumFractionDigits` | `number`  | `2`          | Maximum decimal places                           |
| `size`                  | `string`  | `'base'`     | Text size: `xs`, `sm`, `base`, `lg`, `xl`, `2xl` |

---

## 🌍 Multi-Vendor Scenarios

### Scenario 1: Cart with Mixed Currencies

```javascript
// Cart items from 3 different shops with 3 different currencies
const cartItems = [
  { id: 1, shop: "Shop A", shop_currency: "USD", price: 50 },
  { id: 2, shop: "Shop B", shop_currency: "INR", price: 1000 },
  { id: 3, shop: "Shop C", shop_currency: "EUR", price: 30 },
];

// User in India sees:
// Shop A: ₹4,156 (converted from $50)
// Shop B: ₹1,000 (no conversion needed)
// Shop C: ₹2,760 (converted from €30)

function Cart() {
  return (
    <div>
      {cartItems.map((item) => (
        <div key={item.id}>
          <span>{item.shop}</span>
          <ShopCurrency
            currency={item.shop_currency}
            price={item.price}
            showBoth={true} // Show original for transparency
          />
        </div>
      ))}
    </div>
  );
}
```

### Scenario 2: Search Results from Multiple Shops

```javascript
// Search results can have products from shops with different currencies
function SearchResults({ products }) {
  return (
    <div className="search-results">
      {products.map((product) => (
        <div key={product.id} className="product-card">
          <img src={product.image} alt={product.title} />
          <h3>{product.title}</h3>

          {/* Shop badge shows which shop it's from */}
          <ShopBadge shop={product.shops} size="sm" />

          {/* Price auto-converts from shop's currency */}
          <ShopCurrency
            currency={product.shops.shop_currency}
            price={product.price}
            className="text-xl font-bold text-brand mt-2"
            showTooltip={true}
          />
        </div>
      ))}
    </div>
  );
}
```

---

## 🔧 How It Works

1. **User visits site** → Location detected automatically
2. **User's currency determined** → Based on country (e.g., India → INR)
3. **Product displays** → Shop currency (e.g., USD) detected
4. **Conversion happens** → USD → INR using real-time rates
5. **Price displayed** → Shows `₹4,156` instead of `$50`
6. **Cache used** → Rates cached for 24 hours (fast!)

---

## ⚡ Performance

- **Fast**: Cached exchange rates (updated daily)
- **Efficient**: Location detected once, cached for 7 days
- **Lightweight**: Minimal API calls
- **Fallback**: Works even if API fails (uses backup rates)

---

## 🧪 Testing

### Test Different Countries

```javascript
// Method 1: Clear cache and let it detect
localStorage.removeItem("user_location_data");
location.reload();

// Method 2: Use browser dev tools to change timezone
// Settings → Advanced → Change timezone

// Method 3: Use VPN to simulate different countries
```

### Test with Console

```javascript
// Check detected location
const location = JSON.parse(localStorage.getItem("user_location_data"));
console.log("Detected currency:", location.location.currency);

// Check cached exchange rates
const rates = JSON.parse(localStorage.getItem("currency_exchange_rates"));
console.log("Exchange rates:", rates);
```

---

## 🎨 Styling Tips

### Match Your Brand

```javascript
// Brand color
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  className="text-brand font-bold"  // Your brand color
/>

// Sale price (red)
<ShopCurrency
  currency={shop.shop_currency}
  price={product.sale_price}
  className="text-red-600 font-bold"
/>

// Crossed out original price
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  className="text-gray-500 line-through"
/>
```

### Responsive Sizing

```javascript
// Responsive text sizes
<ShopCurrency
  currency={shop.shop_currency}
  price={product.price}
  className="text-base md:text-lg lg:text-xl"
/>
```

---

## ✅ Best Practices

1. **Always use `showBoth={true}` for checkout** - Transparency is important
2. **Use tooltips for product cards** - Clean UI, detailed on hover
3. **Disable conversion in vendor dashboard** - Vendors see their original prices
4. **Show original in cart** - Let users know the actual shop currency
5. **Cache is good** - Don't clear it unnecessarily

---

## 🐛 Troubleshooting

### Prices Not Converting?

- Check if `CurrencyProvider` is in your layout
- Verify shop has `shop_currency` field in database
- Check browser console for errors
- Clear cache: `localStorage.clear()`

### Wrong Currency Detected?

- Clear cache: `localStorage.removeItem('user_location_data')`
- Check browser timezone settings
- Use manual currency selector in settings

### Conversion Seems Wrong?

- Exchange rates update daily (might be slightly off)
- Check the actual rate in localStorage
- Remember: This is for display, actual payment may differ

---

## 🔮 Advanced Usage

### Custom Loading State

```javascript
function CustomShopCurrency({ price, currency }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => setIsLoading(false), 1000);
  }, []);

  if (isLoading) {
    return <Skeleton className="h-6 w-20" />;
  }

  return <ShopCurrency currency={currency} price={price} showBoth={true} />;
}
```

### With Animation

```javascript
<motion.div
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3 }}
>
  <ShopCurrency currency={shop.shop_currency} price={product.price} size="xl" />
</motion.div>
```

---

## 📞 Support

Need help? Check:

- Main guide: `docs/CURRENCY_CONVERSION_GUIDE.md`
- Examples: `docs/CURRENCY_CONVERSION_EXAMPLES.js`
- README: `docs/CURRENCY_CONVERSION_README.md`

---

## 🎉 Summary

You now have **automatic currency conversion** in `ShopCurrency`!

- ✅ No code changes needed in existing usage
- ✅ Works everywhere you use `ShopCurrency`
- ✅ Handles multi-vendor scenarios perfectly
- ✅ Fast, cached, and reliable
- ✅ User-friendly with tooltips and both-price display

**Just use `ShopCurrency` and it works!** 🚀

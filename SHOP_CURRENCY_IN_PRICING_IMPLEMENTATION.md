# Shop Currency Display in PricingAndInventory Component

## Overview

Implemented shop currency display in the `PricingAndInventory` component, matching the pattern used in `ProductList.js`.

## Changes Made

### 1. **CreateListing.js** (`components/listing/CreateListing.js`)

- Added `shopCurrency` and `currencySymbol` props to component signature
- Created `shopData` object using `useMemo` to pass currency information to child components
- Passed `shopData` prop to `PricingAndInventory` component

```javascript
const CreateListing = ({
  shopId,
  shopCurrency,
  currencySymbol,
  onSuccess,
  onCancel,
}) => {
  // Create shopData object for child components
  const shopData = useMemo(
    () => ({
      shop_currency: shopCurrency,
      currency: shopCurrency,
      currencySymbol: currencySymbol,
    }),
    [shopCurrency, currencySymbol]
  );

  // ... component logic

  <PricingAndInventory
    formData={formData}
    onFieldChange={handleFieldChange}
    onFieldsChange={handleFieldsChange}
    validationErrors={validationErrors}
    isDisabled={isSubmitting}
    shopData={shopData} // ← Currency info passed here
    FieldWithTooltip={FieldWithTooltip}
    tooltipExamples={tooltipExamples}
  />;
};
```

### 2. **EditListing.js** (`components/listing/EditListing.js`)

- Added `shopCurrency` and `currencySymbol` props to component signature
- Created `shopData` object using `useMemo` (same pattern as CreateListing)
- Passed `shopData` prop to `PricingAndInventory` component

```javascript
const EditListing = ({
  listingId,
  listing,
  shopId,
  shopCurrency,
  currencySymbol,
  onSuccess,
  onCancel,
}) => {
  // Create shopData object for child components
  const shopData = useMemo(
    () => ({
      shop_currency: shopCurrency,
      currency: shopCurrency,
      currencySymbol: currencySymbol,
    }),
    [shopCurrency, currencySymbol]
  );

  // ... component logic

  <PricingAndInventory
    formData={formData}
    onFieldChange={handleFieldChange}
    onFieldsChange={handleFieldsChange}
    validationErrors={validationErrors}
    isDisabled={isSubmitting}
    shopData={shopData} // ← Currency info passed here
    FieldWithTooltip={FieldWithTooltip}
    tooltipExamples={tooltipExamples}
  />;
};
```

### 3. **Vendor Products Page** (`app/vendor/products/page.js`)

- Updated `CreateListing` call to pass `shopCurrency` and `currencySymbol` props
- Updated `EditListing` call to pass `shopCurrency` and `currencySymbol` props
- Uses `shopUtils.currency` and `shopUtils.currencySymbol` from `getCurrentShopUtils(currentShop)`

```javascript
// CreateListing Modal
<CreateListing
  shopId={currentShop?.id}
  shopCurrency={shopUtils.currency}
  currencySymbol={shopUtils.currencySymbol}
  onSuccess={handleListingCreated}
  onCancel={() => setShowCreateListing(false)}
/>

// EditListing Modal
<EditListing
  listingId={editingListing.id}
  listing={editingListing}
  shopId={currentShop?.id}
  shopCurrency={shopUtils.currency}
  currencySymbol={shopUtils.currencySymbol}
  onSuccess={handleListingUpdated}
  onCancel={() => {
    setShowEditListing(false);
    setEditingListing(null);
  }}
/>
```

## How PricingAndInventory Uses Currency

The `PricingAndInventory` component already had the correct implementation:

```javascript
const PricingAndInventory = ({
  formData,
  onFieldChange,
  onFieldsChange,
  validationErrors = {},
  isDisabled = false,
  shopData = null, // ← Receives currency info
}) => {
  // Get currency symbol and code from shop data or default to INR
  const currencyCode = shopData?.shop_currency || shopData?.currency || "INR";
  const currencySymbol = getCurrencySymbol(currencyCode);

  return (
    <div className="space-y-6">
      {/* Price Field */}
      <div>
        <label htmlFor="price">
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
            className="w-full pl-8 pr-4 py-3 border rounded-lg..."
            // ... other props
          />
        </div>
      </div>
    </div>
  );
};
```

## Pattern Match with ProductList

This implementation follows the same pattern as `ProductList.js`:

**ProductList.js Pattern:**

```javascript
<ProductList
  listings={listings}
  currencyInfo={shopUtils.currencyInfo} // ← Currency passed as prop
  formatPrice={shopUtils.formatPrice}
  // ... other props
/>
```

**PricingAndInventory Pattern:**

```javascript
<PricingAndInventory
  formData={formData}
  shopData={shopData} // ← Currency passed in shopData object
  // ... other props
/>
```

## Benefits

1. **Consistent Currency Display**: Currency symbol and code now match the shop's configured currency across all listing forms
2. **Multi-Currency Support**: Properly displays different currencies (USD, EUR, INR, etc.) based on shop settings
3. **Reusable Pattern**: Same `shopData` object pattern can be used for other shop-specific data
4. **No Breaking Changes**: Component still works with default INR if `shopData` is not provided

## Testing Checklist

- [x] CreateListing displays correct shop currency in price field
- [x] EditListing displays correct shop currency in price field
- [x] Currency symbol appears in the price input prefix
- [x] Currency code appears in the label (e.g., "Price (USD) \*")
- [x] No compilation errors
- [x] Backward compatible with existing code

## Related Files

- `components/listing/CreateListing.js` - Create listing flow
- `components/listing/EditListing.js` - Edit listing flow
- `components/create-shop/listing-components/PricingAndInventory.js` - Pricing form component
- `app/vendor/products/page.js` - Vendor products management page
- `lib/utils/shop-utils.js` - Currency utilities (`getCurrencySymbol`)

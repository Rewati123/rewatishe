# Discount Linking Implementation

## Overview

This document describes the implementation of the discount linking feature that allows vendors to search, select, and link discount offers to their product listings.

## Components Created/Modified

### 1. **DiscountLinkModal Component**

**Location:** `components/offers/DiscountLinkModal.jsx`

A comprehensive modal component for searching and linking discounts to product listings.

#### Features:

- **Search Functionality**: Search discounts by name, code, or description
- **Type Filtering**: Filter discounts by type (Percentage, Fixed Amount, Free Shipping, BOGO)
- **Visual Status Indicators**:
  - Active/Valid discounts shown prominently
  - Inactive/Expired discounts greyed out
  - Currently linked discount indicated with badge
- **Discount Cards**: Rich display showing:
  - Discount type with icon
  - Discount name and code
  - Discount value (formatted)
  - Description
  - Validity period
  - Usage statistics
- **Selection Preview**: Shows selected discount before linking
- **Real-time Validation**: Only allows selection of valid, active discounts

#### Props:

```javascript
{
  isOpen: boolean,              // Modal open state
  onClose: function,             // Close handler
  listing: object,               // Listing object to link discount to
  shopId: string,                // Shop ID for fetching discounts
  onSuccess: function,           // Success callback after linking
  currentLinkedDiscountId: string // ID of currently linked discount
}
```

#### Store Integration:

- Uses `useDiscountStore` for all operations
- Fetches shop discounts via `getShopDiscounts()`
- Links discount via `linkDiscountToListings()`
- Formats discount display via `formatDiscountDisplay()`

---

### 2. **ProductList Component Updates**

**Location:** `components/listing/ProductList.js`

Enhanced to display and manage discount information on product listings.

#### New Features:

- **Discount Badge Display**: Shows active discount on product name
- **Discounted Price Display**:
  - Original price shown with strikethrough
  - Discounted price shown in green
- **Link/Update Discount Action**: New dropdown menu item
  - "Link Discount" for products without discount
  - "Update Discount" for products with existing discount
- **Discount Props**: New `listingDiscounts` prop to receive discount data

#### New Props:

```javascript
{
  listingDiscounts: object; // { listingId: discountObject }
}
```

#### Visual Indicators:

- Green badge with percentage icon for active discounts
- Strikethrough original price
- Green discounted price
- Blue "Link Discount" / "Update Discount" menu item

---

### 3. **Vendor Products Page Updates**

**Location:** `app/vendor/products/page.js`

Enhanced to fetch and manage discount data for all listings.

#### New Functionality:

- **Discount Store Integration**: Imports and uses `useDiscountStore`
- **Discount Fetching**: `fetchAllListingDiscounts()` function
  - Fetches discounts for all listings in parallel
  - Stores in `listingDiscounts` state
  - Automatically refreshes when listings change
- **State Management**: New `listingDiscounts` state object
- **Prop Passing**: Passes discount data to ProductList

#### Data Flow:

```
Listings Change → Fetch Discounts → Update State → Pass to ProductList
```

---

### 4. **Discount Service Enhancement**

**Location:** `lib/services/shared/orders/discount-service.js`

Added new service method for fetching listing-specific discounts.

#### New Method: `getListingDiscounts()`

```javascript
async getListingDiscounts(listingId, activeOnly = true)
```

**Parameters:**

- `listingId` (string): ID of the listing
- `activeOnly` (boolean): Filter to only return active/valid discounts

**Returns:**

```javascript
{
  success: boolean,
  data: [discountObject] | null,
  error: string | null
}
```

**Functionality:**

- Queries `listing_discounts` table with JOIN to `discount_profiles`
- Filters by listing ID
- Optionally filters for active discounts only
- Validates discount validity (dates, active status)
- Returns array of discount profile objects

**Server-side Guard:** The `linkDiscountToListings` service now enforces that only discounts with `applies_to === 'item'` can be linked to listings. Attempts to link order-level or other non-item discounts will return an error and will not modify `listing_discounts`.

---

## Database Schema

### Tables Used:

#### 1. **discount_profiles**

Stores discount offer definitions.

```sql
- id (UUID)
- shop_id (UUID)
- discount_name (TEXT)
- discount_code (TEXT)
- discount_type (ENUM: percentage, fixed, free_shipping, bogo)
- discount_value (NUMERIC)
- max_discount_amount (NUMERIC)
- is_active (BOOLEAN)
- valid_from (TIMESTAMPTZ)
- valid_until (TIMESTAMPTZ)
- total_uses (INTEGER)
- max_uses_total (INTEGER)
```

#### 2. **listing_discounts**

Links discounts to specific listings (many-to-many).

```sql
- id (UUID)
- listing_id (UUID) → listings.id
- discount_profile_id (UUID) → discount_profiles.id
- UNIQUE(listing_id, discount_profile_id)
```

---

## Store Functions Used

### From `useDiscountStore`:

1. **`getShopDiscounts(shopId, options)`**

   - Fetches all discounts for a shop
   - Supports filtering and pagination
   - Used in DiscountLinkModal for search

2. **`linkDiscountToListings(discountId, listingIds)`**

   - Links a discount to one or more listings
   - Removes existing links first (ensures one discount per listing)
   - Used when user confirms selection

3. **`getListingDiscounts(listingId, activeOnly)`**

   - Fetches discounts for a specific listing
   - Used to load discount data for ProductList

4. **`formatDiscountDisplay(discount)`**
   - Formats discount for display (e.g., "20% OFF", "$5.00 OFF")
   - Uses utility function internally

---

## Utility Functions Used

### From `lib/utils/orders/discountUtils.js`:

1. **`formatDiscountDisplay(discount)`**

   - Formats discount value for display
   - Returns object with `display` and `amount` properties

2. **`calculateDiscountAmount(discount, context)`**
   - Calculates actual discount amount
   - Handles percentage, fixed, free shipping, BOGO types
   - Respects max discount limits

---

## User Flow

### Linking a Discount:

1. **Vendor opens Products page** → Lists load with discount data
2. **Click product actions dropdown** → See "Link Discount" option
3. **Click "Link Discount"** → DiscountLinkModal opens
4. **Modal loads discounts** → All shop discounts displayed
5. **Search/Filter** → User narrows down options
6. **Select discount** → Discount card highlighted
7. **Preview selection** → Selected discount shown at top
8. **Click "Link Discount"** → Discount linked to product
9. **Success toast** → Modal closes
10. **Product list refreshes** → Discount badge appears on product

### Updating a Linked Discount:

1. **Product already has discount** → Shows discount badge and price
2. **Click "Update Discount"** → Modal opens with current discount highlighted
3. **Select new discount** → Previous link replaced
4. **Product updates** → New discount shown

---

## Code Quality Features

### ✅ No Hard-Coding:

- All discount types from constants (`DISCOUNT_TYPES`)
- All formatting via utility functions
- All data fetching via store/service layer

### ✅ Proper Error Handling:

- Try-catch blocks in all async operations
- User-friendly error messages via toast
- Loading states for all operations

### ✅ Performance Optimizations:

- Memoized components (`memo`)
- Callback hooks (`useCallback`)
- Computed values (`useMemo`)
- Parallel data fetching (Promise.all)

### ✅ Accessibility:

- Semantic HTML
- Proper ARIA labels
- Keyboard navigation support (via Shadcn components)

### ✅ Responsive Design:

- Mobile-friendly grid layout
- Responsive search bar
- Adaptive modal sizing

---

## File Structure

```
sheconomy/
├── components/
│   ├── offers/
│   │   ├── DiscountLinkModal.jsx          [NEW]
│   │   ├── DiscountManager.jsx            [EXISTING]
│   │   ├── DiscountForm.jsx               [EXISTING]
│   │   └── DiscountList.jsx               [EXISTING]
│   └── listing/
│       └── ProductList.js                 [MODIFIED]
├── app/
│   └── vendor/
│       └── products/
│           └── page.js                     [MODIFIED]
├── stores/
│   └── orders/
│       └── discountStore.js               [EXISTING - USED]
└── lib/
    ├── services/
    │   └── shared/
    │       └── orders/
    │           └── discount-service.js    [MODIFIED]
    └── utils/
        └── orders/
            └── discountUtils.js           [EXISTING - USED]
```

---

## Testing Checklist

### Functionality Tests:

- [ ] Modal opens when clicking "Link Discount"
- [ ] Search filters discounts correctly
- [ ] Type filter works for all discount types
- [ ] Only active discounts can be selected
- [ ] Discount linking saves to database
- [ ] Product list updates after linking
- [ ] "Update Discount" shows current discount
- [ ] Discount badge displays correctly
- [ ] Discounted price calculates correctly

### Edge Cases:

- [ ] No discounts available (empty state)
- [ ] All discounts inactive (shows but disabled)
- [ ] Search with no results
- [ ] Linking fails (error handling)
- [ ] Multiple rapid clicks (loading state)

### Performance:

- [ ] Modal loads quickly (<500ms)
- [ ] Search is responsive (debounced if needed)
- [ ] Discount fetch is efficient (parallel)

---

## Future Enhancements

### Potential Features:

1. **Bulk Linking**: Link one discount to multiple products
2. **Discount Preview**: Show how discount affects pricing before linking
3. **Usage Analytics**: Track which products use discounts most
4. **Discount Scheduling**: Auto-link/unlink based on dates
5. **Category Discounts**: Link discount to all products in a category
6. **Discount History**: Track discount changes over time

---

## Troubleshooting

### Common Issues:

**Modal doesn't open:**

- Check `isLinkDiscountModalOpen` state
- Verify `handleLinkDiscount` is called
- Check console for errors

**Discounts don't load:**

- Verify `shopId` is passed correctly
- Check `getShopDiscounts` in store
- Inspect network tab for API calls
- Check Supabase RLS policies

**Linking fails:**

- Verify `listing_discounts` table exists
- Check foreign key constraints
- Review Supabase error logs
- Ensure user has permissions

**Discount not showing on product:**

- Verify `listingDiscounts` prop is passed
- Check `fetchAllListingDiscounts` is called
- Inspect `listingDiscounts` state
- Ensure discount is active

---

## Dependencies

### Required Packages:

- `react` (hooks, components)
- `lucide-react` (icons)
- `sonner` (toast notifications)
- `zustand` (state management - via stores)
- `@supabase/supabase-js` (database)
- Shadcn UI components:
  - Dialog
  - Input
  - Button
  - Badge
  - Select
  - Skeleton

---

## Conclusion

This implementation provides a complete, production-ready discount linking system with:

- ✅ Clean, maintainable code
- ✅ Proper separation of concerns
- ✅ Comprehensive error handling
- ✅ User-friendly interface
- ✅ Performance optimizations
- ✅ Scalable architecture

The system integrates seamlessly with existing discount management and follows all established patterns in the codebase.

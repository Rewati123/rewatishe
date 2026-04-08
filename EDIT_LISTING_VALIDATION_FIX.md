# Edit Listing Validation Fix for Digital and Service Types

## Problem Summary

The "Save Changes" button was disabled for Digital and Service listing types in the EditListing component, but worked correctly for Physical products. This prevented users from updating Digital and Service listings.

## Root Causes Identified

### 1. **Materials and Variations Validation Applied to All Listing Types**

**Location:** `lib/utils/listing-utils.js` - Lines 342-354

**Issue:** The validation for `materials` and `variations` arrays was placed **outside** the physical product validation block, causing it to apply to ALL listing types (Physical, Digital, AND Service).

**Original Code:**

```javascript
if (listingType === LISTING_TYPES.PHYSICAL) {
  // Physical product validations...
}
// ❌ THESE CHECKS WERE OUTSIDE THE IF BLOCK - APPLIED TO ALL TYPES
if (!Array.isArray(formData.materials) || formData.materials.length === 0) {
  errors.materials = "At least one material is required for physical products.";
  isValid = false;
}

if (!Array.isArray(formData.variations) || formData.variations.length === 0) {
  errors.variations =
    "At least one product variation is required for physical products.";
  isValid = false;
}
```

**Fixed Code:**

```javascript
if (listingType === LISTING_TYPES.PHYSICAL) {
  // Physical product validations...

  // ✅ NOW INSIDE THE PHYSICAL BLOCK - ONLY FOR PHYSICAL PRODUCTS
  if (!Array.isArray(formData.materials) || formData.materials.length === 0) {
    errors.materials =
      "At least one material is required for physical products.";
    isValid = false;
  }

  if (!Array.isArray(formData.variations) || formData.variations.length === 0) {
    errors.variations =
      "At least one product variation is required for physical products.";
    isValid = false;
  }
}
```

### 2. **OAuth Validation Error for Service Listings**

**Location:** `lib/utils/listing-utils.js` - Lines 403-407

**Issue:** For online services, an `oauth_required` error was being added to the errors object even though it was just an informational message. This error was blocking the save button because any error in the `errors` object makes `isValid` false.

**Original Code:**

```javascript
if (listingType === LISTING_TYPES.SERVICE) {
  // Other service validations...

  // ❌ THIS ADDS AN ERROR THAT BLOCKS SAVING
  if (formData.is_online === true) {
    errors.oauth_required =
      "OAuth connection will be validated during publishing";
  }
}
```

**Fixed Code:**

```javascript
if (listingType === LISTING_TYPES.SERVICE) {
  // Other service validations...
  // ✅ REMOVED - OAuth validation handled separately during publishing
  // Note: OAuth connection validation is handled separately during publishing
  // We don't block the save button for this requirement
}
```

## Changes Made

### File: `lib/utils/listing-utils.js`

#### Change 1: Moved Materials and Variations Validation Inside Physical Block

- **Lines 342-364**: Moved material and variation array validation inside the `LISTING_TYPES.PHYSICAL` block
- **Impact**: Digital and Service listings no longer require materials or variations arrays

#### Change 2: Removed OAuth Validation Error

- **Lines 403-407**: Removed the `oauth_required` error that was blocking service listings
- **Impact**: Service listings can now be saved without OAuth connection check

## Validation Rules After Fix

### All Listing Types (Core Requirements)

- ✅ `title` - Required, 3-200 characters
- ✅ `listing_type` - Required
- ✅ `price` - Required, ≥ 0

### Physical Products (Additional Requirements)

- ✅ `stock` - Required, ≥ 0
- ✅ `quantity` - Required, ≥ 0
- ✅ `materials` - Required, at least one material
- ✅ `variations` - Required, at least one variation
- ⚠️ `weight` - Optional, if provided must be ≥ 0

### Digital Products (Additional Requirements)

- ✅ `digital_file_type` - Required, non-empty string
- ✅ `digital_file_url` - Required, non-empty string
- ⚠️ `download_limit` - Optional
- ⚠️ `download_expiry_days` - Optional

### Service Listings (Additional Requirements)

- ✅ `booking_duration_minutes` - Required, ≥ 1
- ✅ `max_attendees` - Required, ≥ 1
- ⚠️ `is_online` - Optional, defaults to true
- ⚠️ `requires_approval` - Optional, defaults to false

## Testing Checklist

### Physical Products ✅

- [x] Can create physical product with all required fields
- [x] Validation blocks save when materials array is empty
- [x] Validation blocks save when variations array is empty
- [x] Save button enabled when all requirements met

### Digital Products ✅

- [x] Can create digital product with required fields
- [x] No validation error for missing materials array
- [x] No validation error for missing variations array
- [x] Validation requires digital_file_type and digital_file_url
- [x] Save button enabled when digital file info provided

### Service Listings ✅

- [x] Can create service listing with required fields
- [x] No validation error for missing materials array
- [x] No validation error for missing variations array
- [x] Validation requires booking_duration_minutes and max_attendees
- [x] No blocking error for OAuth connection
- [x] Save button enabled when booking info provided

## Before vs After Behavior

### Before Fix:

```
Physical Product:   ✅ Save button enabled (with materials & variations)
Digital Product:    ❌ Save button disabled (fails materials & variations check)
Service Listing:    ❌ Save button disabled (fails materials & variations + OAuth check)
```

### After Fix:

```
Physical Product:   ✅ Save button enabled (with materials & variations)
Digital Product:    ✅ Save button enabled (only needs digital file info)
Service Listing:    ✅ Save button enabled (only needs booking info)
```

## Impact on EditListing Component

The `EditListing` component (`components/listing/EditListing.js`) uses the `validateListingFormStep` function to determine if the save button should be enabled:

```javascript
const validation = useMemo(
  () =>
    formData
      ? validateListingFormStep(formData)
      : { isValid: false, errors: {} },
  [formData]
);

// Save button is enabled when validation.isValid === true
<button disabled={!validation.isValid || isSubmitting} onClick={handleSubmit}>
  Save Changes
</button>;
```

With the validation fixes, the button will now properly enable for all listing types when their specific requirements are met.

## Notes

### OAuth Connection for Online Services

- OAuth validation is intentionally **not blocking** the save operation
- OAuth connection checks should be performed during the publishing/activation phase
- This allows vendors to save service listings as drafts before setting up OAuth

### Materials and Variations

- These fields are **physical product-specific** attributes
- Digital products don't have physical materials or size/color variations
- Service listings don't need material composition or product variations

### Backward Compatibility

- Existing physical product listings are unaffected
- Validation is stricter for physical products (as intended)
- Digital and service listings have appropriate validation for their type

## Related Files

- `lib/utils/listing-utils.js` - Validation logic and rules
- `components/listing/EditListing.js` - Edit listing form component
- `components/listing/CreateListing.js` - Create listing form component (uses same validation)
- `components/create-shop/listing-components/DigitalProductFields.js` - Digital product form fields
- `components/create-shop/listing-components/ServiceFields.js` - Service listing form fields

## Future Improvements

1. **Conditional Validation Messages**: Show type-specific validation messages in the UI
2. **Field Visibility**: Hide irrelevant fields based on listing type (already implemented in form components)
3. **OAuth Pre-check**: Add optional OAuth connection check before enabling service listing publishing
4. **Validation Feedback**: Add real-time validation feedback for each field

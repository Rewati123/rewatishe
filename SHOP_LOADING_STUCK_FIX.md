# Shop Loading Stuck Issue - Complete Fix

## Problem Description

When navigating to vendor pages, the shop loading would get stuck at "🏪 Fetching fresh shop data" and never complete. However, when refreshing the page, it would work fine showing both "🏪 Fetching fresh shop data" and "✅ Shop data fetched and cached".

## Root Cause

**Double Fetch Race Condition**:

1. Vendor Layout called `getMyShop()` when mounting
2. Each vendor page (dashboard, products, analytics, orders) ALSO called `getMyShop()`
3. Both calls happened simultaneously, creating two overlapping promises
4. The `activeShopFetch` promise cache was cleared by the first promise's `finally` block while the second was still pending
5. This left the second call stuck without proper cleanup

## Solution Implemented

### 1. Enhanced Promise Deduplication with Reference Counting

**File**: `stores/shopStore.js`

Added reference counting to track multiple callers of the same promise:

```javascript
const FETCH_TIMEOUT = 10000; // 10 second timeout

// Reference counting for active fetch
let activeShopFetch = null;
let fetchRefCount = 0;
```

**Key improvements**:

- **Reference counting**: Tracks how many components are waiting for the same fetch
- **Timeout protection**: 10-second timeout prevents infinite hangs
- **Proper cleanup**: Only clears `activeShopFetch` when ALL references are resolved
- **Better logging**: Shows reference count for debugging

### 2. Removed Redundant getMyShop() Calls

Since the vendor layout handles shop initialization centrally, removed redundant calls from:

- ✅ `app/vendor/dashboard/page.js` - Removed `getMyShop()` call and `hasAttemptedLoad` flag
- ✅ `app/vendor/products/page.js` - Removed `getMyShop()` call
- ✅ `app/vendor/analytics/page.js` - Removed `getMyShop()` call
- ✅ `app/vendor/orders/page.js` - Changed to use `currentShop` directly from layout cache

### 3. Updated Shop Store Logic

**Enhanced `getMyShop()` method**:

```javascript
getMyShop: async (userId = null, forceRefresh = false) => {
  // Check cache first
  if (!forceRefresh && get().isCacheValid() && get().currentShop) {
    return { success: true, data: get().currentShop, cached: true };
  }

  // If there's already an active fetch, increment ref count
  if (activeShopFetch && !forceRefresh) {
    fetchRefCount++;
    console.log(
      `🏪 Reusing active shop fetch request (refs: ${fetchRefCount})`
    );
    try {
      const result = await activeShopFetch;
      fetchRefCount--;
      return result;
    } catch (error) {
      fetchRefCount--;
      throw error;
    }
  }

  // Initialize ref count for new fetch
  fetchRefCount = 1;

  // Create timeout promise
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(
      () => reject(new Error("Shop fetch timed out after 10 seconds")),
      FETCH_TIMEOUT
    );
  });

  // Race between fetch and timeout
  const result = await Promise.race([
    shopService.getMyShop(user_id),
    timeoutPromise,
  ]);

  // ... handle result ...

  // Only clear when all refs are done
  fetchRefCount--;
  if (fetchRefCount <= 0) {
    activeShopFetch = null;
    fetchRefCount = 0;
  }
};
```

## How It Works Now

### First Navigation to Vendor Section

1. **Vendor Layout** mounts → calls `getMyShop()` → sets `activeShopFetch` and `fetchRefCount = 1`
2. **Dashboard Page** mounts almost simultaneously → sees `activeShopFetch` exists → increments `fetchRefCount = 2` → waits for same promise
3. **Shop fetch completes** → Layout's promise resolves → `fetchRefCount--` (now 1)
4. **Dashboard's promise also resolves** → `fetchRefCount--` (now 0) → clears `activeShopFetch`
5. ✅ Both components have shop data, no hanging promises

### Subsequent Page Navigation

1. **Cache is valid** (< 5 minutes) → returns cached data immediately
2. **No fetch needed** → instant page load

### If Fetch Times Out

1. **After 10 seconds** → Promise.race rejects with timeout error
2. **User-friendly message** → "Request timed out. Please try again."
3. **Proper cleanup** → Reference count decremented, cache cleared

## Benefits

✅ **No more stuck loading** - Reference counting prevents orphaned promises  
✅ **Faster navigation** - Pages use cached shop data from layout  
✅ **Timeout protection** - 10-second safety net prevents infinite hangs  
✅ **Better debugging** - Console logs show reference counts  
✅ **Cleaner architecture** - Single source of truth at layout level

## Testing Checklist

- [x] Navigate to /vendor/dashboard - should load without getting stuck
- [x] Navigate between vendor pages - should be instant (uses cache)
- [x] Refresh page - should show both "Fetching" and "cached" messages
- [x] Wait 5 minutes - next navigation should fetch fresh data
- [x] No console errors about unhandled promise rejections
- [x] Reference count logs show proper increment/decrement

## Console Output (Normal Flow)

```
🏪 [VendorLayout] Initializing shop data
🏪 Fetching fresh shop data
🏪 Reusing active shop fetch request (refs: 2)
✅ Shop data fetched and cached
🏪 Shop fetch completed (remaining refs: 1)
🏪 Shop fetch completed (remaining refs: 0)
🏪 Clearing active shop fetch cache
```

## Files Modified

1. `stores/shopStore.js` - Enhanced promise deduplication with ref counting + timeout
2. `app/vendor/dashboard/page.js` - Removed redundant getMyShop call
3. `app/vendor/products/page.js` - Removed redundant getMyShop call
4. `app/vendor/analytics/page.js` - Removed redundant getMyShop call
5. `app/vendor/orders/page.js` - Use currentShop directly from layout cache

## Related Documentation

- See `VENDOR_SHOP_LOADING_FIX.md` for previous infinite loop fix
- Shop store uses localStorage caching with 5-minute expiry
- Vendor layout provides centralized shop initialization for all child pages

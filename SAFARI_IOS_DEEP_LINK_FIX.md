# Safari iOS Deep Link Fix - Complete Guide

## Issue Summary

The "Safari cannot open the page because the address is invalid" error was occurring when clicking "Open App" on iOS devices. This is a Safari-specific behavior where it rejects custom URL schemes (`sheconomy://`) when the app is not installed or when trying to detect app installation.

## Root Cause

1. **Safari's Strict URL Handling**: Safari shows an error when navigating to unknown URL schemes
2. **Blur/Focus Detection Doesn't Work**: The previous method of detecting app installation via blur/focus events is unreliable on Safari
3. **Missing Universal Links Setup**: iOS works better with Universal Links (HTTPS URLs that open in app)

## Fixes Applied

### 1. Safari-Safe Deep Link Method (`lib/utils/mobile-detection.js`)

Changed from `window.location.href = deepLink` to a hidden iframe method:

```javascript
// New method: Uses hidden iframe to avoid Safari error
function tryOpenAppWithIframe(deepLink) {
  const iframe = document.createElement("iframe");
  iframe.style.display = "none";
  iframe.src = deepLink;
  // ... timeout and visibility detection
}
```

**Why this works:**
- Iframes fail silently in Safari when the URL scheme is invalid
- No error dialogs shown to user
- Still allows app to open if installed

### 2. iOS Auto-Open Disabled (`MobileAppBanner.jsx`)

```javascript
// Only auto-open for Android, not iOS
if (MOBILE_APP_CONFIG.detection.autoOpen && device.isMobilePhone && device.os === "android") {
  // Auto-open logic
}
```

**Why:** iOS doesn't have reliable app detection, so we show a banner instead.

### 3. Universal Links Configuration

Created `public/.well-known/apple-app-site-association`:

```json
{
  "applinks": {
    "apps": [],
    "details": [
      {
        "appID": "TEAM_ID.com.sheconomy.ecommerce",
        "paths": ["*"]
      }
    ]
  }
}
```

## Setup Required

### For iOS Universal Links

1. **Update Team ID**: Replace `TEAM_ID` in `public/.well-known/apple-app-site-association` with your actual Apple Developer Team ID

2. **Configure in Xcode**:
   - Open your iOS app in Xcode
   - Go to **Signing & Capabilities**
   - Add **Associated Domains** capability
   - Add domain: `applinks:sheconomy.com` (your production domain)
   - Add domain: `applinks:www.sheconomy.com`

3. **Verify the file is accessible**:
   - Deploy to production
   - Visit: `https://sheconomy.com/.well-known/apple-app-site-association`
   - Should return JSON with `Content-Type: application/json`

### For Android App Links

1. **Get SHA256 Fingerprint**:
   ```bash
   keytool -list -v -keystore your-release-key.keystore -alias your-alias
   ```

2. **Update assetlinks.json**: Replace `YOUR_APP_SHA256_FINGERPRINT_HERE` in `public/.well-known/assetlinks.json`

3. **Verify**:
   - Visit: `https://sheconomy.com/.well-known/assetlinks.json`

## Flow After Fix

### iOS Flow
```
User visits website on iPhone
       ↓
Banner appears: "SHEconomy App - Open App"
       ↓
User clicks "Open App"
       ↓
Hidden iframe tries deep link (sheconomy://...)
       ↓
       ├── App Opens → Success! Banner dismisses
       └── App Not Installed → No error shown
                              → Button changes to "Get from App Store"
                              → User clicks to download
```

### Android Flow (unchanged)
```
User visits website on Android
       ↓
Intent URL: intent://...#Intent;scheme=sheconomy;package=...;end
       ↓
       ├── App Installed → Opens directly
       └── App Not Installed → Redirects to Play Store
```

## Testing

### On iOS Simulator/Device

1. Clear Safari cache
2. Visit your website
3. Click "Open App"
4. **If app installed**: App should open
5. **If app not installed**: No error, button changes to "Get from App Store"

### On Android Device

1. Clear Chrome cache
2. Visit your website
3. Should auto-redirect to app or Play Store

## CSS MIME Type Error (Separate Issue)

The error:
```
Refused to execute .../vendors.css as script because "X-Content-Type-Options: nosniff"
```

This is **NOT related** to the deep link issue. It may appear if:
- Using development mode and browser is caching incorrectly
- Browser dev tools are causing issues

**Fix:** Clear browser cache or restart dev server.

## Files Changed

1. `lib/utils/mobile-detection.js` - Safari-safe iframe method for deep links
2. `components/mobile/MobileAppBanner.jsx` - Disabled auto-open for iOS
3. `next.config.mjs` - Added headers for .well-known files
4. `public/.well-known/apple-app-site-association` - NEW: iOS Universal Links config
5. `public/.well-known/assetlinks.json` - NEW: Android App Links config

## Important Notes

1. **Universal Links require HTTPS** - They won't work on localhost
2. **Apple validates the association file** - Make sure it's accessible at your production domain
3. **Changes take time to propagate** - Apple caches the association file

---

**Status**: ✅ Fixed
**Date**: January 8, 2026

# Supabase Client Management

## Issue Fixed: Multiple GoTrueClient Instances

This document outlines the solution for the "Multiple GoTrueClient instances detected" warning that was causing undefined behavior in the application.

## Problem

Multiple Supabase clients were being created across the application:

1. **lib/services/community/feed-service.js** - Created its own client
2. **lib/services/community/profile-views-service.js** - Created its own client  
3. **lib/services/community/connection-service.js** - Created its own client
4. **app/api/oauth/razorpay/callback/route.js** - Incorrect server client usage

This led to multiple GoTrueClient instances running concurrently, which can cause:
- Authentication state inconsistencies
- Session conflicts
- Undefined behavior in auth flows
- Memory leaks
- WebSocket connection issues

## Solution

### 1. Centralized Client Management

**Main clients** (in `lib/supabase.js`):
- `supabase` - Standard browser client for most operations
- `supabaseBrowser` - SSR-optimized client with custom cookie storage
- `createServerClient()` - Function for server-side operations

**Client Manager** (in `lib/supabase-client-manager.js`):
- Provides controlled access to shared clients
- Warns about manual client creation in development
- Tracks client usage for debugging

### 2. Service Updates

Updated all services to use shared clients:

```javascript
// ❌ Before - Creates new client
import { createClient } from "@supabase/supabase-js"
class FeedService {
  constructor() {
    this.supabase = createClient(url, key)
  }
}

// ✅ After - Uses shared client
import { getSupabaseClient } from "@/lib/supabase-client-manager"
class FeedService {
  constructor() {
    this.supabase = getSupabaseClient('FeedService')
  }
}
```

### 3. Development Tools

**Debug Component** (`components/debug/SupabaseClientDebug.jsx`):
- Shows client usage statistics
- Monitors for multiple instances
- Only visible in development mode
- Accessible via floating "🔧 SB" button

**Client Tracking**:
- Automatically detects manual client creation attempts
- Warns developers about potential issues
- Helps identify code that needs refactoring

### 4. Server-Side Fixes

Fixed API routes to use correct server client pattern:

```javascript
// ❌ Before
import { createClient } from "@/lib/supabase-server";
const supabase = createClient();

// ✅ After  
import { createServerSupabaseClient } from "@/lib/supabase-server";
const supabase = await createServerSupabaseClient();
```

## Best Practices

### For Client-Side Components

```javascript
// Use the shared client
import { supabase } from '@/lib/supabase'

// Or use the client manager for services
import { getSupabaseClient } from '@/lib/supabase-client-manager'
const client = getSupabaseClient('MyService')
```

### For Server-Side API Routes

```javascript
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function GET(request) {
  const supabase = await createServerSupabaseClient()
  // Use supabase client...
}
```

### For Edge Functions

Edge functions need their own clients (this is expected):

```typescript
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)
```

## File Structure

```
lib/
├── supabase.js                    # Main client definitions
├── supabase-server.js             # Server-side clients
├── supabase-client-manager.js     # Client management utilities
└── services/
    └── community/
        ├── feed-service.js        # ✅ Updated to use shared client
        ├── profile-views-service.js # ✅ Updated to use shared client
        └── connection-service.js  # ✅ Updated to use shared client

components/debug/
└── SupabaseClientDebug.jsx        # Development debugging tool

docs/
└── SUPABASE_CLIENT_MANAGEMENT.md  # This document
```

## Development Monitoring

1. **Console Warnings**: Check browser console for client creation warnings
2. **Debug Widget**: Use the floating "🔧 SB" button to monitor client health
3. **Network Tab**: Verify only one auth session is maintained

## Testing

After implementing these changes:

1. ✅ "Multiple GoTrueClient instances" warning eliminated
2. ✅ Authentication state consistent across components
3. ✅ WebSocket connections stable
4. ✅ No memory leaks from duplicate clients

## Future Maintenance

To prevent regression:

1. Always use shared clients from `lib/supabase.js`
2. For new services, use `getSupabaseClient('ServiceName')`
3. Check console warnings during development
4. Use the debug widget to monitor client health
5. Review this document when onboarding new developers

## Related Files Modified

- `lib/services/community/feed-service.js`
- `lib/services/community/profile-views-service.js`
- `lib/services/community/connection-service.js`
- `app/api/oauth/razorpay/callback/route.js`
- `app/ClientLayout.js`

## Performance Impact

- **Reduced Memory Usage**: Single auth client instead of multiple
- **Faster Auth Checks**: Shared session state
- **Better Connection Pooling**: Single WebSocket connection
- **Consistent Behavior**: Unified authentication state

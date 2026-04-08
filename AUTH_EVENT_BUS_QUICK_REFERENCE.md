# Auth Event Bus - Quick Reference

## 🎯 Available Events

```javascript
import authEventBus, { AUTH_EVENTS } from "@/lib/events/auth-event-bus";

AUTH_EVENTS.SIGNED_IN; // User authenticated
AUTH_EVENTS.SIGNED_OUT; // User signed out
AUTH_EVENTS.GUEST_TO_AUTHENTICATED; // Guest → Auth transition
AUTH_EVENTS.AUTHENTICATED_TO_GUEST; // Auth → Guest transition
AUTH_EVENTS.SESSION_REFRESHED; // Session token refreshed
AUTH_EVENTS.PROFILE_LOADED; // User profile loaded
AUTH_EVENTS.INITIALIZATION_COMPLETE; // Auth system initialized
```

## 📖 Quick Examples

### Subscribe to Event

```javascript
const unsubscribe = authEventBus.on(
  AUTH_EVENTS.SIGNED_IN,
  async ({ user, session, wasGuest }) => {
    console.log("User signed in:", user.id);
    if (wasGuest) {
      console.log("Was a guest, now authenticated!");
    }
  },
  { priority: 10 } // Optional: higher priority runs first
);

// Clean up
unsubscribe();
```

### One-Time Subscription

```javascript
authEventBus.once(AUTH_EVENTS.SIGNED_IN, ({ user }) => {
  console.log("User signed in (will only fire once):", user.id);
});
```

### Wait for Event (Promise)

```javascript
import { waitForAuthEvent, AUTH_EVENTS } from "@/lib/events/auth-event-bus";

try {
  const data = await waitForAuthEvent(AUTH_EVENTS.SIGNED_IN, 5000);
  console.log("User signed in:", data.user);
} catch (error) {
  console.log("Timeout waiting for sign in");
}
```

## 🔄 Event Data Structure

### SIGNED_IN

```javascript
{
  user: {
    id: 'uuid',
    email: 'user@example.com',
    // ... other user fields
  },
  session: {
    access_token: 'token',
    refresh_token: 'token',
    // ... other session fields
  },
  wasGuest: boolean,           // Was this a guest → auth transition?
  previousUser: User | null,   // Previous user (null if guest)
  timestamp: '2025-11-28T...',
  eventName: 'auth:signed-in'
}
```

### SIGNED_OUT

```javascript
{
  previousUser: {
    id: 'uuid',
    // ... user fields
  } | null,
  timestamp: '2025-11-28T...',
  eventName: 'auth:signed-out'
}
```

### GUEST_TO_AUTHENTICATED

```javascript
{
  user: {
    id: 'uuid',
    email: 'user@example.com',
    // ... user fields
  },
  session: {
    access_token: 'token',
    // ... session fields
  },
  timestamp: '2025-11-28T...',
  eventName: 'auth:guest-to-authenticated'
}
```

### SESSION_REFRESHED

```javascript
{
  user: {
    id: 'uuid',
    // ... user fields
  },
  session: {
    access_token: 'new_token',
    // ... session fields
  },
  timestamp: '2025-11-28T...',
  eventName: 'auth:session-refreshed'
}
```

### PROFILE_LOADED

```javascript
{
  userId: 'uuid',
  profile: {
    full_name: 'John Doe',
    avatar_url: 'https://...',
    is_verified: true,
    // ... profile fields
  },
  timestamp: '2025-11-28T...',
  eventName: 'auth:profile-loaded'
}
```

## 🎛️ Priority Levels

```javascript
// High Priority (runs first)
{
  priority: 10;
} // Critical operations (cart, database)
{
  priority: 5;
} // Important operations (OneSignal, analytics)
{
  priority: 0;
} // Default (logging, metrics)
```

**Example:**

```javascript
// Cart merge runs first (critical)
authEventBus.on(AUTH_EVENTS.SIGNED_IN, handleCart, { priority: 10 });

// OneSignal runs second
authEventBus.on(AUTH_EVENTS.SIGNED_IN, handleOneSignal, { priority: 5 });

// Logging runs last
authEventBus.on(AUTH_EVENTS.SIGNED_IN, logEvent); // priority: 0 (default)
```

## 🐛 Debugging Methods

### Event History

```javascript
// Get all events
const allEvents = authEventBus.getHistory();

// Get specific event
const signInEvents = authEventBus.getHistory("auth:signed-in");

// Clear history
authEventBus.clearHistory();
```

### Listener Stats

```javascript
const stats = authEventBus.getListenerStats();
console.log(stats);
// { 'auth:signed-in': 3, 'auth:signed-out': 2 }
```

### Debug Mode

```javascript
// Enable
authEventBus.setDebugMode(true);

// Disable
authEventBus.setDebugMode(false);
```

## 🧹 Cleanup

### React Component

```javascript
useEffect(() => {
  const unsub1 = authEventBus.on(AUTH_EVENTS.SIGNED_IN, handler1);
  const unsub2 = authEventBus.on(AUTH_EVENTS.SIGNED_OUT, handler2);

  return () => {
    unsub1();
    unsub2();
  };
}, []);
```

### Multiple Listeners

```javascript
const unsubscribers = [];

unsubscribers.push(
  authEventBus.on(AUTH_EVENTS.SIGNED_IN, handler1),
  authEventBus.on(AUTH_EVENTS.SIGNED_OUT, handler2),
  authEventBus.on(AUTH_EVENTS.PROFILE_LOADED, handler3)
);

// Clean up all
unsubscribers.forEach((unsub) => unsub());
```

### Remove All Listeners (Nuclear Option)

```javascript
authEventBus.removeAllListeners();
// ⚠️ Use with caution - removes ALL listeners globally
```

## 💡 Common Patterns

### Feature Initialization

```javascript
// features/myFeature.js
import authEventBus, { AUTH_EVENTS } from "@/lib/events/auth-event-bus";

export const initializeMyFeature = () => {
  authEventBus.on(AUTH_EVENTS.SIGNED_IN, async ({ user }) => {
    // Feature-specific sign-in logic
    await loadUserData(user.id);
  });

  authEventBus.on(AUTH_EVENTS.SIGNED_OUT, async () => {
    // Feature-specific sign-out logic
    clearUserData();
  });
};
```

### Conditional Logic

```javascript
authEventBus.on(AUTH_EVENTS.SIGNED_IN, async ({ user, wasGuest }) => {
  if (wasGuest) {
    // Special logic for guest → auth transition
    await migrateGuestData(user);
  } else {
    // Regular sign-in
    await loadUserData(user);
  }
});
```

### Error Handling

```javascript
authEventBus.on(AUTH_EVENTS.SIGNED_IN, async ({ user }) => {
  try {
    await riskyOperation(user);
  } catch (error) {
    console.error("Operation failed:", error);
    // Error is caught and logged, other listeners continue
  }
});
```

## 🚫 Anti-Patterns

### ❌ Don't Emit from Listeners

```javascript
// BAD - can cause infinite loops
authEventBus.on(AUTH_EVENTS.SIGNED_IN, () => {
  authEventBus.emit(AUTH_EVENTS.SIGNED_IN, {}); // ❌ DON'T DO THIS
});
```

### ❌ Don't Subscribe in Loops

```javascript
// BAD - creates memory leaks
items.forEach((item) => {
  authEventBus.on(AUTH_EVENTS.SIGNED_IN, () => {
    handleItem(item);
  }); // ❌ Creates new listener each time
});

// GOOD - subscribe once
authEventBus.on(AUTH_EVENTS.SIGNED_IN, () => {
  items.forEach((item) => handleItem(item));
});
```

### ❌ Don't Forget to Unsubscribe

```javascript
// BAD - memory leak in React
useEffect(() => {
  authEventBus.on(AUTH_EVENTS.SIGNED_IN, handler);
  // ❌ Missing cleanup
}, []);

// GOOD
useEffect(() => {
  const unsubscribe = authEventBus.on(AUTH_EVENTS.SIGNED_IN, handler);
  return () => unsubscribe(); // ✅ Clean up
}, []);
```

## 📝 Cheat Sheet

| Action         | Code                                        |
| -------------- | ------------------------------------------- |
| Subscribe      | `authEventBus.on(event, callback, options)` |
| Subscribe once | `authEventBus.once(event, callback)`        |
| Unsubscribe    | `const unsub = on(...); unsub()`            |
| Emit event     | `authEventBus.emit(event, data)`            |
| Get history    | `authEventBus.getHistory(eventName?)`       |
| Get stats      | `authEventBus.getListenerStats()`           |
| Debug mode     | `authEventBus.setDebugMode(true)`           |
| Clear history  | `authEventBus.clearHistory()`               |
| Remove all     | `authEventBus.removeAllListeners()`         |

---

**Pro Tip**: Always use `AUTH_EVENTS` constants instead of raw strings to avoid typos!

```javascript
// ✅ GOOD
authEventBus.on(AUTH_EVENTS.SIGNED_IN, handler);

// ❌ BAD (typo risk)
authEventBus.on("auth:signed-in", handler);
```

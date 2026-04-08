# 🛡️ Protected Routes System Documentation

## 📋 Overview

The SHEconomy protected routes system provides comprehensive client-side and server-side route protection with role-based access control. It works in conjunction with the middleware to ensure secure access to different parts of the application based on user roles and verification status.

## 🎯 Key Features

### ✅ Route Protection Features

- **Role-Based Access**: Admin, Vendor, User, Guest access levels
- **Client-Side Hooks**: React hooks for component-level protection
- **Server-Side Middleware**: Automatic route protection at the middleware level
- **Verification Requirements**: Gender verification for sensitive features
- **Error Handling**: Graceful error handling with user-friendly messages
- **Auto-Redirection**: Automatic redirection to appropriate pages

### ✅ Developer Experience

- **Easy Integration**: Simple hooks and HOCs for quick implementation
- **TypeScript Support**: Full type safety and IntelliSense
- **Customizable**: Flexible options for different protection scenarios
- **Performance Optimized**: Minimal re-renders and efficient checking
- **Debug Friendly**: Clear error messages and logging

## 🏗️ Architecture

### File Structure

```
hooks/
├── useRouteProtection.js       # Main route protection hooks
├── useAuth.js                  # Authentication state management
└── use-mobile.tsx              # Mobile detection utility

components/
├── AuthProvider.js             # Auth context provider
└── GenderVerificationWrapper.js # Verification wrapper

middleware.js                   # Server-side route protection
lib/
├── constants.js               # Role definitions
└── log/logger.js              # Logging system
```

### Protection Layers

```mermaid
graph TD
    A[User Request] --> B[Middleware Protection]
    B --> C{Server-Side Check}
    C -->|Pass| D[Route Component]
    C -->|Fail| E[Redirect/Block]
    D --> F[Client-Side Hook]
    F --> G{Client Check}
    G -->|Pass| H[Render Component]
    G -->|Fail| I[Show Error/Redirect]

    B --> J[Rate Limiting]
    B --> K[Authentication]
    B --> L[Role Verification]

    F --> M[Role Check]
    F --> N[Verification Check]
    F --> O[Custom Logic]
```

## 🔧 Route Protection Hooks

### 1. Core Hook: `useRouteProtection`

```javascript
import { useRouteProtection } from "../hooks/useRouteProtection";

const MyComponent = () => {
  const protection = useRouteProtection(
    [USER_ROLES.ADMIN, USER_ROLES.VENDOR], // Allowed roles
    {
      requireVerification: true,
      redirectTo: "/dashboard",
      onUnauthorized: (details) => {
        console.log("Access denied:", details);
      },
    }
  );

  if (protection.isChecking) return <LoadingSpinner />;
  if (!protection.isAuthorized) return <AccessDenied />;

  return <ProtectedContent />;
};
```

**Parameters:**

- `allowedRoles` (Array): User roles that can access the route
- `options` (Object): Configuration options

**Options:**

```javascript
{
  redirectTo: '/custom-path',        // Custom redirect path
  requireVerification: true,         // Require gender verification
  allowUnauthenticated: false,       // Allow unauthenticated users
  onUnauthorized: (details) => {},   // Callback for unauthorized access
  showErrorMessage: true             // Show error messages
}
```

**Returns:**

```javascript
{
  isAuthorized: boolean,      // Whether user has access
  isChecking: boolean,        // Whether permission check is in progress
  errorMessage: string,       // Error message if access denied
  redirectPath: string,       // Path to redirect to
  user: Object,              // Current user object
  profile: Object,           // User profile data
  userRole: string,          // Current user role
  isVerified: boolean        // Whether user is verified
}
```

### 2. Specialized Protection Hooks

#### Admin Protection

```javascript
import { useAdminProtection } from "../hooks/useRouteProtection";

const AdminPanel = () => {
  const { isAuthorized, isChecking } = useAdminProtection({
    onUnauthorized: (details) => {
      // Log admin access attempt
      console.warn("Unauthorized admin access attempt:", details);
    },
  });

  if (isChecking) return <LoadingSpinner />;
  if (!isAuthorized) return null; // Will auto-redirect

  return <AdminDashboard />;
};
```

#### Vendor Protection

```javascript
import { useVendorProtection } from "../hooks/useRouteProtection";

const VendorDashboard = () => {
  const { isAuthorized, isChecking, isVerified } = useVendorProtection();

  if (isChecking) return <LoadingSpinner />;
  if (!isAuthorized) return null;

  return (
    <div>
      <h1>Vendor Dashboard</h1>
      {!isVerified && (
        <VerificationBanner message="Complete verification to access all features" />
      )}
      <VendorContent />
    </div>
  );
};
```

#### User Protection

```javascript
import { useUserProtection } from "../hooks/useRouteProtection";

const UserProfile = () => {
  const { isAuthorized, isChecking, user } = useUserProtection();

  if (isChecking) return <LoadingSpinner />;
  if (!isAuthorized) return <LoginPrompt />;

  return <ProfileContent user={user} />;
};
```

#### Guest Protection (Login/Signup pages)

```javascript
import { useGuestProtection } from "../hooks/useRouteProtection";

const LoginPage = () => {
  const { isAuthorized, isChecking } = useGuestProtection({
    redirectTo: "/dashboard", // Redirect logged-in users
  });

  if (isChecking) return <LoadingSpinner />;
  if (!isAuthorized) return null; // Will auto-redirect

  return <LoginForm />;
};
```

### 3. Higher-Order Component Protection

```javascript
import { withRouteProtection } from "../hooks/useRouteProtection";

// Wrap component with protection
const ProtectedComponent = withRouteProtection(
  MyComponent,
  [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
  {
    requireVerification: true,
    onUnauthorized: (details) => {
      // Custom handling
    },
  }
);

export default ProtectedComponent;
```

### 4. Route Protection Status Component

```javascript
import { RouteProtectionStatus } from "../hooks/useRouteProtection";

const NavigationItem = ({ href, children }) => {
  return (
    <div className="nav-item">
      <Link href={href}>{children}</Link>
      <RouteProtectionStatus
        allowedRoles={[USER_ROLES.ADMIN]}
        className="ml-2"
      />
    </div>
  );
};
```

## 🚦 Access Control Patterns

### 1. Role-Based Access

```javascript
// User Roles
const USER_ROLES = {
  ADMIN: "A", // Full system access
  VENDOR: "V", // Business/vendor features
  USER: "U", // Basic user features
  GUEST: null, // Unauthenticated users
};

// Access Patterns
const ACCESS_PATTERNS = {
  // Admin only
  ADMIN_ONLY: [USER_ROLES.ADMIN],

  // Vendor and Admin
  VENDOR_ACCESS: [USER_ROLES.ADMIN, USER_ROLES.VENDOR],

  // All authenticated users
  USER_ACCESS: [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],

  // Public access
  PUBLIC_ACCESS: [], // Or use allowUnauthenticated: true

  // Guest only (login pages)
  GUEST_ONLY: [], // With allowUnauthenticated: true
};
```

### 2. Route Mapping

```javascript
// Route to role mapping
const ROUTE_PROTECTION_MAP = {
  // Admin routes
  "/admin/*": [USER_ROLES.ADMIN],
  "/admin/security": [USER_ROLES.ADMIN],
  "/admin/users": [USER_ROLES.ADMIN],

  // Vendor routes
  "/vendor/*": [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
  "/curate-shop": [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
  "/create-listing": [USER_ROLES.ADMIN, USER_ROLES.VENDOR],

  // User routes
  "/profile": [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
  "/cart": [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
  "/community": [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],

  // Public routes
  "/": "PUBLIC",
  "/product/*": "PUBLIC",
  "/about": "PUBLIC",

  // Guest only routes
  "/auth/login": "GUEST_ONLY",
  "/auth/signup": "GUEST_ONLY",
};
```

### 3. Verification Requirements

```javascript
// Routes requiring gender verification
const VERIFICATION_REQUIRED_ROUTES = [
  "/vendor/*",
  "/curate-shop",
  "/create-listing",
  "/admin/vendor-management",
];

// Usage in component
const CreateListing = () => {
  const { isAuthorized, isChecking, isVerified } = useVendorProtection({
    requireVerification: true,
  });

  if (isChecking) return <LoadingSpinner />;
  if (!isAuthorized) return null;
  if (!isVerified) return <VerificationRequired />;

  return <ListingForm />;
};
```

## 📱 Implementation Examples

### 1. Page-Level Protection

```javascript
// pages/admin/dashboard/page.js
"use client";
import { useAdminProtection } from "../../../hooks/useRouteProtection";

export default function AdminDashboard() {
  const { isAuthorized, isChecking, errorMessage } = useAdminProtection();

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
          <p className="text-gray-600 mt-2">{errorMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1>Admin Dashboard</h1>
      {/* Admin content */}
    </div>
  );
}
```

### 2. Component-Level Protection

```javascript
// components/VendorFeatures.js
import { useVendorProtection } from "../hooks/useRouteProtection";

export default function VendorFeatures() {
  const { isAuthorized, userRole, isVerified } = useVendorProtection({
    showErrorMessage: false,
  });

  if (!isAuthorized) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-800">Vendor Features</h3>
        <p className="text-blue-600 text-sm">
          Upgrade to vendor account to access these features
        </p>
        <button className="mt-2 px-4 py-2 bg-blue-600 text-white rounded">
          Become a Vendor
        </button>
      </div>
    );
  }

  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
      <h3 className="font-semibold text-green-800">Vendor Features</h3>
      {!isVerified && (
        <div className="bg-amber-50 border border-amber-200 rounded p-2 mb-4">
          <p className="text-amber-700 text-sm">
            Complete verification to unlock all features
          </p>
        </div>
      )}
      <VendorToolbar />
      <ListingManagement />
      <ShopCustomization />
    </div>
  );
}
```

### 3. Navigation Protection

```javascript
// components/Navigation.js
import { useAuth } from "../hooks/useAuth";
import { USER_ROLES } from "../lib/constants";

export default function Navigation() {
  const { user, profile, isAuthenticated } = useAuth();

  return (
    <nav className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between h-16">
          {/* Public links */}
          <div className="flex space-x-8">
            <NavLink href="/">Home</NavLink>
            <NavLink href="/products">Products</NavLink>
          </div>

          {/* Protected links */}
          <div className="flex space-x-8">
            {isAuthenticated ? (
              <>
                <NavLink href="/profile">Profile</NavLink>

                {/* User features */}
                {profile?.role && (
                  <NavLink href="/community">Community</NavLink>
                )}

                {/* Vendor features */}
                {(profile?.role === USER_ROLES.VENDOR ||
                  profile?.role === USER_ROLES.ADMIN) && (
                  <>
                    <NavLink href="/vendor/dashboard">Vendor Dashboard</NavLink>
                    <NavLink href="/create-listing">Create Listing</NavLink>
                  </>
                )}

                {/* Admin features */}
                {profile?.role === USER_ROLES.ADMIN && (
                  <NavLink href="/admin/dashboard">Admin Panel</NavLink>
                )}

                <LogoutButton />
              </>
            ) : (
              <>
                <NavLink href="/auth/login">Login</NavLink>
                <NavLink href="/auth/signup">Sign Up</NavLink>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
```

### 4. Conditional Feature Access

```javascript
// components/ListingActions.js
import { useAuth } from "../hooks/useAuth";
import { USER_ROLES } from "../lib/constants";

export default function ListingActions({ listing }) {
  const { profile } = useAuth();
  const userRole = profile?.role;
  const isListingOwner = profile?.id === listing.vendor_id;
  const isVerified = profile?.is_verified;

  return (
    <div className="flex space-x-4">
      {/* Public actions */}
      <button className="px-4 py-2 bg-blue-600 text-white rounded">
        Add to Cart
      </button>

      {/* Owner actions */}
      {isListingOwner && (
        <>
          <button className="px-4 py-2 bg-green-600 text-white rounded">
            Edit Listing
          </button>
          <button className="px-4 py-2 bg-red-600 text-white rounded">
            Delete Listing
          </button>
        </>
      )}

      {/* Admin actions */}
      {userRole === USER_ROLES.ADMIN && (
        <>
          <button className="px-4 py-2 bg-purple-600 text-white rounded">
            Feature Listing
          </button>
          <button className="px-4 py-2 bg-orange-600 text-white rounded">
            Moderate
          </button>
        </>
      )}

      {/* Verification required actions */}
      {userRole === USER_ROLES.VENDOR && !isVerified && (
        <div className="bg-amber-50 border border-amber-200 rounded p-2">
          <p className="text-amber-700 text-sm">
            Complete verification to access vendor features
          </p>
        </div>
      )}
    </div>
  );
}
```

## 🚨 Error Handling & User Feedback

### 1. Loading States

```javascript
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="w-8 h-8 border-4 border-pink-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-gray-600">Checking permissions...</p>
    </div>
  </div>
);
```

### 2. Access Denied States

```javascript
const AccessDenied = ({ message, onRetry }) => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center max-w-md mx-auto px-4">
      <div className="bg-red-100 rounded-full p-3 mx-auto mb-4 w-fit">
        <svg
          className="w-8 h-8 text-red-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
          />
        </svg>
      </div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">
        Access Denied
      </h2>
      <p className="text-gray-600 mb-4">{message}</p>
      <div className="space-x-4">
        <button
          onClick={() => window.history.back()}
          className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          Go Back
        </button>
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-4 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700 transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  </div>
);
```

### 3. Verification Required States

```javascript
const VerificationRequired = () => (
  <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 m-4">
    <div className="flex items-start">
      <div className="flex-shrink-0">
        <svg
          className="h-5 w-5 text-amber-400"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
      </div>
      <div className="ml-3">
        <h3 className="text-sm font-medium text-amber-800">
          Verification Required
        </h3>
        <div className="mt-2 text-sm text-amber-700">
          <p>
            You need to complete gender verification to access this feature.
            This helps us maintain a safe and inclusive environment.
          </p>
        </div>
        <div className="mt-4">
          <button
            onClick={() => {
              const router = useRouter();
              router.push("/?verification=required");
            }}
            className="bg-amber-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-amber-700 transition-colors"
          >
            Complete Verification
          </button>
        </div>
      </div>
    </div>
  </div>
);
```

## 🔧 Configuration & Customization

### 1. Environment Variables

```bash
# Default redirect paths
NEXT_PUBLIC_DEFAULT_ADMIN_ROUTE=/admin/dashboard
NEXT_PUBLIC_DEFAULT_VENDOR_ROUTE=/vendor/dashboard
NEXT_PUBLIC_DEFAULT_USER_ROUTE=/community
NEXT_PUBLIC_DEFAULT_GUEST_ROUTE=/

# Verification settings
NEXT_PUBLIC_REQUIRE_VERIFICATION=true
NEXT_PUBLIC_VERIFICATION_ROUTE=/?verification=required

# Error handling
NEXT_PUBLIC_SHOW_ERROR_DETAILS=false
NEXT_PUBLIC_DEFAULT_ERROR_MESSAGE=Access denied
```

### 2. Custom Protection Hook

```javascript
// hooks/useCustomProtection.js
import { useRouteProtection } from "./useRouteProtection";
import { USER_ROLES } from "../lib/constants";

export const useCustomBusinessLogic = (additionalChecks = {}) => {
  const protection = useRouteProtection([USER_ROLES.VENDOR, USER_ROLES.ADMIN], {
    requireVerification: true,
    onUnauthorized: (details) => {
      // Custom logging or analytics
      analytics.track("unauthorized_access", details);
    },
  });

  // Additional business logic
  const hasActiveSubscription = additionalChecks.subscription?.active;
  const hasCompletedOnboarding = additionalChecks.onboarding?.completed;

  const isFullyAuthorized =
    protection.isAuthorized && hasActiveSubscription && hasCompletedOnboarding;

  return {
    ...protection,
    isFullyAuthorized,
    hasActiveSubscription,
    hasCompletedOnboarding,
    missingRequirements: {
      subscription: !hasActiveSubscription,
      onboarding: !hasCompletedOnboarding,
      verification: !protection.isVerified,
    },
  };
};
```

### 3. Global Protection Configuration

```javascript
// lib/protection-config.js
export const PROTECTION_CONFIG = {
  // Default options for all protection hooks
  defaults: {
    showErrorMessage: true,
    requireVerification: false,
    onUnauthorized: (details) => {
      // Global unauthorized handler
      console.warn("Unauthorized access:", details);

      // Send to analytics
      if (typeof window !== "undefined") {
        gtag("event", "unauthorized_access", {
          user_role: details.userRole,
          required_roles: details.allowedRoles,
          reason: details.reason,
        });
      }
    },
  },

  // Route-specific configurations
  routes: {
    "/admin/*": {
      requireVerification: true,
      onUnauthorized: (details) => {
        // Special handling for admin routes
        console.error("Admin access attempt:", details);
      },
    },
    "/vendor/*": {
      requireVerification: true,
      redirectTo: "/vendor/onboarding",
    },
  },

  // Custom error messages
  messages: {
    authentication_required: "Please log in to access this page",
    insufficient_permissions: "You don't have permission to access this page",
    verification_required: "Please complete gender verification to continue",
    already_authenticated: "You are already logged in",
  },
};
```

## 📊 Monitoring & Analytics

### 1. Protection Event Tracking

```javascript
// hooks/useProtectionAnalytics.js
import { useEffect } from "react";
import { logger } from "../lib/log/logger";

export const useProtectionAnalytics = (protection, routePath) => {
  useEffect(() => {
    if (protection.isChecking) return;

    const eventData = {
      component: "route_protection",
      action: protection.isAuthorized ? "access_granted" : "access_denied",
      routePath,
      userRole: protection.userRole,
      isVerified: protection.isVerified,
      errorMessage: protection.errorMessage,
      timestamp: new Date().toISOString(),
    };

    if (protection.isAuthorized) {
      logger?.info(eventData, `Route access granted: ${routePath}`);
    } else {
      logger?.warn(eventData, `Route access denied: ${routePath}`);
    }

    // Send to analytics service
    if (typeof window !== "undefined" && window.gtag) {
      window.gtag("event", "route_protection", {
        route_path: routePath,
        access_result: protection.isAuthorized ? "granted" : "denied",
        user_role: protection.userRole,
        error_reason: protection.errorMessage,
      });
    }
  }, [protection.isChecking, protection.isAuthorized, routePath]);
};
```

### 2. Usage in Components

```javascript
const ProtectedComponent = () => {
  const protection = useVendorProtection();

  // Track protection events
  useProtectionAnalytics(protection, "/vendor/dashboard");

  // Component logic...
};
```

## 🧪 Testing Route Protection

### 1. Unit Tests

```javascript
// __tests__/useRouteProtection.test.js
import { renderHook, waitFor } from "@testing-library/react";
import { useRouteProtection } from "../hooks/useRouteProtection";
import { USER_ROLES } from "../lib/constants";

// Mock useAuth
jest.mock("../hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

describe("useRouteProtection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("allows access for authorized role", async () => {
    // Mock authenticated admin user
    require("../hooks/useAuth").useAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      profile: { role: USER_ROLES.ADMIN, is_verified: true },
    });

    const { result } = renderHook(() => useRouteProtection([USER_ROLES.ADMIN]));

    await waitFor(() => {
      expect(result.current.isAuthorized).toBe(true);
      expect(result.current.isChecking).toBe(false);
    });
  });

  test("denies access for unauthorized role", async () => {
    // Mock authenticated user with insufficient role
    require("../hooks/useAuth").useAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      profile: { role: USER_ROLES.USER, is_verified: true },
    });

    const { result } = renderHook(() => useRouteProtection([USER_ROLES.ADMIN]));

    await waitFor(() => {
      expect(result.current.isAuthorized).toBe(false);
      expect(result.current.errorMessage).toContain("Access denied");
    });
  });

  test("requires verification when specified", async () => {
    // Mock unverified vendor
    require("../hooks/useAuth").useAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      profile: { role: USER_ROLES.VENDOR, is_verified: false },
    });

    const { result } = renderHook(() =>
      useRouteProtection([USER_ROLES.VENDOR], { requireVerification: true })
    );

    await waitFor(() => {
      expect(result.current.isAuthorized).toBe(false);
      expect(result.current.errorMessage).toContain("verification");
    });
  });
});
```

### 2. Integration Tests

```javascript
// __tests__/ProtectedRoute.integration.test.js
import { render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import ProtectedComponent from "../components/ProtectedComponent";

// Test wrapper with auth context
const TestWrapper = ({ children, authState }) => (
  <BrowserRouter>
    <AuthProvider value={authState}>{children}</AuthProvider>
  </BrowserRouter>
);

describe("Protected Route Integration", () => {
  test("shows loading state while checking permissions", () => {
    const authState = {
      isAuthenticated: true,
      isLoading: true,
      profile: null,
    };

    render(
      <TestWrapper authState={authState}>
        <ProtectedComponent />
      </TestWrapper>
    );

    expect(screen.getByText("Checking permissions...")).toBeInTheDocument();
  });

  test("redirects unauthorized users", async () => {
    const authState = {
      isAuthenticated: true,
      isLoading: false,
      profile: { role: USER_ROLES.USER, is_verified: true },
    };

    render(
      <TestWrapper authState={authState}>
        <ProtectedComponent allowedRoles={[USER_ROLES.ADMIN]} />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText("Access Denied")).toBeInTheDocument();
    });
  });
});
```

## 🔧 Troubleshooting

### Common Issues

#### 1. Hook Returns False Positives

**Problem**: Hook shows unauthorized even for correct roles
**Solution**: Check auth state loading and profile data

```javascript
// Debug the auth state
const { isAuthenticated, isLoading, profile } = useAuth();
console.log("Auth state:", { isAuthenticated, isLoading, profile });
```

#### 2. Infinite Redirects

**Problem**: Page keeps redirecting in a loop
**Solution**: Check redirect logic and ensure proper role assignments

```javascript
// Add redirect prevention
const [hasRedirected, setHasRedirected] = useState(false);

useEffect(() => {
  if (!isChecking && !isAuthorized && redirectPath && !hasRedirected) {
    setHasRedirected(true);
    router.push(redirectPath);
  }
}, [isChecking, isAuthorized, redirectPath, hasRedirected]);
```

#### 3. Middleware vs Hook Conflicts

**Problem**: Middleware allows access but hook denies it
**Solution**: Ensure both use the same role checking logic

```javascript
// Use consistent role checking
const checkAccess = (userRole, allowedRoles) => {
  return allowedRoles.includes(userRole);
};
```

#### 4. Verification Status Issues

**Problem**: Verification status not updating correctly
**Solution**: Refresh profile data after verification

```javascript
const { refreshProfile } = useAuth();

const handleVerificationComplete = async () => {
  await refreshProfile();
  // Verification status will update automatically
};
```

### Debug Mode

Enable debug logging:

```javascript
// In development, add debug logging
if (process.env.NODE_ENV === "development") {
  console.log("Route protection debug:", {
    allowedRoles,
    userRole: profile?.role,
    isAuthenticated,
    isVerified: profile?.is_verified,
    isAuthorized,
    errorMessage,
  });
}
```

## 📚 Best Practices

### 1. Security

- Always validate permissions on both client and server
- Use middleware as the primary security layer
- Implement proper session management
- Log security events for monitoring
- Regular security audits and updates

### 2. Performance

- Minimize re-renders with proper dependency arrays
- Cache protection results when appropriate
- Use loading states for better user experience
- Implement efficient role checking algorithms

### 3. User Experience

- Provide clear error messages
- Show loading states during permission checks
- Implement graceful fallbacks for unauthorized users
- Use progressive disclosure for role-based features

### 4. Development

- Write comprehensive tests for protection logic
- Use TypeScript for better type safety
- Document protection requirements clearly
- Follow consistent patterns across the application

---

**Last Updated:** June 27, 2025  
**Version:** 1.0  
**Maintained by:** SHEconomy Development Team

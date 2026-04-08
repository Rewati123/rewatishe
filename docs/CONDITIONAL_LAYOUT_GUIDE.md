# Conditional Layout System - Complete Guide

This comprehensive guide explains the conditional layout system in SHEconomy, a powerful and flexible solution for managing different page layouts across your application.

## 📋 Table of Contents

1. [Overview](#overview)
2. [Why We Need This System](#why-we-need-this-system)
3. [Key Benefits](#key-benefits)
4. [Architecture](#architecture)
5. [Layout Types](#layout-types)
6. [How It Works](#how-it-works)
7. [Implementation Examples](#implementation-examples)
8. [Configuration Guide](#configuration-guide)
9. [Best Practices](#best-practices)
10. [Troubleshooting](#troubleshooting)
11. [FAQ](#faq)

## 🎯 Overview

The SHEconomy conditional layout system is a React Context-based solution that automatically selects and renders appropriate layouts based on the current route. It eliminates the need for manual layout configuration in each page component while providing maximum flexibility for different user roles and page types.

### Quick Example
```javascript
// ✅ This automatically gets vendor layout
// File: app/vendor/dashboard/page.js
export default function VendorDashboard() {
  return <div>Dashboard content here</div>;
}

// ✅ This automatically gets default layout  
// File: app/products/page.js
export default function ProductsPage() {
  return <div>Products listing here</div>;
}

// ✅ This automatically gets auth layout (minimal)
// File: app/login/page.js
export default function LoginPage() {
  return <div>Login form here</div>;
}
```

## 🚀 Why We Need This System

### Problems It Solves

1. **Layout Duplication**: Without this system, every page would need to manually include headers, footers, and navigation components
2. **Inconsistent UX**: Different developers might implement layouts differently
3. **Route-Based Complexity**: Managing different layouts for different user roles becomes complex
4. **Maintenance Overhead**: Updating layouts across multiple pages requires touching many files
5. **Responsive Challenges**: Ensuring consistent responsive behavior across all layouts

### Before vs After

**Before (Manual Layout):**
```javascript
// ❌ Every vendor page needs this boilerplate
export default function VendorProducts() {
  return (
    <div className="flex h-screen">
      <VendorSidebar />
      <div className="flex-1">
        <VendorTopHeader title="Products" />
        <main>
          {/* Actual content */}
        </main>
      </div>
    </div>
  );
}
```

**After (Automatic Layout):**
```javascript
// ✅ Clean, focused page component
export default function VendorProducts() {
  return (
    <div className="p-6">
      <h1>Products Management</h1>
      {/* Actual content */}
    </div>
  );
}
```

## 🎁 Key Benefits

### 1. **Developer Experience**
- **Zero Configuration**: Pages automatically get the right layout
- **Clean Code**: Focus on page content, not layout boilerplate
- **Type Safety**: Layout configuration is centralized and typed
- **Hot Reloading**: Layout changes apply instantly across all pages

### 2. **Maintainability**
- **Single Source of Truth**: All layout logic in one place
- **Easy Updates**: Change layout behavior without touching individual pages
- **Consistent Patterns**: Same layout approach across the entire app
- **Debugging**: Easy to trace layout issues to specific components

### 3. **Performance**
- **Code Splitting**: Layout components loaded only when needed
- **Optimized Rendering**: React Context prevents unnecessary re-renders
- **Memory Efficient**: Shared layout instances across route changes

### 4. **User Experience**
- **Consistent Navigation**: Same layout patterns for similar page types
- **Smooth Transitions**: Layout persists during route changes
- **Responsive Design**: All layouts adapt to different screen sizes
- **Accessibility**: Consistent focus management and keyboard navigation

### 5. **Scalability**
- **Easy Role Addition**: Add new user roles with dedicated layouts
- **Feature Flags**: Conditionally show/hide layout elements
- **Multi-tenant**: Different layouts for different organizations
- **A/B Testing**: Easy to test different layout configurations

## 🏗️ Architecture

### Component Hierarchy
```
RootLayout (app/layout.js)
├── AuthProvider
├── GenderVerificationWrapper
├── ProfileCompletionWrapper
└── LayoutProvider
    └── ConditionalLayout
        ├── TopHeader (conditional)
        ├── VendorHeader (conditional)
        ├── VendorTopHeader (conditional)
        ├── ConditionalHeader (conditional)
        ├── Main Content (children)
        ├── Footer (conditional)
        └── BottomNavbar (conditional)
```

### Core Components

#### 1. LayoutProvider (`components/layout/LayoutProvider.js`)
- **Purpose**: Determines layout configuration based on current route
- **Features**: 
  - Route pattern matching
  - Layout presets
  - Page title generation
  - Context provider for child components

#### 2. ConditionalLayout (`components/layout/ConditionalLayout.js`)
- **Purpose**: Renders the appropriate layout based on provider configuration
- **Features**:
  - Layout-specific component rendering
  - Responsive layout adjustments
  - State management for interactive elements

#### 3. Layout Components
- **VendorHeader**: Sidebar navigation for vendor dashboard
- **VendorTopHeader**: Top navigation bar for vendor pages
- **TopHeader**: Main site navigation
- **ConditionalHeader**: Dynamic header based on context
- **Footer**: Site footer
- **BottomNavbar**: Mobile bottom navigation

## 📱 Layout Types

### 1. Default Layout
**Routes**: `/`, `/products/*`, `/categories/*`, `/about`, etc.

**Components Included**:
- ✅ TopHeader (main navigation)
- ✅ ConditionalHeader (page-specific header)
- ✅ Footer
- ✅ BottomNavbar (mobile)

**Use Cases**:
- Public product pages
- Marketing pages
- User-facing content
- Shopping experience

**Example**:
```javascript
// Automatically applied to: /products/electronics
const layout = {
  layoutType: "default",
  showTopHeader: true,
  showHeader: true,
  showFooter: true,
  showBottomNavbar: true
};
```

### 2. Vendor Layout
**Routes**: `/vendor/*`

**Components Included**:
- ✅ VendorHeader (sidebar with navigation)
- ✅ VendorTopHeader (top bar with page title)
- ❌ Footer
- ❌ BottomNavbar

**Features**:
- Responsive sidebar (desktop) / hamburger menu (mobile)
- Page title management
- Vendor-specific navigation
- Dashboard-style layout

**Example**:
```javascript
// Automatically applied to: /vendor/products
const layout = {
  layoutType: "vendor",
  showTopHeader: false,
  showHeader: true,
  useVendorHeader: true,
  showFooter: false,
  showBottomNavbar: false,
  pageTitle: "Products" // Auto-generated from route
};
```

### 3. Auth Layout
**Routes**: `/auth/*`, `/login`, `/register`

**Components Included**:
- ❌ All navigation components

**Use Cases**:
- Login/register pages
- Password reset flows
- Email verification
- Clean, distraction-free forms

**Example**:
```javascript
// Automatically applied to: /login
const layout = {
  layoutType: "auth",
  showTopHeader: false,
  showHeader: false,
  showFooter: false,
  showBottomNavbar: false
};
```

### 4. Admin Layout
**Routes**: `/admin/*`

**Components Included**:
- ❌ Public navigation
- ✅ Admin-specific components (future implementation)

**Features**:
- Admin dashboard layout
- Administrative navigation
- System management tools

### 5. Minimal Layout
**Routes**: Custom configuration

**Components Included**:
- ❌ All optional components

**Use Cases**:
- Embedded pages
- Print-friendly pages
- Kiosk mode
- Custom workflows

## ⚙️ How It Works

### 1. Route Detection
The `LayoutProvider` uses Next.js `usePathname()` to detect the current route:

```javascript
const getLayoutType = () => {
  if (config.layoutType) return config.layoutType; // Override
  
  if (pathname.startsWith("/vendor")) return "vendor";
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/auth")) return "auth";
  if (pathname.startsWith("/login") || pathname.startsWith("/register")) return "auth";
  
  return "default"; // Fallback
};
```

### 2. Configuration Selection
Based on the detected layout type, the system selects a preset configuration:

```javascript
const LAYOUT_PRESETS = {
  vendor: {
    showTopHeader: false,
    showHeader: true,
    useVendorHeader: true,
    showFooter: false,
    showBottomNavbar: false,
    routeTitles: {
      "/vendor/dashboard": "Dashboard",
      "/vendor/products": "Products",
      // ... more routes
    },
    defaultTitle: "Vendor Dashboard"
  },
  // ... other presets
};
```

### 3. Page Title Generation
The system automatically generates page titles based on route patterns:

```javascript
const getPageTitle = () => {
  if (config.pageTitle) return config.pageTitle; // Explicit override
  
  if (layoutType === "vendor" && presetConfig.routeTitles) {
    // Find longest matching path for nested routes
    const matchedPath = Object.keys(presetConfig.routeTitles)
      .filter(path => pathname.startsWith(path))
      .sort((a, b) => b.length - a.length)[0];
    
    return matchedPath ? presetConfig.routeTitles[matchedPath] : presetConfig.defaultTitle;
  }
  
  return "";
};
```

### 4. Layout Rendering
`ConditionalLayout` uses the configuration to render appropriate components:

```javascript
// Vendor layout
if (layoutType === "vendor") {
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <VendorHeader 
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        {showHeader && useVendorHeader && (
          <VendorTopHeader 
            onMenuClick={() => setIsSidebarOpen(true)}
            pageTitle={pageTitle}
          />
        )}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
```

## 💻 Implementation Examples

### Example 1: Adding a New Vendor Page

**Step 1**: Create the page file
```javascript
// app/vendor/inventory/page.js
export default function VendorInventory() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
        <p className="text-gray-600">Track and manage your product inventory</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Your inventory content */}
      </div>
    </div>
  );
}
```

**Step 2**: Add route title (optional)
```javascript
// components/layout/LayoutProvider.js
const LAYOUT_PRESETS = {
  vendor: {
    // ... existing config
    routeTitles: {
      "/vendor/dashboard": "Dashboard",
      "/vendor/products": "Products",
      "/vendor/inventory": "Inventory", // Add this line
      // ... other routes
    },
  },
};
```

**Result**: 
- ✅ Automatic vendor layout
- ✅ "Inventory" appears in top header
- ✅ Sidebar navigation available
- ✅ Responsive design

### Example 2: Creating a Custom Layout Page

```javascript
// app/special-kiosk/page.js
import LayoutProvider from "@/components/layout/LayoutProvider";

export default function KioskPage() {
  return (
    <LayoutProvider config={{ layoutType: "minimal" }}>
      <div className="min-h-screen bg-black text-white p-8">
        <h1 className="text-4xl font-bold">Kiosk Mode</h1>
        {/* Kiosk-specific content */}
      </div>
    </LayoutProvider>
  );
}
```

### Example 3: Overriding Page Title

```javascript
// app/vendor/analytics/advanced/page.js
import { useLayout } from "@/components/layout/LayoutProvider";

export default function AdvancedAnalytics() {
  // The page title will be "Advanced Analytics" instead of default "Analytics"
  return (
    <LayoutProvider config={{ pageTitle: "Advanced Analytics" }}>
      <div className="p-6">
        <h1>Advanced Analytics Dashboard</h1>
        {/* Advanced analytics content */}
      </div>
    </LayoutProvider>
  );
}
```

### Example 4: Accessing Layout Context

```javascript
// components/custom-component.js
import { useLayout } from "@/components/layout/LayoutProvider";

export default function CustomComponent() {
  const layout = useLayout();
  
  // Conditional rendering based on layout
  if (layout.layoutType === "vendor") {
    return (
      <div className="vendor-specific-styles">
        <h2>Vendor: {layout.pageTitle}</h2>
        {/* Vendor-specific content */}
      </div>
    );
  }
  
  return (
    <div className="default-styles">
      {/* Default content */}
    </div>
  );
}
```

## 🔧 Configuration Guide

### Adding a New Layout Type

**Step 1**: Define the layout preset
```javascript
// components/layout/LayoutProvider.js
const LAYOUT_PRESETS = {
  // ... existing presets
  customer: {
    showTopHeader: true,
    showHeader: true,
    useCustomerHeader: true,
    showFooter: true,
    showBottomNavbar: false,
    routeTitles: {
      "/customer/orders": "My Orders",
      "/customer/profile": "Profile",
      "/customer/wishlist": "Wishlist",
    },
    defaultTitle: "Customer Portal"
  },
};
```

**Step 2**: Add route detection
```javascript
// components/layout/LayoutProvider.js
const getLayoutType = () => {
  if (config.layoutType) return config.layoutType;
  
  if (pathname.startsWith("/vendor")) return "vendor";
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/customer")) return "customer"; // Add this
  if (pathname.startsWith("/auth")) return "auth";
  
  return "default";
};
```

**Step 3**: Create layout component
```javascript
// components/layout/CustomerHeader.js
export default function CustomerHeader() {
  return (
    <div className="bg-purple-600 text-white p-4">
      <h1>Customer Portal</h1>
      {/* Customer navigation */}
    </div>
  );
}
```

**Step 4**: Add to ConditionalLayout
```javascript
// components/layout/ConditionalLayout.js
import CustomerHeader from "@/components/layout/CustomerHeader";

export default function ConditionalLayout({ children }) {
  const { layoutType, useCustomerHeader, /* ... */ } = useLayout();
  
  // Customer layout
  if (layoutType === "customer") {
    return (
      <div className="min-h-screen bg-purple-50">
        {useCustomerHeader && <CustomerHeader />}
        <main className="container mx-auto px-4 py-8">
          {children}
        </main>
      </div>
    );
  }
  
  // ... other layouts
}
```

### Customizing Existing Layouts

**Override specific pages**:
```javascript
// app/vendor/special-report/page.js
import LayoutProvider from "@/components/layout/LayoutProvider";

export default function SpecialReport() {
  return (
    <LayoutProvider config={{
      pageTitle: "Special Report",
      showFooter: true, // Override vendor preset
    }}>
      <div className="p-6">
        {/* Page content */}
      </div>
    </LayoutProvider>
  );
}
```

**Dynamic configuration**:
```javascript
// app/vendor/dashboard/page.js
import { useAuth } from "@/hooks/useAuth";
import LayoutProvider from "@/components/layout/LayoutProvider";

export default function VendorDashboard() {
  const { user } = useAuth();
  
  const layoutConfig = {
    pageTitle: `${user?.name}'s Dashboard`,
    // Add user-specific customizations
  };
  
  return (
    <LayoutProvider config={layoutConfig}>
      <div className="p-6">
        {/* Dashboard content */}
      </div>
    </LayoutProvider>
  );
}
```

## 🎯 Best Practices

### 1. Layout Design Principles

**Consistency**
- Use the same layout type for related pages
- Maintain consistent navigation patterns
- Follow design system guidelines

**Performance**
- Keep layout components lightweight
- Use React.memo for expensive components
- Implement proper loading states

**Accessibility**
- Ensure proper heading hierarchy
- Implement keyboard navigation
- Add ARIA labels and roles

### 2. Code Organization

**File Structure**
```
components/
├── layout/
│   ├── LayoutProvider.js      # Main provider
│   ├── ConditionalLayout.js   # Layout renderer
│   ├── VendorHeader.js        # Vendor sidebar
│   ├── VendorTopHeader.js     # Vendor top bar
│   ├── CustomerHeader.js      # Customer header
│   └── AdminHeader.js         # Admin header
├── TopHeader.js               # Main site header
├── Footer.js                  # Site footer
└── BottomNavbar.js           # Mobile navigation
```

**Naming Conventions**
- Layout files: `[Role]Header.js` (e.g., `VendorHeader.js`)
- Layout types: lowercase strings (e.g., `"vendor"`, `"admin"`)
- Route patterns: exact paths (e.g., `"/vendor/products"`)

### 3. Testing Strategies

**Layout Testing**
```javascript
// __tests__/layout/LayoutProvider.test.js
import { render } from '@testing-library/react';
import LayoutProvider from '@/components/layout/LayoutProvider';

describe('LayoutProvider', () => {
  test('vendor routes get vendor layout', () => {
    // Mock usePathname to return vendor route
    jest.mock('next/navigation', () => ({
      usePathname: () => '/vendor/dashboard'
    }));
    
    const { getByTestId } = render(
      <LayoutProvider>
        <div data-testid="content">Test</div>
      </LayoutProvider>
    );
    
    // Assert vendor layout is rendered
  });
});
```

**Page Testing**
```javascript
// __tests__/pages/vendor/products.test.js
import { render } from '@testing-library/react';
import VendorProducts from '@/app/vendor/products/page';

test('vendor products page renders correctly', () => {
  const { getByText } = render(<VendorProducts />);
  expect(getByText('Products Management')).toBeInTheDocument();
});
```

### 4. Performance Optimization

**Code Splitting**
```javascript
// Lazy load layout components
const VendorHeader = lazy(() => import('@/components/layout/VendorHeader'));
const AdminHeader = lazy(() => import('@/components/layout/AdminHeader'));

// Use Suspense for loading states
<Suspense fallback={<LayoutSkeleton />}>
  <VendorHeader />
</Suspense>
```

**Memoization**
```javascript
// Memoize expensive layout calculations
const layoutConfig = useMemo(() => ({
  layoutType: getLayoutType(),
  pageTitle: getPageTitle(),
  ...presetConfig,
  ...config,
}), [pathname, config]);
```

## 🐛 Troubleshooting

### Common Issues

#### 1. Layout Not Applying

**Symptoms**: Page shows default layout instead of expected layout

**Causes & Solutions**:

**Route Pattern Mismatch**
```javascript
// ❌ Problem: Route doesn't match pattern
// File: app/vendor-dashboard/page.js (wrong path)

// ✅ Solution: Use correct path structure
// File: app/vendor/dashboard/page.js
```

**Configuration Override**
```javascript
// ❌ Problem: Explicit config overriding automatic detection
<LayoutProvider config={{ layoutType: "default" }}>

// ✅ Solution: Remove conflicting config or use correct type
<LayoutProvider config={{ layoutType: "vendor" }}>
```

**Missing Layout Import**
```javascript
// ❌ Problem: Layout component not imported
// ConditionalLayout.js missing: import VendorHeader from "...";

// ✅ Solution: Add proper import
import VendorHeader from "@/components/layout/VendorHeader";
```

#### 2. Page Title Not Showing

**Symptoms**: Empty or incorrect page title in header

**Debugging Steps**:
```javascript
// 1. Check route title mapping
const LAYOUT_PRESETS = {
  vendor: {
    routeTitles: {
      "/vendor/products": "Products", // Ensure exact match
      "/vendor/products/add": "Add Product", // For nested routes
    }
  }
};

// 2. Verify title is passed to header component
<VendorTopHeader 
  pageTitle={pageTitle} // This should be passed
/>

// 3. Add debugging logs
console.log("Current pathname:", pathname);
console.log("Generated page title:", pageTitle);
```

#### 3. Responsive Issues

**Symptoms**: Layout breaks on mobile/desktop

**Common Fixes**:
```javascript
// ✅ Use proper responsive classes
<div className="hidden lg:flex lg:flex-shrink-0">
  {/* Desktop sidebar */}
</div>

<div className="lg:hidden">
  {/* Mobile hamburger menu */}
</div>

// ✅ Test responsive breakpoints
// sm: 640px
// md: 768px  
// lg: 1024px
// xl: 1280px
```

#### 4. Context Not Available

**Symptoms**: `useLayout()` returns undefined

**Solution**:
```javascript
// ❌ Problem: Component outside LayoutProvider
<ComponentUsingLayout /> // This won't work

<LayoutProvider>
  <ComponentUsingLayout /> // ✅ This works
</LayoutProvider>
```

#### 5. Layout State Issues

**Symptoms**: Sidebar state persists across pages

**Solution**:
```javascript
// ✅ Reset state on route change
useEffect(() => {
  setIsSidebarOpen(false);
}, [pathname]);
```

### Debugging Tools

#### 1. Layout Debug Component
```javascript
// components/LayoutDebug.js
import { useLayout } from "@/components/layout/LayoutProvider";

export default function LayoutDebug() {
  const layout = useLayout();
  
  if (process.env.NODE_ENV !== 'development') return null;
  
  const pathname = usePathname();

  return (
    <div className="fixed bottom-4 right-4 bg-black text-white p-2 rounded text-xs">
      <div>Layout: {layout.layoutType}</div>
      <div>Title: {layout.pageTitle}</div>
      <div>Path: {pathname}</div>
    </div>
  );
}
```

#### 2. Console Logging
```javascript
// Add to LayoutProvider.js for debugging
console.group('Layout Debug');
console.log('Pathname:', pathname);
console.log('Layout Type:', layoutType);
console.log('Page Title:', getPageTitle());
console.log('Final Config:', layoutConfig);
console.groupEnd();
```

## ❓ FAQ

### General Questions

**Q: Can I use multiple layout types on the same page?**
A: No, each page can only have one layout type. However, you can create custom layout types that combine elements from different layouts.

**Q: How do I add a completely custom layout?**
A: Use the "custom" layout type and provide your own configuration, then handle the custom type in `ConditionalLayout`.

**Q: Can I change the layout dynamically based on user state?**
A: Yes, you can use dynamic configuration in the `LayoutProvider` config prop based on authentication state, user roles, etc.

**Q: Do layout changes trigger re-renders?**
A: Only when the route changes. The React Context is optimized to prevent unnecessary re-renders.

### Technical Questions

**Q: Why use React Context instead of props?**
A: Context allows any component in the tree to access layout information without prop drilling, making the API cleaner and more maintainable.

**Q: How does this work with Next.js App Router?**
A: The system integrates seamlessly with App Router's file-based routing and uses `usePathname()` for route detection.

**Q: Can I server-side render with this system?**
A: Yes, the layout detection works on both client and server. However, dynamic user-based layouts may require client-side rendering.

**Q: What about SEO and meta tags?**
A: Layout doesn't affect SEO directly. Use Next.js `metadata` export in page files for SEO optimization.

### Performance Questions

**Q: Does this impact bundle size?**
A: Minimal impact. Layout components can be code-split, and the provider logic is lightweight.

**Q: How does this perform with many routes?**
A: Route detection is O(1) for exact matches and O(n) for prefix matching, which is very fast even with hundreds of routes.

**Q: Can I lazy load layout components?**
A: Yes, use React.lazy() and Suspense for layout components that aren't immediately needed.

### Migration Questions

**Q: How do I migrate from manual layouts?**
A: 
1. Remove layout components from individual pages
2. Add routes to the layout provider configuration
3. Update page components to focus only on content
4. Test each page to ensure correct layout application

**Q: What if I have complex existing layouts?**
A: You can gradually migrate by:
1. Creating custom layout types for complex cases
2. Using explicit configuration overrides during transition
3. Maintaining backward compatibility with wrapper components

**Q: Can I use this with other routing solutions?**
A: The system is designed for Next.js but can be adapted for other React routers by changing the pathname detection logic.

## 🎉 Conclusion

The conditional layout system in SHEconomy provides a robust, scalable solution for managing application layouts. It eliminates boilerplate code, ensures consistency, and makes it easy to maintain and extend layouts as your application grows.

### Key Takeaways

1. **Zero Configuration**: Most pages work automatically based on their route
2. **Flexible Override**: Can customize any layout aspect when needed
3. **Performance Optimized**: Minimal re-renders and bundle impact
4. **Developer Friendly**: Clean, maintainable code structure
5. **Future Proof**: Easy to extend with new layout types and features

### Next Steps

1. **Start Simple**: Use automatic layout detection for new pages
2. **Customize Gradually**: Add custom configurations only when needed
3. **Monitor Performance**: Use debugging tools to optimize layout rendering
4. **Extend Thoughtfully**: Add new layout types based on user needs
5. **Document Changes**: Update this guide when adding new layouts

---

**Happy Coding! 🚀**

For questions or contributions, please refer to the project's issue tracker or contact the development team.

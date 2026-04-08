# Admin Product CRUD Implementation - Complete Guide

## 📋 Overview

This document outlines the complete CRUD (Create, Read, Update, Delete) implementation for the admin product management system, integrated with the Supabase marketplace schema.

## 🗄️ Database Schema

### Main Table: `listings`

The implementation is based on the `listings` table from migration `011_create_marketplace_schema.sql`.

**Key Fields:**

- `id` (UUID) - Primary key
- `shop_id` (UUID) - References shops table
- `title` (TEXT) - Product name (min 3 chars)
- `description` (TEXT) - Product description
- `listing_type` (ENUM) - 'physical', 'digital', or 'service'
- `price` (NUMERIC) - Product price
- `quantity` (INTEGER) - Available quantity
- `is_active` (BOOLEAN) - Active status
- `listing_status` (ENUM) - 'draft', 'active', 'paused', 'sold_out', 'archived'

**Type-Specific Fields:**

**Physical Products:**

- `stock` (INTEGER) - Inventory count
- `sku` (TEXT) - Stock keeping unit
- `weight` (NUMERIC) - Weight in kg
- `dimensions` (JSONB) - Product dimensions
- `shipping_required` (BOOLEAN)

**Digital Products:**

- `digital_file_url` (TEXT) - Download link
- `digital_file_type` (VARCHAR) - File format
- `digital_file_size` (BIGINT) - Size in bytes
- `download_limit` (INTEGER) - Max downloads

**Services:**

- `is_online` (BOOLEAN) - Online/offline
- `booking_duration_minutes` (INTEGER) - Duration
- `meeting_url` (TEXT) - For online services
- `max_attendees` (INTEGER) - Capacity
- `requires_approval` (BOOLEAN)

## 🔌 API Endpoints

### File: `app/api/admin/product/route.js`

#### GET - Fetch Products

```javascript
GET /api/admin/product?page=1&limit=10
GET /api/admin/product?id={product_id}
```

**Response (List):**

```json
{
  "data": [...],
  "page": 1,
  "limit": 10,
  "total": 50,
  "totalPages": 5
}
```

**Response (Single):**

```json
{
  "data": {
    "id": "uuid",
    "title": "Product Name",
    ...
  }
}
```

#### POST - Create Product

```javascript
POST /api/admin/product
Content-Type: application/json

{
  "shop_id": "uuid",
  "title": "New Product",
  "description": "Description",
  "listing_type": "physical",
  "price": 99.99,
  "stock": 50,
  "category": "Electronics",
  "is_active": true,
  "listing_status": "active"
}
```

**Validation:**

- Title: minimum 3 characters
- Price: must be >= 0
- Type-specific requirements enforced

**Response:**

```json
{
  "success": true,
  "message": "Listing created successfully",
  "data": {...}
}
```

#### PUT - Update Product

```javascript
PUT /api/admin/product
Content-Type: application/json

{
  "id": "uuid",
  "title": "Updated Title",
  "price": 89.99,
  ...
}
```

**Response:**

```json
{
  "success": true,
  "message": "Listing updated successfully",
  "data": {...}
}
```

#### DELETE - Remove Product

```javascript
DELETE /api/admin/product?id={product_id}
```

**Response:**

```json
{
  "success": true,
  "message": "Listing \"Product Name\" deleted successfully"
}
```

### Helper Endpoint: `app/api/admin/my-shop/route.js`

```javascript
GET / api / admin / my - shop;
```

Returns the current authenticated user's shop information.

## 🎨 UI Components

### 1. ProductCreateModal

**Location:** `components/admin/products/ProductCreateModal.jsx`

**Features:**

- Dynamic form based on listing type
- Type-specific field validation
- Automatic shop_id retrieval
- Real-time field validation
- Sonner toast notifications

**Props:**

```javascript
{
  open: boolean,
  onOpenChange: (open: boolean) => void,
  onSuccess: () => void
}
```

### 2. ProductEditModal

**Location:** `components/admin/products/ProductEditModal.jsx`

**Features:**

- Auto-fetches product data
- Pre-fills form with existing values
- Type-specific field handling
- Partial update support

**Props:**

```javascript
{
  open: boolean,
  onOpenChange: (open: boolean) => void,
  productId: string,
  onSuccess: () => void
}
```

### 3. ProductViewModal

**Location:** `components/admin/products/ProductViewModal.jsx`

**Features:**

- Comprehensive read-only view
- Organized sections by category
- Type-specific detail display
- Shop information display
- Formatted timestamps

**Props:**

```javascript
{
  open: boolean,
  onOpenChange: (open: boolean) => void,
  productId: string
}
```

### 4. DeleteConfirmDialog

**Location:** `components/admin/products/DeleteConfirmDialog.jsx`

**Features:**

- Confirmation dialog with product name
- Loading state during deletion
- Cascade delete handling
- Success/error notifications

**Props:**

```javascript
{
  open: boolean,
  onOpenChange: (open: boolean) => void,
  product: object,
  onSuccess: () => void
}
```

### 5. Admin Product Page (Main)

**Location:** `app/admin/product/page.jsx`

**Features:**

- Paginated product table
- Responsive design (mobile-friendly)
- Action buttons (View, Edit, Delete)
- Create product button
- Refresh functionality
- Empty state handling
- Loading states
- Stock warning indicators
- Total count display

## 🔔 Toast Notifications

Using **Sonner** for all user feedback:

- ✅ Success: Product created/updated/deleted
- ❌ Error: Validation failures, API errors
- ℹ️ Info: Loading states, refresh actions

## 📱 Responsive Design

All components are fully responsive:

- **Desktop:** Full table with all columns
- **Tablet:** Hidden type-specific columns
- **Mobile:** Horizontal scroll for table, stacked pagination

## 🔒 Security Considerations

1. **Authentication:** All endpoints should verify user authentication
2. **Authorization:** Verify user owns the shop (shop_id check)
3. **RLS Policies:** Supabase RLS enforces row-level security
4. **Input Validation:** Both client and server-side validation
5. **SQL Injection:** Using parameterized queries via Supabase client

## 🚀 Usage Example

```javascript
// In your admin panel
import ProductPage from "@/app/admin/product/page";

// The page handles everything:
// - Fetching products
// - Opening modals
// - CRUD operations
// - Error handling
// - Toast notifications
```

## 🧪 Testing Checklist

- [ ] Create physical product
- [ ] Create digital product
- [ ] Create service
- [ ] View product details
- [ ] Edit product information
- [ ] Change product type
- [ ] Delete product
- [ ] Pagination navigation
- [ ] Empty state display
- [ ] Error handling (network failures)
- [ ] Loading states
- [ ] Mobile responsiveness
- [ ] Toast notifications

## 📝 Validation Rules

### Required Fields (All Types)

- Title (min 3 chars)
- Shop ID
- Listing Type
- Price (>= 0)

### Physical Products

- Stock (required)

### Digital Products

- Digital file URL (required)
- Digital file type (required)

### Services

- Booking duration (required)
- Meeting URL (if online)
- Location ID (if offline)

## 🔄 State Management

Each modal maintains its own state:

- Form data
- Loading states
- Error states
- Validation states

Main page manages:

- Product list
- Pagination
- Modal visibility
- Selected product

## 🎯 Future Enhancements

1. **Bulk Operations:** Select multiple products for bulk actions
2. **Advanced Filters:** Filter by type, status, category
3. **Search Functionality:** Search products by title
4. **Image Upload:** Direct image upload to storage
5. **Inventory Alerts:** Low stock notifications
6. **Export Data:** CSV/Excel export
7. **Product Analytics:** Views, sales data
8. **Duplicate Product:** Clone existing product
9. **Rich Text Editor:** For descriptions
10. **Tag Management:** Create and manage tags

## 📞 Support

For issues or questions:

1. Check RLS policies in Supabase
2. Verify shop_id exists for user
3. Check browser console for errors
4. Review API response errors
5. Verify authentication status

## 📚 Related Files

- Database Schema: `supabase/migrations/011_create_marketplace_schema.sql`
- API Route: `app/api/admin/product/route.js`
- Shop Helper: `app/api/admin/my-shop/route.js`
- Main Page: `app/admin/product/page.jsx`
- Components: `components/admin/products/*`

---

**Implementation Date:** January 16, 2026
**Last Updated:** January 16, 2026

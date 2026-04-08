# Admin Shop SEO and Filters Implementation Guide

## Overview

This document describes the comprehensive implementation of SEO features, file uploads, and advanced search/filter functionality for the Admin Shops page, matching the Programs page pattern.

## Features Implemented

### 1. **SEO Management**

Added comprehensive SEO fields to shop creation and editing:

- **Basic SEO**: Title, Description, Keywords (with tag management)
- **Meta Tags**: Custom meta title and description
- **Open Graph**: OG title, description, and image
- **Twitter Cards**: Card type, title, description, and image
- **Technical SEO**: Canonical URL, robots index/follow, priority
- **Character Counters**: Real-time feedback on optimal lengths
- **Social Media Previews**: Live preview cards for OG and Twitter

### 2. **File Upload System**

Implemented Supabase storage integration for images:

- **Storage Bucket**: `shop-images` with organized folders:
  - `logos/` - Shop logos
  - `og-images/` - Open Graph images
  - `twitter-images/` - Twitter card images
- **Upload Features**:
  - Image type validation (jpg, jpeg, png, gif, webp)
  - 5MB file size limit
  - Unique filename generation (timestamp + random string)
  - Real-time preview generation
  - Upload progress indication
  - Remove/replace functionality

### 3. **Search and Filter System**

Client-side search and filtering with instant results:

- **Search**: Real-time search across:
  - Shop name
  - Shop email
  - Phone number
  - Description
  - Slug
- **Filters**:
  - Status (All, Active, Inactive)
  - Verification (All, Verified, Unverified)
  - Currency (All, INR, USD, EUR, GBP)
- **Statistics Dashboard**: Live count of:
  - Total shops
  - Active shops
  - Inactive shops
  - Verified shops

### 4. **Enhanced Table Features**

Improved table UI with better UX:

- **Tooltips**: All action buttons have descriptive tooltips
- **Responsive Design**: Columns hide on smaller screens
  - Email column: visible on medium+ screens
  - Currency column: visible on large+ screens
- **Action Buttons**:
  - View Products (with Package icon)
  - View Details (with Eye icon)
  - Edit Shop (with Pencil icon)
  - Delete Shop (with Trash icon)
- **Visual Indicators**:
  - Status badges (Active/Inactive with colors)
  - Verification badges (Verified/Unverified)
  - Currency badges

### 5. **Pagination System**

Client-side pagination with page numbers:

- **Items per Page**: 10 shops per page
- **Page Navigation**: Dynamic page number buttons (shows 5 pages)
- **Previous/Next**: Quick navigation buttons
- **Item Count**: Shows current page items and total count
- **Smart Display**: Pagination hides when ≤10 items

## File Structure

```
app/admin/
├── shops/
│   └── page.jsx                          # Main shops page (refactored)
└── components/
    └── shop/
        ├── ShopCreateModal.jsx           # Create modal with SEO & file upload
        ├── ShopEditModal.jsx             # Edit modal with SEO & file upload
        ├── ShopViewModal.jsx             # View modal (unchanged)
        ├── ShopDeleteConfirmDialog.jsx   # Delete modal (unchanged)
        ├── ShopProductsModal.jsx         # Products modal (unchanged)
        ├── ShopFilters.jsx               # ✨ NEW: Search & filter controls
        ├── ShopStats.jsx                 # ✨ NEW: Statistics dashboard
        ├── ShopTable.jsx                 # ✨ UPDATED: With tooltips
        └── ShopPagination.jsx            # ✨ NEW: Pagination component

components/admin/shops/
└── ShopSEOSection.jsx                    # ✨ NEW: Reusable SEO component

app/api/admin/shop/
├── route.js                              # Updated PUT with SEO fields
└── create/
    └── route.js                          # Updated POST with SEO fields
```

## Component Details

### ShopSEOSection Component

**Location**: `components/admin/shops/ShopSEOSection.jsx`

**Props**:

```javascript
{
  formData: object,              // SEO form data
  onChange: function,            // Form field change handler
  files: object,                 // File objects {og_image, twitter_image}
  previews: object,              // Preview URLs {og_image, twitter_image}
  onFileChange: function,        // File selection handler
  onFileRemove: function,        // File removal handler
  uploading: object              // Upload status {og_image, twitter_image}
}
```

**Features**:

- Keyword tag management (add/remove)
- Character counters with color indicators
- File upload sections for OG and Twitter images
- Live social media preview cards
- Robots settings toggles
- Priority dropdown

### ShopFilters Component

**Location**: `app/admin/components/shop/ShopFilters.jsx`

**Props**:

```javascript
{
  searchQuery: string,           // Current search term
  onSearchChange: function,      // Search input handler
  filterStatus: string,          // Status filter value
  onStatusChange: function,      // Status filter handler
  filterVerified: string,        // Verified filter value
  onVerifiedChange: function,    // Verified filter handler
  filterCurrency: string,        // Currency filter value
  onCurrencyChange: function     // Currency filter handler
}
```

**Filter Options**:

- Status: "all" | "active" | "inactive"
- Verified: "all" | "verified" | "unverified"
- Currency: "all" | "INR" | "USD" | "EUR" | "GBP"

### ShopStats Component

**Location**: `app/admin/components/shop/ShopStats.jsx`

**Props**:

```javascript
{
  stats: {
    total: number,               // Total shops count
    active: number,              // Active shops count
    inactive: number,            // Inactive shops count
    verified: number             // Verified shops count
  }
}
```

**Features**:

- Four stat cards with icons
- Color-coded indicators (blue for total, green for active, gray for inactive, purple for verified)
- Responsive grid layout

### ShopTable Component

**Location**: `app/admin/components/shop/ShopTable.jsx`

**Props**:

```javascript
{
  shops: array,                  // Array of shop objects
  onView: function,              // View handler
  onEdit: function,              // Edit handler
  onDelete: function,            // Delete handler
  onViewProducts: function       // View products handler
}
```

**Features**:

- Tooltip provider for all action buttons
- Responsive column visibility
- Loading and empty states
- Hover effects on rows

### ShopPagination Component

**Location**: `app/admin/components/shop/ShopPagination.jsx`

**Props**:

```javascript
{
  currentPage: number,           // Current page (1-based)
  totalPages: number,            // Total number of pages
  totalItems: number,            // Total number of items
  itemsPerPage: number,          // Items per page (default 10)
  onPageChange: function         // Page change handler
}
```

**Features**:

- Dynamic page number buttons (shows 5 pages at a time)
- Previous/Next navigation
- Disabled states for boundary pages
- Item count display

## API Updates

### Shop Create Endpoint

**Path**: `app/api/admin/shop/create/route.js`

**Added SEO Fields** (17 fields):

```javascript
seo_title, seo_description, seo_keywords[],
meta_title, meta_description,
open_graph_title, open_graph_description, open_graph_image,
twitter_card_type, twitter_title, twitter_description, twitter_image,
canonical_url, robots_index, robots_follow, seo_priority
```

### Shop Update Endpoint

**Path**: `app/api/admin/shop/route.js`

**Updated PUT Method**: Added same 17 SEO fields to update operation

## Database Schema

### Shops Table

SEO-related columns (assumed to exist or added):

```sql
seo_title VARCHAR,
seo_description TEXT,
seo_keywords TEXT[],
meta_title VARCHAR,
meta_description TEXT,
open_graph_title VARCHAR,
open_graph_description TEXT,
open_graph_image VARCHAR,
twitter_card_type VARCHAR,
twitter_title VARCHAR,
twitter_description TEXT,
twitter_image VARCHAR,
canonical_url VARCHAR,
robots_index BOOLEAN DEFAULT true,
robots_follow BOOLEAN DEFAULT true,
seo_priority VARCHAR DEFAULT 'normal'
```

## Implementation Flow

### Shop Creation with SEO

1. User clicks "Create Shop" button
2. User selects shop owner via search modal
3. Modal opens with basic shop fields
4. User uploads logo (stored in `shop-images/logos/`)
5. User fills SEO section:
   - Uploads OG image (stored in `shop-images/og-images/`)
   - Uploads Twitter image (stored in `shop-images/twitter-images/`)
   - Fills all SEO fields
6. Files are uploaded to Supabase storage
7. Public URLs are obtained and stored in database
8. Shop is created with all data including SEO

### Shop Editing with SEO

1. User clicks edit button on shop row
2. Edit modal opens with existing data
3. SEO section shows current values:
   - Existing images show as previews
   - All SEO fields are pre-filled
4. User can:
   - Change any field
   - Upload new images (replaces existing)
   - Remove images (clears field)
5. On save, files are uploaded if new
6. Shop is updated with all changes

### Search and Filter Flow

1. User types in search box → instant filtering
2. User selects status filter → refines results
3. User selects verified filter → further refines
4. User selects currency filter → final filtering
5. Statistics update automatically
6. Pagination resets to page 1
7. Table shows filtered results

## File Upload Process

### Upload Flow

```javascript
1. User selects file → handleFileChange()
   ├── Validate file type (image/*)
   ├── Validate file size (<= 5MB)
   ├── Generate preview with FileReader
   └── Update state with file and preview

2. User clicks save → handleSubmit()
   ├── Call uploadFile() for each file
   │   ├── Generate unique filename
   │   ├── Upload to Supabase storage
   │   └── Get public URL
   ├── Include URLs in form data
   └── Submit to API

3. API stores URLs in database
```

### Filename Generation

```javascript
const timestamp = Date.now();
const randomString = Math.random().toString(36).substring(2, 15);
const extension = file.name.split(".").pop();
const filename = `${timestamp}_${randomString}.${extension}`;
```

## Client-Side Filtering Logic

### Filter Implementation

```javascript
useEffect(() => {
  if (!allShops) return;

  let filtered = [...allShops];

  // Search filter
  if (searchQuery) {
    filtered = filtered.filter(
      (shop) =>
        shop.shop_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shop.shop_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shop.shop_phone?.includes(searchQuery) ||
        shop.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        shop.slug?.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }

  // Status filter
  if (filterStatus !== "all") {
    filtered = filtered.filter((shop) =>
      filterStatus === "active" ? shop.is_active : !shop.is_active,
    );
  }

  // Verified filter
  if (filterVerified !== "all") {
    filtered = filtered.filter((shop) =>
      filterVerified === "verified" ? shop.verified : !shop.verified,
    );
  }

  // Currency filter
  if (filterCurrency !== "all") {
    filtered = filtered.filter((shop) => shop.shop_currency === filterCurrency);
  }

  setFilteredShops(filtered);
  setCurrentPage(1); // Reset to first page
}, [allShops, searchQuery, filterStatus, filterVerified, filterCurrency]);
```

### Statistics Calculation

```javascript
const stats = {
  total: allShops.length,
  active: allShops.filter((s) => s.is_active).length,
  inactive: allShops.filter((s) => !s.is_active).length,
  verified: allShops.filter((s) => s.verified).length,
};
```

## Pagination Logic

### Page Calculation

```javascript
const itemsPerPage = 10;
const totalPages = Math.ceil(filteredShops.length / itemsPerPage);
const startIndex = (currentPage - 1) * itemsPerPage;
const endIndex = startIndex + itemsPerPage;
const shops = filteredShops.slice(startIndex, endIndex);
```

### Page Number Display

Shows 5 page numbers with smart truncation:

- Pages 1-3: Show [1, 2, 3, 4, 5]
- Middle pages: Show [current-2, current-1, current, current+1, current+2]
- Last 3 pages: Show [total-4, total-3, total-2, total-1, total]

## Testing Checklist

### SEO Features

- [ ] Create shop with all SEO fields filled
- [ ] Upload OG image and verify it appears in preview
- [ ] Upload Twitter image and verify it appears in preview
- [ ] Add multiple keywords using tag system
- [ ] Edit shop and verify SEO data loads correctly
- [ ] Change images in edit modal and verify update
- [ ] Remove images and verify they clear
- [ ] Check character counters show correct colors
- [ ] Verify robots settings toggle correctly
- [ ] Test priority dropdown options

### File Upload

- [ ] Upload valid image file (< 5MB)
- [ ] Try to upload invalid file type (should show error)
- [ ] Try to upload oversized file (> 5MB, should show error)
- [ ] Upload and then remove file (should clear preview)
- [ ] Upload multiple files in one submission
- [ ] Verify files appear in Supabase bucket with correct folders
- [ ] Verify public URLs are accessible

### Search and Filter

- [ ] Search by shop name → results update instantly
- [ ] Search by email → correct shops appear
- [ ] Search by phone number → matching shops shown
- [ ] Search by slug → finds shops
- [ ] Clear search → all shops return
- [ ] Filter by Active status → only active shops
- [ ] Filter by Inactive status → only inactive shops
- [ ] Filter by Verified → only verified shops
- [ ] Filter by Unverified → only unverified shops
- [ ] Filter by Currency (INR/USD/EUR/GBP)
- [ ] Combine search + filters → correct results
- [ ] Verify statistics update with filters
- [ ] Check pagination resets to page 1 on filter change

### Table Features

- [ ] Hover over View Products button → tooltip appears
- [ ] Hover over View Details button → tooltip appears
- [ ] Hover over Edit button → tooltip appears
- [ ] Hover over Delete button → tooltip appears
- [ ] Resize window → verify responsive column hiding
- [ ] Click any action button → correct modal opens
- [ ] Verify status badges show correct colors
- [ ] Verify verification badges display correctly

### Pagination

- [ ] Navigate to page 2 → correct shops load
- [ ] Use Previous button → goes back one page
- [ ] Use Next button → advances one page
- [ ] Previous disabled on page 1
- [ ] Next disabled on last page
- [ ] Click specific page number → jumps to that page
- [ ] Filter results → pagination recalculates
- [ ] Verify item count displays correctly
- [ ] Test with < 10 shops → pagination hides

## Troubleshooting

### File Upload Issues

**Problem**: Upload fails with "Failed to upload file"

- Check Supabase bucket permissions (should allow authenticated uploads)
- Verify bucket name is exactly "shop-images"
- Check folders exist: logos/, og-images/, twitter-images/
- Verify file size is under 5MB
- Check image type is valid (jpg, jpeg, png, gif, webp)

**Problem**: Preview doesn't show

- Check browser console for FileReader errors
- Verify file object is valid
- Check file state is updating correctly

### Search/Filter Issues

**Problem**: Search doesn't work

- Verify searchQuery state is updating
- Check useEffect dependencies include searchQuery
- Verify filter logic includes all fields
- Check toLowerCase() is applied to both sides

**Problem**: Filters don't combine correctly

- Check filter order in useEffect
- Verify each filter checks !== 'all'
- Test each filter independently first

### Pagination Issues

**Problem**: Wrong items showing

- Verify startIndex calculation: (currentPage - 1) \* itemsPerPage
- Check slice() parameters are correct
- Ensure currentPage resets to 1 on filter change

**Problem**: Page numbers don't display correctly

- Check totalPages calculation
- Verify page range logic in ShopPagination
- Test edge cases (1 page, 2 pages, many pages)

## Future Enhancements

### Potential Improvements

1. **Bulk Actions**: Select multiple shops for bulk edit/delete
2. **Export**: Export filtered results to CSV/Excel
3. **Advanced Filters**: Date range, custom field filters
4. **Sort Options**: Sort by name, date, currency, etc.
5. **Image Optimization**: Auto-resize/compress uploaded images
6. **SEO Score**: Calculate and display SEO optimization score
7. **Preview Mode**: Preview how shop appears in search results
8. **Bulk SEO Edit**: Update SEO for multiple shops at once
9. **SEO Templates**: Save and reuse SEO patterns
10. **Analytics**: Track which shops have best SEO setup

### Performance Optimizations

1. **Virtual Scrolling**: For very large shop lists
2. **Server-Side Search**: Move to database queries for >1000 shops
3. **Debounced Search**: Add 300ms debounce to search input
4. **Memoization**: Memo expensive filter calculations
5. **Lazy Loading**: Load shop images on demand
6. **Caching**: Cache filtered results temporarily

## Related Documentation

- [ADMIN_PROGRAMS_IMPLEMENTATION.md](./ADMIN_PROGRAMS_IMPLEMENTATION.md) - Similar pattern used for Programs
- [PROGRAMS_SEO_IMPLEMENTATION_COMPLETE.md](./PROGRAMS_SEO_IMPLEMENTATION_COMPLETE.md) - SEO reference
- [Supabase Storage Docs](https://supabase.com/docs/guides/storage) - Storage API reference

## Summary

This implementation provides a comprehensive admin shop management system with:

- **Full SEO control** for better shop discoverability
- **File upload system** for visual content
- **Advanced search/filter** for efficient shop management
- **Enhanced UX** with tooltips and responsive design
- **Scalable pagination** for large shop lists

The architecture mirrors the Programs page pattern, ensuring consistency across the admin panel while providing all necessary tools for effective shop and SEO management.

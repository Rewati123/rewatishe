# Product Post Filtering Implementation

## Overview

This document describes the implementation of product post filtering in the community feed. The system ensures that only complete product posts (those with valid listing data) are displayed to users.

## Problem Statement

Posts with `post_type = 'product'` should only be displayed if they have a valid `listing_id` that references actual listing data. Incomplete product posts (those without proper listing associations) should be hidden from the feed to maintain quality.

## Solution

### 1. Database-Level Filtering

**Filter Applied**: `.or("post_type.neq.product,listing_id.not.is.null")`

This Supabase filter ensures:
- Show posts where `post_type` ≠ "product" (all non-product posts)
- OR show posts where `listing_id` IS NOT NULL
- **Result**: Hides posts where `post_type = "product" AND listing_id IS NULL`

### 2. Implementation Locations

#### Feed Service (`lib/services/community/feed-service.js`)
```javascript
// In getFeedPosts method
.eq("visibility", "public")
.or("post_type.neq.product,listing_id.not.is.null")
```

#### Realtime Service (`lib/services/realtime-service.js`)
```javascript
// In getPosts method
.or("post_type.neq.product,listing_id.not.is.null")
```

### 3. Data Structure Enhancement

Enhanced `formatPostData` to include:
- `post_type`: The type of post
- `listing_id`: Reference to the listing
- `listing`: Complete listing data with shop information

### 4. Product Card Display

**Component**: `PostListingCard.jsx`
**Trigger**: `postData?.listing && postData?.post_type === 'product'`

When a valid product post is found, it displays:
- Product image and details
- Shop information
- Pricing and ratings
- Action buttons (View Product, Wishlist, Share)

## Filter Logic Flow

```
FOR EACH POST:
  IF post_type ≠ "product":
    ✅ SHOW (regular post)
  ELSE IF post_type = "product" AND listing_id IS NULL:
    ❌ HIDE (incomplete product post)
  ELSE IF post_type = "product" AND listing_id IS NOT NULL:
    ✅ SHOW (valid product post)
```

## Database Schema Requirements

### Posts Table
```sql
posts {
  id: uuid
  post_type: varchar (nullable)
  listing_id: uuid (nullable, foreign key to listings)
  content: text
  ...
}
```

### Listings Table
```sql
listings {
  id: uuid
  title: varchar
  description: text
  price: numeric
  listing_type: enum
  listing_status: enum
  shop_id: uuid
  ...
}
```

## Testing

### Valid Scenarios ✅
1. **Regular Post**: `post_type = null/undefined` → Always shown
2. **Text Post**: `post_type = "text"` → Always shown  
3. **Product Post with Listing**: `post_type = "product"` + `listing_id = "uuid"` → Shown with product card

### Hidden Scenarios ❌
1. **Incomplete Product Post**: `post_type = "product"` + `listing_id = null` → Hidden
2. **Invalid Product Post**: `post_type = "product"` + `listing_id = ""` → Hidden

## Utilities

### Filter Utilities (`lib/utils/community/post-filters.js`)
- `shouldDisplayPost(post)`: Check if a post should be displayed
- `filterPosts(posts)`: Filter an array of posts
- `validateProductPost(post)`: Validate product post data
- `debugPostVisibility(post)`: Debug why a post is hidden

### Usage Examples

```javascript
import { shouldDisplayPost, debugPostVisibility } from '@/lib/utils/community/post-filters';

// Check if post should be displayed
const isVisible = shouldDisplayPost(post);

// Debug post visibility
const debug = debugPostVisibility(post);
console.log(debug.reason);
```

## Product Card Features

When a valid product post is displayed, the `PostListingCard` component provides:

### Visual Elements
- Product image with type badge
- Shop name with verification status
- Product title and description
- Price formatting
- Star ratings and review count

### Interactive Elements
- **View Product**: Navigate to product page
- **Wishlist**: Add/remove from wishlist
- **Share**: Share product link
- **Shop Link**: Navigate to shop page

### Responsive Design
- Desktop: Full horizontal layout
- Mobile: Stacked vertical layout
- Touch-friendly buttons

## Error Handling

### Missing Listing Data
If a post has `listing_id` but the listing data is missing:
- Post is shown (passes database filter)
- Product card component handles gracefully
- Fallback to basic post display

### Invalid Listing Structure
- Component validates listing data before rendering
- Shows error state or falls back to text-only post
- Logs errors for debugging

## Performance Considerations

### Database Query Optimization
- Filter applied at database level (most efficient)
- Reduces data transfer and processing
- Leverages database indexing

### Frontend Optimization
- Product cards only render when needed
- Lazy loading of product images
- Efficient component re-rendering

## Future Enhancements

### Potential Improvements
1. **Soft Delete**: Instead of hiding, mark as draft
2. **Preview Mode**: Show preview for invalid product posts to authors
3. **Bulk Validation**: Admin tools to find and fix incomplete posts
4. **Analytics**: Track how many posts are hidden by this filter

### Related Features
- Product post creation workflow
- Listing management integration
- Shop verification system
- Content moderation tools

## Monitoring

### Key Metrics
- Number of hidden product posts
- User engagement with product cards
- Conversion from post to product page

### Debug Tools
- Console logging for post filtering decisions
- Admin dashboard for post visibility status
- User feedback on missing posts

## Conclusion

This implementation ensures a high-quality user experience by:
- Hiding incomplete product posts at the database level
- Displaying rich product information for valid posts
- Providing clear debugging and monitoring tools
- Maintaining performance through efficient filtering

The solution is scalable, maintainable, and provides a solid foundation for future product-related features in the community feed.

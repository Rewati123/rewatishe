# Post Listing Integration

This feature allows posts to display related products and services when a `listing_id` is present in the post data.

## How it Works

### 1. Database Structure
- Posts table has a `listing_id` field that references the `listings` table
- When a post has a `listing_id`, the related product/service information is fetched and displayed

### 2. Backend Changes

#### Updated Feed Service Query
`lib/services/community/feed-service.js` - The `getFeedPosts` method now includes:

```javascript
listing: listings(
  id,
  title,
  description,
  price,
  listing_type,
  slug,
  average_rating,
  total_reviews,
  listing_images(image_url, is_primary),
  shops(
    id,
    shop_name,
    logo_url,
    verified
  )
)
```

### 3. Frontend Changes

#### New Component: PostListingCard
`components/Community/feed/post-listing-card.jsx` - A reusable component that displays:
- Product/service image
- Title and description
- Price information
- Shop details and verification status
- Star ratings and review count
- Type badge (Product, Service, Digital, Booking)
- Call-to-action buttons

#### Updated Post Card Component
`components/Community/feed/linkedin-post-card.jsx` - Now includes:
- Import for `PostListingCard` component
- Conditional rendering of listing information after post content

### 4. Features

#### Product/Service Display
- **Image**: Shows primary listing image or first available image
- **Title**: Product/service name with responsive text sizing
- **Shop Info**: Shop name with verification badge if applicable
- **Price**: Formatted price display
- **Ratings**: Star rating with review count
- **Type Badge**: Visual indicator of listing type
- **CTA Button**: "View Product" or "View Service" with appropriate icons

#### Interactive Elements
- **Click to Navigate**: Entire card is clickable and navigates to product/service page
- **SEO-friendly URLs**: Uses slug if available, falls back to ID
- **Wishlist Integration**: Heart icon for future wishlist functionality
- **Responsive Design**: Adapts to different screen sizes

### 5. Usage Example

To create a post with a related product/service:

```javascript
// When creating a post, include listing_id
const postData = {
  content: "Check out this amazing product I found!",
  listing_id: "uuid-of-product-or-service",
  visibility: "public"
}
```

The feed will automatically:
1. Fetch the post with listing information
2. Display the post content
3. Show the product/service card below the content
4. Allow users to click through to the product page

### 6. Styling and Design

The listing card follows the existing design system:
- Uses consistent colors and spacing
- Matches the overall LinkedIn-style post design
- Includes hover effects and transitions
- Responsive layout for mobile and desktop

### 7. Error Handling

The component includes:
- Image error handling with graceful fallbacks
- Null/undefined data protection
- Safe navigation with optional chaining
- Event propagation control for nested clickable elements

## Benefits

1. **Enhanced User Experience**: Users can discover products/services directly in their feed
2. **Increased Engagement**: Rich product information encourages interaction
3. **SEO Optimization**: Clean URLs and proper metadata
4. **Consistent Design**: Maintains platform design consistency
5. **Mobile Friendly**: Responsive design works across devices

## Future Enhancements

- Wishlist integration
- Quick add to cart functionality
- Price comparison features
- Advanced filtering and sorting
- Social sharing of listings

/**
 * Post Filtering Utilities
 * Contains logic for filtering posts in the community feed
 */

/**
 * Database filter for posts to hide incomplete product posts
 * This filter should be applied to all post queries to ensure consistency
 * 
 * Logic: Show posts where:
 * - post_type is NOT "product", OR
 * - listing_id is NOT null
 * 
 * This effectively hides posts where post_type = "product" AND listing_id IS NULL
 */
export const PRODUCT_POST_FILTER = "post_type.neq.product,listing_id.not.is.null";

/**
 * Check if a post should be displayed based on product post rules
 * @param {Object} post - Post object
 * @returns {boolean} - Whether the post should be displayed
 */
export function shouldDisplayPost(post) {
  if (!post) return false;
  
  // If it's not a product post, always show it
  if (post.post_type !== 'product') {
    return true;
  }
  
  // If it's a product post, only show if it has a listing_id
  return post.listing_id !== null && post.listing_id !== undefined && post.listing_id !== '';
}

/**
 * Filter an array of posts to remove incomplete product posts
 * @param {Array} posts - Array of post objects
 * @returns {Array} - Filtered array of posts
 */
export function filterPosts(posts) {
  if (!Array.isArray(posts)) return [];
  
  return posts.filter(shouldDisplayPost);
}

/**
 * Validate that a product post has the required listing data
 * @param {Object} post - Post object
 * @returns {Object} - Validation result
 */
export function validateProductPost(post) {
  if (!post) {
    return { isValid: false, error: 'Post data is required' };
  }
  
  if (post.post_type !== 'product') {
    return { isValid: true, error: null };
  }
  
  if (!post.listing_id) {
    return { 
      isValid: false, 
      error: 'Product posts must have a listing_id' 
    };
  }
  
  if (!post.listing) {
    return { 
      isValid: false, 
      error: 'Product posts must include listing data' 
    };
  }
  
  return { isValid: true, error: null };
}

/**
 * Get display rules for different post types
 * @returns {Object} - Display rules configuration
 */
export function getPostDisplayRules() {
  return {
    regular: {
      description: 'Regular text/media posts',
      requirement: 'Always displayed',
      filter: 'None'
    },
    product: {
      description: 'Product listing posts',
      requirement: 'Must have valid listing_id and listing data',
      filter: 'Hidden if listing_id is null or missing'
    },
    poll: {
      description: 'Poll posts',
      requirement: 'Always displayed',
      filter: 'None'
    },
    event: {
      description: 'Event posts',
      requirement: 'Always displayed',
      filter: 'None'
    }
  };
}

/**
 * Debug function to check why a post might be hidden
 * @param {Object} post - Post object to analyze
 * @returns {Object} - Debug information
 */
export function debugPostVisibility(post) {
  if (!post) {
    return {
      visible: false,
      reason: 'No post data provided',
      details: null
    };
  }
  
  const isProductPost = post.post_type === 'product';
  const hasListingId = post.listing_id !== null && post.listing_id !== undefined && post.listing_id !== '';
  const hasListingData = !!post.listing;
  
  if (!isProductPost) {
    return {
      visible: true,
      reason: 'Not a product post - always visible',
      details: {
        post_type: post.post_type,
        is_product: false
      }
    };
  }
  
  if (isProductPost && !hasListingId) {
    return {
      visible: false,
      reason: 'Product post missing listing_id',
      details: {
        post_type: post.post_type,
        listing_id: post.listing_id,
        has_listing_data: hasListingData
      }
    };
  }
  
  if (isProductPost && hasListingId && !hasListingData) {
    return {
      visible: true,
      reason: 'Product post has listing_id but missing listing data (will show but may not render properly)',
      details: {
        post_type: post.post_type,
        listing_id: post.listing_id,
        has_listing_data: hasListingData
      }
    };
  }
  
  return {
    visible: true,
    reason: 'Product post with valid listing_id and data',
    details: {
      post_type: post.post_type,
      listing_id: post.listing_id,
      has_listing_data: hasListingData,
      listing_title: post.listing?.title
    }
  };
}

/**
 * Image URL utilities for handling different image sources
 */

/**
 * Get the correct image URL based on the stored image path
 * @param {string} imagePath - The image path from database
 * @param {string} fallbackUrl - Fallback URL if image fails
 * @returns {string} Properly formatted image URL
 */
export function getImageUrl(imagePath, fallbackUrl = "/placeholder.jpg") {
  if (!imagePath) {
    // console.log('🚫 No image path provided, using fallback:', fallbackUrl);
    return fallbackUrl;
  }

  // If it's already a full URL (starts with http/https), return as is
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    // console.log('✅ Full URL detected, returning as-is:', imagePath);
    return imagePath;
  }

  // If it's a relative path, construct Supabase URL
  const supabaseUrl = `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${imagePath}`;
  // console.log('🔧 Constructing Supabase URL:', supabaseUrl);
  return supabaseUrl;
}

/**
 * Get fallback URL for when primary image fails
 * @param {string} imagePath - The original image path
 * @returns {string} Fallback URL
 */
export function getFallbackImageUrl(imagePath) {
  if (!imagePath) {
    return "/placeholder.jpg";
  }

  // If it's already a full URL, try CloudFront as fallback
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    // Extract filename from full URL
    const filename = imagePath.split("/").pop();
    return `https://dfasp73o8frrg.cloudfront.net/listing-images/${filename}`;
  }

  // If it's a relative path, try CloudFront
  return `https://dfasp73o8frrg.cloudfront.net/listing-images/${imagePath}`;
}

/**
 * Handle image error by setting fallback source
 * @param {Event} event - Image error event
 * @param {string} originalPath - Original image path
 */
export function handleImageError(event, originalPath) {
  const img = event.target;

  // Prevent infinite error loops
  if (img.dataset.errorHandled) {
    img.src = "/placeholder.jpg";
    return;
  }

  img.dataset.errorHandled = "true";

  // Try fallback URL
  const fallbackUrl = getFallbackImageUrl(originalPath);
  if (fallbackUrl !== img.src) {
    img.src = fallbackUrl;
  } else {
    img.src = "/placeholder.jpg";
  }
}

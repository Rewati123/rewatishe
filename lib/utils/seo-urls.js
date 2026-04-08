/**
 * SEO-friendly URL utilities
 * Centralized functions for creating consistent, SEO-optimized URLs
 */

/**
 * Convert a string to SEO-friendly slug
 * @param {string} text - Text to convert
 * @returns {string} SEO-friendly slug
 */
export function createSlug(text) {
  if (!text || typeof text !== "string") return "";

  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with single
    .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens
}

/**
 * Create SEO-friendly shop URL
 * @param {Object} shop - Shop object
 * @returns {string} Shop URL path
 */
export function createShopUrl(shop) {
  if (!shop) return "/shops";

  // Use existing slug if available, otherwise create from shop_name
  const slug = shop.slug || createSlug(shop.shop_name || shop.name || "");
  return slug ? `/shops/${slug}` : `/shops/${shop.id}`;
}

/**
 * Create SEO-friendly product URL
 * @param {Object} product - Product/listing object
 * @returns {string} Product URL path
 */
export function createProductUrl(product) {
  if (!product) return "/";

  // Use existing slug if available, otherwise create from title
  const slug = product.slug || createSlug(product.title || "");
  return slug ? `/product/${slug}` : `/product/${product.id}`;
}

/**
 * Create SEO-friendly category URL
 * @param {Object} category - Category object
 * @returns {string} Category URL path
 */
export function createCategoryUrl(category) {
  if (!category) return "/";

  // Use existing seo_name if available, otherwise create from category name
  const slug =
    category.seo_name || createSlug(category.category || category.name || "");
  return slug ? `/category/${slug}` : `/category/${category.category_id}`;
}

/**
 * Create SEO-friendly user profile URL
 * @param {Object} user - User/profile object
 * @returns {string} Profile URL path
 */
export function createProfileUrl(user) {
  if (!user) return "/";

  // Use username if available, otherwise create from full_name
  const slug = user.username || createSlug(user.full_name || "");
  return slug ? `/profile/${slug}` : `/profile/${user.id}`;
}

/**
 * Create SEO-friendly job URL
 * @param {Object} job - Job object
 * @returns {string} Job URL path
 */
export function createJobUrl(job) {
  if (!job) return "/community/jobs";

  // Create slug from job title
  const slug = createSlug(job.title || "");
  return slug
    ? `/community/jobs/${slug}-${job.id}`
    : `/community/jobs/${job.id}`;
}

/**
 * Create SEO-friendly group URL
 * @param {Object} group - Group object
 * @returns {string} Group URL path
 */
export function createGroupUrl(group) {
  if (!group) return "/groups";

  // Create slug from group name
  const slug = createSlug(group.name || "");
  return slug ? `/groups/${slug}` : `/groups/${group.id}`;
}

/**
 * Extract ID from SEO URL
 * @param {string} urlOrSlug - URL slug that might contain an ID
 * @returns {string|null} Extracted ID or null
 */
export function extractIdFromSlug(urlOrSlug) {
  if (!urlOrSlug) return null;

  // Check if it's already a UUID
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(urlOrSlug)) {
    return urlOrSlug;
  }

  // Extract ID from slug (e.g., "job-title-uuid" -> "uuid")
  const parts = urlOrSlug.split("-");
  const lastPart = parts[parts.length - 1];

  if (uuidRegex.test(lastPart)) {
    return lastPart;
  }

  return null;
}

/**
 * Check if URL is SEO-friendly (not a UUID)
 * @param {string} url - URL to check
 * @returns {boolean} True if SEO-friendly
 */
export function isSeoFriendlyUrl(url) {
  if (!url) return false;

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return !uuidRegex.test(url);
}

/**
 * Redirect to SEO-friendly URL if current URL is not SEO-friendly
 * @param {Object} router - Next.js router object
 * @param {string} currentSlug - Current URL slug/param
 * @param {string} seoFriendlyUrl - SEO-friendly URL to redirect to
 * @returns {boolean} True if redirect was triggered
 */
export function redirectToSeoUrl(router, currentSlug, seoFriendlyUrl) {
  if (!router || !currentSlug || !seoFriendlyUrl) return false;

  if (!isSeoFriendlyUrl(currentSlug)) {
    router.replace(seoFriendlyUrl);
    return true;
  }

  return false;
}

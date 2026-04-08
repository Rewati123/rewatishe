/**
 * Marketplace Admin Components - Index
 *
 * Central export point for all marketplace admin modal components
 * These components are used to manage listing-related data
 */

// Modal Components
export { default as ListingImageModal } from "./ListingImageModal";
export { default as ListingVariationModal } from "./ListingVariationModal";
export { default as ListingTagModal } from "./ListingTagModal";
export { default as ListingAttributeModal } from "./ListingAttributeModal";
export { default as ListingMaterialModal } from "./ListingMaterialModal";

// Example Page (optional - can be used as reference or directly)
export { default as ListingManagementPage } from "./ListingManagementPage";

/**
 * Usage Example:
 *
 * import {
 *   ListingImageModal,
 *   ListingVariationModal,
 *   ListingTagModal
 * } from '@/components/admin/marketplace';
 *
 * function MyComponent() {
 *   const [showImageModal, setShowImageModal] = useState(false);
 *
 *   return (
 *     <>
 *       <Button onClick={() => setShowImageModal(true)}>Add Image</Button>
 *
 *       <ListingImageModal
 *         isOpen={showImageModal}
 *         onClose={() => setShowImageModal(false)}
 *         onSuccess={(data) => console.log('Saved:', data)}
 *         listingId="your-listing-uuid"
 *       />
 *     </>
 *   );
 * }
 */

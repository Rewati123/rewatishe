# Marketplace Admin Components

This directory contains all admin modal components for managing marketplace-related data.

## Components

### 📸 ListingImageModal

Manage listing images with support for primary image selection, display ordering, and metadata.

**Props:**

- `isOpen` (boolean) - Control modal visibility
- `onClose` (function) - Close handler
- `onSuccess` (function) - Success callback
- `listingId` (string) - Listing UUID
- `image` (object|null) - Existing image for edit mode

### 🎨 ListingVariationModal

Manage product variations (size, color, material, etc.) with pricing adjustments and inventory.

**Props:**

- `isOpen` (boolean)
- `onClose` (function)
- `onSuccess` (function)
- `listingId` (string)
- `variation` (object|null)

### 🏷️ ListingTagModal

Add and manage searchable tags for listings.

**Props:**

- `isOpen` (boolean)
- `onClose` (function)
- `onSuccess` (function)
- `listingId` (string)
- `tag` (object|null)

### 📋 ListingAttributeModal

Manage product attributes/specifications with support for filterable attributes.

**Props:**

- `isOpen` (boolean)
- `onClose` (function)
- `onSuccess` (function)
- `listingId` (string)
- `attribute` (object|null)

### 🌿 ListingMaterialModal

Manage material composition with sustainability tracking and certifications.

**Props:**

- `isOpen` (boolean)
- `onClose` (function)
- `onSuccess` (function)
- `listingId` (string)
- `material` (object|null)

### 📊 ListingManagementPage (Example)

Complete implementation showing how to use all modals together with tabbed interface.

## Quick Start

```jsx
import { ListingImageModal } from "@/components/admin/marketplace";

function MyComponent() {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <Button onClick={() => setShowModal(true)}>Add Image</Button>

      <ListingImageModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={(data) => {
          console.log("Saved:", data);
          // Refresh your data
        }}
        listingId="your-listing-uuid"
      />
    </>
  );
}
```

## API Integration

Each modal connects to its corresponding API route:

- ListingImageModal → `/api/admin/listing-images`
- ListingVariationModal → `/api/admin/listing-variations`
- ListingTagModal → `/api/admin/listing-tags`
- ListingAttributeModal → `/api/admin/listing-attributes`
- ListingMaterialModal → `/api/admin/listing-materials`

## Common Patterns

### Create Mode

Pass `null` for the entity prop:

```jsx
<ListingImageModal
  image={null} // Create mode
  listingId="uuid"
/>
```

### Edit Mode

Pass existing entity data:

```jsx
<ListingImageModal
  image={selectedImage} // Edit mode
  listingId="uuid"
/>
```

### Handle Success

```jsx
<ListingImageModal
  onSuccess={(savedData) => {
    // Refresh list
    fetchImages();
    // Or update state
    setImages((prev) => [...prev, savedData]);
  }}
/>
```

## Features

✅ Full CRUD operations  
✅ Form validation  
✅ Loading states  
✅ Error handling  
✅ Toast notifications  
✅ Responsive design  
✅ shadcn/ui components  
✅ TypeScript-ready

## Documentation

- Full docs: `MARKETPLACE_API_COMPONENTS_DOCUMENTATION.md`
- Quick reference: `MARKETPLACE_API_QUICK_REFERENCE.md`
- Summary: `MARKETPLACE_IMPLEMENTATION_SUMMARY.md`

## Dependencies

- React
- shadcn/ui components (Dialog, Button, Input, etc.)
- sonner (toast notifications)
- lucide-react (icons)

# Responsive Modals Guide - Fullscreen on Mobile Devices

This document explains how to implement fullscreen modals on mobile devices while maintaining centered modals on desktop/tablet views.

## Overview

All modals and dialogs should:
- **Mobile (< 768px)**: Cover the entire screen (fullscreen)
- **Tablet/Desktop (≥ 768px)**: Display as centered modals with fixed max-width

## Implementation Approaches

### Option 1: Using Radix UI Dialog Component (Recommended)

The `DialogContent` component has been updated to automatically support responsive behavior.

**Example:**
```jsx
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

export function MyDialog() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dialog Title</DialogTitle>
          <DialogDescription>
            Dialog description goes here
          </DialogDescription>
        </DialogHeader>
        {/* Dialog content */}
      </DialogContent>
    </Dialog>
  )
}
```

No additional changes needed - the component handles responsive styling automatically!

### Option 2: Custom Modal Components (Manual Implementation)

For custom modal components, use the `useResponsiveModal` hook:

**Installation:**
```tsx
import { useIsMobile } from '@/hooks/useMediaQuery'
```

**Example:**
```jsx
import { useIsMobile } from '@/hooks/useMediaQuery'
import { X } from 'lucide-react'

export default function CustomModal({ isOpen, onClose }) {
  const isMobile = useIsMobile()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      {/* Mobile: fullscreen, Desktop: centered */}
      <div
        className={`
          relative
          ${isMobile ? 'w-full h-full rounded-none' : 'w-full max-w-lg rounded-lg'}
          bg-white dark:bg-gray-900
          overflow-hidden
        `}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-50"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal content with responsive padding */}
        <div className={`p-${isMobile ? 4 : 6} overflow-y-auto`}>
          {/* Your content here */}
        </div>
      </div>
    </div>
  )
}
```

## Responsive Classes Pattern

### Container Classes
```jsx
// Mobile: Full screen, Desktop: Centered
className={isMobile ? 'w-full h-full' : 'w-full max-w-lg'}

// With rounded corners
className={isMobile ? 'rounded-none' : 'rounded-lg'}

// With padding
className={`p-${isMobile ? 4 : 6}`}

// With safe area (if needed)
style={isMobile ? { maxHeight: 'calc(100vh - 20px)' } : {}}
```

### Typography Classes
```jsx
// Responsive text sizes
<h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold`}>
  Title
</h1>

// Responsive text alignment
<p className={`text-${isMobile ? 'xs' : 'sm'} text-gray-600`}>
  Description
</p>
```

### Padding Classes
```jsx
// Header padding
<div className={`${isMobile ? 'p-4' : 'p-6'}`}>

// Footer padding
<div className={`${isMobile ? 'px-4 py-3' : 'px-6 py-4'}`}>

// Body section
<div className={`${isMobile ? 'p-4' : 'p-6'} overflow-y-auto`} style={isMobile ? { maxHeight: 'calc(90vh - 200px)' } : {}}>
```

## Common Modal Types and Patterns

### 1. Simple Confirmation Modal
```jsx
export function ConfirmModal({ isOpen, onClose, onConfirm, title, message }) {
  const isMobile = useIsMobile()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className={`relative ${isMobile ? 'w-full h-auto' : 'w-full max-w-sm'} bg-white rounded-lg p-6`}>
        <h2 className={`${isMobile ? 'text-lg' : 'text-xl'} font-bold mb-4`}>{title}</h2>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex gap-3 flex-col sm:flex-row">
          <button onClick={onClose} className="flex-1 px-4 py-2 border rounded">Cancel</button>
          <button onClick={onConfirm} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded">Confirm</button>
        </div>
      </div>
    </div>
  )
}
```

### 2. Form Modal
```jsx
export function FormModal({ isOpen, onClose, onSubmit }) {
  const isMobile = useIsMobile()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className={`
        relative
        ${isMobile ? 'w-full h-full flex flex-col' : 'w-full max-w-2xl rounded-lg'}
        bg-white dark:bg-gray-900
        ${isMobile ? '' : 'shadow-lg'}
      `}>
        {/* Header */}
        <div className={`${isMobile ? 'p-4' : 'p-6'} border-b`}>
          <h2 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold`}>Form Title</h2>
        </div>

        {/* Body with scrolling on mobile */}
        <div className={`${isMobile ? 'flex-1 overflow-y-auto p-4' : 'p-6'}`}>
          {/* Form fields here */}
        </div>

        {/* Footer */}
        <div className={`${isMobile ? 'p-4' : 'p-6'} border-t bg-gray-50 flex gap-2 justify-end`}>
          <button onClick={onClose} className="px-4 py-2 border rounded">Cancel</button>
          <button onClick={onSubmit} className="px-4 py-2 bg-blue-600 text-white rounded">Submit</button>
        </div>
      </div>
    </div>
  )
}
```

### 3. Bottom Sheet Modal (Mobile-First)
```jsx
export function BottomSheetModal({ isOpen, onClose }) {
  const isMobile = useIsMobile()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40">
      <div className={`
        w-full
        ${isMobile ? 'h-[90vh] rounded-t-2xl' : 'h-auto max-h-[80vh] rounded-lg ml-auto mr-auto mb-4 w-96'}
        bg-white
        overflow-hidden
        flex flex-col
      `}>
        {/* Handle bar on mobile */}
        {isMobile && (
          <div className="w-full flex justify-center py-2">
            <div className="w-12 h-1 bg-gray-300 rounded-full"></div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Your content */}
        </div>
      </div>
    </div>
  )
}
```

## Modals to Update

The following custom modal components should be updated to use the responsive pattern:

### High Priority
- ✅ `components/login-modal.js` - DONE
- `components/gender-verification-modal.js`
- `components/basic-profile-info-modal.js`
- `components/gender-denied-modal.js`
- `components/Community/feed/post-actions/delete-post-modal.jsx`
- `components/Community/feed/post-actions/save-post-modal.jsx`

### Medium Priority
- `components/Community/post-composer/celebration-modal.jsx`
- `components/Community/post-composer/schedule-modal.jsx`
- `components/Community/post-composer/location-picker-modal.jsx`
- `components/Community/post-composer/edit-post-modal.jsx`
- `components/Community/GoupData/EditGroupModal.js`
- `components/Community/profile/edit-profile-modal.jsx`

### Additional Modals
- `components/Community/connections/connections-modal.jsx`
- `components/Community/GoupData/invite-connections-modal.js`
- `components/booking/BookingModal.js`
- `components/listing/ListingProfileModal.jsx`
- All modals in `components/orders/`

## CSS Tips

### Prevent Body Scroll When Modal is Open
```jsx
useEffect(() => {
  if (isOpen) {
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = ''
  }
  return () => (document.body.style.overflow = '')
}, [isOpen])
```

### Scrollable Content Area
```jsx
<div 
  className={`${isMobile ? 'overflow-y-auto' : ''}`}
  style={isMobile ? { maxHeight: 'calc(100vh - 200px)' } : {}}
>
  {/* Scrollable content */}
</div>
```

### Safe Area Padding (for notched devices)
```jsx
<div className={`${isMobile ? 'pb-safe' : ''}`}>
  {/* Content with bottom safe area padding on mobile */}
</div>
```

## Testing

To test responsive modal behavior:

1. **Mobile**: Open browser DevTools and set viewport to 375x667 (iPhone) or smaller
2. **Tablet**: Set viewport to 768x1024 or larger
3. **Desktop**: Set viewport to 1024x768 or larger

Verify:
- ✓ Modals are fullscreen on mobile
- ✓ Modals are centered with max-width on desktop
- ✓ Close button is accessible on all screen sizes
- ✓ Content is scrollable on small screens if needed
- ✓ Text is readable on all screen sizes

## Example: Updating a Custom Modal

### Before
```jsx
export default function MyModal({ isOpen, onClose }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4">Title</h2>
        <p>Content</p>
      </div>
    </div>
  )
}
```

### After
```jsx
import { useIsMobile } from '@/hooks/useMediaQuery'

export default function MyModal({ isOpen, onClose }) {
  const isMobile = useIsMobile()

  if (!isOpen) return null

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 ${isMobile ? 'p-0' : 'p-4'}`}>
      <div className={`
        ${isMobile ? 'w-full h-full rounded-none' : 'w-full max-w-md rounded-lg shadow-lg'}
        bg-white
        ${isMobile ? 'p-4' : 'p-6'}
        ${isMobile ? 'overflow-y-auto' : ''}
      `}>
        <h2 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold mb-4`}>Title</h2>
        <p>Content</p>
      </div>
    </div>
  )
}
```

## Key Differences

| Aspect | Mobile | Desktop |
|--------|--------|---------|
| Size | 100% × 100vh | max-w-lg |
| Position | Full screen | Centered |
| Rounded | No (rounded-none) | Yes (rounded-lg) |
| Padding | Reduced (p-4) | Normal (p-6) |
| Shadow | No | Yes |
| Scrollable | Yes | No (unless needed) |

## Accessibility Considerations

1. **Focus Management**: Ensure focus is trapped within the modal
2. **Keyboard Navigation**: Support Escape key to close modal
3. **Screen Readers**: Use proper ARIA labels
4. **Color Contrast**: Maintain WCAG AA contrast ratio
5. **Touch Targets**: Ensure touch targets are at least 44×44px on mobile

```jsx
// Example with keyboard handling
<div 
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
  onKeyDown={(e) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }}
>
  <h2 id="modal-title">Title</h2>
</div>
```

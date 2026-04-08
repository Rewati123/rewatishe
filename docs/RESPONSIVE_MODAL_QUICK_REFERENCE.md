# Responsive Modal - Quick Reference

## TL;DR - 5 Steps to Update Any Modal

### Step 1: Import the hook
```jsx
import { useIsMobile } from '@/hooks/useMediaQuery'
```

### Step 2: Get the mobile state
```jsx
const isMobile = useIsMobile()
```

### Step 3: Update the modal wrapper
```jsx
// BEFORE
<div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">

// AFTER
<div className={`fixed inset-0 bg-black/50 flex items-center justify-center ${isMobile ? 'p-0' : 'p-4'} z-50`}>
```

### Step 4: Update the modal content box
```jsx
// BEFORE
<div className="bg-white rounded-lg w-full max-w-md p-6 shadow-lg">

// AFTER
<div className={`bg-white ${isMobile ? 'w-full h-full rounded-none' : 'rounded-lg w-full max-w-md'} ${isMobile ? 'p-4' : 'p-6'} shadow-lg`}>
```

### Step 5: Update text sizes (optional but recommended)
```jsx
// BEFORE
<h2 className="text-xl font-semibold">Title</h2>

// AFTER
<h2 className={`${isMobile ? 'text-lg' : 'text-xl'} font-semibold`}>Title</h2>
```

---

## Class Mapping Cheat Sheet

| Element | Mobile | Desktop |
|---------|--------|---------|
| **Wrapper** | p-0 | p-4 |
| **Modal Box** | w-full h-full rounded-none | rounded-lg w-full max-w-md |
| **Padding** | p-4 | p-6 |
| **Title** | text-lg | text-xl |
| **Subtitle** | text-xs | text-sm |
| **Content Height** | max-h-screen | max-h-[90vh] |

---

## Copy-Paste Templates

### Basic Modal
```jsx
import { useIsMobile } from '@/hooks/useMediaQuery'

export function MyModal({ isOpen, onClose }) {
  const isMobile = useIsMobile()
  
  if (!isOpen) return null
  
  return (
    <div className={`fixed inset-0 bg-black/50 flex items-center justify-center ${isMobile ? 'p-0' : 'p-4'} z-50`}>
      <div className={`bg-white ${isMobile ? 'w-full h-full rounded-none' : 'rounded-lg w-full max-w-md'} ${isMobile ? 'p-4' : 'p-6'}`}>
        <h2 className={`${isMobile ? 'text-lg' : 'text-xl'} font-semibold`}>Title</h2>
        <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-gray-600`}>Content</p>
      </div>
    </div>
  )
}
```

### Form Modal
```jsx
import { useIsMobile } from '@/hooks/useMediaQuery'

export function FormModal({ isOpen, onClose }) {
  const isMobile = useIsMobile()
  
  if (!isOpen) return null
  
  return (
    <div className={`fixed inset-0 bg-black/50 flex items-center justify-center ${isMobile ? 'p-0' : 'p-4'} z-50`}>
      <div className={`${isMobile ? 'w-full h-full flex flex-col' : 'w-full max-w-lg rounded-lg'} bg-white ${isMobile ? '' : 'shadow-lg'}`}>
        {/* Header */}
        <div className={`${isMobile ? 'p-4' : 'p-6'} border-b`}>
          <h2 className={`${isMobile ? 'text-lg' : 'text-xl'} font-bold`}>Title</h2>
        </div>
        
        {/* Body - scrollable on mobile */}
        <div className={`${isMobile ? 'flex-1 overflow-y-auto p-4' : 'p-6'}`}>
          {/* Form fields */}
        </div>
        
        {/* Footer */}
        <div className={`${isMobile ? 'p-4' : 'p-6'} border-t bg-gray-50 flex gap-2`}>
          <button onClick={onClose}>Cancel</button>
          <button>Submit</button>
        </div>
      </div>
    </div>
  )
}
```

### Confirmation Modal
```jsx
import { useIsMobile } from '@/hooks/useMediaQuery'
import { X } from 'lucide-react'

export function ConfirmModal({ isOpen, onClose, onConfirm }) {
  const isMobile = useIsMobile()
  
  if (!isOpen) return null
  
  return (
    <div className={`fixed inset-0 bg-black/50 flex items-center justify-center ${isMobile ? 'p-0' : 'p-4'} z-50`}>
      <div className={`bg-white ${isMobile ? 'w-full rounded-none' : 'rounded-lg w-full max-w-sm'} ${isMobile ? 'p-4' : 'p-6'}`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className={`${isMobile ? 'text-lg' : 'text-xl'} font-bold`}>Confirm Action</h2>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-gray-600 mb-6`}>Are you sure?</p>
        <div className={`flex ${isMobile ? 'flex-col gap-2' : 'gap-3'}`}>
          <button onClick={onClose} className="flex-1 px-4 py-2 border rounded">Cancel</button>
          <button onClick={onConfirm} className="flex-1 px-4 py-2 bg-red-600 text-white rounded">Confirm</button>
        </div>
      </div>
    </div>
  )
}
```

---

## Common Patterns

### Responsive Padding
```jsx
className={`${isMobile ? 'p-4' : 'p-6'}`}

// Alternative with directional padding
className={`${isMobile ? 'px-4 py-3' : 'px-6 py-4'}`}
```

### Responsive Text Size
```jsx
className={`${isMobile ? 'text-xs' : 'text-sm'}`}
className={`${isMobile ? 'text-base' : 'text-lg'}`}
className={`${isMobile ? 'text-lg' : 'text-xl'}`}
```

### Responsive Width
```jsx
className={`${isMobile ? 'w-full' : 'w-full max-w-lg'}`}
```

### Responsive Rounded Corners
```jsx
className={`${isMobile ? 'rounded-none' : 'rounded-lg'}`}
```

### Scrollable Content
```jsx
<div
  className={`${isMobile ? 'overflow-y-auto' : ''}`}
  style={isMobile ? { maxHeight: 'calc(100vh - 200px)' } : {}}
>
  {/* Scrollable content */}
</div>
```

---

## Dos and Don'ts

### ✅ DO
- Use `useIsMobile()` hook for all responsive modals
- Apply classes to all padding, sizing, and text elements
- Test on actual mobile devices (not just DevTools)
- Keep consistent patterns across all modals
- Scroll content on mobile when needed

### ❌ DON'T
- Use media queries with `@media` - use hook instead
- Forget to update text sizes for readability
- Leave rounded corners on mobile (fullscreen)
- Use fixed widths/heights without responsive adjustments
- Forget to handle scrollable content on small screens

---

## Testing Checklist

After updating a modal:

- [ ] Works on mobile (375px width)
- [ ] Covers full screen on mobile
- [ ] No rounded corners on mobile
- [ ] Proper padding on all sides
- [ ] Content is scrollable if needed
- [ ] Close button is accessible
- [ ] Works on tablet (768px+)
- [ ] Modal is centered on desktop
- [ ] Shadow visible on desktop
- [ ] Text is readable on all sizes
- [ ] No layout shifts on orientation change

---

## IDE Shortcuts

### VS Code Snippet
Add to your `.vscode/settings.json` or user snippets:

```json
"responsiveClassPair": {
  "prefix": "rc",
  "body": "\\${isMobile ? '$1' : '$2'}",
  "description": "Responsive class pair"
}
```

Usage: Type `rc` and press Tab, then fill in mobile and desktop classes.

---

## Troubleshooting

### Modal doesn't appear fullscreen on mobile
- Check if `isMobile` variable is defined
- Verify `useIsMobile` hook is imported
- Check if `h-full` or `max-h-screen` is applied

### Text is too small on mobile
- Apply responsive text sizes: `${isMobile ? 'text-xs' : 'text-sm'}`
- Test on actual devices, not just DevTools

### Content is cut off
- Add `overflow-y-auto` for scrollable content
- Use `maxHeight: 'calc(100vh - XXXpx)'` for custom heights

### Padding looks wrong
- Use `p-4` for mobile, `p-6` for desktop
- Check if padding is applied to all sections (header, body, footer)

### Modal not closing properly
- Verify `onClose` handler is working
- Check if modal state is being updated correctly
- Ensure overlay click closes modal if intended

---

## Real-World Examples

Check these already-updated files for reference:
- ✅ `components/login-modal.js`
- ✅ `components/gender-verification-modal.js`
- ✅ `components/basic-profile-info-modal.js`
- ✅ `components/gender-denied-modal.js`
- ✅ `components/ui/dialog.tsx` (Radix UI)

---

## When in Doubt

1. Run: `node scripts/identify-modals.js`
2. Find an already-updated modal
3. Copy the pattern
4. Adapt to your modal
5. Test on mobile

---

## Need Help?

- See `docs/RESPONSIVE_MODALS_GUIDE.md` for detailed guide
- Check `docs/RESPONSIVE_MODALS_IMPLEMENTATION_STATUS.md` for progress
- Look at `components/login-modal.js` for a complete example

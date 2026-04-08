'use client'

import { useIsMobile } from './useMediaQuery'

/**
 * Hook that provides CSS classes for responsive modal behavior
 * Makes modals fullscreen on mobile devices (< 768px)
 * and centered with fixed width on desktop/tablet
 */
export function useResponsiveModal() {
  const isMobile = useIsMobile()

  return {
    isMobile,
    // Classes for the modal overlay
    overlayClasses: 'fixed inset-0 z-50 bg-black/80',
    
    // Classes for the modal container (wrapper)
    containerClasses: isMobile
      ? 'fixed inset-0 z-50 flex items-end'
      : 'fixed inset-0 z-50 flex items-center justify-center',
    
    // Classes for the modal content itself
    contentClasses: isMobile
      ? 'w-full h-[90vh] rounded-t-2xl bg-background'
      : 'w-full max-w-lg rounded-lg bg-background shadow-lg',
    
    // Alternative: For dialogs that should slide up from bottom on mobile
    contentClassesSlideUp: isMobile
      ? 'w-full bg-background rounded-t-2xl'
      : 'w-full max-w-lg rounded-lg bg-background shadow-lg',
    
    // For modals that should be truly fullscreen (cover entire screen)
    contentClassesFullscreen: isMobile
      ? 'w-full h-screen bg-background'
      : 'w-full max-w-lg rounded-lg bg-background shadow-lg',
    
    // Classes for the close button to be positioned correctly
    closeButtonClasses: 'absolute right-4 top-4 z-50',
  }
}

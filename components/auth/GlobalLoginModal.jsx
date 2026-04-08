'use client';

import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import useAuthStore from '@/stores/authStore';
import LoginModal from '@/components/login-modal';

/**
 * Global Login Modal Component
 * Listens to the auth store's showLoginModal state and displays the modal
 * This component should be included in the main layout
 */
function GlobalLoginModalContent() {
  const { showLoginModal, setShowLoginModal, redirectUrl } = useAuthStore();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentPathWithQuery =
    pathname && searchParams?.toString()
      ? `${pathname}?${searchParams.toString()}`
      : pathname || "/";

  const postLoginRedirect = redirectUrl || currentPathWithQuery;

  const handleClose = () => {
    setShowLoginModal(false);
  };

  // Auto-open modal when ?login=1 is present
  useEffect(() => {
    try {
      const shouldOpen = searchParams?.get('login') === '1' || searchParams?.get('auth') === 'login'
      if (shouldOpen) {
        setShowLoginModal(true)
      }
    } catch {}
  }, [searchParams, setShowLoginModal])

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (showLoginModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showLoginModal]);

  if (!showLoginModal) {
    return null;
  }

  return (
    <LoginModal
      isOpen={showLoginModal}
      onClose={handleClose}
      redirectUrl={postLoginRedirect}
    />
  );
}

export default function GlobalLoginModal() {
  return (
    <Suspense fallback={null}>
      <GlobalLoginModalContent />
    </Suspense>
  );
}

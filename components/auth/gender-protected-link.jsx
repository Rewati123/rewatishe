"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import useAuthStore from "@/stores/authStore";
import LoginModal from "@/components/login-modal";
import GenderVerificationModal from "@/components/gender-verification-modal";
import GenderDeniedModal from "@/components/gender-denied-modal";
import { useToast } from "@/hooks/use-toast";

/**
 * A wrapper component that protects links to community and chat features
 * Requires authentication and gender verification (female only)
 */
export default function GenderProtectedLink({
  href,
  children,
  className,
  onClick: externalOnClick,
  ...props
}) {
  const router = useRouter();
  const { toast } = useToast();
  
  // Use atomic selectors for better performance
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const isLoading = useAuthStore((state) => state.isLoading);
  const loadProfile = useAuthStore((state) => state.loadProfile);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showGenderModal, setShowGenderModal] = useState(false);
  const [showGenderDeniedModal, setShowGenderDeniedModal] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState(false);
  const [waitingForVerification, setWaitingForVerification] = useState(false);

  // Load profile when user is authenticated but profile is missing
  useEffect(() => {
    if (isAuthenticated && user && !profile && !isLoading) {
      loadProfile(user.id);
    }
  }, [isAuthenticated, user, profile, isLoading, loadProfile]);

  // Handle successful login and continue navigation flow
  useEffect(() => {
    if (!pendingNavigation || !isAuthenticated || !user || !profile) return;

    setShowAuthModal(false);
    setPendingNavigation(false);

    // Check gender and verification status
    if (profile.gender === true && profile.is_verified === true) {
      router.push(href);
    } else if (profile.gender === true && profile.is_verified === false) {
      setWaitingForVerification(true);
      toast({
        title: "Verification Required",
        description: "Please complete gender verification to access this feature.",
        variant: "default",
      });
    } else {
      setShowGenderDeniedModal(true);
    }
  }, [isAuthenticated, user, profile, pendingNavigation, router, href, toast]);

  // Auto-continue navigation after verification completes
  useEffect(() => {
    if (
      waitingForVerification &&
      isAuthenticated &&
      user &&
      profile?.gender === true &&
      profile?.is_verified === true
    ) {
      setWaitingForVerification(false);
      router.push(href);
    }
  }, [waitingForVerification, isAuthenticated, user, profile, router, href]);

  const handleClick = (e) => {
    e.preventDefault();

    // Call external onClick if provided
    if (externalOnClick) {
      externalOnClick(e);
    }

    // Wait for loading to complete
    if (isLoading) return;

    try {
      // Check authentication
      if (!isAuthenticated || !user) {
        setPendingNavigation(true);
        setShowAuthModal(true);
        return;
      }

      // Wait for profile to load
      if (!profile) {
        setPendingNavigation(true);
        return;
      }

      // Check gender and verification
      if (profile.gender === true && profile.is_verified === true) {
        // Female and verified - proceed
        router.push(href);
      } else if (profile.gender === true && profile.is_verified === false) {
        // Female but not verified
        setWaitingForVerification(true);
        toast({
          title: "Verification Required",
          description: "Please complete gender verification to access this feature.",
          variant: "default",
        });
      } else {
        // Not female - show denied modal
        setShowGenderDeniedModal(true);
      }
    } catch (error) {
      console.error("Error in handleClick:", error);
      toast({
        title: "Error",
        description: "An error occurred. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCloseLoginModal = () => {
    setShowAuthModal(false);
    setPendingNavigation(false);
  };

  const handleGenderVerificationSuccess = async () => {
    setShowGenderModal(false);
    
    // Reload profile to get updated verification status
    if (user) {
      await loadProfile(user.id);
      router.push(href);
    }
  };

  return (
    <>
      <div className={className} onClick={handleClick} {...props}>
        {children}
      </div>

      {/* Authentication Modal */}
      {showAuthModal && (
        <LoginModal
          isOpen={showAuthModal}
          onClose={handleCloseLoginModal}
          redirectUrl={href}
        />
      )}

      {/* Gender Verification Modal */}
      {showGenderModal && (
        <GenderVerificationModal
          isOpen={showGenderModal}
          onClose={() => setShowGenderModal(false)}
          userId={user?.id}
          onVerificationComplete={handleGenderVerificationSuccess}
        />
      )}

      {/* Gender Denied Modal */}
      {showGenderDeniedModal && (
        <GenderDeniedModal
          isOpen={showGenderDeniedModal}
          onClose={() => setShowGenderDeniedModal(false)}
          onOpenGenderVerification={() => {
            setShowGenderDeniedModal(false);
            setShowGenderModal(true);
          }}
        />
      )}
    </>
  );
}

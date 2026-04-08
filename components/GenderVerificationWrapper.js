"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import useAuthStore from "@/stores/authStore";
import GenderVerificationModal from "./gender-verification-modal";
import GenderDeniedModal from "./gender-denied-modal";

export default function GenderVerificationWrapper({ children }) {
  const searchParams = useSearchParams();
  const [showModal, setShowModal] = useState(false);
  const [showDeniedModal, setShowDeniedModal] = useState(false);
  const [dismissed, setDismissed] = useState(false); // Track user dismissed modal
  const [manualOverride, setManualOverride] = useState(false); // Track manual modal opening
  const modalShownRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.forceGenderModal = () => {
        setShowModal(true);
        setDismissed(false);
        setManualOverride(true);
      };

      window.showGenderDenied = () => {
        setShowDeniedModal(true);
      };
    }
  }, []);

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const profile = useAuthStore((state) => state.profile);

  // Detect gender=restricted query parameter and show denied modal
  useEffect(() => {
    if (searchParams?.get("gender") === "restricted") {
      setShowDeniedModal(true);
      // Clean up URL by removing query param
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("gender");
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, [searchParams]);

  // User needs verification if authenticated, has profile, and is_verified is false
  const needsVerification =
    isAuthenticated && profile && profile.is_verified === false;

  // Only show modal if needs verification and not dismissed, OR if manually opened
  const shouldShowModal = (needsVerification && !dismissed) || manualOverride;

  useEffect(() => {
    if (shouldShowModal) {
      setShowModal(true);
      modalShownRef.current = true;
    } else {
      setShowModal(false);
      modalShownRef.current = false;
    }
  }, [shouldShowModal]);

  // Reset modal state when user logs out
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setShowModal(false);
      modalShownRef.current = false;
      setDismissed(false);
      setManualOverride(false);
    }
  }, [isAuthenticated, user]);

  // Called when verification completes successfully
  const handleVerificationComplete = async () => {
    try {
      const { loadProfile } = useAuthStore.getState();
      if (user?.id && typeof loadProfile === "function") {
        await loadProfile(user.id);
      }
      // Once verified, auto hide modal and reset all states
      setDismissed(false);
      setManualOverride(false);
    } catch (error) {
      console.error(
        "[GenderVerificationWrapper] Error on verification complete:",
        error
      );
    }
  };

  // Allow user to close modal to postpone verification
  const handleModalClose = () => {
    setShowModal(false);
    setDismissed(true);
    setManualOverride(false);
  };

  // Handle opening verification modal from denied modal
  const handleOpenVerificationModal = () => {
    setShowDeniedModal(false);
    setShowModal(true);
    setDismissed(false);
    setManualOverride(true); // Enable manual override to force modal open
  };

  return (
    <>
      {children}
      {shouldShowModal && (
        <GenderVerificationModal
          isOpen={showModal}
          onClose={handleModalClose}
          userId={user?.id}
          onVerificationComplete={handleVerificationComplete}
        />
      )}
      {showDeniedModal && (
        <GenderDeniedModal
          isOpen={showDeniedModal}
          onClose={() => setShowDeniedModal(false)}
          onOpenGenderVerification={handleOpenVerificationModal}
        />
      )}
    </>
  );
}

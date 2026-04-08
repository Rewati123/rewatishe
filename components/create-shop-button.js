"use client";

/**
 * Create Shop Button Component
 * Reusable button that implements gender-based access control for shop creation.
 * Only authenticated female users can access the shop creation page.
 * FIXED: Removed auto-redirect on OAuth - only redirect when user clicks button
 */

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { Store, Loader2 } from "lucide-react";
import useAuthStore from "@/stores/authStore";
import useShopStore from "@/stores/shopStore";
import LoginModal from "./login-modal";
import GenderDeniedModal from "./gender-denied-modal";
import { useToast } from "@/hooks/use-toast";

function CreateShopButtonContent({
  variant = "default",
  size = "md",
  className = "",
  children,
  showIcon = true,
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showGenderDeniedModal, setShowGenderDeniedModal] = useState(false);
  const [pendingShopCreation, setPendingShopCreation] = useState(false);
  const [retryAttempts, setRetryAttempts] = useState(0);
  const [waitingForVerification, setWaitingForVerification] = useState(false);

  const { isAuthenticated, user, profile } = useAuthStore();
  const { getMyShop } = useShopStore();

  // Effect to handle successful login and continue shop creation flow
  useEffect(() => {
    if (pendingShopCreation && isAuthenticated && user && profile) {
      setShowLoginModal(false);
      setPendingShopCreation(false);

      // Continue with shop creation flow - check gender and verification
      if (profile.gender === true && profile.is_verified === true) {
        router.push("/create-shop");
      } else if (profile.gender === true && profile.is_verified === false) {
        setWaitingForVerification(true);
        setIsLoading(false);
        return;
      } else {
        setShowGenderDeniedModal(true);
      }

      setIsLoading(false);
    }
  }, [isAuthenticated, user, profile, pendingShopCreation, router]);

  // REMOVED: OAuth auto-redirect effect - it was causing unwanted redirects
  // Now only redirect happens when user explicitly clicks the button

  // Effect to automatically continue shop creation after verification completes
  useEffect(() => {
    if (
      isAuthenticated &&
      user &&
      profile &&
      profile.gender === true &&
      profile.is_verified === true &&
      waitingForVerification &&
      retryAttempts < 5
    ) {
      setWaitingForVerification(false);
      setRetryAttempts((prev) => prev + 1);
      router.push("/create-shop");
    } else if (retryAttempts >= 5) {
      setWaitingForVerification(false);
      setRetryAttempts(0);

      toast({
        title: "Maximum Retries Reached",
        description: "Please click 'Create Shop' again to try manually.",
        variant: "destructive",
      });
    }
  }, [
    isAuthenticated,
    user,
    profile,
    router,
    waitingForVerification,
    retryAttempts,
    toast,
  ]);

  // Effect to clear waiting state when profile updates with verification
  useEffect(() => {
    if (waitingForVerification && profile?.is_verified === true) {
      // The auto-retry effect above will handle the redirect
    } else if (waitingForVerification && profile?.is_verified === false) {
      // User is still not verified, but we're waiting - this is expected
    }
  }, [profile?.is_verified, waitingForVerification]);

  const handleCreateShop = async () => {
    setIsLoading(true);

    try {
      // Reset retry attempts on manual button click
      setRetryAttempts(0);

      // Check if user is logged in
      if (!isAuthenticated || !user) {
        setPendingShopCreation(true);
        setShowLoginModal(true);
        return;
      }

      // Wait for profile to be loaded if it's null but user is authenticated
      if (!profile) {
        // Set loading state and wait for profile to be available
        // The useEffect hook will handle the redirect once profile is loaded
        setPendingShopCreation(true);
        return;
      }

      // Check if user already has a shop (for vendors only)
      if (profile.role === "V" && user) {
        // V = Vendor role
        try {
          const shopResult = await getMyShop();

          if (shopResult.success && shopResult.data) {
            // User already has a shop
            toast({
              title: "Shop Already Exists",
              description:
                "You already have a shop. Redirecting to your dashboard.",
              variant: "default",
            });

            // Redirect to vendor dashboard
            router.push("/vendor/dashboard");
            return;
          }
        } catch (error) {
          // Continue with shop creation if there's an error checking
        }
      }

      // User is authenticated - check gender and verification
      if (profile?.gender === true && profile?.is_verified === true) {
        // Navigate to the shop creation flow
        router.push("/create-shop");
      } else if (profile?.gender === true && profile?.is_verified === false) {
        // Show toast message and set waiting state
        setWaitingForVerification(true);
        toast({
          title: "Verification Required",
          description:
            "Please complete gender verification to continue with shop creation.",
          variant: "default",
        });
        setIsLoading(false);
        return;
      } else {
        // Not a female user - show denial modal
        setShowGenderDeniedModal(true);
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error in handleCreateShop:", error);
      toast({
        title: "Error",
        description:
          "An error occurred while checking shop status. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  const handleCloseLoginModal = () => {
    setShowLoginModal(false);
    setPendingShopCreation(false);
    setIsLoading(false);
  };

  const variantClasses = {
    default: "bg-brand text-white hover:bg-brand-600",
    outline: "border-2 border-brand text-brand hover:bg-brand hover:text-white",
    ghost: "text-brand hover:bg-brand-50",
    gradient:
      "bg-gradient-to-r from-brand to-brand-700 text-white hover:from-brand-600 hover:to-brand-800",
  };

  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2",
    lg: "px-6 py-3 text-lg",
    xl: "px-8 py-4 text-xl",
  };

  const baseClasses =
    "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";

  const buttonClasses = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  return (
    <>
      <button
        onClick={handleCreateShop}
        disabled={isLoading}
        className={buttonClasses}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            <span>Loading...</span>
          </>
        ) : (
          <>
            {showIcon && <Store className="w-4 h-4 mr-2" />}
            <span>{children || "Create Shop"}</span>
          </>
        )}
      </button>

      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={handleCloseLoginModal}
        redirectUrl={`/create-shop`}
      />

      {/* Gender Denial Modal */}
      <GenderDeniedModal
        isOpen={showGenderDeniedModal}
        onClose={() => setShowGenderDeniedModal(false)}
      />
    </>
  );
}

export default function CreateShopButton(props) {
  return (
    <Suspense
      fallback={
        <button
          disabled
          className="inline-flex items-center justify-center px-4 py-2 bg-gray-200 text-gray-500 rounded-md"
        >
          <Store className="w-4 h-4 mr-2" />
          Loading...
        </button>
      }
    >
      <CreateShopButtonContent {...props} />
    </Suspense>
  );
}

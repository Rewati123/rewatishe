"use client";

import { useState, useEffect } from "react";
import { User, Loader2, X } from "lucide-react";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Alert, AlertDescription } from "./ui/alert";
import useAuthStore from "@/stores/authStore";
import useProfileCompletionStore from "@/stores/profileCompletionStore";
import { profileService } from "@/lib/services/shared/profile-service";
import { PROFILE_VALIDATION } from "@/lib/constants";

export default function BasicProfileInfoModal({ isOpen, onClose, userId }) {
  const [formData, setFormData] = useState({
    full_name: "",
    headline: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Use atomic selectors
  const profile = useAuthStore((state) => state.profile);
  const loadProfile = useAuthStore((state) => state.loadProfile);
  const user = useAuthStore((state) => state.user);

  const { setBasicProfileCompleted, setError, error } =
    useProfileCompletionStore();

  // Populate form with existing profile data
  useEffect(() => {
    if (profile && isOpen) {
      setFormData({
        full_name: profile.full_name || "",
        headline: profile.headline || "",
      });
    }
  }, [profile, isOpen]);

  const validateForm = () => {
    const newErrors = {};

    // Full name validation
    if (!formData.full_name.trim()) {
      newErrors.full_name = "Full name is required";
    } else if (
      formData.full_name.trim().length < PROFILE_VALIDATION.FULL_NAME.MIN_LENGTH
    ) {
      newErrors.full_name = `Full name must be at least ${PROFILE_VALIDATION.FULL_NAME.MIN_LENGTH} characters`;
    } else if (
      formData.full_name.trim().length > PROFILE_VALIDATION.FULL_NAME.MAX_LENGTH
    ) {
      newErrors.full_name = `Full name must be less than ${PROFILE_VALIDATION.FULL_NAME.MAX_LENGTH} characters`;
    }

    // Headline validation (optional but limited)
    if (formData.headline && formData.headline.length > 120) {
      newErrors.headline = "Headline must be 120 characters or less";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await profileService.updateProfile(userId, {
        full_name: formData.full_name,
        headline: formData.headline,
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      // Reload profile with userId (force refresh to clear cache)
      if (user?.id) {
        const refreshProfile = useAuthStore.getState().refreshProfile;
        if (refreshProfile) {
          await refreshProfile();
        } else {
          await loadProfile(user.id);
        }
      }

      setBasicProfileCompleted(true);
      onClose();
    } catch (error) {
      console.error("Error updating basic profile:", error);
      setError("Failed to update profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add keyboard event listener for ESC key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const isMobile = useIsMobile();

  if (!isOpen) return null;

  return (
    <div
      onClick={handleBackdropClick}
      className={`fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 ${
        isMobile ? "p-0" : "p-4"
      }`}
    >
      <div
        className={`bg-white ${
          isMobile ? "w-full h-full rounded-none" : "rounded-lg max-w-md w-full"
        } ${isMobile ? "p-4" : "p-6"} relative ${
          isMobile ? "max-h-screen" : "max-h-[90vh]"
        } overflow-y-auto`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <h2
            className={`${
              isMobile ? "text-lg" : "text-xl"
            } font-semibold text-gray-900`}
          >
            Complete Your Profile
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Description */}
        <p className={`${isMobile ? "text-xs" : "text-sm"} text-gray-600 mb-4`}>
          Help us personalize your SHEconomy experience by completing your basic
          profile information.
        </p>

        {/* Error Display */}
        {error && (
          <Alert className="mb-4 border-red-200 bg-red-50">
            <AlertDescription className="text-red-700">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <Label
              htmlFor="full_name"
              className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
            >
              <User className="w-4 h-4" />
              Full Name *
            </Label>
            <Input
              id="full_name"
              type="text"
              required
              aria-required="true"
              value={formData.full_name}
              onChange={(e) => handleInputChange("full_name", e.target.value)}
              placeholder="Enter your full name"
              className={
                errors.full_name
                  ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                  : ""
              }
              disabled={isSubmitting}
              onInvalid={(e) =>
                e.currentTarget.setCustomValidity("Full name is required")
              }
              onInput={(e) => e.currentTarget.setCustomValidity("")}
            />
            {errors.full_name && (
              <p className="text-red-500 text-xs mt-1">{errors.full_name}</p>
            )}
          </div>

          {/* Headline */}
          <div>
            <Label
              htmlFor="headline"
              className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
            >
              Headline
            </Label>
            <Input
              id="headline"
              type="text"
              value={formData.headline}
              onChange={(e) => handleInputChange("headline", e.target.value)}
              placeholder="e.g., Product Manager | Building delightful fintech experiences"
              className={
                errors.headline
                  ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                  : ""
              }
              disabled={isSubmitting}
            />
            {errors.headline && (
              <p className="text-red-500 text-xs mt-1">{errors.headline}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              type="submit"
              className="flex-1 bg-pink-500 hover:bg-pink-600 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Profile"
              )}
            </Button>
          </div>
        </form>

        {/* Footer */}
        <p className="text-xs text-gray-500 text-center mt-3">
          Required to continue. You can edit later in profile settings.
        </p>
      </div>
    </div>
  );
}

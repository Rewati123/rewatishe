"use client";

import React, { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PhoneNumberInput from "@/components/ui/PhoneNumberInput";
import {
  Store,
  Loader2,
  Phone,
  Tag,
  Share2,
  Info,
  CheckCircle,
  AlertCircle,
  DollarSign,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import useAuthStore from "@/stores/authStore";
import useShopStore from "@/stores/shopStore";
import { useShopCreationProtection } from "@/hooks/useRouteProtection";
import {
  validateShopStep,
  validateCompleteShop,
  isShopReadyForSubmission,
  validateShopField,
  SUPPORTED_CURRENCIES,
} from "@/lib/schemas/shop";
import {
  SHOP_CREATION_STEPS,
  COMMON_SHOP_CATEGORIES,
} from "@/lib/utils/shop-utils";
import CategoriesService from "@/lib/services/client/categories-service.js";
import { authUserService } from "@/lib/services/auth-user-service";
import { supabase } from "@/lib/supabase";
import { formatPhoneWithCountry } from "@/lib/utils/phone-utils";

// Memoized components to prevent unnecessary re-renders
const ProgressIndicator = React.memo(
  ({ currentStep, totalSteps, completionPercentage }) => (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-600">
          Step {currentStep + 1} of {totalSteps}
        </span>
        <span className="text-sm font-medium text-primary">
          {completionPercentage}% Complete
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-gradient-to-r from-primary to-accent h-2 rounded-full transition-all duration-500"
          style={{ width: `${(currentStep / (totalSteps - 1)) * 100}%` }}
        />
      </div>
    </div>
  ),
);

const StepNavigation = React.memo(
  ({ steps, currentStep, onStepClick, stepValidation }) => (
    <div className="w-80 border-r border-gray-200 bg-gray-50 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto">
      <div className="p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Shop Setup</h2>

        <nav className="space-y-4">
          {steps.map((step, index) => {
            const isActive = currentStep === index;
            // Use isComplete to determine if step is done (not just isValid)
            const isCompleted = stepValidation[step.id]?.isComplete;
            const Icon = step.icon;

            return (
              <button
                key={step.id}
                onClick={() => onStepClick(index)}
                className={`w-full text-left p-4 rounded-lg transition-all duration-200 ${
                  isActive
                    ? "bg-primary/10 border border-primary/30 text-gray-900"
                    : isCompleted
                      ? "bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800"
                      : "bg-white hover:bg-gray-50 border border-gray-200 text-gray-700"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isActive
                        ? "bg-primary/20"
                        : isCompleted
                          ? "bg-emerald-100"
                          : "bg-gray-100"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Icon
                        className={`w-4 h-4 ${
                          isActive ? "text-primary" : "text-gray-500"
                        }`}
                      />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{step.title}</span>
                      {step.required && (
                        <span className="text-xs text-red-500">*</span>
                      )}
                      {!step.required && (
                        <span className="text-xs text-gray-400">
                          (optional)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {step.description}
                    </p>
                  </div>

                  {isActive && (
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  ),
);

const FormField = React.memo(
  ({
    label,
    value,
    onChange,
    onBlur,
    error,
    touched = true,
    required = false,
    type = "text",
    placeholder,
    children,
    className = "",
    ...props
  }) => {
    const hasValue = value && value.toString().trim() !== "";
    // Only show success state if field has value, no error, and has been touched
    const showSuccess = hasValue && !error && touched;
    // Only show error if field has been touched
    const showError = error && touched;

    return (
      <div className={className}>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
          {label}
          {required && <span className="text-red-500">*</span>}
          {showSuccess && <CheckCircle className="w-4 h-4 text-emerald-500" />}
        </label>
        {children || (
          <input
            type={type}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            onBlur={(e) => onBlur && onBlur(e.target.value)}
            placeholder={placeholder}
            className={`w-full px-4 py-3 border rounded-lg focus:ring-2 transition-all duration-200 ${
              showError
                ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                : showSuccess
                  ? "border-emerald-300 focus:ring-emerald-500 focus:border-emerald-500 bg-emerald-50/50"
                  : "border-gray-300 focus:ring-primary/50 focus:border-primary"
            }`}
            {...props}
          />
        )}
        {showError && (
          <p className="text-red-600 text-sm mt-1 flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            {error}
          </p>
        )}
      </div>
    );
  },
);

export default function CreateShopPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { createShop, shopFormData, updateShopField } = useShopStore();

  // Route protection
  const { isAuthorized, isChecking } = useShopCreationProtection({
    requireVerification: true,
  });

  // Local state
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [touchedFields, setTouchedFields] = useState({});
  const [dbCategories, setDbCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState("");
  const [userAuthData, setUserAuthData] = useState({
    email: null,
    phone: null,
  });
  const [authDataLoading, setAuthDataLoading] = useState(false);
  const [selectedPhoneCountry, setSelectedPhoneCountry] = useState(null);

  // Memoized validations to prevent unnecessary recalculations
  const stepValidations = useMemo(() => {
    const validations = {};
    SHOP_CREATION_STEPS.forEach((step) => {
      const stepData = {};
      step.fields.forEach((field) => {
        stepData[field] = shopFormData[field];
      });
      validations[step.id] = validateShopStep(stepData, step.id);
    });
    return validations;
  }, [shopFormData]);

  const shopReadiness = useMemo(() => {
    return isShopReadyForSubmission(shopFormData);
  }, [shopFormData]);

  // Optimized field change handler - clears errors when typing
  const handleFieldChange = useCallback(
    (field, value) => {
      updateShopField(field, value);

      // Clear existing error for this field when user starts typing
      if (fieldErrors[field]) {
        setFieldErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[field];
          return newErrors;
        });
      }

      // Handle contact field validation for at least one required
      if (field === "shop_email" || field === "shop_phone_number") {
        const email = field === "shop_email" ? value : shopFormData.shop_email;
        const phone =
          field === "shop_phone_number"
            ? value
            : shopFormData.shop_phone_number;

        if (!email?.trim() && !phone?.trim()) {
          // Only show contact error if both fields have been touched
          if (touchedFields.shop_email || touchedFields.shop_phone_number) {
            setFieldErrors((prev) => ({
              ...prev,
              shop_contact:
                "Please provide either an email address or phone number",
            }));
          }
        } else {
          setFieldErrors((prev) => {
            const newErrors = { ...prev };
            delete newErrors.shop_contact;
            return newErrors;
          });
        }
      }
    },
    [
      updateShopField,
      fieldErrors,
      touchedFields,
      shopFormData.shop_email,
      shopFormData.shop_phone_number,
    ],
  );

  // Mark field as touched and validate on blur
  const validateField = useCallback((field, value) => {
    // Mark field as touched
    setTouchedFields((prev) => ({ ...prev, [field]: true }));

    // Only validate if field has a value or is required
    const validation = validateShopField(field, value);
    if (!validation.isValid && validation.error) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: validation.error,
      }));
    } else {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  }, []);

  // Load categories from DB
  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setCatLoading(true);
        setCatError("");

        // Try to get popular categories first
        const popular = await CategoriesService.getPopularCategories(50);
        console.log("Popular categories response:", popular);

        if (
          popular.success &&
          Array.isArray(popular.data) &&
          popular.data.length > 0
        ) {
          const mapped = popular.data
            .map((c) => ({
              id: c.category_id,
              name: (c.category || "").trim(),
            }))
            .filter((c) => c.name);
          const unique = Array.from(
            new Map(mapped.map((x) => [x.name.toLowerCase(), x])).values(),
          );
          console.log("Setting popular categories:", unique);
          if (isMounted) setDbCategories(unique);
          return;
        }

        // Fallback to regular categories with proper pagination
        const res = await CategoriesService.getCategories({
          level: 0,
          limit: 50,
          offset: 0,
        });
        console.log("Regular categories response:", res);

        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data
            .map((c) => ({
              id: c.category_id,
              name: (c.category || "").trim(),
            }))
            .filter((c) => c.name);
          const unique = Array.from(
            new Map(mapped.map((x) => [x.name.toLowerCase(), x])).values(),
          );
          console.log("Setting regular categories:", unique);
          if (isMounted) setDbCategories(unique);
        } else {
          // Final fallback to hardcoded categories
          console.log("Using fallback COMMON_SHOP_CATEGORIES");
          const fallbackCategories = COMMON_SHOP_CATEGORIES.map(
            (name, idx) => ({
              id: `fallback-${idx}`,
              name: name,
            }),
          );
          if (isMounted) setDbCategories(fallbackCategories);
        }
      } catch (e) {
        console.error("Category loading error:", e);
        // Use fallback categories on error
        const fallbackCategories = COMMON_SHOP_CATEGORIES.map((name, idx) => ({
          id: `fallback-${idx}`,
          name: name,
        }));
        if (isMounted) {
          setDbCategories(fallbackCategories);
          setCatError("Using default categories");
        }
      } finally {
        if (isMounted) setCatLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  // Check if user already has a shop and redirect
  useEffect(() => {
    const checkExistingShop = async () => {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from("shops")
          .select("id")
          .eq("user_id", user.id)
          .eq("is_active", true)
          .single();

        if (data && !error) {
          router.push("/vendor/dashboard");
          return;
        }
      } catch (error) {
        // User doesn't have a shop, continue with form
      }
    };

    checkExistingShop();
  }, [user?.id, router]);

  // Load user auth data (email and phone)
  useEffect(() => {
    let isMounted = true;
    const loadAuthData = async () => {
      if (!user?.id) return;

      try {
        setAuthDataLoading(true);
        const result = await authUserService.getUserAuthData(user.id);
        if (result.data && isMounted) {
          setUserAuthData({
            email: result.data.email,
            phone: result.data.phone,
          });

          // Pre-fill form fields if they're empty
          if (result.data.email && !shopFormData.shop_email) {
            handleFieldChange("shop_email", result.data.email);
          }
          if (result.data.phone && !shopFormData.shop_phone_number) {
            // Auto-format phone and set country code
            const { formattedPhone, countryCode } = formatPhoneWithCountry(result.data.phone);
            handleFieldChange("shop_phone_number", formattedPhone);
            setSelectedPhoneCountry(countryCode);
            // Validate immediately
            setTimeout(() => {
              validateField("shop_phone_number", formattedPhone);
            }, 0);
          }
        }
      } catch (error) {
        console.warn("Failed to load user auth data:", error);
      } finally {
        if (isMounted) setAuthDataLoading(false);
      }
    };

    loadAuthData();
    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  // Auto-detect country code whenever phone number changes
  useEffect(() => {
    if (shopFormData.shop_phone_number && shopFormData.shop_phone_number.trim()) {
      const { countryCode } = formatPhoneWithCountry(shopFormData.shop_phone_number);
      setSelectedPhoneCountry(countryCode);
    }
  }, [shopFormData.shop_phone_number]);

  // Optimized phone change handler
  const handlePhoneChange = useCallback(
    (value) => {
      // Remove all non-numeric characters except + at the start
      const cleanedValue = value.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
      const formattedValue = cleanedValue.startsWith("+")
        ? cleanedValue
        : cleanedValue.replace(/^\+*/, "+");
      handleFieldChange("shop_phone_number", formattedValue);
    },
    [handleFieldChange],
  );

  // Category toggle handler
  const handleCategoryToggle = useCallback(
    (category) => {
      const currentCategories = shopFormData.shop_categories || [];
      const newCategories = currentCategories.includes(category)
        ? currentCategories.filter((cat) => cat !== category)
        : [...currentCategories, category].slice(0, 5); // Max 5 categories

      handleFieldChange("shop_categories", newCategories);
    },
    [shopFormData.shop_categories, handleFieldChange],
  );

  // Social media handler
  const handleSocialLinkChange = useCallback(
    (platform, value) => {
      const newSocialLinks = {
        ...shopFormData.social_links,
        [platform]: value,
      };
      handleFieldChange("social_links", newSocialLinks);
    },
    [shopFormData.social_links, handleFieldChange],
  );

  // Navigation handlers
  const handleStepClick = useCallback((stepIndex) => {
    setCurrentStep(stepIndex);
  }, []);

  const handleNextStep = useCallback(() => {
    if (currentStep >= SHOP_CREATION_STEPS.length - 1) return;
    const step = SHOP_CREATION_STEPS[currentStep];
    const stepData = {};

    // Mark all fields in current step as touched
    const newTouched = {};
    step.fields.forEach((field) => {
      stepData[field] = shopFormData[field];
      newTouched[field] = true;
    });
    setTouchedFields((prev) => ({ ...prev, ...newTouched }));

    const result = validateShopStep(stepData, step.id);
    if (!result.isValid) {
      // Show validation errors via toast with better formatting
      const errorMessages = Object.entries(result.errors);
      if (errorMessages.length > 0) {
        errorMessages.forEach(([field, message]) => {
          // Format field name nicely
          const fieldLabel = field
            .replace(/_/g, " ")
            .replace(/\b\w/g, (l) => l.toUpperCase());
          toast.error(message);
        });
      } else {
        toast.error("Please complete all required fields before proceeding.");
      }
      setFieldErrors((prev) => ({ ...prev, ...result.errors }));
      return;
    }
    // Clear errors and move to next step
    setFieldErrors({});
    setCurrentStep((prev) => prev + 1);
    toast.success("Step completed!");
  }, [currentStep, shopFormData]);

  const handlePrevStep = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  // Form submission with Zod validation and toast notifications
  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError("");
      setSuccess("");
      setIsSubmitting(true);

      try {
        // Validate complete shop data using Zod
        const validation = validateCompleteShop(shopFormData);

        if (!validation.isValid) {
          // Show all validation errors via toast
          const errorEntries = Object.entries(validation.errors);

          if (errorEntries.length > 0) {
            errorEntries.forEach(([field, message]) => {
              const fieldLabel = field
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase());
              toast.error(`${fieldLabel}: ${message}`);
            });

            toast.error(
              "⚠️ Please fix all validation errors before submitting.",
            );
          }

          setFieldErrors(validation.errors);
          setIsSubmitting(false);
          return;
        }

        // Check if shop is ready for submission
        const readiness = isShopReadyForSubmission(shopFormData);

        if (!readiness.isReady) {
          const missingFieldsLabel = readiness.missingFields
            .map((f) =>
              f.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
            )
            .join(", ");

          toast.error(`Missing required fields: ${missingFieldsLabel}`);
          setIsSubmitting(false);
          return;
        }

        // Show loading toast
        const loadingToast = toast.loading("Creating your shop...");

        // Create shop using validated data
        const result = await createShop(user.id);

        // Dismiss loading toast
        toast.dismiss(loadingToast);

        if (result.success) {
          setSuccess(
            "Shop created successfully! Redirecting to create your first listing...",
          );

          toast.success("🎉 Shop created successfully!");

          setTimeout(() => {
            router.push(`/create-listing?shopId=${result.data.id}`);
          }, 1500);
        } else {
          const errorMessage =
            result.error || "Failed to create shop. Please try again.";
          setError(errorMessage);

          toast.error(errorMessage);
        }
      } catch (err) {
        console.error("Shop creation error:", err);
        const errorMessage =
          err.message || "An unexpected error occurred. Please try again.";
        setError(errorMessage);

        toast.error(errorMessage);
      } finally {
        setIsSubmitting(false);
      }
    },
    [shopFormData, createShop, user?.id, router],
  );

  // Loading states
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-gray-600">Checking access permissions...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) return null;

  // Step content renderers
  const renderBasicInfoStep = () => {
    const step = SHOP_CREATION_STEPS[0];

    return (
      <div className="space-y-6">
        <div className="text-center mb-8">
          <div
            className={`w-16 h-16 bg-${step.color}-100 rounded-full flex items-center justify-center mx-auto mb-4`}
          >
            <step.icon className={`w-8 h-8 text-${step.color}-600`} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {step.title}
          </h2>
          <p className="text-gray-600">{step.subtitle}</p>
        </div>

        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-gray-900">
                Make a great first impression
              </h4>
              <p className="text-sm text-gray-700 mt-1">
                Your shop name and description are the first things customers
                see. Make them memorable and descriptive.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-red-900">
                Important: Review Prohibited Items
              </h4>
              <p className="text-sm text-red-700 mt-1 mb-3">
                Before creating your shop, please review our list of prohibited
                items to ensure your products comply with our marketplace
                policies.
              </p>
              <a
                href="/prohibited-items"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-red-800 hover:text-red-900 underline decoration-red-600 hover:decoration-red-800 transition-colors"
              >
                View Prohibited Items List
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <FormField
            label="Shop Name"
            value={shopFormData.shop_name}
            onChange={(value) => handleFieldChange("shop_name", value)}
            onBlur={(value) => validateField("shop_name", value)}
            error={fieldErrors.shop_name}
            touched={touchedFields.shop_name}
            required
            placeholder="Enter your shop name (e.g., Bella's Boutique)"
            maxLength={200}
          />

          <FormField
            label="Shop Description"
            value={shopFormData.shop_description}
            onChange={(value) => handleFieldChange("shop_description", value)}
            onBlur={(value) => validateField("shop_description", value)}
            error={fieldErrors.shop_description}
            touched={touchedFields.shop_description}
            placeholder="Describe what makes your shop special (optional)"
          >
            <textarea
              value={shopFormData.shop_description || ""}
              onChange={(e) =>
                handleFieldChange("shop_description", e.target.value)
              }
              onBlur={(e) => validateField("shop_description", e.target.value)}
              placeholder="Tell customers about your shop, what you sell, and what makes you unique. Be descriptive and engaging!"
              rows={4}
              maxLength={1000}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 transition-all duration-200 resize-none ${
                fieldErrors.shop_description && touchedFields.shop_description
                  ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                  : shopFormData.shop_description?.trim() &&
                      touchedFields.shop_description
                    ? "border-emerald-300 focus:ring-emerald-500 focus:border-emerald-500 bg-emerald-50/50"
                    : "border-gray-300 focus:ring-primary/50 focus:border-primary"
              }`}
            />
          </FormField>
        </div>
      </div>
    );
  };

  const renderContactStep = () => {
    const step = SHOP_CREATION_STEPS[1];

    return (
      <div className="space-y-6">
        <div className="text-center mb-8">
          <div
            className={`w-16 h-16 bg-${step.color}-100 rounded-full flex items-center justify-center mx-auto mb-4`}
          >
            <step.icon className={`w-8 h-8 text-${step.color}-600`} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {step.title}
          </h2>
          <p className="text-gray-600">{step.subtitle}</p>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-green-900">
                Contact Information Required
              </h4>
              <p className="text-sm text-green-700 mt-1">
                Provide at least one contact method (email OR phone) so
                customers can reach you.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              Phone Number
              {!shopFormData.shop_email && (
                <span className="text-red-500">*</span>
              )}
              {shopFormData.shop_phone_number?.trim() &&
                !fieldErrors.shop_phone_number &&
                touchedFields.shop_phone_number && (
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                )}
            </label>
            <PhoneNumberInput
              value={shopFormData.shop_phone_number}
              onChange={(val) => {
                handleFieldChange("shop_phone_number", val);
              }}
              onBlur={() => {
                setTouchedFields((prev) => ({
                  ...prev,
                  shop_phone_number: true,
                }));
                if (shopFormData.shop_phone_number) {
                  validateField(
                    "shop_phone_number",
                    shopFormData.shop_phone_number,
                  );
                }
              }}
              defaultCountry="in"
              selectedCountry={selectedPhoneCountry}
              placeholder={userAuthData.phone || "+91 98765 43210"}
              error={
                touchedFields.shop_phone_number
                  ? fieldErrors.shop_phone_number
                  : null
              }
            />
            {userAuthData.phone && (
              <div className="mt-2 p-2 bg-primary/5 border border-primary/20 rounded text-sm">
                <span className="text-gray-700">
                  📱 From your account: {userAuthData.phone}
                </span>
                {!shopFormData.shop_phone_number && (
                  <button
                    type="button"
                    onClick={() => {
                      const { formattedPhone, countryCode } = formatPhoneWithCountry(userAuthData.phone);
                      handleFieldChange("shop_phone_number", formattedPhone);
                      setSelectedPhoneCountry(countryCode);
                      // Trigger validation to ensure it passes
                      setTimeout(() => {
                        validateField("shop_phone_number", formattedPhone);
                      }, 0);
                    }}
                    className="ml-2 text-primary hover:text-primary/80 underline"
                  >
                    Use this number
                  </button>
                )}
              </div>
            )}
            {fieldErrors.shop_phone_number &&
              touchedFields.shop_phone_number && (
                <p className="text-red-600 text-sm mt-1 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {fieldErrors.shop_phone_number}
                </p>
              )}
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              Email Address
              {!shopFormData.shop_phone_number && (
                <span className="text-red-500">*</span>
              )}
              {shopFormData.shop_email?.trim() &&
                !fieldErrors.shop_email &&
                touchedFields.shop_email && (
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                )}
            </label>
            <input
              type="email"
              value={shopFormData.shop_email || ""}
              onChange={(e) => handleFieldChange("shop_email", e.target.value)}
              onBlur={(e) => validateField("shop_email", e.target.value)}
              placeholder={userAuthData.email || "contact@yourshop.com"}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 transition-all duration-200 ${
                fieldErrors.shop_email && touchedFields.shop_email
                  ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                  : shopFormData.shop_email?.trim() && touchedFields.shop_email
                    ? "border-emerald-300 focus:ring-emerald-500 focus:border-emerald-500 bg-emerald-50/50"
                    : "border-gray-300 focus:ring-primary/50 focus:border-primary"
              }`}
            />
            {userAuthData.email && (
              <div className="mt-2 p-2 bg-primary/5 border border-primary/20 rounded text-sm">
                <span className="text-gray-700">
                  📧 From your account: {userAuthData.email}
                </span>
                {!shopFormData.shop_email && (
                  <button
                    type="button"
                    onClick={() =>
                      handleFieldChange("shop_email", userAuthData.email)
                    }
                    className="ml-2 text-primary hover:text-primary/80 underline"
                  >
                    Use this email
                  </button>
                )}
              </div>
            )}
            {fieldErrors.shop_email && touchedFields.shop_email && (
              <p className="text-red-600 text-sm mt-1 flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {fieldErrors.shop_email}
              </p>
            )}
          </div>

          {fieldErrors.shop_contact &&
            (touchedFields.shop_email || touchedFields.shop_phone_number) && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {fieldErrors.shop_contact}
                </p>
              </div>
            )}

          <FormField
            label="Website URL"
            value={shopFormData.website_url}
            onChange={(value) => handleFieldChange("website_url", value)}
            onBlur={(value) => validateField("website_url", value)}
            error={fieldErrors.website_url}
            touched={touchedFields.website_url}
            type="url"
            placeholder="https://yourwebsite.com (optional)"
          />
        </div>
      </div>
    );
  };

  const renderCategoriesStep = () => {
    const step = SHOP_CREATION_STEPS[2];

    return (
      <div className="space-y-6">
        <div className="text-center mb-8">
          <div
            className={`w-16 h-16 bg-${step.color}-100 rounded-full flex items-center justify-center mx-auto mb-4`}
          >
            <step.icon className={`w-8 h-8 text-${step.color}-600`} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {step.title}
          </h2>
          <p className="text-gray-600">{step.subtitle}</p>
        </div>

        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-purple-900">
                Help customers find you
              </h4>
              <p className="text-sm text-purple-700 mt-1">
                Select up to 5 categories that best describe your business. This
                helps customers discover your shop.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(dbCategories.length ? dbCategories : []).map((cat, idx) => {
            const label = cat?.name ?? String(cat);
            const key = cat?.id ?? `${label}-${idx}`;
            const isSelected = shopFormData.shop_categories?.includes(label);
            const isDisabled =
              !isSelected && (shopFormData.shop_categories?.length || 0) >= 5;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleCategoryToggle(label)}
                disabled={isDisabled}
                className={`p-4 text-left border-2 rounded-lg transition-all duration-200 ${
                  isSelected
                    ? "border-primary/50 bg-primary/5 text-gray-900"
                    : isDisabled
                      ? "border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed"
                      : "border-gray-200 hover:border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{label}</span>
                  {isSelected && (
                    <CheckCircle className="w-5 h-5 text-primary" />
                  )}
                </div>
              </button>
            );
          })}
          {catLoading && (
            <div className="col-span-2 text-sm text-gray-500">
              Loading categories...
            </div>
          )}
          {catError && !catLoading && (
            <div className="col-span-2 text-sm text-red-500">{catError}</div>
          )}
          {!catLoading && !catError && dbCategories.length === 0 && (
            <div className="col-span-2 text-sm text-gray-500">
              No categories found.
            </div>
          )}
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-500">
            Selected: {shopFormData.shop_categories?.length || 0} / 5 categories
          </p>
        </div>

        {fieldErrors.shop_categories && (
          <p className="text-red-600 text-sm flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            {fieldErrors.shop_categories}
          </p>
        )}
      </div>
    );
  };

  const renderCurrencyStep = () => {
    const step = SHOP_CREATION_STEPS[3];

    return (
      <div className="space-y-6">
        <div className="text-center mb-8">
          <div
            className={`w-16 h-16 bg-${step.color}-100 rounded-full flex items-center justify-center mx-auto mb-4`}
          >
            <step.icon className={`w-8 h-8 text-${step.color}-600`} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {step.title}
          </h2>
          <p className="text-gray-600">{step.subtitle}</p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-yellow-900">
                Choose your pricing currency
              </h4>
              <p className="text-sm text-yellow-700 mt-1">
                This will be used for all product prices and transactions in
                your shop.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SUPPORTED_CURRENCIES.map((currency) => {
            const isSelected = shopFormData.shop_currency === currency.code;

            return (
              <button
                key={currency.code}
                type="button"
                onClick={() =>
                  handleFieldChange("shop_currency", currency.code)
                }
                className={`p-6 text-left border-2 rounded-lg transition-all duration-200 ${
                  isSelected
                    ? "border-primary/50 bg-primary/5 text-gray-900"
                    : "border-gray-200 hover:border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium flex items-center gap-3 mb-1">
                      <span className="text-2xl">{currency.symbol}</span>
                      <span className="text-lg">{currency.code}</span>
                    </div>
                    <div className="text-sm text-gray-600">{currency.name}</div>
                  </div>
                  {isSelected && (
                    <CheckCircle className="w-6 h-6 text-primary" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSocialMediaStep = () => {
    const step = SHOP_CREATION_STEPS[4];

    return (
      <div className="space-y-6">
        <div className="text-center mb-8">
          <div
            className={`w-16 h-16 bg-${step.color}-100 rounded-full flex items-center justify-center mx-auto mb-4`}
          >
            <step.icon className={`w-8 h-8 text-${step.color}-600`} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {step.title}
          </h2>
          <p className="text-gray-600">{step.subtitle}</p>
        </div>

        <div className="bg-pink-50 border border-pink-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-pink-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-pink-900">Expand your reach</h4>
              <p className="text-sm text-pink-700 mt-1">
                Connect your social media profiles to build trust and drive more
                traffic to your shop.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {[
            {
              platform: "instagram",
              label: "Instagram",
              placeholder: "https://instagram.com/yourshop",
            },
            {
              platform: "facebook",
              label: "Facebook",
              placeholder: "https://facebook.com/yourshop",
            },
            {
              platform: "twitter",
              label: "Twitter",
              placeholder: "https://twitter.com/yourshop",
            },
            {
              platform: "linkedin",
              label: "LinkedIn",
              placeholder: "https://linkedin.com/company/yourshop",
            },
          ].map(({ platform, label, placeholder }) => (
            <FormField
              key={platform}
              label={label}
              value={shopFormData.social_links?.[platform]}
              onChange={(value) => handleSocialLinkChange(platform, value)}
              onBlur={(value) => {
                setTouchedFields((prev) => ({
                  ...prev,
                  [`social_${platform}`]: true,
                }));
                if (value && value.trim()) {
                  const validation = validateShopField("website_url", value);
                  if (!validation.isValid) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      [`social_links.${platform}`]: validation.error,
                    }));
                  } else {
                    setFieldErrors((prev) => {
                      const newErrors = { ...prev };
                      delete newErrors[`social_links.${platform}`];
                      return newErrors;
                    });
                  }
                }
              }}
              error={fieldErrors[`social_links.${platform}`]}
              touched={touchedFields[`social_${platform}`]}
              type="url"
              placeholder={placeholder}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 0:
        return renderBasicInfoStep();
      case 1:
        return renderContactStep();
      case 2:
        return renderCategoriesStep();
      case 3:
        return renderCurrencyStep();
      case 4:
        return renderSocialMediaStep();
      default:
        return renderBasicInfoStep();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col lg:flex-row pb-24 lg:pb-0">
      {/* Left Navigation */}
      <div className="hidden lg:block lg:flex-shrink-0">
        <StepNavigation
          steps={SHOP_CREATION_STEPS}
          currentStep={currentStep}
          onStepClick={handleStepClick}
          stepValidation={stepValidations}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0 pb-20 lg:pb-0">
        <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
          {/* Mobile Step Selector */}
          <div className="lg:hidden mb-4">
            <label className="sr-only" htmlFor="mobile-step">
              Step
            </label>
            <select
              id="mobile-step"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white"
              value={currentStep}
              onChange={(e) => setCurrentStep(Number(e.target.value))}
            >
              {SHOP_CREATION_STEPS.map((step, idx) => (
                <option key={step.id} value={idx}>
                  {idx + 1}. {step.title}
                </option>
              ))}
            </select>
          </div>

          {/* Progress Indicator */}
          <ProgressIndicator
            currentStep={currentStep}
            totalSteps={SHOP_CREATION_STEPS.length}
            completionPercentage={shopReadiness.completionPercentage}
          />

          {/* Error/Success Alerts */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <div>
                  <h4 className="font-medium text-red-900">
                    Error Creating Shop
                  </h4>
                  <p className="text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div>
                  <h4 className="font-medium text-green-900">Success!</h4>
                  <p className="text-green-700 mt-1">{success}</p>
                </div>
              </div>
            </div>
          )}

          {/* Step Content */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 lg:p-8">
            {renderCurrentStep()}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between mt-8 mb-4 gap-3 flex-col sm:flex-row">
            <button
              type="button"
              onClick={handlePrevStep}
              disabled={currentStep === 0}
              className="w-full sm:w-auto px-6 py-3 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            <div className="flex gap-4 w-full sm:w-auto">
              {currentStep < SHOP_CREATION_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  disabled={
                    !stepValidations[SHOP_CREATION_STEPS[currentStep].id]
                      ?.isValid
                  }
                  className="flex-1 sm:flex-none px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next Step
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting || !shopReadiness.isReady}
                  onClick={handleSubmit}
                  className="flex-1 sm:flex-none px-8 py-3 bg-gradient-to-r from-primary to-accent text-white rounded-lg hover:opacity-90 transition-all font-semibold shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Creating Shop...
                    </>
                  ) : (
                    <>
                      <Store className="w-5 h-5" />
                      Create My Shop
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

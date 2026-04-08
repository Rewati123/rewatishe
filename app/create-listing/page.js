"use client";

/**
 * Create Listing Page
 * A comprehensive listing creation page with authentication checks
 * and integration with all listing form components
 */

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Store,
  Package,
  Loader2,
  CheckCircle,
  AlertCircle,
  Save,
  Eye,
  Trash2,
} from "lucide-react";

// Store imports
import useAuthStore from "@/stores/authStore";
import { useListingsStore } from "@/stores/listingsStore";
import useShopStore from "@/stores/shopStore";

// Utility imports
import {
  LISTING_TYPES,
  LISTING_TYPE_OPTIONS,
  getDefaultListingFormData,
  validateListingFormStep,
  prepareListingDataForSubmission,
} from "@/lib/utils/listing-utils";

// Component imports
import BasicListingInfo from "@/components/create-shop/listing-components/BasicListingInfo";
import PhysicalProductFields from "@/components/create-shop/listing-components/PhysicalProductFields";
import DigitalProductFields from "@/components/create-shop/listing-components/DigitalProductFields";
import ServiceFields from "@/components/create-shop/listing-components/ServiceFields";
import PricingAndInventory from "@/components/create-shop/listing-components/PricingAndInventory";
import ListingImages from "@/components/create-shop/listing-components/ListingImages";
import SEOMetadata from "@/components/create-shop/listing-components/SEOMetadata";
import ListingSuccessModal from "@/components/ListingSuccessModal";
import ListingPublishManager from "@/components/listing/ListingPublishManager";
import ListingCategorySelector from "@/components/listing/ListingCategorySelector";

/**
 * CreateListingPage Component
 * Main page for creating marketplace listings with authentication and shop validation
 */
const CreateListingPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Store access
  const { user, isLoading: authLoading } = useAuthStore();
  const {
    createListing,
    isLoading: listingLoading,
    error: listingError,
  } = useListingsStore();
  const { getMyShop, getShopById, isLoading: shopsLoading } = useShopStore();

  // Get shop ID and type from URL params
  const shopId = searchParams.get("shopId");
  const typeParam = searchParams.get("type");

  // Validate type parameter and use as default, fallback to PHYSICAL
  const initialListingType = Object.values(LISTING_TYPES).includes(typeParam)
    ? typeParam
    : LISTING_TYPES.PHYSICAL;

  // Component state
  const [formData, setFormData] = useState(() =>
    getDefaultListingFormData(initialListingType),
  );
  const [validationErrors, setValidationErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [selectedShop, setSelectedShop] = useState(null);
  const [createdListing, setCreatedListing] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showPublishManager, setShowPublishManager] = useState(false);
  const [publishData, setPublishData] = useState(null);

  // Dummy data for testing
  const DUMMY_PHYSICAL_PRODUCT = {
    listing_type: "physical",
    title: "Premium Handwoven Scarf Collection",
    description:
      "Beautiful handwoven scarves made from sustainable organic cotton. Each piece is unique and crafted by skilled artisans. Perfect for any season and style. Features intricate patterns and vibrant colors that complement any outfit.",
    price: 85.99,
    quantity: 25,
    stock: 25,
    sku: "SCF-HW-001",
    weight: 0.2,
    dimensions: {
      length: 180,
      width: 60,
      height: 0.5,
      unit: "cm",
    },
    shipping_required: true,
    tags: [
      "handwoven",
      "sustainable",
      "organic",
      "artisan",
      "scarf",
      "fashion",
    ],
    meta_title: "Premium Handwoven Scarf - Sustainable Fashion",
    meta_description:
      "Shop our beautiful handwoven scarves made from organic cotton. Sustainable fashion that supports local artisans.",
    is_featured: true,
    variations: [
      {
        variation_name: "Color",
        variation_value: "Navy Blue",
        price_adjustment: 0,
        stock: 8,
        sku: "SCF-HW-001-NV",
        display_order: 1,
        is_available: true,
      },
      {
        variation_name: "Color",
        variation_value: "Emerald Green",
        price_adjustment: 5,
        stock: 6,
        sku: "SCF-HW-001-EG",
        display_order: 2,
        is_available: true,
      },
      {
        variation_name: "Color",
        variation_value: "Burgundy",
        price_adjustment: 0,
        stock: 11,
        sku: "SCF-HW-001-BG",
        display_order: 3,
        is_available: true,
      },
    ],
    attributes: [
      {
        attribute_name: "Material",
        attribute_value: "100% Organic Cotton",
        attribute_type: "text",
        display_order: 1,
        is_filterable: true,
      },
      {
        attribute_name: "Care Instructions",
        attribute_value: "Hand wash cold, lay flat to dry",
        attribute_type: "text",
        display_order: 2,
        is_filterable: false,
      },
      {
        attribute_name: "Origin",
        attribute_value: "Hand-crafted in Nepal",
        attribute_type: "text",
        display_order: 3,
        is_filterable: true,
      },
    ],
    materials: [
      {
        material_name: "Organic Cotton",
        percentage: 100,
        is_primary: true,
        is_sustainable: true,
        certification: "GOTS Certified",
      },
    ],
    listing_metadata: {
      images: [
        {
          id: "dummy_1",
          url: "https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=400&h=400&fit=crop",
          alt: "Premium handwoven scarf - main view",
          is_primary: true,
          display_order: 0,
        },
        {
          id: "dummy_2",
          url: "https://images.unsplash.com/photo-1570804029006-cd4e6e4b2ab9?w=400&h=400&fit=crop",
          alt: "Handwoven scarf - detail view",
          is_primary: false,
          display_order: 1,
        },
        {
          id: "dummy_3",
          url: "https://images.unsplash.com/photo-1591369822096-ffd140ec948f?w=400&h=400&fit=crop",
          alt: "Handwoven scarf - lifestyle shot",
          is_primary: false,
          display_order: 2,
        },
      ],
    },
  };

  const DUMMY_DIGITAL_PRODUCT = {
    listing_type: "digital",
    title: "Complete Social Media Marketing Course 2025",
    description:
      "Master social media marketing with our comprehensive course. Includes 50+ video lessons, templates, and real-world case studies. Learn Instagram, TikTok, Facebook, and LinkedIn marketing strategies that actually work.",
    price: 197.0,
    quantity: 999,
    digital_file_url:
      "https://example.com/course-files/social-media-course.zip",
    digital_file_size: 2048000000, // 2GB in bytes
    digital_file_type: "course",
    download_limit: 3,
    tags: [
      "social media",
      "marketing",
      "course",
      "digital",
      "business",
      "online",
    ],
    meta_title: "Social Media Marketing Course 2025 - Master Digital Marketing",
    meta_description:
      "Learn proven social media marketing strategies with our comprehensive course. 50+ videos, templates, and case studies included.",
    is_featured: true,
    attributes: [
      {
        attribute_name: "Course Duration",
        attribute_value: "12 hours of video content",
        attribute_type: "text",
        display_order: 1,
        is_filterable: true,
      },
      {
        attribute_name: "Skill Level",
        attribute_value: "Beginner to Advanced",
        attribute_type: "text",
        display_order: 2,
        is_filterable: true,
      },
      {
        attribute_name: "Certificate",
        attribute_value: "Yes - Completion Certificate Included",
        attribute_type: "text",
        display_order: 3,
        is_filterable: false,
      },
    ],
    listing_metadata: {
      images: [
        {
          id: "dummy_digital_1",
          url: "https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=400&fit=crop",
          alt: "Social Media Marketing Course Cover",
          is_primary: true,
          display_order: 0,
        },
        {
          id: "dummy_digital_2",
          url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=400&fit=crop",
          alt: "Digital Marketing Dashboard",
          is_primary: false,
          display_order: 1,
        },
      ],
    },
  };

  const DUMMY_SERVICE = {
    listing_type: "service",
    title: "Personal Brand Photography Session",
    description:
      "Professional personal brand photography session to elevate your online presence. Includes 2-hour shoot, professional editing, and 20 high-resolution images. Perfect for entrepreneurs, influencers, and professionals.",
    price: 350.0,
    quantity: 1,
    is_online: false,
    booking_duration_minutes: 120,
    max_attendees: 1,
    requires_approval: true,
    tags: [
      "photography",
      "personal brand",
      "professional",
      "headshots",
      "business",
    ],
    meta_title: "Personal Brand Photography Session - Professional Photos",
    meta_description:
      "Professional personal brand photography to boost your online presence. 2-hour session with 20 edited high-res images.",
    is_featured: false,
    attributes: [
      {
        attribute_name: "Session Duration",
        attribute_value: "2 hours",
        attribute_type: "text",
        display_order: 1,
        is_filterable: true,
      },
      {
        attribute_name: "Images Included",
        attribute_value: "20 professionally edited photos",
        attribute_type: "text",
        display_order: 2,
        is_filterable: false,
      },
      {
        attribute_name: "Turnaround Time",
        attribute_value: "5-7 business days",
        attribute_type: "text",
        display_order: 3,
        is_filterable: false,
      },
    ],
    listing_metadata: {
      images: [
        {
          id: "dummy_service_1",
          url: "https://images.unsplash.com/photo-1554844344-0b8c35087184?w=400&h=400&fit=crop",
          alt: "Professional photography session setup",
          is_primary: true,
          display_order: 0,
        },
        {
          id: "dummy_service_2",
          url: "https://images.unsplash.com/photo-1606914469584-39e47c0de9bb?w=400&h=400&fit=crop",
          alt: "Personal brand photography examples",
          is_primary: false,
          display_order: 1,
        },
      ],
    },
  };

  // Memoized validation
  const validation = useMemo(
    () => validateListingFormStep(formData),
    [formData],
  );
  // Authentication and shop validation
  useEffect(() => {
    if (!authLoading && !user) {
      try {
        useAuthStore.getState().setShowLoginModal(true);
      } catch {}
      return;
    }

    // If shopId is provided in URL, get that specific shop
    if (user && shopId && !selectedShop) {
      getShopById(shopId).then((result) => {
        if (result.success && result.data) {
          setSelectedShop(result.data);
          setFormData((prev) => ({ ...prev, business_id: shopId }));
        } else {
          // Invalid shop ID, get user's shop instead
          getMyShop().then((shopResult) => {
            if (shopResult.success && shopResult.data) {
              setSelectedShop(shopResult.data);
              setFormData((prev) => ({
                ...prev,
                business_id: shopResult.data.id,
              }));
            } else {
              // No shop found, redirect to create shop
              router.push("/create-shop?redirect=/create-listing");
            }
          });
        }
      });
    }
    // If no shopId provided, get user's current shop
    else if (user && !shopId && !selectedShop && !shopsLoading) {
      getMyShop().then((result) => {
        if (result.success && result.data) {
          setSelectedShop(result.data);
          setFormData((prev) => ({ ...prev, business_id: result.data.id }));
        } else {
          // No shop found, redirect to create shop
          router.push("/create-shop?redirect=/create-listing");
        }
      });
    }
  }, [
    user,
    authLoading,
    shopId,
    selectedShop,
    shopsLoading,
    getMyShop,
    getShopById,
    router,
  ]);

  // Update validation errors when form data changes
  useEffect(() => {
    setValidationErrors(validation.errors || {});
  }, [validation]);

  // Handle listing type change
  const handleListingTypeChange = useCallback(
    (newType) => {
      if (newType !== formData.listing_type) {
        const defaultData = getDefaultListingFormData(newType);
        setFormData((prev) => ({
          ...defaultData,
          // Preserve basic fields that were already filled
          title: prev.title,
          description: prev.description,
          price: prev.price,
          business_id: prev.business_id,
        }));
      }
    },
    [formData.listing_type],
  );

  // Handle field updates from child components
  const handleFieldChange = useCallback((field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);
  // Handle multiple field updates at once
  const handleFieldsChange = useCallback((updates) => {
    setFormData((prev) => ({
      ...prev,
      ...updates,
    }));
  }, []);

  // Load dummy data functions
  const loadDummyData = useCallback(
    (type) => {
      let dummyData;
      switch (type) {
        case "physical":
          dummyData = DUMMY_PHYSICAL_PRODUCT;
          break;
        case "digital":
          dummyData = DUMMY_DIGITAL_PRODUCT;
          break;
        case "service":
          dummyData = DUMMY_SERVICE;
          break;
        default:
          return;
      }

      setFormData((prev) => ({
        ...dummyData,
        business_id: prev.business_id, // Preserve the shop ID
        shop_id: selectedShop?.id || prev.business_id,
      }));
    },
    [selectedShop],
  );

  // Clear form data
  const clearFormData = useCallback(() => {
    setFormData((prev) => ({
      ...getDefaultListingFormData(prev.listing_type),
      business_id: prev.business_id,
      shop_id: selectedShop?.id || prev.business_id,
    }));
  }, [selectedShop]); // Handle publish with new orchestrator
  const handlePublishWithOrchestrator = useCallback(() => {
    if (!validation.isValid) {
      console.warn("Form validation failed:", validation.errors);
      setValidationErrors(validation.errors);
      return;
    }

    if (!selectedShop?.id) {
      setValidationErrors({ shop_id: "Please select a shop first" });
      return;
    }

    // Check if images are present before proceeding
    const images = formData.listing_metadata?.images || [];
    if (images.length === 0) {
      setValidationErrors({
        images:
          "At least one image is required to publish a listing. Please upload images in the Images tab.",
      });
      setActiveTab("images"); // Switch to images tab
      return;
    }

    // Prepare data for the orchestrator
    const publishData = {
      ...formData,
      shop_id: selectedShop.id,
      listing_status: "active",
      // Extract images from listing_metadata for orchestrator
      images: images, // Use the local images variable defined above
    };

    // Debug: Log the images being passed to orchestrator
    console.log("🔍 Publishing with images:", {
      images: publishData.images,
      imageCount: publishData.images.length,
      formDataImages: formData.listing_metadata?.images,
      hasImages: !!(publishData.images && publishData.images.length > 0),
    });

    // Store the publishData for the ListingPublishManager
    setPublishData(publishData);
    setShowPublishManager(true);
  }, [formData, selectedShop, validation, setActiveTab]);
  // Handle publish complete
  const handlePublishComplete = useCallback(
    (result) => {
      setCreatedListing({ id: result.listing_id, ...formData });
      setShowSuccessModal(true);
      setShowPublishManager(false);
      setPublishData(null);
    },
    [formData],
  );

  // Handle publish error
  const handlePublishError = useCallback((error) => {
    setValidationErrors({
      submit:
        typeof error === "string"
          ? error
          : error.message || "Publishing failed",
    });
    setShowPublishManager(false);
    setPublishData(null);
  }, []);

  // Submit handler for publishing listing
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validation.isValid) {
      console.warn("Form validation failed:", validation.errors);
      setValidationErrors(validation.errors);
      return;
    }
    if (!selectedShop?.id) {
      setValidationErrors({ shop_id: "Please select a shop first" });
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare data for submission
      const submissionData = prepareListingDataForSubmission({
        ...formData,
        shop_id: selectedShop.id,
        listing_status: "active",
      });

      console.log("Publishing listing:", submissionData);

      // Create listing via store
      const result = await createListing(submissionData);
      if (result.success) {
        console.log("Listing published successfully:", result.listing);

        // Show success modal instead of immediate navigation
        setCreatedListing(result.listing);
        setShowSuccessModal(true);
      } else {
        console.error("Failed to publish listing:", result.error);
        setValidationErrors({
          submit: result.error || "Failed to publish listing",
        });
      }
    } catch (error) {
      console.error("Error publishing listing:", error);
      setValidationErrors({
        submit: "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  // Save as draft handler
  const handleSaveDraft = async () => {
    if (!selectedShop?.id) {
      setValidationErrors({ shop_id: "Please select a shop first" });
      return;
    }

    setIsSubmitting(true);

    try {
      const draftData = prepareListingDataForSubmission({
        ...formData,
        shop_id: selectedShop.id,
        listing_status: "draft",
      });
      const result = await createListing(draftData);

      if (result.success) {
        console.log("Draft saved successfully:", result.listing);

        // Show success modal for draft as well
        setCreatedListing(result.listing);
        setShowSuccessModal(true);
      } else {
        setValidationErrors({
          draft: result.error || "Failed to save draft",
        });
      }
    } catch (error) {
      console.error("Error saving draft:", error);
      setValidationErrors({
        draft: "Failed to save draft. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render type-specific fields
  const renderTypeSpecificFields = () => {
    const commonProps = {
      formData,
      onFieldChange: handleFieldChange,
      onFieldsChange: handleFieldsChange,
      validationErrors,
      isDisabled: isSubmitting,
    };

    switch (formData.listing_type) {
      case LISTING_TYPES.PHYSICAL:
        return <PhysicalProductFields {...commonProps} />;

      case LISTING_TYPES.DIGITAL:
        return <DigitalProductFields {...commonProps} />;

      case LISTING_TYPES.SERVICE:
        return <ServiceFields {...commonProps} />;

      default:
        return null;
    }
  };
  // Helper function to get icon for listing type
  const getListingTypeIcon = (listingType) => {
    const icons = {
      [LISTING_TYPES.PHYSICAL]: "📦",
      [LISTING_TYPES.DIGITAL]: "💾",
      [LISTING_TYPES.SERVICE]: "⚡",
    };
    return icons[listingType] || "📝";
  };

  // Success modal handlers
  const handleViewListing = (listing) => {
    setShowSuccessModal(false);
    router.push(`vendor/products/${listing.id}`);
  };

  const handleViewShop = (shopId) => {
    setShowSuccessModal(false);
    router.push(`/vendor/shop/`);
  };

  const handleCreateAnother = () => {
    setShowSuccessModal(false);
    setCreatedListing(null);
    setFormData(getDefaultListingFormData(LISTING_TYPES.PHYSICAL));
    setActiveTab("basic");
    setValidationErrors({});
  };

  // Tab configuration
  const tabs = [
    { id: "basic", label: "Basic Info", icon: "📝" },
    {
      id: "type-specific",
      label: "Details",
      icon: getListingTypeIcon(formData.listing_type),
    },
    { id: "pricing", label: "Pricing", icon: "💰" },
    { id: "categories", label: "Categories", icon: "🏷️" },
    { id: "images", label: "Images", icon: "🖼️" },
    { id: "seo", label: "SEO", icon: "🔍" },
  ];

  // Loading state
  if (authLoading || (user && shopsLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Authentication Required
          </h2>
          <p className="text-gray-600 mb-4">Please log in to create listings</p>
          <button
            onClick={() => {
              try {
                useAuthStore.getState().setShowLoginModal(true);
              } catch {}
            }}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Log In
          </button>
        </div>
      </div>
    );
  }
  // No shop available - user will be redirected to create shop in useEffect
  if (!shopsLoading && !selectedShop) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <Store className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Loading Shop...
          </h2>
          <p className="text-gray-600 mb-6">
            Please wait while we load your shop information.
          </p>
          <Loader2 className="w-6 h-6 animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 py-4 sm:py-0 sm:h-16">
            {/* Left side: Back button and title */}
            <div className="flex items-center space-x-3 sm:space-x-4 w-full sm:w-auto">
              <button
                onClick={() => router.back()}
                className="p-2 text-gray-600 hover:text-gray-900 transition-colors flex-shrink-0"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                  Create New Listing
                </h1>
                {selectedShop && (
                  <p className="text-xs sm:text-sm text-gray-600 truncate">
                    for {selectedShop.shop_name}
                  </p>
                )}
              </div>
            </div>

            {/* Right side: Action buttons */}
            <div className="flex items-center justify-end sm:justify-start space-x-2 sm:space-x-3 w-full sm:w-auto mt-2 sm:mt-0">
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={!selectedShop || isSubmitting}
                className="px-3 py-2 sm:px-4 sm:py-2 text-sm sm:text-base text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center space-x-2 w-full sm:w-auto"
              >
                <Save className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Save Draft</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-6">
        {/* Error Display */}
        {(listingError ||
          validationErrors.submit ||
          validationErrors.draft ||
          validationErrors.business_id) && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <div className="text-red-800">
                {listingError ||
                  validationErrors.submit ||
                  validationErrors.draft ||
                  validationErrors.business_id}
              </div>
            </div>
          </div>
        )}

        {/* Listing Type Selector */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            What type of listing is this?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {LISTING_TYPE_OPTIONS.map((option) => {
              const isDisabled = option.disabled || isSubmitting;
              const isSelected = formData.listing_type === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() =>
                    !option.disabled && handleListingTypeChange(option.value)
                  }
                  disabled={isDisabled}
                  className={`p-4 border-2 rounded-lg text-left transition-all duration-200 relative ${
                    isDisabled
                      ? "border-gray-200 bg-gray-50 cursor-not-allowed opacity-60"
                      : isSelected
                        ? "border-primary bg-primary/5 text-gray-900"
                        : "border-gray-200 hover:border-gray-300 text-gray-900"
                  }`}
                >
                  {option.disabled && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded-full">
                      Coming Soon
                    </span>
                  )}
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{option.icon}</span>
                    <div>
                      <div
                        className={`font-medium ${option.disabled ? "text-gray-400" : ""}`}
                      >
                        {option.label}
                      </div>
                      <div
                        className={`text-sm ${option.disabled ? "text-gray-400" : "text-gray-500"}`}
                      >
                        {option.description}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Tabs */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="border-b border-gray-200">
            <nav className="flex overflow-x-auto sm:overflow-visible px-4 sm:px-6 py-1 sm:py-0">
              <div className="flex w-max sm:w-full sm:justify-between gap-4 sm:gap-6">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`
          relative py-3 sm:py-4 px-2 sm:px-1 font-medium text-sm
          flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0 sm:space-x-2
          transition-colors duration-200 whitespace-nowrap min-w-[60px] sm:min-w-0
          ${
            activeTab === tab.id
              ? "text-primary"
              : "text-gray-500 hover:text-gray-700"
          }
        `}
                  >
                    <span className="flex justify-center">{tab.icon}</span>
                    <span className="text-xs sm:text-sm sm:inline">
                      {tab.label}
                    </span>
                    {activeTab === tab.id && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary sm:border-b-2 sm:border-primary" />
                    )}
                  </button>
                ))}
              </div>
            </nav>
          </div>

          {/* Form Content */}
          <div className="p-6">
            {/* Basic Information Tab */}
            {activeTab === "basic" && (
              <BasicListingInfo
                formData={formData}
                onFieldChange={handleFieldChange}
                onFieldsChange={handleFieldsChange}
                validationErrors={validationErrors}
                isDisabled={isSubmitting}
              />
            )}
            {/* Type-Specific Fields Tab */}
            {activeTab === "type-specific" && renderTypeSpecificFields()}{" "}
            {/* Pricing and Inventory Tab */}
            {activeTab === "pricing" && (
              <PricingAndInventory
                formData={formData}
                onFieldChange={handleFieldChange}
                onFieldsChange={handleFieldsChange}
                validationErrors={validationErrors}
                isDisabled={isSubmitting}
                shopData={selectedShop}
              />
            )}
            {/* Categories Tab */}
            {activeTab === "categories" && (
              <div className="space-y-6 w-full max-w-4xl mx-auto">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Product Categories
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Select categories to help customers find your product. The
                    primary category will be used for main classification.
                  </p>
                  <ListingCategorySelector
                    selectedCategories={formData.categories || []}
                    onSelectionChange={(categories) => {
                      handleFieldChange("categories", categories);
                    }}
                    maxCategories={10}
                    disabled={isSubmitting}
                    error={validationErrors.categories}
                  />
                </div>
              </div>
            )}
            {/* Images Tab */}
            {activeTab === "images" && (
              <ListingImages
                formData={formData}
                onFieldChange={handleFieldChange}
                onFieldsChange={handleFieldsChange}
                validationErrors={validationErrors}
                isDisabled={isSubmitting}
              />
            )}
            {/* SEO Tab */}
            {activeTab === "seo" && (
              <SEOMetadata
                formData={formData}
                onFieldChange={handleFieldChange}
                onFieldsChange={handleFieldsChange}
                validationErrors={validationErrors}
                isDisabled={isSubmitting}
              />
            )}
          </div>

          {/* Form Actions */}
          {/* Form Actions */}
          <div className="border-t border-gray-200 px-4 sm:px-6 py-4">
            <div className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-4 sm:gap-0">
              {/* Cancel Button - Bottom on mobile, left on desktop */}
              <button
                type="button"
                onClick={() => router.back()}
                disabled={isSubmitting}
                className="
        px-4 py-3 sm:px-6 sm:py-3 
        text-gray-600 hover:text-gray-800 hover:bg-gray-50
        disabled:opacity-50 transition-all duration-200 
        text-sm sm:text-base font-medium
        rounded-lg border border-gray-300 sm:border-none
        w-full sm:w-auto text-center
        active:scale-[0.98] sm:active:scale-100
      "
              >
                Cancel
              </button>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={!selectedShop || isSubmitting}
                  className="
          px-4 py-3 sm:px-6 sm:py-3 
          border border-gray-300 text-gray-700 rounded-lg 
          hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed 
          transition-all duration-200 flex items-center justify-center gap-2 
          text-sm sm:text-base font-medium
          active:scale-[0.98] sm:active:scale-100
          w-full sm:w-auto
        "
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 sm:w-4 sm:h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 sm:w-4 sm:h-4" />
                  )}
                  <span className="whitespace-nowrap">Save as Draft</span>
                </button>

                <button
                  type="button"
                  onClick={handlePublishWithOrchestrator}
                  disabled={
                    !validation.isValid || !selectedShop || isSubmitting
                  }
                  className="
          px-4 py-3 sm:px-6 sm:py-3 
          bg-blue-600 text-white rounded-lg hover:bg-blue-700 
          disabled:opacity-50 disabled:cursor-not-allowed 
          transition-all duration-200 flex items-center justify-center gap-2 
          text-sm sm:text-base font-medium shadow-sm hover:shadow
          active:scale-[0.98] sm:active:scale-100
          w-full sm:w-auto
        "
                >
                  <Package className="w-4 h-4 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">
                    Publish with Orchestrator
                  </span>
                  <span className="sm:hidden">Publish</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Form Validation Summary */}
        {!validation.isValid && Object.keys(validation.errors).length > 0 && (
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h4 className="text-sm font-medium text-yellow-800 mb-2">
              Please fix the following issues:
            </h4>
            <ul className="text-sm text-yellow-700 space-y-1">
              {Object.entries(validation.errors).map(([field, error]) => (
                <li key={field}>• {error}</li>
              ))}
            </ul>
          </div>
        )}
      </div>{" "}
      {/* Success Modal */}
      <ListingSuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        listing={createdListing}
        shopId={selectedShop?.id}
        onViewListing={handleViewListing}
        onViewShop={handleViewShop}
        onCreateAnother={handleCreateAnother}
      />
      {/* Publish Manager Modal */}
      {showPublishManager && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Publishing Listing
                </h2>
                <button
                  onClick={() => {
                    setShowPublishManager(false);
                    setPublishData(null);
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <ListingPublishManager
                listingData={
                  publishData || {
                    ...formData,
                    shop_id: selectedShop?.id,
                  }
                }
                onPublishComplete={handlePublishComplete}
                onPublishError={handlePublishError}
                className="max-w-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const CreateListingPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          Loading...
        </div>
      }
    >
      <CreateListingPageContent />
    </Suspense>
  );
};

export default CreateListingPage;

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ArrowLeft,
  Package,
  Loader2,
  CheckCircle,
  AlertCircle,
  Save,
  Eye,
  Trash2,
  X,
  Info,
  ChevronLeft,
  ChevronRight,
  Menu,
} from "lucide-react";
import { useListingsStore } from "@/stores/listingsStore";
import {
  LISTING_TYPES,
  LISTING_TYPE_OPTIONS,
  getDefaultListingFormData,
  validateListingFormStep,
  prepareListingDataForSubmission,
} from "@/lib/utils/listing-utils";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Field with Tooltip Component using shadcn
const FieldWithTooltip = ({ label, tooltip, children, required = false }) => (
  <div className="space-y-1.5 sm:space-y-2">
    <label className="flex items-center text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      {required && <span className="text-red-500 ml-1">*</span>}
      {tooltip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 ml-1 cursor-help hover:text-gray-600 transition-colors flex-shrink-0" />
          </TooltipTrigger>
          <TooltipContent className="max-w-[200px] sm:max-w-xs text-xs sm:text-sm">
            <p>{tooltip}</p>
          </TooltipContent>
        </Tooltip>
      )}
    </label>
    {children}
  </div>
);

const CreateListing = ({
  shopId,
  shopCurrency,
  currencySymbol,
  onSuccess,
  onCancel,
}) => {
  const {
    createListing,
    isLoading: listingLoading,
    error: listingError,
  } = useListingsStore();

  // Create shopData object for child components
  const shopData = useMemo(
    () => ({
      shop_currency: shopCurrency,
      currency: shopCurrency,
      currencySymbol: currencySymbol,
    }),
    [shopCurrency, currencySymbol],
  );

  // Component state
  const [formData, setFormData] = useState(() =>
    getDefaultListingFormData(LISTING_TYPES.PHYSICAL),
  );
  const [validationErrors, setValidationErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [createdListing, setCreatedListing] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showPublishManager, setShowPublishManager] = useState(false);
  const [publishData, setPublishData] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isVerySmall, setIsVerySmall] = useState(false);

  // Check screen sizes
  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      setIsVerySmall(width < 380);
    };
    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  // Tooltip content examples
  const tooltipExamples = {
    title:
      "Make it descriptive and engaging. Example: 'Premium Organic Cotton T-Shirt - Sustainable Fashion'",
    description:
      "Include key features, benefits, and specifications. Example: 'Soft, breathable organic cotton t-shirt perfect for everyday wear. Features reinforced stitching and tagless design for maximum comfort.'",
    price:
      "Set a competitive price. Consider your costs and market rates. Example: $29.99",
    sku: "Stock Keeping Unit - unique identifier for inventory. Example: TSH-ORG-BLK-M",
    weight: "Weight in kilograms for shipping calculations. Example: 0.3 kg",
    dimensions: "Package dimensions for shipping. Example: 30cm × 20cm × 2cm",
    variations:
      "Different options like size, color, or style. Example: Size: S, M, L, XL | Color: Black, White, Navy",
    attributes:
      "Product specifications. Example: Material: 100% Cotton | Care: Machine Wash Cold",
    materials:
      "What the product is made of. Example: Organic Cotton: 100% | GOTS Certified",
    digitalFile:
      "Upload your digital product file. Supported formats: PDF, ZIP, MP4, etc.",
    downloadLimit:
      "How many times customers can download the file. Example: 3 downloads per purchase",
    serviceDuration:
      "How long the service takes. Example: 60 minutes for a coaching session",
    maxAttendees:
      "Maximum number of participants for group services. Example: 10 people max",
    quantity:
      "Available stock. Set to 0 for out of stock items. Example: 50 units",
    tags: "Keywords for search and categorization. Example: organic, cotton, sustainable, fashion",
    metaTitle:
      "SEO title for search engines. Keep under 60 characters. Example: Organic Cotton T-Shirt | Sustainable Fashion Brand",
    metaDescription:
      "SEO description for search results. Keep under 160 characters. Example: Shop premium organic cotton t-shirts. Sustainable, comfortable, and ethically made. Free shipping available.",
    images:
      "Upload high-quality images. First image will be the main product image. Recommended: 3-5 images showing different angles and features",
  };

  // Memoized validation
  const validation = useMemo(
    () => validateListingFormStep(formData),
    [formData],
  );

  // Set shop ID when component mounts or shopId changes
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      business_id: shopId,
      shop_id: shopId,
    }));
  }, [shopId]);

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
          business_id: shopId,
          shop_id: shopId,
        }));
      }
    },
    [formData.listing_type, shopId],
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

  // Handle publish with new orchestrator
  const handlePublishWithOrchestrator = useCallback(() => {
    if (!validation.isValid) {
      console.warn("Form validation failed:", validation.errors);
      setValidationErrors(validation.errors);
      return;
    }

    // Check if images are present before proceeding
    const images = formData.listing_metadata?.images || [];
    if (images.length === 0) {
      setValidationErrors({
        images:
          "At least one image is required to publish a listing. Please upload images in the Images tab.",
      });
      setActiveTab("images");
      setIsMobileMenuOpen(false);
      return;
    }

    // Prepare data for the orchestrator
    const publishData = {
      ...formData,
      shop_id: shopId,
      listing_status: "active",
      images: images,
      // Include categories for orchestrator
      categories: formData.categories || [],
    };

    setPublishData(publishData);
    setShowPublishManager(true);
    setIsMobileMenuOpen(false);
  }, [formData, validation, shopId]);

  // Handle publish complete
  const handlePublishComplete = useCallback(
    (result) => {
      setCreatedListing({ id: result.listing_id, ...formData });
      setShowSuccessModal(true);
      setShowPublishManager(false);
      setPublishData(null);
      onSuccess();
    },
    [formData, onSuccess],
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

    setIsSubmitting(true);

    try {
      const submissionData = prepareListingDataForSubmission({
        ...formData,
        shop_id: shopId,
        listing_status: "active",
      });

      console.log("Publishing listing:", submissionData);

      const result = await createListing(submissionData);
      if (result.success) {
        console.log("Listing published successfully:", result.listing);
        setCreatedListing(result.listing);
        setShowSuccessModal(true);
        onSuccess();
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
    setIsSubmitting(true);

    try {
      const draftData = prepareListingDataForSubmission({
        ...formData,
        shop_id: shopId,
        listing_status: "draft",
      });
      const result = await createListing(draftData);

      if (result.success) {
        console.log("Draft saved successfully:", result.listing);
        setCreatedListing(result.listing);
        setShowSuccessModal(true);
        onSuccess();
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

  // Render type-specific fields with tooltips
  const renderTypeSpecificFields = () => {
    const commonProps = {
      formData,
      onFieldChange: handleFieldChange,
      onFieldsChange: handleFieldsChange,
      validationErrors,
      isDisabled: isSubmitting,
      FieldWithTooltip,
      tooltipExamples,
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
    onCancel();
  };

  const handleViewShop = (shopId) => {
    setShowSuccessModal(false);
    onCancel();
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
    { id: "basic", label: "Basic Info", mobileLabel: "Basic", icon: "📝" },
    {
      id: "type-specific",
      label: "Details",
      mobileLabel: "Details",
      icon: getListingTypeIcon(formData.listing_type),
    },
    { id: "pricing", label: "Pricing", icon: "💰" },
    { id: "categories", label: "Categories", icon: "🏷️" },
    { id: "images", label: "Images", icon: "🖼️" },
    { id: "seo", label: "SEO", icon: "🔍" },
  ];

  // Get current tab index
  const currentTabIndex = tabs.findIndex((tab) => tab.id === activeTab);

  // Navigate to next/previous tab
  const goToNextTab = () => {
    if (currentTabIndex < tabs.length - 1) {
      setActiveTab(tabs[currentTabIndex + 1].id);
    }
  };

  const goToPrevTab = () => {
    if (currentTabIndex > 0) {
      setActiveTab(tabs[currentTabIndex - 1].id);
    }
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-20 sm:pb-6">
        {/* Header - Responsive for all mobile widths */}
        <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6 py-2 xs:py-3 sm:py-4">
            <div className="flex items-center justify-between">
              {/* <div className="flex items-center space-x-1 xs:space-x-2 sm:space-x-4 min-w-0">
                <button
                  onClick={onCancel}
                  className="p-1.5 xs:p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors flex-shrink-0"
                  aria-label="Go back"
                >
                  <ArrowLeft className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5 text-gray-600 dark:text-gray-400" />
                </button>
                <div className="min-w-0 flex-1">
                  <h1 className="text-sm xs:text-base sm:text-lg md:text-xl font-semibold text-gray-900 dark:text-gray-100 truncate">
                    Create New Listing
                  </h1>
                  {!isVerySmall && (
                    <p className="text-xs xs:text-sm text-gray-500 dark:text-gray-400 mt-0.5 hidden sm:block">
                      Fill in the details below to create your listing
                    </p>
                  )}
                </div>
              </div> */}

              {/* Mobile Progress Indicator - Adapts to very small screens */}
              {isMobile && (
                <div className="flex items-center space-x-1 xs:space-x-2 flex-shrink-0">
                  <span className="text-[10px] xs:text-xs font-medium text-gray-500">
                    {currentTabIndex + 1}/{tabs.length}
                  </span>
                  <div className="w-12 xs:w-16 h-1 xs:h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{
                        width: `${((currentTabIndex + 1) / tabs.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Content - Responsive padding for all screen sizes */}
        <div className="max-w-7xl mx-auto px-2 xs:px-3 sm:px-4 md:px-6 py-3 xs:py-4 sm:py-6 space-y-3 xs:space-y-4 sm:space-y-6">
          {/* Error Display - Responsive */}
          {(listingError ||
            validationErrors.submit ||
            validationErrors.draft ||
            validationErrors.business_id) && (
            <div className="p-2 xs:p-3 sm:p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 text-[10px] xs:text-xs sm:text-sm text-red-800 dark:text-red-300 break-words">
                  {listingError ||
                    validationErrors.submit ||
                    validationErrors.draft ||
                    validationErrors.business_id}
                </div>
              </div>
            </div>
          )}

          {/* Listing Type Selector - Responsive Grid for all mobile widths */}
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm p-3 xs:p-4 sm:p-6">
            <h3 className="text-xs xs:text-sm sm:text-base font-medium text-gray-900 dark:text-gray-100 mb-2 xs:mb-3 sm:mb-4">
              What type of listing is this?
            </h3>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2 xs:gap-3 sm:gap-4">
              {LISTING_TYPE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleListingTypeChange(option.value)}
                  disabled={isSubmitting || option.disabled}
                  className={`p-4 border-2 rounded-lg text-left transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                    formData.listing_type === option.value
                      ? "border-blue-500 bg-blue-50 text-blue-900"
                      : option.disabled
                        ? "border-gray-200 bg-gray-50 text-gray-400"
                        : "border-gray-200 hover:border-gray-300 text-gray-900"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{option.icon}</span>
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        {option.label}
                        {option.disabled && (
                          <span className="text-xs font-normal text-gray-400">
                            (Coming Soon)
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-500">
                        {option.description}
                      </div>
                      {!isVerySmall && (
                        <div className="text-[8px] xs:text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 line-clamp-2 xs:line-clamp-2 sm:line-clamp-none">
                          {option.description}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Form Container */}
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm overflow-hidden">
            {/* Desktop Tabs Navigation */}
            {!isMobile && (
              <div className="border-b border-gray-200 dark:border-gray-800 overflow-x-auto">
                <nav className="flex space-x-4 sm:space-x-6 md:space-x-8 px-4 sm:px-6">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-3 sm:py-4 px-1 border-b-2 font-medium text-xs sm:text-sm flex items-center space-x-1 sm:space-x-2 transition-colors duration-200 whitespace-nowrap ${
                        activeTab === tab.id
                          ? "border-blue-500 text-blue-600 dark:text-blue-400"
                          : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 hover:border-gray-300"
                      }`}
                    >
                      <span className="text-sm sm:text-base">{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </nav>
              </div>
            )}

            {/* Mobile Tab Navigation - Optimized for all mobile widths */}
            {isMobile && (
              <div className="border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center justify-between p-2 xs:p-3">
                  <button
                    onClick={goToPrevTab}
                    disabled={currentTabIndex === 0}
                    className="p-1.5 xs:p-2 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100"
                  >
                    <ChevronLeft className="w-4 h-4 xs:w-5 xs:h-5" />
                  </button>
                  <div className="flex-1 text-center px-1">
                    <span className="text-xs xs:text-sm font-medium text-gray-900 dark:text-gray-100">
                      {tabs[currentTabIndex].mobileLabel}
                    </span>
                    {!isVerySmall && (
                      <span className="text-[10px] xs:text-xs text-gray-500 ml-1 xs:ml-2">
                        ({currentTabIndex + 1}/{tabs.length})
                      </span>
                    )}
                  </div>
                  <button
                    onClick={goToNextTab}
                    disabled={currentTabIndex === tabs.length - 1}
                    className="p-1.5 xs:p-2 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100"
                  >
                    <ChevronRight className="w-4 h-4 xs:w-5 xs:h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* Form Content - Responsive padding */}
            <div className="p-3 xs:p-4 sm:p-6">
              {/* Basic Information Tab */}
              {activeTab === "basic" && (
                <BasicListingInfo
                  formData={formData}
                  onFieldChange={handleFieldChange}
                  onFieldsChange={handleFieldsChange}
                  validationErrors={validationErrors}
                  isDisabled={isSubmitting}
                  FieldWithTooltip={FieldWithTooltip}
                  tooltipExamples={tooltipExamples}
                />
              )}
              {/* Type-Specific Fields Tab */}
              {activeTab === "type-specific" && renderTypeSpecificFields()}
              {/* Pricing and Inventory Tab */}
              {activeTab === "pricing" && (
                <PricingAndInventory
                  formData={formData}
                  onFieldChange={handleFieldChange}
                  onFieldsChange={handleFieldsChange}
                  validationErrors={validationErrors}
                  isDisabled={isSubmitting}
                  shopData={shopData}
                  FieldWithTooltip={FieldWithTooltip}
                  tooltipExamples={tooltipExamples}
                />
              )}
              {/* Images Tab */}
              {activeTab === "images" && (
                <ListingImages
                  formData={formData}
                  onFieldChange={handleFieldChange}
                  onFieldsChange={handleFieldsChange}
                  validationErrors={validationErrors}
                  isDisabled={isSubmitting}
                  FieldWithTooltip={FieldWithTooltip}
                  tooltipExamples={tooltipExamples}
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
              {/* SEO Tab */}
              {activeTab === "seo" && (
                <SEOMetadata
                  formData={formData}
                  onFieldChange={handleFieldChange}
                  onFieldsChange={handleFieldsChange}
                  validationErrors={validationErrors}
                  isDisabled={isSubmitting}
                  FieldWithTooltip={FieldWithTooltip}
                  tooltipExamples={tooltipExamples}
                />
              )}
            </div>

            {/* Form Actions - Desktop */}
            {!isMobile && (
              <div className="border-t border-gray-200 dark:border-gray-800 px-4 sm:px-6 py-3 sm:py-4">
                <div className="flex justify-between items-center">
                  <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className="px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-300 disabled:opacity-50 transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <div className="flex space-x-3 sm:space-x-4">
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      disabled={isSubmitting}
                      className="px-4 sm:px-6 py-2 sm:py-3 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center space-x-1 sm:space-x-2 text-sm sm:text-base"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
                      ) : (
                        <Save className="w-3 h-3 sm:w-4 sm:h-4" />
                      )}
                      <span>Save Draft</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePublishWithOrchestrator}
                      disabled={!validation.isValid || isSubmitting}
                      className="px-4 sm:px-6 py-2 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center space-x-1 sm:space-x-2 text-sm sm:text-base"
                    >
                      <Package className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span>Publish</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Form Validation Summary - Responsive */}
          {!validation.isValid && Object.keys(validation.errors).length > 0 && (
            <div className="p-2 xs:p-3 sm:p-4 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <h4 className="text-[10px] xs:text-xs sm:text-sm font-medium text-yellow-800 dark:text-yellow-300 mb-1 xs:mb-1.5 sm:mb-2">
                Please fix the following issues:
              </h4>
              <ul className="text-[8px] xs:text-[10px] sm:text-xs text-yellow-700 dark:text-yellow-400 space-y-0.5 xs:space-y-1">
                {Object.entries(validation.errors).map(([field, error]) => (
                  <li key={field} className="flex items-start gap-1 xs:gap-1.5">
                    <span className="flex-shrink-0">•</span>
                    <span className="flex-1 break-words">{error}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Mobile Bottom Action Bar - Optimized for all mobile widths */}
        {isMobile && (
          <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 p-2 xs:p-3 shadow-lg">
            <div className="flex items-center space-x-1.5 xs:space-x-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={isSubmitting}
                className="flex-1 px-1.5 xs:px-2 py-2 xs:py-2.5 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-[10px] xs:text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={isSubmitting}
                className="flex-1 px-1.5 xs:px-2 py-2 xs:py-2.5 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-[10px] xs:text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors flex items-center justify-center space-x-1"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3 h-3 xs:w-3.5 xs:h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3 h-3 xs:w-3.5 xs:h-3.5" />
                )}
                <span className={isVerySmall ? "hidden" : "inline"}>Draft</span>
              </button>
              <button
                type="button"
                onClick={handlePublishWithOrchestrator}
                disabled={!validation.isValid || isSubmitting}
                className="flex-1 px-1.5 xs:px-2 py-2 xs:py-2.5 bg-blue-600 text-white rounded-lg text-[10px] xs:text-xs font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center space-x-1"
              >
                <Package className="w-3 h-3 xs:w-3.5 xs:h-3.5" />
                <span className={isVerySmall ? "hidden" : "inline"}>
                  Publish
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Success Modal */}
        <ListingSuccessModal
          isOpen={showSuccessModal}
          onClose={() => setShowSuccessModal(false)}
          listing={createdListing}
          shopId={shopId}
          onViewListing={handleViewListing}
          onViewShop={handleViewShop}
          onCreateAnother={handleCreateAnother}
        />

        {/* Publish Manager Modal - Responsive for all screen sizes */}
        {showPublishManager && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 xs:p-3 sm:p-4 z-50">
            <div className="bg-white dark:bg-gray-900 rounded-lg shadow-xl max-w-4xl w-full max-h-[98vh] xs:max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
              <div className="p-3 xs:p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3 xs:mb-4 sm:mb-6">
                  <h2 className="text-sm xs:text-base sm:text-lg md:text-2xl font-bold text-gray-900 dark:text-gray-100">
                    Publishing Listing
                  </h2>
                  <button
                    onClick={() => {
                      setShowPublishManager(false);
                      setPublishData(null);
                    }}
                    className="p-1 xs:p-1.5 sm:p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <X className="w-3.5 h-3.5 xs:w-4 xs:h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
                <ListingPublishManager
                  listingData={publishData}
                  onPublishComplete={handlePublishComplete}
                  onPublishError={handlePublishError}
                  className="max-w-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
};

export { FieldWithTooltip };
export default CreateListing;

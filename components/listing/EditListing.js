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
import ImageVerificationModal from "@/components/listing/ImageVerificationModal";
import ListingCategorySelector from "@/components/listing/ListingCategorySelector";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

const FieldWithTooltip = ({ label, tooltip, children, required = false }) => (
  <div className="space-y-2">
    <label className="flex items-center text-sm font-medium text-gray-700">
      {label}
      {required && <span className="text-red-500 ml-1">*</span>}
      {tooltip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Info className="w-4 h-4 text-gray-400 ml-1 cursor-help" />
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="text-sm">{tooltip}</p>
          </TooltipContent>
        </Tooltip>
      )}
    </label>
    {children}
  </div>
);

const EditListing = ({
  listingId,
  listing,
  shopId,
  shopCurrency,
  currencySymbol,
  onSuccess,
  onCancel,
}) => {
  const {
    updateListing,
    fetchListingDetails,
    isLoading: listingLoading,
    error: listingError,
  } = useListingsStore();

  const [formData, setFormData] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [isLoadingListing, setIsLoadingListing] = useState(!listing);
  const [verificationProgress, setVerificationProgress] = useState(null);

  // Create shopData object for child components
  const shopData = useMemo(
    () => ({
      shop_currency: shopCurrency,
      currency: shopCurrency,
      currencySymbol: currencySymbol,
    }),
    [shopCurrency, currencySymbol],
  );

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

  const initializeFormData = useCallback(
    (listingData) => {
      if (!listingData) {
        return;
      }

      const metadata = listingData.listing_metadata || {};
      const attributes = listingData.attributes || metadata.attributes || [];
      const variations = listingData.variations || metadata.variations || [];
      const materials = listingData.materials || metadata.materials || [];
      const images =
        listingData.images &&
        Array.isArray(listingData.images) &&
        listingData.images.length > 0
          ? listingData.images
          : metadata.images || [];

      const formattedData = {
        title: listingData.title || "",
        description: listingData.description || "",
        listing_type: listingData.listing_type || LISTING_TYPES.PHYSICAL,
        price: listingData.price || listingData.base_price || "",
        compare_at_price:
          listingData.compare_at_price || metadata.compare_at_price || "",
        cost_price: listingData.cost_price || metadata.cost_price || "",
        quantity: listingData.quantity || listingData.stock_quantity || 0,
        is_featured: listingData.is_featured || false,
        is_active: listingData.is_active ?? true,
        listing_status: listingData.listing_status || "active",
        visibility: listingData.visibility || "public",
        slug: listingData.slug || "",
        meta_title: listingData.meta_title || metadata.meta_title || "",
        meta_description:
          listingData.meta_description || metadata.meta_description || "",
        tags: Array.isArray(listingData.tags)
          ? listingData.tags
          : typeof listingData.tags === "string"
            ? listingData.tags.split(",").filter(Boolean)
            : [],
        category_id:
          listingData.category_id ||
          metadata.category_id ||
          metadata.category ||
          "",
        // Category assignments (for new category system)
        categories: listingData.category_assignments
          ? listingData.category_assignments.map((ca) => ({
              category_id: ca.category_id,
              is_primary: ca.is_primary || false,
            }))
          : [],
        collections: listingData.collections || metadata.collections || [],
        business_id: listingData.business_id || listingData.shop_id || shopId,
        shop_id: listingData.shop_id || shopId,
        listing_metadata: {
          ...metadata,
          images: images,
          attributes: attributes,
          variations: variations,
          materials: materials,
        },
        attributes: attributes,
        variations: variations,
        materials: materials,
      };

      switch (listingData.listing_type) {
        case LISTING_TYPES.PHYSICAL:
          formattedData.stock =
            listingData.stock ||
            listingData.quantity ||
            listingData.stock_quantity ||
            0;
          formattedData.sku = listingData.sku || metadata.sku || "";
          formattedData.barcode = listingData.barcode || metadata.barcode || "";
          formattedData.weight = listingData.weight || metadata.weight || null;
          formattedData.dimensions = listingData.dimensions ||
            metadata.dimensions || {
              length: listingData.length || metadata.length || null,
              width: listingData.width || metadata.width || null,
              height: listingData.height || metadata.height || null,
              unit:
                listingData.dimension_unit || metadata.dimension_unit || "cm",
            };
          formattedData.shipping_required =
            listingData.shipping_required ?? metadata.shipping_required ?? true;
          formattedData.shipping_class_id =
            listingData.shipping_class_id || metadata.shipping_class_id || null;
          formattedData.tax_class =
            listingData.tax_class || metadata.tax_class || "standard";
          break;

        case LISTING_TYPES.DIGITAL:
          formattedData.digital_file_url =
            listingData.digital_file_url || metadata.digital_file_url || "";
          formattedData.digital_file_name =
            listingData.digital_file_name || metadata.digital_file_name || "";
          formattedData.digital_file_size =
            listingData.digital_file_size || metadata.digital_file_size || null;
          formattedData.digital_file_type =
            listingData.digital_file_type || metadata.digital_file_type || "";
          formattedData.download_limit =
            listingData.download_limit || metadata.download_limit || null;
          formattedData.download_expiry_days =
            listingData.download_expiry_days ||
            metadata.download_expiry_days ||
            null;
          formattedData.license_key =
            listingData.license_key || metadata.license_key || "";
          break;

        case LISTING_TYPES.SERVICE:
          formattedData.is_online =
            listingData.is_online ?? metadata.is_online ?? true;
          formattedData.booking_duration_minutes =
            listingData.booking_duration_minutes ||
            metadata.booking_duration_minutes ||
            60;
          formattedData.max_attendees =
            listingData.max_attendees || metadata.max_attendees || 1;
          formattedData.requires_approval =
            listingData.requires_approval ||
            metadata.requires_approval ||
            false;
          formattedData.location_type =
            listingData.location_type || metadata.location_type || "online";
          formattedData.service_locations =
            listingData.service_locations || metadata.service_locations || [];
          formattedData.availability_schedule =
            listingData.availability_schedule ||
            metadata.availability_schedule ||
            {};
          break;
      }

      if (images && images.length > 0) {
        const formattedImages = images.map((img, index) => {
          if (img.url) {
            return img;
          }

          return {
            id: img.id || `temp_${Date.now()}_${Math.random()}`,
            url: img.image_url,
            alt:
              img.alt_text ||
              img.alt ||
              `${listingData.title} - image ${index + 1}`,
            isPrimary: img.is_primary || false,
            displayOrder: img.display_order ?? index,
            width: img.width || null,
            height: img.height || null,
          };
        });

        formattedImages.sort(
          (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0),
        );

        formattedData.listing_metadata = {
          ...formattedData.listing_metadata,
          images: formattedImages,
        };

        formattedData.main_image = formattedImages[0]?.url || "";
        formattedData.additional_images = formattedImages
          .slice(1)
          .map((img) => img.url);
      } else {
        formattedData.listing_metadata = {
          ...formattedData.listing_metadata,
          images: [],
        };
        formattedData.main_image =
          listingData.primary_image_url || metadata.main_image || "";
        formattedData.additional_images = metadata.additional_images || [];
      }

      setFormData(formattedData);
    },
    [shopId],
  );

  useEffect(() => {
    const loadListingData = async () => {
      if (listing) {
        initializeFormData(listing);
        setIsLoadingListing(false);
      } else if (listingId) {
        setIsLoadingListing(true);
        try {
          const result = await fetchListingDetails(listingId);
          if (result.success) {
            initializeFormData(result.listing);
          } else {
            toast.error("Failed to load listing data");
            setValidationErrors({ load: result.error });
          }
        } catch (error) {
          toast.error("Error loading listing data");
          setValidationErrors({ load: error.message });
        } finally {
          setIsLoadingListing(false);
        }
      } else {
        toast.error("No listing data provided");
        setIsLoadingListing(false);
      }
    };

    loadListingData();
  }, [listingId, listing, fetchListingDetails, initializeFormData]);

  const validation = useMemo(
    () =>
      formData
        ? validateListingFormStep(formData)
        : { isValid: false, errors: {} },
    [formData],
  );

  useEffect(() => {
    setValidationErrors(validation.errors || {});
  }, [validation]);

  const handleFieldChange = useCallback((field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  const handleFieldsChange = useCallback((updates) => {
    setFormData((prev) => ({
      ...prev,
      ...updates,
    }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData) {
      toast.error("No form data available");
      return;
    }

    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      toast.error("Please fix validation errors before saving");
      return;
    }

    setIsSubmitting(true);

    try {
      const submissionData = prepareListingDataForSubmission({
        ...formData,
        shop_id: shopId,
        id: listingId || listing?.id,
      });

      if (formData.listing_metadata) {
        if (
          formData.listing_metadata.images &&
          Array.isArray(formData.listing_metadata.images)
        ) {
          submissionData.images = formData.listing_metadata.images;
        }
      }

      if (formData.variations && Array.isArray(formData.variations)) {
        submissionData.variations = formData.variations;
      }

      if (formData.attributes && Array.isArray(formData.attributes)) {
        submissionData.attributes = formData.attributes;
      }

      if (formData.materials && Array.isArray(formData.materials)) {
        submissionData.materials = formData.materials;
      }

      // Include categories for category_assignments update
      if (formData.categories && Array.isArray(formData.categories)) {
        submissionData.categories = formData.categories;
      }

      const result = await updateListing(
        listingId || listing?.id,
        submissionData,
        (status, details) => {
          setVerificationProgress({
            status,
            stage: details.stage,
            message: details.message,
            total: details.total,
            current: details.current,
          });

          if (status === "verified" || status === "uploading") {
            setTimeout(() => {
              setVerificationProgress(null);
            }, 3000);
          }
        },
      );

      if (result.success) {
        toast.success("Listing updated successfully!");
        onSuccess(result.listing);
      } else {
        toast.error(result.error || "Failed to update listing");
        setValidationErrors({
          submit: result.error || "Failed to update listing",
        });
      }
    } catch (error) {
      toast.error("An unexpected error occurred. Please try again.");
      setValidationErrors({
        submit: "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderTypeSpecificFields = () => {
    if (!formData) return null;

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

  const getListingTypeIcon = (listingType) => {
    const icons = {
      [LISTING_TYPES.PHYSICAL]: "📦",
      [LISTING_TYPES.DIGITAL]: "💾",
      [LISTING_TYPES.SERVICE]: "⚡",
    };
    return icons[listingType] || "📝";
  };

  const tabs = formData
    ? [
        { id: "basic", label: "Basic Info", icon: "📝" },
        {
          id: "type-specific",
          label: "Details",
          icon: getListingTypeIcon(formData.listing_type),
        },
        { id: "pricing", label: "Pricing & Stock", icon: "💰" },
        { id: "categories", label: "Categories", icon: "🏷️" },
        { id: "images", label: "Images", icon: "🖼️" },
        { id: "seo", label: "SEO", icon: "🔍" },
      ]
    : [];

  if (isLoadingListing) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-sm text-gray-600">Loading listing data...</p>
        </div>
      </div>
    );
  }

  if (!formData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-sm text-gray-600">Failed to load listing data</p>
          <p className="text-xs text-gray-500 mb-4">
            Please check if the listing exists and you have permission to edit
            it.
          </p>
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <ImageVerificationModal progress={verificationProgress} />

      <div className="min-h-screen">
        <div className="max-w-7xl mx-auto space-y-6">
          {(listingError ||
            validationErrors.submit ||
            validationErrors.load ||
            validationErrors.business_id) && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <div className="text-red-800">
                  {listingError ||
                    validationErrors.submit ||
                    validationErrors.load ||
                    validationErrors.business_id}
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Listing Type
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {LISTING_TYPE_OPTIONS.map((option) => (
                <div
                  key={option.value}
                  className={`p-4 border-2 rounded-lg text-left ${
                    formData.listing_type === option.value
                      ? "border-blue-500 bg-blue-50 text-blue-900"
                      : "border-gray-200 bg-gray-50 text-gray-400"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{option.icon}</span>
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        {option.label}
                        {option.disabled && formData.listing_type !== option.value && (
                          <span className="text-xs font-normal text-gray-400">
                            (Coming Soon)
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-500">
                        {option.description}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-500 mt-2">
              <Info className="w-4 h-4 inline mr-1" />
              Listing type cannot be changed after creation
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm">
            <div className="border-b border-gray-200">
              <nav className="flex space-x-8 px-6">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition-colors duration-200 ${
                      activeTab === tab.id
                        ? "border-blue-500 text-blue-600"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            <div className="p-6">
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

              {activeTab === "type-specific" && renderTypeSpecificFields()}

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

            <div className="border-t border-gray-200 px-6 py-4">
              <div className="flex justify-between items-center">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isSubmitting}
                  className="px-6 py-3 text-gray-600 hover:text-gray-800 disabled:opacity-50 transition-colors duration-200"
                >
                  Cancel
                </button>
                <div className="flex space-x-4">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!validation.isValid || isSubmitting}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center space-x-2"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>{isSubmitting ? "Saving..." : "Save Changes"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {!validation.isValid && Object.keys(validation.errors).length > 0 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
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
        </div>
      </div>
    </TooltipProvider>
  );
};

export { FieldWithTooltip };
export default EditListing;

/**
 * Listing Utilities
 * Utilities for managing listing form data and validation
 * Only includes fields that exist in the listings table
 */

// Listing types available in the platform (matches database enum)
export const LISTING_TYPES = {
  PHYSICAL: "physical",
  DIGITAL: "digital",
  SERVICE: "service",
};

// Listing status options (matches database enum)
export const LISTING_STATUS = {
  DRAFT: "draft",
  ACTIVE: "active",
  PAUSED: "paused",
  SOLD_OUT: "sold_out",
  ARCHIVED: "archived",
};

export const SERVICE_TYPE = {
  ONLINE: "online",
  HOME: "home",
};

// Listing type options for UI
export const LISTING_TYPE_OPTIONS = [
  {
    value: LISTING_TYPES.PHYSICAL,
    label: "Physical Product",
    description: "Physical items that will be shipped",
    icon: "📦",
    bgColor: "bg-blue-100",
    textColor: "text-blue-800",
    disabled: false,
  },
  {
    value: LISTING_TYPES.DIGITAL,
    label: "Digital Product",
    description: "Digital downloads or online content",
    icon: "💾",
    bgColor: "bg-purple-100",
    textColor: "text-purple-800",
    disabled: true,
  },
  {
    value: LISTING_TYPES.SERVICE,
    label: "Service",
    description: "Services you provide to customers",
    icon: "⚡",
    bgColor: "bg-green-100",
    textColor: "text-green-800",
    disabled: true,
  },
];

// Listing status options for UI

// Attribute type options for product attributes (used in PhysicalProductFields)
export const ATTRIBUTE_TYPE_OPTIONS = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
];
export const LISTING_STATUS_OPTIONS = [
  {
    value: LISTING_STATUS.DRAFT,
    label: "Draft",
    color: "gray",
    bgColor: "bg-gray-100",
    textColor: "text-gray-800",
  },
  {
    value: LISTING_STATUS.ACTIVE,
    label: "Active",
    color: "green",
    bgColor: "bg-green-100",
    textColor: "text-green-800",
  },
  {
    value: LISTING_STATUS.PAUSED,
    label: "Paused",
    color: "yellow",
    bgColor: "bg-yellow-100",
    textColor: "text-yellow-800",
  },
  {
    value: LISTING_STATUS.SOLD_OUT,
    label: "Sold Out",
    color: "red",
    bgColor: "bg-red-100",
    textColor: "text-red-800",
  },
  {
    value: LISTING_STATUS.ARCHIVED,
    label: "Archived",
    color: "gray",
    bgColor: "bg-gray-100",
    textColor: "text-gray-800",
  },
];

// Default form data for each listing type (only fields that exist in listings table)
export const getDefaultListingFormData = (
  listingType = LISTING_TYPES.PHYSICAL,
) => {
  const baseData = {
    // Core listing fields
    title: "",
    description: "",
    listing_type: listingType,
    price: "",
    quantity: 1,

    // Display and status fields
    is_featured: false,
    is_active: true,
    listing_status: LISTING_STATUS.DRAFT,

    // SEO and metadata fields
    slug: "",
    meta_title: "",
    meta_description: "",
    tags: [], // Simple array for basic tagging

    // Categories (for category_assignments table)
    categories: [], // Array of {category_id, is_primary}

    // Additional metadata
    listing_metadata: {},
  };

  // Add type-specific fields based on listing type
  switch (listingType) {
    case LISTING_TYPES.PHYSICAL:
      return {
        ...baseData,
        // Physical product specific fields
        stock: 0,
        sku: "",
        weight: null,
        dimensions: {},
        shipping_required: true,
      };

    case LISTING_TYPES.DIGITAL:
      return {
        ...baseData,
        // Digital product specific fields
        digital_file_url: "",
        digital_file_size: null,
        digital_file_type: "",
        download_limit: null,
      };
    case LISTING_TYPES.SERVICE:
      return {
        ...baseData,
        // Service specific fields
        is_online: true,
        booking_duration_minutes: 60,
        max_attendees: 1,
        requires_approval: false,
      };

    default:
      return baseData;
  }
};

// Validation rules for listing creation form (only fields that exist in listings table)
export const LISTING_FORM_VALIDATION = {
  title: {
    required: true,
    minLength: 3,
    maxLength: 200,
    message: "Title must be between 3 and 200 characters",
  },
  description: {
    required: false,
    maxLength: 2000,
    message: "Description must not exceed 2000 characters",
  },
  listing_type: {
    required: true,
    message: "Please select a listing type",
  },
  price: {
    required: true,
    min: 0,
    message: "Please enter a valid price (0 or greater)",
  },
  quantity: {
    required: true,
    min: 0,
    message: "Please enter a valid quantity (0 or greater)",
  },
  stock: {
    required: false, // Only for physical products
    min: 0,
    message: "Stock must be 0 or greater",
  },
  sku: {
    required: false,
    maxLength: 100,
    message: "SKU must not exceed 100 characters",
  },
  weight: {
    required: false,
    min: 0,
    message: "Weight must be 0 or greater",
  },
  digital_file_type: {
    required: false, // Required for digital products (handled in validation function)
    maxLength: 50,
    message: "File type must not exceed 50 characters",
  },
  digital_file_url: {
    required: false, // Required for digital products (handled in validation function)
    message: "Please provide a valid file URL",
  },
  booking_duration_minutes: {
    required: false, // Required for services (handled in validation function)
    min: 1,
    message: "Booking duration must be at least 1 minute",
  },
  max_attendees: {
    required: false,
    min: 1,
    message: "Maximum attendees must be at least 1",
  },
  meta_title: {
    required: false,
    maxLength: 60,
    message: "Meta title should not exceed 60 characters",
  },
  meta_description: {
    required: false,
    maxLength: 160,
    message: "Meta description should not exceed 160 characters",
  },
  slug: {
    required: false,
    minLength: 3,
    message: "Slug must be at least 3 characters long",
  },
  categories: {
    required: false, // Categories are optional but recommended
    message: "Please select at least one category for better discoverability",
  },
};

/**
 * Validate a listing form field
 * @param {string} fieldName - Name of the field to validate
 * @param {any} value - Value to validate
 * @param {Object} allData - All form data for context
 * @returns {Object} Validation result { isValid, message }
 */
export const validateListingFormField = (fieldName, value, allData = {}) => {
  const rules = LISTING_FORM_VALIDATION[fieldName];
  if (!rules) return { isValid: true, message: "" };

  // Required field validation
  if (rules.required) {
    if (
      value === null ||
      value === undefined ||
      (typeof value === "string" && value.trim() === "")
    ) {
      return { isValid: false, message: rules.message };
    }
  }

  // Skip further validation if field is empty and not required
  if (
    !rules.required &&
    (value === null ||
      value === undefined ||
      (typeof value === "string" && value.trim() === ""))
  ) {
    return { isValid: true, message: "" };
  }

  // String length validation
  if (
    rules.minLength &&
    typeof value === "string" &&
    value.trim().length < rules.minLength
  ) {
    return { isValid: false, message: rules.message };
  }
  if (
    rules.maxLength &&
    typeof value === "string" &&
    value.length > rules.maxLength
  ) {
    return { isValid: false, message: rules.message };
  }

  // Number validation
  if (rules.min !== undefined) {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < rules.min) {
      return { isValid: false, message: rules.message };
    }
  }
  // URL validation - Remove meeting_url validation

  // Slug validation
  if (fieldName === "slug" && value && value.trim()) {
    if (!/^[a-z0-9-]+$/.test(value)) {
      return {
        isValid: false,
        message:
          "Slug can only contain lowercase letters, numbers, and hyphens",
      };
    }
  }

  return { isValid: true, message: "" };
};

/**
 * Validate the listing form based on listing type
 * @param {Object} formData - Form data to validate
 * @returns {Object} Validation result { isValid, errors }
 */
export const validateListingFormStep = (formData) => {
  const errors = {};
  let isValid = true;

  // Core required fields for all listing types
  const coreFields = ["title", "listing_type", "price"];

  for (const field of coreFields) {
    const validation = validateListingFormField(
      field,
      formData[field],
      formData,
    );
    if (!validation.isValid) {
      errors[field] = validation.message;
      isValid = false;
    }
  }

  // Type-specific validation
  const listingType = formData.listing_type;

  if (listingType === LISTING_TYPES.PHYSICAL) {
    // Physical products require stock
    const stockValidation = validateListingFormField(
      "stock",
      formData.stock,
      formData,
    );
    if (!stockValidation.isValid) {
      errors.stock = stockValidation.message;
      isValid = false;
    }

    // Validate quantity for physical products
    const quantityValidation = validateListingFormField(
      "quantity",
      formData.quantity,
      formData,
    );
    if (!quantityValidation.isValid) {
      errors.quantity = quantityValidation.message;
      isValid = false;
    }

    // Validate weight if provided
    if (
      formData.weight !== null &&
      formData.weight !== undefined &&
      formData.weight !== ""
    ) {
      const weightValidation = validateListingFormField(
        "weight",
        formData.weight,
        formData,
      );
      if (!weightValidation.isValid) {
        errors.weight = weightValidation.message;
        isValid = false;
      }
    }

    // Require at least one material (ONLY for physical products)
    if (!Array.isArray(formData.materials) || formData.materials.length === 0) {
      errors.materials =
        "At least one material is required for physical products.";
      isValid = false;
    }

    // Require at least one variation (ONLY for physical products)
    if (
      !Array.isArray(formData.variations) ||
      formData.variations.length === 0
    ) {
      errors.variations =
        "At least one product variation is required for physical products.";
      isValid = false;
    }
  }

  if (listingType === LISTING_TYPES.DIGITAL) {
    // Digital products require file type and URL
    if (
      !formData.digital_file_type ||
      formData.digital_file_type.trim() === ""
    ) {
      errors.digital_file_type = "File type is required for digital products";
      isValid = false;
    }

    if (!formData.digital_file_url || formData.digital_file_url.trim() === "") {
      errors.digital_file_url = "File URL is required for digital products";
      isValid = false;
    }
  }
  if (listingType === LISTING_TYPES.SERVICE) {
    // Services require booking duration
    if (
      !formData.booking_duration_minutes ||
      formData.booking_duration_minutes < 1
    ) {
      errors.booking_duration_minutes =
        "Booking duration is required for services";
      isValid = false;
    }

    // Validate max attendees
    const attendeesValidation = validateListingFormField(
      "max_attendees",
      formData.max_attendees,
      formData,
    );
    if (!attendeesValidation.isValid) {
      errors.max_attendees = attendeesValidation.message;
      isValid = false;
    }

    // Note: OAuth connection validation is handled separately during publishing
    // We don't block the save button for this requirement
  }

  // Validate optional SEO fields if provided
  if (formData.meta_title) {
    const metaTitleValidation = validateListingFormField(
      "meta_title",
      formData.meta_title,
      formData,
    );
    if (!metaTitleValidation.isValid) {
      errors.meta_title = metaTitleValidation.message;
      isValid = false;
    }
  }

  if (formData.meta_description) {
    const metaDescValidation = validateListingFormField(
      "meta_description",
      formData.meta_description,
      formData,
    );
    if (!metaDescValidation.isValid) {
      errors.meta_description = metaDescValidation.message;
      isValid = false;
    }
  }

  if (formData.slug) {
    const slugValidation = validateListingFormField(
      "slug",
      formData.slug,
      formData,
    );
    if (!slugValidation.isValid) {
      errors.slug = slugValidation.message;
      isValid = false;
    }
  }

  return { isValid, errors };
};

/**
 * Clean and prepare listing data for submission (only fields that exist in listings table)
 * @param {Object} formData - Form data from the component
 * @returns {Object} Cleaned and prepared listing data
 */
export const prepareListingDataForSubmission = (formData) => {
  const cleanedData = { ...formData };

  // Clean string fields
  if (cleanedData.title) cleanedData.title = cleanedData.title.trim();
  if (cleanedData.description)
    cleanedData.description = cleanedData.description.trim();
  if (cleanedData.meta_title)
    cleanedData.meta_title = cleanedData.meta_title.trim();
  if (cleanedData.meta_description)
    cleanedData.meta_description = cleanedData.meta_description.trim();
  if (cleanedData.slug) cleanedData.slug = cleanedData.slug.trim();
  if (cleanedData.sku) cleanedData.sku = cleanedData.sku.trim();
  if (cleanedData.digital_file_type)
    cleanedData.digital_file_type = cleanedData.digital_file_type.trim();
  if (cleanedData.digital_file_url)
    cleanedData.digital_file_url = cleanedData.digital_file_url.trim();

  // Convert numeric fields
  if (cleanedData.price) cleanedData.price = parseFloat(cleanedData.price);
  if (cleanedData.quantity)
    cleanedData.quantity = parseInt(cleanedData.quantity, 10);
  if (cleanedData.stock !== null && cleanedData.stock !== undefined)
    cleanedData.stock = parseInt(cleanedData.stock, 10);
  if (cleanedData.weight !== null && cleanedData.weight !== undefined)
    cleanedData.weight = parseFloat(cleanedData.weight);
  if (
    cleanedData.digital_file_size !== null &&
    cleanedData.digital_file_size !== undefined
  )
    cleanedData.digital_file_size = parseInt(cleanedData.digital_file_size, 10);
  if (
    cleanedData.download_limit !== null &&
    cleanedData.download_limit !== undefined
  )
    cleanedData.download_limit = parseInt(cleanedData.download_limit, 10);
  if (
    cleanedData.booking_duration_minutes !== null &&
    cleanedData.booking_duration_minutes !== undefined
  )
    cleanedData.booking_duration_minutes = parseInt(
      cleanedData.booking_duration_minutes,
      10,
    );
  if (
    cleanedData.max_attendees !== null &&
    cleanedData.max_attendees !== undefined
  )
    cleanedData.max_attendees = parseInt(cleanedData.max_attendees, 10);

  // Clean tags array
  if (cleanedData.tags && Array.isArray(cleanedData.tags)) {
    cleanedData.tags = cleanedData.tags
      .filter((tag) => tag && tag.trim())
      .map((tag) => tag.trim());
  }

  // Ensure metadata is object
  if (
    !cleanedData.listing_metadata ||
    typeof cleanedData.listing_metadata !== "object"
  ) {
    cleanedData.listing_metadata = {};
  }

  // Ensure dimensions is object for physical products
  if (
    cleanedData.listing_type === LISTING_TYPES.PHYSICAL &&
    (!cleanedData.dimensions || typeof cleanedData.dimensions !== "object")
  ) {
    cleanedData.dimensions = {};
  } // Only include fields that exist in the listings table
  const allowedFields = [
    // Core fields
    "shop_id",
    "title",
    "description",
    "listing_type",
    "price",
    "quantity",
    // Display and status
    "is_featured",
    "is_active",
    "listing_status",
    // SEO and metadata
    "slug",
    "meta_title",
    "meta_description",
    "tags",
    // Physical product fields
    "stock",
    "sku",
    "weight",
    "dimensions",
    "shipping_required",
    // Digital product fields
    "digital_file_url",
    "digital_file_size",
    "digital_file_type",
    "download_limit",
    // Service fields
    "is_online",
    "booking_duration_minutes",
    "max_attendees",
    "requires_approval",
    // Metadata
    "listing_metadata",
  ];

  // Remove any fields not in the allowed list
  Object.keys(cleanedData).forEach((key) => {
    if (!allowedFields.includes(key)) {
      delete cleanedData[key];
    }
  });

  return cleanedData;
};

/**
 * Generate suggested tags from title (removed category-based generation)
 * @param {string} title - Listing title
 * @returns {Array} Array of suggested tag strings
 */
export const generateSuggestedTags = (title = "") => {
  if (!title || typeof title !== "string") return [];

  const titleWords = title
    .toLowerCase()
    .split(" ")
    .filter((word) => word.length > 2)
    .map((word) => word.replace(/[^\w]/g, "")) // Remove non-word characters
    .filter((word) => word.length > 2); // Filter again after cleaning

  return [...new Set(titleWords)].slice(0, 6); // Remove duplicates and limit to 6
};

/**
 * Format price for display
 * @param {number} price - Price to format
 * @param {string} currencyCode - Currency code
 * @returns {string} Formatted price string
 */
export const formatListingPrice = (price, currencyCode = "INR") => {
  if (!price) return "Free";

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `${price} ${currencyCode}`;
  }
};

/**
 * Generate SEO-friendly slug from title
 * @param {string} title - Product title
 * @returns {string} SEO-friendly slug
 */
export const generateProductSlug = (title) => {
  if (!title) return "";

  return title
    .toLowerCase()
    .trim()
    .replace(/[/\\]/g, "-") // Convert slashes to hyphens
    .replace(/[^\w\s-]/g, "") // Remove other special characters
    .replace(/[\s_-]+/g, "-") // Replace spaces and underscores with hyphens
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing hyphens
};

/**
 * Validate image file
 * @param {File} file - Image file to validate
 * @returns {Object} Validation result
 */
export const validateImageFile = (file) => {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

  if (!file) {
    return { isValid: false, message: "No file selected" };
  }

  if (file.size > maxSize) {
    return { isValid: false, message: "Image must be smaller than 5MB" };
  }

  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      message: "Only JPEG, PNG, and WebP images are allowed",
    };
  }

  return { isValid: true, message: "" };
};

/**
 * Get listing type display info
 * @param {string} type - Listing type value
 * @returns {Object|null} Listing type info or null
 */
export const getListingTypeInfo = (type) => {
  return (
    LISTING_TYPE_OPTIONS.find((listingType) => listingType.value === type) ||
    null
  );
};

/**
 * Get listing status display info
 * @param {string} status - Listing status value
 * @returns {Object|null} Listing status info or null
 */
export const getListingStatusInfo = (status) => {
  return (
    LISTING_STATUS_OPTIONS.find(
      (statusOption) => statusOption.value === status,
    ) || null
  );
};

/**
 * Digital file types supported by the platform
 */
export const DIGITAL_FILE_TYPES = [
  { value: "pdf", label: "PDF Document", extensions: [".pdf"] },
  {
    value: "image",
    label: "Image",
    extensions: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
  },
  {
    value: "video",
    label: "Video",
    extensions: [".mp4", ".avi", ".mov", ".wmv"],
  },
  {
    value: "audio",
    label: "Audio",
    extensions: [".mp3", ".wav", ".aac", ".flac"],
  },
  { value: "ebook", label: "E-book", extensions: [".epub", ".mobi", ".azw"] },
  { value: "archive", label: "Archive", extensions: [".zip", ".rar", ".7z"] },
  {
    value: "document",
    label: "Document",
    extensions: [".doc", ".docx", ".txt", ".rtf"],
  },
  {
    value: "spreadsheet",
    label: "Spreadsheet",
    extensions: [".xls", ".xlsx", ".csv"],
  },
  {
    value: "presentation",
    label: "Presentation",
    extensions: [".ppt", ".pptx"],
  },
  {
    value: "software",
    label: "Software",
    extensions: [".exe", ".dmg", ".app"],
  },
  { value: "other", label: "Other", extensions: [] },
];

/**
 * Weight units for physical products
 */
export const WEIGHT_UNITS = [
  { value: "kg", label: "Kilograms (kg)", factor: 1 },
  { value: "g", label: "Grams (g)", factor: 0.001 },
  { value: "lb", label: "Pounds (lb)", factor: 0.453592 },
  { value: "oz", label: "Ounces (oz)", factor: 0.0283495 },
];

/**
 * Dimension units for physical products
 */
export const DIMENSION_UNITS = [
  { value: "cm", label: "Centimeters (cm)" },
  { value: "inch", label: "Inches (in)" },
  { value: "m", label: "Meters (m)" },
  { value: "ft", label: "Feet (ft)" },
];

/**
 * Get digital file type info
 * @param {string} type - File type value
 * @returns {Object|null} File type info or null
 */
export const getDigitalFileTypeInfo = (type) => {
  return DIGITAL_FILE_TYPES.find((fileType) => fileType.value === type) || null;
};

/**
 * Detect file type from file extension
 * @param {string} filename - File name or URL
 * @returns {string} Detected file type
 */
export const detectFileTypeFromExtension = (filename) => {
  if (!filename) return "other";

  const extension = filename.toLowerCase().substring(filename.lastIndexOf("."));

  for (const fileType of DIGITAL_FILE_TYPES) {
    if (fileType.extensions.includes(extension)) {
      return fileType.value;
    }
  }

  return "other";
};

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return "0 B";

  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));

  return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
};

/**
 * Convert weight to standard unit (kg)
 * @param {number} weight - Weight value
 * @param {string} unit - Weight unit
 * @returns {number} Weight in kilograms
 */
export const convertWeightToKg = (weight, unit) => {
  if (!weight || !unit) return 0;

  const unitInfo = WEIGHT_UNITS.find((w) => w.value === unit);
  if (!unitInfo) return weight;

  return weight * unitInfo.factor;
};

/**
 * Format weight for display
 * @param {number} weight - Weight in kg
 * @param {string} preferredUnit - Preferred display unit
 * @returns {string} Formatted weight string
 */
export const formatWeight = (weight, preferredUnit = "kg") => {
  if (!weight) return "";

  const unitInfo = WEIGHT_UNITS.find((w) => w.value === preferredUnit);
  if (!unitInfo) return `${weight} kg`;

  const convertedWeight = weight / unitInfo.factor;
  return `${Math.round(convertedWeight * 100) / 100} ${unitInfo.value}`;
};

/**
 * Format dimensions for display
 * @param {Object} dimensions - Dimensions object
 * @returns {string} Formatted dimensions string
 */
export const formatDimensions = (dimensions) => {
  if (!dimensions || typeof dimensions !== "object") return "";

  const { width, height, depth, unit = "cm" } = dimensions;

  if (!width && !height && !depth) return "";

  const parts = [];
  if (width) parts.push(`W: ${width}${unit}`);
  if (height) parts.push(`H: ${height}${unit}`);
  if (depth) parts.push(`D: ${depth}${unit}`);

  return parts.join(" × ");
};

/**
 * Calculate estimated shipping weight (including packaging)
 * @param {number} productWeight - Product weight in kg
 * @param {string} listingType - Listing type
 * @returns {number} Estimated shipping weight in kg
 */
export const calculateShippingWeight = (productWeight, listingType) => {
  if (listingType !== LISTING_TYPES.PHYSICAL) return 0;

  // Add 10% for packaging, minimum 0.1kg
  const packagingWeight = Math.max(productWeight * 0.1, 0.1);
  return productWeight + packagingWeight;
};

/**
 * Check if listing is available for purchase
 * @param {Object} listing - Listing object
 * @returns {Object} Availability info
 */
export const checkListingAvailability = (listing) => {
  if (!listing) return { available: false, reason: "Listing not found" };

  if (!listing.is_active)
    return { available: false, reason: "Listing is inactive" };

  if (listing.listing_status === LISTING_STATUS.ARCHIVED) {
    return { available: false, reason: "Listing is archived" };
  }

  if (listing.listing_status === LISTING_STATUS.PAUSED) {
    return { available: false, reason: "Listing is temporarily paused" };
  }

  if (listing.listing_status === LISTING_STATUS.SOLD_OUT) {
    return { available: false, reason: "Currently sold out" };
  }

  // Check stock for physical products
  if (listing.listing_type === LISTING_TYPES.PHYSICAL) {
    if (listing.stock === 0) {
      return { available: false, reason: "Out of stock" };
    }
    if (listing.stock < (listing.quantity || 1)) {
      return { available: false, reason: "Insufficient stock" };
    }
  }

  return { available: true, reason: null };
};

/**
 * Filter listings based on criteria
 * @param {Array} listings - Array of listing objects
 * @param {Object} filters - Filter criteria
 * @returns {Array} Filtered listings
 */
export const filterListings = (listings, filters = {}) => {
  if (!Array.isArray(listings)) return [];

  return listings.filter((listing) => {
    // Filter by listing type
    if (filters.listing_type && listing.listing_type !== filters.listing_type) {
      return false;
    }

    // Filter by listing status
    if (
      filters.listing_status &&
      listing.listing_status !== filters.listing_status
    ) {
      return false;
    }

    // Filter by active status
    if (
      filters.is_active !== undefined &&
      listing.is_active !== filters.is_active
    ) {
      return false;
    }

    // Filter by featured status
    if (
      filters.is_featured !== undefined &&
      listing.is_featured !== filters.is_featured
    ) {
      return false;
    }

    // Filter by price range
    if (filters.min_price !== undefined && listing.price < filters.min_price) {
      return false;
    }
    if (filters.max_price !== undefined && listing.price > filters.max_price) {
      return false;
    }

    // Filter by availability
    if (
      filters.available_only &&
      !checkListingAvailability(listing).available
    ) {
      return false;
    }

    // Filter by search term (title, description, tags)
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const searchableText = [
        listing.title,
        listing.description,
        ...(listing.tags || []),
      ]
        .join(" ")
        .toLowerCase();

      if (!searchableText.includes(searchTerm)) {
        return false;
      }
    }

    return true;
  });
};

/**
 * Sort listings based on criteria
 * @param {Array} listings - Array of listing objects
 * @param {string} sortBy - Sort criteria
 * @param {string} sortOrder - Sort order ('asc' or 'desc')
 * @returns {Array} Sorted listings
 */
export const sortListings = (
  listings,
  sortBy = "created_at",
  sortOrder = "desc",
) => {
  if (!Array.isArray(listings)) return [];

  return [...listings].sort((a, b) => {
    let valueA = a[sortBy];
    let valueB = b[sortBy];

    // Handle different data types
    if (typeof valueA === "string") valueA = valueA.toLowerCase();
    if (typeof valueB === "string") valueB = valueB.toLowerCase();

    // Handle dates
    if (sortBy.includes("_at") || sortBy.includes("date")) {
      valueA = new Date(valueA);
      valueB = new Date(valueB);
    }

    let comparison = 0;
    if (valueA > valueB) comparison = 1;
    if (valueA < valueB) comparison = -1;

    return sortOrder === "desc" ? -comparison : comparison;
  });
};

/**
 * Get required fields for listing type
 * @param {string} listingType - Listing type
 * @returns {Array} Array of required field names
 */
export const getRequiredFieldsForType = (listingType) => {
  const baseFields = ["title", "listing_type", "price"];

  switch (listingType) {
    case LISTING_TYPES.PHYSICAL:
      return [...baseFields, "stock"];
    case LISTING_TYPES.DIGITAL:
      return [...baseFields, "digital_file_url", "digital_file_type"];
    case LISTING_TYPES.SERVICE:
      return [...baseFields, "booking_duration_minutes"];
    default:
      return baseFields;
  }
};

/**
 * Get listing type-specific validation errors
 * @param {Object} formData - Form data to validate
 * @returns {Object} Type-specific validation errors
 */
export const getTypeSpecificValidationErrors = (formData) => {
  const errors = {};
  const { listing_type } = formData;

  if (listing_type === LISTING_TYPES.PHYSICAL) {
    if (!formData.stock && formData.stock !== 0) {
      errors.stock = "Stock quantity is required for physical products";
    }
    if (formData.shipping_required === undefined) {
      formData.shipping_required = true; // Default for physical products
    }
  }

  if (listing_type === LISTING_TYPES.DIGITAL) {
    if (!formData.digital_file_url) {
      errors.digital_file_url = "File URL is required for digital products";
    }
    if (!formData.digital_file_type) {
      errors.digital_file_type = "File type is required for digital products";
    }
  }
  if (listing_type === LISTING_TYPES.SERVICE) {
    if (!formData.booking_duration_minutes) {
      errors.booking_duration_minutes =
        "Booking duration is required for services";
    }
  }

  return errors;
};

/**
 * Check if OAuth configuration is required and valid for online services
 * @param {Object} formData - The listing form data
 * @returns {Object} - Validation result with isValid and message
 */
export const validateOAuthForOnlineService = async (formData) => {
  // Only check for online services
  if (
    formData.listing_type !== LISTING_TYPES.SERVICE ||
    formData.is_online !== true
  ) {
    return { isValid: true, message: null };
  }

  try {
    // Check if user has valid OAuth tokens for supported platforms
    const response = await fetch("/api/vendor/oauth/validate", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      return {
        isValid: false,
        message:
          "Unable to verify OAuth connection. Please check your internet connection.",
      };
    }

    const data = await response.json();

    // Check if at least one platform is connected and valid
    const hasValidConnection =
      data.tokens &&
      Object.values(data.tokens).some(
        (token) => token && token.is_valid && !token.is_expired,
      );

    if (!hasValidConnection) {
      return {
        isValid: false,
        message:
          "You must connect a meeting platform (Zoom or Google Meet) to offer online services.",
      };
    }

    return { isValid: true, message: null };
  } catch (error) {
    console.error("OAuth validation error:", error);
    return {
      isValid: false,
      message: "Unable to verify OAuth connection. Please try again.",
    };
  }
};

/**
 * Async validation for listing form data (includes OAuth validation)
 * @param {Object} formData - The listing form data
 * @param {string} listingType - The type of listing
 * @returns {Promise<Object>} - Promise resolving to validation result
 */
export const validateListingFormAsync = async (
  formData,
  listingType = formData.listing_type,
) => {
  // First run synchronous validation
  const syncValidation = validateListingForm(formData, listingType);

  // If sync validation failed, return early
  if (!syncValidation.isValid) {
    return syncValidation;
  }

  const errors = { ...syncValidation.errors };
  let isValid = syncValidation.isValid;

  // For online services, validate OAuth connection
  if (listingType === LISTING_TYPES.SERVICE && formData.is_online === true) {
    try {
      const oauthValidation = await validateOAuthForOnlineService(formData);
      if (!oauthValidation.isValid) {
        errors.oauth_connection = oauthValidation.message;
        isValid = false;
      }
      // Remove the placeholder error if OAuth is valid
      delete errors.oauth_required;
    } catch (error) {
      console.error("OAuth validation error:", error);
      errors.oauth_connection =
        "Unable to verify OAuth connection. Please check your meeting platform connections.";
      isValid = false;
    }
  } else {
    // Remove OAuth placeholder error for non-online services
    delete errors.oauth_required;
  }

  return {
    isValid,
    errors,
    validFields: Object.keys(formData).filter((key) => !errors[key]),
  };
};

/**
 * Service type options for UI
 * @type {Array<{value: string, label: string, color: string, icon: string}>}
 */
export const SERVICE_TYPE_OPTIONS = [
  {
    value: SERVICE_TYPE.ONLINE,
    label: "Online Service",
    color: "blue",
    icon: "Globe",
  },
  {
    value: SERVICE_TYPE.HOME,
    label: "Home Service",
    color: "purple",
    icon: "Home",
  },
];

/**
 * Get service type display info
 * @param {string} type - Service type value
 * @returns {Object|null} Service type info or null
 */
export const getServiceTypeInfo = (type) => {
  return (
    SERVICE_TYPE_OPTIONS.find((serviceType) => serviceType.value === type) ||
    null
  );
};

/**
 * Validate and prepare category data for submission
 * @param {Array} categories - Array of {category_id, is_primary} objects
 * @returns {Object} Validation result with prepared data
 */
export const validateCategoryData = (categories) => {
  if (!Array.isArray(categories) || categories.length === 0) {
    return {
      isValid: true, // Categories are optional
      data: [],
      warning:
        "No categories selected. Adding categories improves discoverability.",
    };
  }

  // Ensure at most 10 categories
  if (categories.length > 10) {
    return {
      isValid: false,
      error: "Maximum 10 categories allowed per listing",
      data: categories.slice(0, 10),
    };
  }

  // Ensure exactly one primary category
  const primaryCategories = categories.filter((c) => c.is_primary);

  if (primaryCategories.length === 0 && categories.length > 0) {
    // Auto-set first category as primary
    const preparedCategories = categories.map((c, idx) => ({
      category_id: c.category_id,
      is_primary: idx === 0,
    }));
    return {
      isValid: true,
      data: preparedCategories,
      warning: "First category was automatically set as primary.",
    };
  }

  if (primaryCategories.length > 1) {
    // Keep only first primary, demote others
    let foundPrimary = false;
    const preparedCategories = categories.map((c) => {
      if (c.is_primary && !foundPrimary) {
        foundPrimary = true;
        return c;
      }
      return { ...c, is_primary: false };
    });
    return {
      isValid: true,
      data: preparedCategories,
      warning:
        "Only one primary category is allowed. Additional primaries were demoted.",
    };
  }

  return {
    isValid: true,
    data: categories,
  };
};

/**
 * Extract category IDs from category assignment data
 * @param {Array} categories - Array of category assignments
 * @returns {Array} Array of category IDs
 */
export const extractCategoryIds = (categories) => {
  if (!Array.isArray(categories)) return [];
  return categories.map((c) => c.category_id || c).filter(Boolean);
};

/**
 * Get the primary category from category assignments
 * @param {Array} categories - Array of category assignments
 * @returns {Object|null} Primary category assignment or null
 */
export const getPrimaryCategory = (categories) => {
  if (!Array.isArray(categories)) return null;
  return categories.find((c) => c.is_primary) || categories[0] || null;
};

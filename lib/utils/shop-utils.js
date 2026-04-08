/**
 * Shop Utilities
 * Helper functions for shop validation, formatting, and utility operations
 */
import { Store, Phone, Tag, Share2, DollarSign } from "lucide-react";

// Supported currencies for shops
export const SUPPORTED_CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
];

// Step configuration with proper validation requirements
export const SHOP_CREATION_STEPS = [
  {
    id: "basicInfo",
    title: "Basic Information",
    subtitle: "Tell us about your shop",
    icon: Store,
    description: "Shop name and description",
    color: "blue",
    required: true,
    fields: ["shop_name", "shop_description"],
  },
  {
    id: "contact",
    title: "Contact Details",
    subtitle: "How customers can reach you",
    icon: Phone,
    description: "Phone, email, and website",
    color: "green",
    required: true, // Changed to true - at least one contact method required
    fields: ["shop_phone_number", "shop_email", "website_url"],
  },
  {
    id: "categories",
    title: "Business Categories",
    subtitle: "What do you sell?",
    icon: Tag,
    description: "Select your business categories",
    color: "purple",
    required: false,
    fields: ["shop_categories"],
  },
  {
    id: "currency",
    title: "Currency Setting",
    subtitle: "Your pricing currency",
    icon: DollarSign,
    description: "Choose your shop currency",
    color: "yellow",
    required: false,
    fields: ["shop_currency"],
  },
  {
    id: "socialMedia",
    title: "Social Media",
    subtitle: "Connect your profiles",
    icon: Share2,
    description: "Link your social accounts (optional)",
    color: "pink",
    required: false,
    fields: ["social_links"],
  },
];

/**
 * Gets the currency symbol for a given currency code
 * @param {string} currencyCode - The currency code (e.g., 'INR', 'USD')
 * @returns {string} - The currency symbol (e.g., '₹', '$')
 */
export function getCurrencySymbol(currencyCode) {
  if (!currencyCode || typeof currencyCode !== "string") {
    return "₹"; // Default fallback
  }

  const currency = SUPPORTED_CURRENCIES.find(
    (curr) => curr.code.toLowerCase() === currencyCode.toLowerCase()
  );

  return currency ? currency.symbol : "₹"; // Default to INR symbol if not found
}

/**
 * Get currency name from code
 * @param {string} currencyCode - The currency code
 * @returns {string} - Currency name
 */
export function getCurrencyName(currencyCode) {
  if (!currencyCode || typeof currencyCode !== "string") {
    return "Indian Rupee";
  }

  const currency = SUPPORTED_CURRENCIES.find(
    (curr) => curr.code.toLowerCase() === currencyCode.toLowerCase()
  );

  return currency ? currency.name : "Indian Rupee";
}

// Common shop categories - expanded list
export const COMMON_SHOP_CATEGORIES = [
  "Fashion & Clothing",
  "Beauty & Cosmetics",
  "Jewelry & Accessories",
  "Home & Garden",
  "Health & Wellness",
  "Arts & Crafts",
  "Food & Beverages",
  "Electronics & Gadgets",
  "Books & Education",
  "Baby & Kids",
  "Sports & Fitness",
  "Travel & Tourism",
  "Services & Consulting",
  "Digital Products",
  "Photography",
  "Event Planning",
  "Pet Care & Supplies",
  "Automotive",
  "Music & Entertainment",
  "Handmade & Artisan",
  "Wedding & Party Supplies",
  "Office Supplies",
  "Toys & Games",
  "Furniture & Decor",
  "Vintage & Antiques",
  "Other",
];

/**
 * Validates shop data before submission
 * @param {Object} data - Shop data to validate
 * @returns {Object} - Validation result with isValid and errors
 */
export function validateShopData(data) {
  const errors = {};

  // Required field: shop_name
  if (!data.shop_name || typeof data.shop_name !== "string") {
    errors.shop_name = "Shop name is required";
  } else if (data.shop_name.trim().length < 2) {
    errors.shop_name = "Shop name must be at least 2 characters long";
  } else if (data.shop_name.trim().length > 200) {
    errors.shop_name = "Shop name must be less than 200 characters";
  }

  // At least one contact method required
  const hasEmail = data.shop_email && data.shop_email.trim();
  const hasPhone = data.shop_phone_number && data.shop_phone_number.trim();

  if (!hasEmail && !hasPhone) {
    errors.shop_contact =
      "Please provide either an email address or phone number";
  }

  // Optional field: shop_description
  if (data.shop_description && typeof data.shop_description !== "string") {
    errors.shop_description = "Shop description must be a string";
  } else if (data.shop_description && data.shop_description.length > 1000) {
    errors.shop_description =
      "Shop description must be less than 1000 characters";
  }

  // Optional field: website_url
  if (data.website_url) {
    if (typeof data.website_url !== "string") {
      errors.website_url = "Website URL must be a string";
    } else {
      const urlPattern = /^https?:\/\/.+/i;
      if (!urlPattern.test(data.website_url.trim())) {
        errors.website_url = "Website URL must start with http:// or https://";
      }
    }
  }

  // Optional field: shop_email
  if (data.shop_email) {
    if (typeof data.shop_email !== "string") {
      errors.shop_email = "Shop email must be a string";
    } else {
      const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
      if (!emailPattern.test(data.shop_email.trim())) {
        errors.shop_email = "Please enter a valid email address";
      } else if (data.shop_email.trim().length > 254) {
        errors.shop_email = "Email address is too long";
      }
    }
  }

  // Optional field: shop_phone_number
  if (data.shop_phone_number) {
    if (typeof data.shop_phone_number !== "string") {
      errors.shop_phone_number = "Phone number must be a string";
    } else {
      const phonePattern = /^\+[1-9]\d{6,14}$/;
      if (!phonePattern.test(data.shop_phone_number.trim())) {
        errors.shop_phone_number =
          "Please enter a valid phone number with country code (e.g., +914155552671)";
      }
    }
  }

  // Optional field: shop_currency
  if (data.shop_currency) {
    if (typeof data.shop_currency !== "string") {
      errors.shop_currency = "Shop currency must be a string";
    } else if (!/^[A-Z]{3}$/.test(data.shop_currency)) {
      errors.shop_currency =
        "Shop currency must be a 3-letter uppercase code (e.g., INR, USD)";
    } else {
      const validCurrencyCodes = SUPPORTED_CURRENCIES.map((c) => c.code);
      if (!validCurrencyCodes.includes(data.shop_currency)) {
        errors.shop_currency = "Unsupported currency code";
      }
    }
  }

  // Optional field: shop_categories
  if (data.shop_categories) {
    if (!Array.isArray(data.shop_categories)) {
      errors.shop_categories = "Shop categories must be an array";
    } else if (data.shop_categories.length > 5) {
      errors.shop_categories = "You can select up to 5 categories";
    } else if (
      data.shop_categories.some((cat) => typeof cat !== "string" || !cat.trim())
    ) {
      errors.shop_categories = "All categories must be non-empty strings";
    }
  }

  // Optional field: shop_hours
  if (
    data.shop_hours &&
    (typeof data.shop_hours !== "object" || Array.isArray(data.shop_hours))
  ) {
    errors.shop_hours = "Shop hours must be an object";
  }

  // Optional field: social_links
  if (
    data.social_links &&
    (typeof data.social_links !== "object" || Array.isArray(data.social_links))
  ) {
    errors.social_links = "Social links must be an object";
  }

  // Optional field: shop_metadata
  if (
    data.shop_metadata &&
    (typeof data.shop_metadata !== "object" ||
      Array.isArray(data.shop_metadata))
  ) {
    errors.shop_metadata = "Shop metadata must be an object";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Formats a shop object for frontend display
 * @param {Object} shop - Shop object from database
 * @returns {Object} - Formatted shop object
 */
export function formatShopForDisplay(shop) {
  if (!shop) return null;

  return {
    id: shop.id,
    userId: shop.user_id,
    name: shop.shop_name,
    description: shop.shop_description,
    logoUrl: shop.logo_url,
    websiteUrl: shop.website_url,
    phoneNumber: shop.shop_phone_number,
    email: shop.shop_email,
    address: shop.shop_address
      ? formatAddressForDisplay(shop.shop_address)
      : null,
    categories: shop.shop_categories || [],
    hours: shop.shop_hours || {},
    socialLinks: shop.social_links || {},
    currency: shop.shop_currency || "INR",
    metadata: shop.shop_metadata || {},
    isActive: shop.is_active,
    verified: shop.verified,
    createdAt: shop.created_at,
    updatedAt: shop.updated_at,
  };
}

/**
 * Formats address object for display
 * @param {Object} address - Address object from database
 * @returns {Object} - Formatted address object
 */
function formatAddressForDisplay(address) {
  if (!address) return null;

  return {
    id: address.id,
    line1: address.address_line_1,
    line2: address.address_line_2,
    city: address.city,
    state: address.state,
    postalCode: address.postal_code,
    country: address.country,
    type: address.address_type,
    label: address.address_label,
    isDefault: address.is_default,
  };
}

/**
 * Checks if a user is the owner of a shop
 * @param {Object} shop - Shop object
 * @param {string} userId - User ID to check
 * @returns {boolean} - True if user owns the shop
 */
export function isShopOwner(shop, userId) {
  if (!shop || !userId) return false;
  return shop.user_id === userId || shop.userId === userId;
}

/**
 * Formats shop hours for display
 * @param {Object} hours - Shop hours object
 * @returns {Array} - Formatted hours array
 */
export function formatShopHours(hours) {
  if (!hours || typeof hours !== "object") return [];

  const daysOfWeek = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ];

  return daysOfWeek.map((day) => ({
    day: day.charAt(0).toUpperCase() + day.slice(1),
    hours: hours[day] || "Closed",
    isOpen: Boolean(hours[day]),
  }));
}

/**
 * Validates and formats social links
 * @param {Object} socialLinks - Social links object
 * @returns {Object} - Validated social links
 */
export function validateSocialLinks(socialLinks) {
  if (!socialLinks || typeof socialLinks !== "object") return {};

  const validPlatforms = [
    "facebook",
    "instagram",
    "twitter",
    "linkedin",
    "youtube",
    "pinterest",
    "tiktok",
    "whatsapp",
  ];

  const formatted = {};

  Object.keys(socialLinks).forEach((platform) => {
    const normalizedPlatform = platform.toLowerCase();

    if (validPlatforms.includes(normalizedPlatform)) {
      const url = socialLinks[platform];

      if (url && typeof url === "string" && url.trim()) {
        // Ensure URL has protocol
        let formattedUrl = url.trim();
        if (
          !formattedUrl.startsWith("http://") &&
          !formattedUrl.startsWith("https://")
        ) {
          formattedUrl = "https://" + formattedUrl;
        }

        formatted[normalizedPlatform] = formattedUrl;
      }
    }
  });

  return formatted;
}

/**
 * Generates a shop slug from shop name
 * @param {string} shopName - Shop name
 * @returns {string} - URL-friendly slug
 */
export function generateShopSlug(shopName) {
  if (!shopName || typeof shopName !== "string") return "";

  return shopName
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with single
    .replace(/^-|-$/g, ""); // Remove leading/trailing hyphens
}

/**
 * Checks if shop is open based on current time and shop hours
 * @param {Object} shopHours - Shop hours object
 * @param {Date} [currentTime] - Current time (defaults to now)
 * @returns {Object} - Status object with isOpen and message
 */
export function isShopOpen(shopHours, currentTime = new Date()) {
  if (!shopHours || typeof shopHours !== "object") {
    return { isOpen: false, message: "Shop hours not available" };
  }

  const daysOfWeek = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];

  const currentDay = daysOfWeek[currentTime.getDay()];
  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;

  const todayHours = shopHours[currentDay];

  if (!todayHours || todayHours === "Closed") {
    return { isOpen: false, message: "Closed today" };
  }

  // Parse hours format "09:00-17:00"
  const hoursMatch = todayHours.match(/(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})/);

  if (!hoursMatch) {
    return { isOpen: false, message: "Invalid hours format" };
  }

  const [, openHour, openMinute, closeHour, closeMinute] = hoursMatch;
  const openTimeInMinutes = parseInt(openHour) * 60 + parseInt(openMinute);
  const closeTimeInMinutes = parseInt(closeHour) * 60 + parseInt(closeMinute);

  const isOpen =
    currentTimeInMinutes >= openTimeInMinutes &&
    currentTimeInMinutes <= closeTimeInMinutes;

  return {
    isOpen,
    message: isOpen ? "Open now" : `Opens at ${openHour}:${openMinute}`,
    todayHours,
  };
}

/**
 * Filters shops by categories
 * @param {Array} shops - Array of shops
 * @param {Array} categories - Categories to filter by
 * @returns {Array} - Filtered shops
 */
export function filterShopsByCategories(shops, categories) {
  if (
    !Array.isArray(shops) ||
    !Array.isArray(categories) ||
    categories.length === 0
  ) {
    return shops;
  }

  return shops.filter((shop) => {
    if (!shop.shop_categories || !Array.isArray(shop.shop_categories)) {
      return false;
    }

    return categories.some((category) =>
      shop.shop_categories.includes(category)
    );
  });
}

/**
 * Searches shops by name or description
 * @param {Array} shops - Array of shops
 * @param {string} searchTerm - Search term
 * @returns {Array} - Filtered shops
 */
export function searchShops(shops, searchTerm) {
  if (!Array.isArray(shops) || !searchTerm || typeof searchTerm !== "string") {
    return shops;
  }

  const term = searchTerm.toLowerCase().trim();

  return shops.filter((shop) => {
    const name = shop.shop_name?.toLowerCase() || "";
    const description = shop.shop_description?.toLowerCase() || "";
    const categories = shop.shop_categories?.join(" ").toLowerCase() || "";

    return (
      name.includes(term) ||
      description.includes(term) ||
      categories.includes(term)
    );
  });
}

/**
 * Sorts shops by specified criteria
 * @param {Array} shops - Array of shops
 * @param {string} sortBy - Sort criteria ('name', 'created_at', 'verified')
 * @param {string} order - Sort order ('asc', 'desc')
 * @returns {Array} - Sorted shops
 */
export function sortShops(shops, sortBy = "created_at", order = "desc") {
  if (!Array.isArray(shops)) return shops;

  const sortedShops = [...shops];

  sortedShops.sort((a, b) => {
    let aValue, bValue;

    switch (sortBy) {
      case "name":
        aValue = a.shop_name?.toLowerCase() || "";
        bValue = b.shop_name?.toLowerCase() || "";
        break;
      case "created_at":
        aValue = new Date(a.created_at || 0);
        bValue = new Date(b.created_at || 0);
        break;
      case "verified":
        aValue = a.verified ? 1 : 0;
        bValue = b.verified ? 1 : 0;
        break;
      default:
        return 0;
    }

    if (aValue < bValue) return order === "asc" ? -1 : 1;
    if (aValue > bValue) return order === "asc" ? 1 : -1;
    return 0;
  });

  return sortedShops;
}

/**
 * Get completion percentage for shop profile
 * @param {Object} shop - Shop object
 * @returns {number} - Completion percentage (0-100)
 */
export function getShopCompletionPercentage(shop) {
  if (!shop) return 0;

  const fields = [
    { key: "shop_name", weight: 20 },
    { key: "shop_description", weight: 15 },
    { key: "shop_email", weight: 10 },
    { key: "shop_phone_number", weight: 10 },
    { key: "logo_url", weight: 15 },
    { key: "shop_categories", weight: 10, isArray: true },
    { key: "website_url", weight: 5 },
    { key: "social_links", weight: 5, isObject: true },
    { key: "shop_hours", weight: 5, isObject: true },
    { key: "shop_address", weight: 5, isObject: true },
  ];

  let totalWeight = 0;
  let completedWeight = 0;

  fields.forEach((field) => {
    totalWeight += field.weight;
    const value = shop[field.key];

    if (field.isArray && Array.isArray(value) && value.length > 0) {
      completedWeight += field.weight;
    } else if (
      field.isObject &&
      value &&
      typeof value === "object" &&
      Object.keys(value).length > 0
    ) {
      completedWeight += field.weight;
    } else if (value && typeof value === "string" && value.trim()) {
      completedWeight += field.weight;
    }
  });

  return Math.round((completedWeight / totalWeight) * 100);
}

/**
 * Validates step data for multi-step form
 * @param {string} stepId - Step identifier
 * @param {Object} data - Step data to validate
 * @returns {Object} - Validation result
 */
export function validateShopStep(stepId, data) {
  const errors = {};

  const step = SHOP_CREATION_STEPS.find((s) => s.id === stepId);
  if (!step) {
    return { isValid: false, errors: { step: "Invalid step" } };
  }

  // Validate based on step
  switch (stepId) {
    case "basicInfo":
      if (!data.shop_name || !data.shop_name.trim()) {
        errors.shop_name = "Shop name is required";
      } else if (data.shop_name.trim().length < 2) {
        errors.shop_name = "Shop name must be at least 2 characters";
      } else if (data.shop_name.trim().length > 200) {
        errors.shop_name = "Shop name must be less than 200 characters";
      }

      if (data.shop_description && data.shop_description.length > 1000) {
        errors.shop_description =
          "Description must be less than 1000 characters";
      }
      break;

    case "contact":
      const hasEmail = data.shop_email && data.shop_email.trim();
      const hasPhone = data.shop_phone_number && data.shop_phone_number.trim();

      if (!hasEmail && !hasPhone) {
        errors.shop_contact =
          "Please provide either an email address or phone number";
      }

      if (hasEmail) {
        const emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
        if (!emailPattern.test(data.shop_email.trim())) {
          errors.shop_email = "Please enter a valid email address";
        }
      }

      if (hasPhone) {
        const phonePattern = /^\+[1-9]\d{6,14}$/;
        if (!phonePattern.test(data.shop_phone_number.trim())) {
          errors.shop_phone_number =
            "Please enter a valid phone number with country code";
        }
      }

      if (data.website_url && data.website_url.trim()) {
        const urlPattern = /^https?:\/\/.+/i;
        if (!urlPattern.test(data.website_url.trim())) {
          errors.website_url = "URL must start with http:// or https://";
        }
      }
      break;

    case "categories":
      if (data.shop_categories && Array.isArray(data.shop_categories)) {
        if (data.shop_categories.length > 5) {
          errors.shop_categories = "You can select up to 5 categories";
        }
      }
      break;

    case "currency":
      if (data.shop_currency) {
        const validCurrencyCodes = SUPPORTED_CURRENCIES.map((c) => c.code);
        if (!validCurrencyCodes.includes(data.shop_currency)) {
          errors.shop_currency = "Please select a valid currency";
        }
      }
      break;

    case "socialMedia":
      // Social media is optional, just validate URL format if provided
      if (data.social_links && typeof data.social_links === "object") {
        Object.entries(data.social_links).forEach(([platform, url]) => {
          if (url && url.trim()) {
            const urlPattern = /^https?:\/\/.+/i;
            if (!urlPattern.test(url.trim())) {
              errors[`social_links.${platform}`] =
                "URL must start with http:// or https://";
            }
          }
        });
      }
      break;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Format category name for display
 * @param {string} category - Category string
 * @returns {string} - Formatted category
 */
export function formatCategoryName(category) {
  if (!category || typeof category !== "string") return "";
  return category.trim();
}

/**
 * Get icon name for category
 * @param {string} category - Category name
 * @returns {string} - Icon name for the category
 */
export function getCategoryIcon(category) {
  const iconMap = {
    "Fashion & Clothing": "Shirt",
    "Beauty & Cosmetics": "Sparkles",
    "Jewelry & Accessories": "Gem",
    "Home & Garden": "Home",
    "Health & Wellness": "Heart",
    "Arts & Crafts": "Palette",
    "Food & Beverages": "Coffee",
    "Electronics & Gadgets": "Laptop",
    "Books & Education": "Book",
    "Baby & Kids": "Baby",
    "Sports & Fitness": "Dumbbell",
    "Travel & Tourism": "Plane",
    "Services & Consulting": "Briefcase",
    "Digital Products": "Download",
    Photography: "Camera",
    "Event Planning": "Calendar",
    "Pet Care & Supplies": "Paw",
    Automotive: "Car",
    "Music & Entertainment": "Music",
  };

  return iconMap[category] || "Tag";
}

/**
 * Profile Helper Functions for SHEconomy Platform
 * Contains utility functions for profile management, device tracking, and currency handling
 */

// Supported currencies with their symbols and names
export const SUPPORTED_CURRENCIES = {
  INR: { symbol: '₹', name: 'Indian Rupee' },
  USD: { symbol: '$', name: 'US Dollar' },
  EUR: { symbol: '€', name: 'Euro' },
  GBP: { symbol: '£', name: 'British Pound' },
  AUD: { symbol: 'A$', name: 'Australian Dollar' },
  CAD: { symbol: 'C$', name: 'Canadian Dollar' },
  SGD: { symbol: 'S$', name: 'Singapore Dollar' },
  AED: { symbol: 'د.إ', name: 'UAE Dirham' }
};

// Get device information for tracking
export const getDeviceInfo = () => {
  if (typeof window === 'undefined') return null;
  
  const navigator = window.navigator;
  const screen = window.screen;
  
  return {
    device: /Mobi|Android/i.test(navigator.userAgent) ? 'mobile' : 
            /Tablet|iPad/i.test(navigator.userAgent) ? 'tablet' : 'desktop',
    os: getOperatingSystem(),
    browser: getBrowserInfo(),
    screen_resolution: `${screen.width}x${screen.height}`,
    user_agent: navigator.userAgent,
    language: navigator.language || navigator.languages[0],
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  };
};

// Get operating system information
const getOperatingSystem = () => {
  if (typeof window === 'undefined') return 'Unknown';
  
  const userAgent = window.navigator.userAgent;
  const platform = window.navigator.platform;
  
  if (/Win/i.test(platform)) return 'Windows';
  if (/Mac/i.test(platform)) return 'macOS';
  if (/Linux/i.test(platform)) return 'Linux';
  if (/Android/i.test(userAgent)) return 'Android';
  if (/iOS|iPhone|iPad|iPod/i.test(userAgent)) return 'iOS';
  
  return 'Unknown';
};

// Get browser information
const getBrowserInfo = () => {
  if (typeof window === 'undefined') return 'Unknown';
  
  const userAgent = window.navigator.userAgent;
  
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
  if (userAgent.includes('Edge')) return 'Edge';
  if (userAgent.includes('Opera')) return 'Opera';
  
  return 'Unknown';
};

// Get user's location information (requires user consent)
export const getLocationInfo = async () => {
  if (typeof window === 'undefined') return null;
  
  try {
    // Try to get location from browser API
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        timeout: 10000,
        enableHighAccuracy: false
      });
    });
    
    // Try to get city/country from coordinates using a free API
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${position.coords.latitude}&longitude=${position.coords.longitude}&localityLanguage=en`
    );
    
    if (response.ok) {
      const data = await response.json();
      return {
        city: data.city || data.locality || 'Unknown',
        country: data.countryName || 'Unknown',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        coordinates: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }
      };
    }
  } catch (error) {
    console.warn('Could not get location:', error);
  }
  
  // Fallback to timezone-based location
  return {
    city: 'Unknown',
    country: 'Unknown',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  };
};

// Calculate profile completion percentage client-side
export const calculateProfileCompletion = (profile) => {
  if (!profile) return 0;
  
  const requiredFields = [
    'first_name',
    'last_name', 
    'username',
    'bio',
    'phone',
    'city',
    'state',
    'preferred_currency'
  ];
    const vendorFields = [
    // Note: Vendor business fields are now in the shops table
    // This function should ideally call a database function to get completion
    // For now, we'll use basic completion without business fields
  ];
  
  let completedFields = 0;
  let totalFields = requiredFields.length;
  
  // Check required fields
  requiredFields.forEach(field => {
    if (profile[field] && profile[field].toString().trim() !== '') {
      completedFields++;
    }
  });
  
  // Check vendor-specific fields if user is a vendor
  if (profile.role === 'V') {
    totalFields += vendorFields.length;
    vendorFields.forEach(field => {
      if (profile[field] && profile[field].toString().trim() !== '') {
        completedFields++;
      }
    });
  }
  
  // Bonus points for optional fields
  if (profile.avatar_url) completedFields += 0.5;
  if (profile.address_line_1) completedFields += 0.5;
  
  return Math.min(100, Math.round((completedFields / totalFields) * 100));
};

// Format currency with proper symbol
export const formatCurrency = (amount, currency = 'INR') => {
  const currencyInfo = SUPPORTED_CURRENCIES[currency];
  if (!currencyInfo) return `${amount}`;
  
  // Format number with proper locale
  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  
  return formatter.format(amount);
};

// Get currency symbol
export const getCurrencySymbol = (currency = 'INR') => {
  return SUPPORTED_CURRENCIES[currency]?.symbol || currency;
};

// Validate profile data before submission
export const validateProfileData = (profileData) => {
  const errors = {};
  
  // Required field validation
  if (!profileData.first_name?.trim()) {
    errors.first_name = 'First name is required';
  }
  
  if (!profileData.last_name?.trim()) {
    errors.last_name = 'Last name is required';
  }
  
  if (!profileData.username?.trim()) {
    errors.username = 'Username is required';
  } else if (profileData.username.length < 3) {
    errors.username = 'Username must be at least 3 characters';
  } else if (!/^[a-zA-Z0-9_]+$/.test(profileData.username)) {
    errors.username = 'Username can only contain letters, numbers, and underscores';
  }
  
  // Phone validation
  if (profileData.phone && !/^\+?[\d\s\-\(\)]+$/.test(profileData.phone)) {
    errors.phone = 'Please enter a valid phone number';
  }
  
  // Currency validation
  if (profileData.preferred_currency && !SUPPORTED_CURRENCIES[profileData.preferred_currency]) {
    errors.preferred_currency = 'Please select a valid currency';
  }
    // Vendor-specific validation
  // Note: Business validation is now handled in the shops table
  // Users can become vendors first, then create their business profile separately
  if (profileData.role === 'V') {
    // No longer require business fields in profile - they go in shops table
    // Users will be prompted to complete business setup after role change
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Check if user has platform access based on gender and role
export const checkPlatformAccess = (profile, feature) => {
  if (!profile) return false;
  
  // Admin has access to everything
  if (profile.role === 'A') return true;
  
  // Define features that require female users
  const femaleOnlyFeatures = [
    'vendor_registration',
    'community_posts',
    'mentorship_program',
    'exclusive_deals'
  ];
  
  // Features that males can access
  const maleAccessibleFeatures = [
    'browse_products',
    'read_reviews',
    'customer_support',
    'basic_shopping'
  ];
  
  // Check access based on gender and feature
  if (femaleOnlyFeatures.includes(feature)) {
    return profile.is_female === true;
  }
  
  if (maleAccessibleFeatures.includes(feature)) {
    return true; // Both male and female can access
  }
  
  // Default: female users get access, males don't
  return profile.is_female === true;
};

// Generate profile completion suggestions
export const getProfileCompletionSuggestions = (profile) => {
  const suggestions = [];
  
  if (!profile.avatar_url) {
    suggestions.push({
      field: 'avatar_url',
      message: 'Add a profile picture to make your profile more personal',
      priority: 'high'
    });
  }
  
  if (!profile.bio) {
    suggestions.push({
      field: 'bio',
      message: 'Write a bio to tell others about yourself',
      priority: 'medium'
    });
  }
  
  if (!profile.phone) {
    suggestions.push({
      field: 'phone',
      message: 'Add your phone number for better communication',
      priority: 'high'
    });
  }
  
  if (!profile.city || !profile.state) {
    suggestions.push({
      field: 'location',
      message: 'Add your location to connect with nearby users',
      priority: 'medium'
    });
  }
  
  if (profile.role === 'V') {
    if (!profile.business_verified) {
      suggestions.push({
        field: 'business_verification',
        message: 'Complete business verification to gain customer trust',
        priority: 'high'
      });
    }
    
    if (!profile.business_description) {
      suggestions.push({
        field: 'business_description',
        message: 'Add a business description to attract more customers',
        priority: 'medium'
      });
    }
  }
  
  return suggestions.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
};

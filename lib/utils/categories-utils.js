/**
 * Categories Utility Functions
 * Helper functions for category operations and transformations
 * Follows SHEconomy coding standards with max 20 lines per function
 */

/**
 * Generate SEO-friendly name from category name
 * @param {string} categoryName - Original category name
 * @returns {string} SEO-friendly name
 */
export const generateSeoName = (categoryName) => {
  if (!categoryName || typeof categoryName !== "string") return "";

  return categoryName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, "") // Remove special characters
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with single
    .replace(/^-|-$/g, "") // Remove leading/trailing hyphens
    .substring(0, 50); // Limit length
};

/**
 * Build hierarchy path string from category path array
 * @param {Array} pathArray - Array of category objects in hierarchy order
 * @returns {string} Hierarchy path string
 */
export const buildHierarchyPath = (pathArray) => {
  if (!Array.isArray(pathArray) || pathArray.length === 0) return "";

  return pathArray
    .map((category) => category.category_id || category.id)
    .join("/");
};

/**
 * Extract category level from hierarchy path
 * @param {string} hierarchyPath - Hierarchy path string
 * @returns {number} Category level (depth)
 */
export const extractCategoryLevel = (hierarchyPath) => {
  if (!hierarchyPath || typeof hierarchyPath !== "string") return 0;

  const segments = hierarchyPath.split("/").filter(Boolean);
  return Math.max(0, segments.length - 1);
};

/**
 * Build breadcrumb navigation from category path
 * @param {Array} categoryPath - Array of category objects from root to current
 * @returns {Array} Breadcrumb items with name, url, and level
 */
export const buildBreadcrumb = (categoryPath) => {
  if (!Array.isArray(categoryPath)) return [];

  return categoryPath.map((category, index) => ({
    id: category.category_id,
    name: category.category,
    seoName: category.seo_name,
    url: `/categories/${category.seo_name || category.category_id}`,
    level: index,
    isLast: index === categoryPath.length - 1,
  }));
};

/**
 * Transform flat categories array into nested tree structure
 * @param {Array} categories - Flat array of categories
 * @param {string|null} parentId - Parent ID for root level (null for top level)
 * @returns {Array} Nested tree structure
 */
export const buildCategoryTree = (categories, parentId = null) => {
  if (!Array.isArray(categories)) return [];

  return categories
    .filter((category) => category.parent_id === parentId)
    .map((category) => ({
      ...category,
      children: buildCategoryTree(categories, category.category_id),
    }))
    .sort((a, b) => (a.position || 0) - (b.position || 0));
};

/**
 * Flatten nested category tree into array
 * @param {Array} categoryTree - Nested category tree
 * @param {number} currentLevel - Current depth level
 * @returns {Array} Flattened categories with level information
 */
export const flattenCategoryTree = (categoryTree, currentLevel = 0) => {
  if (!Array.isArray(categoryTree)) return [];

  const flattened = [];

  categoryTree.forEach((category) => {
    const { children, ...categoryData } = category;

    flattened.push({
      ...categoryData,
      level: currentLevel,
      hasChildren: Array.isArray(children) && children.length > 0,
    });

    if (children && children.length > 0) {
      flattened.push(...flattenCategoryTree(children, currentLevel + 1));
    }
  });

  return flattened;
};

/**
 * Find category by ID in nested tree structure
 * @param {Array} categoryTree - Nested category tree
 * @param {string} categoryId - Category ID to find
 * @returns {Object|null} Found category or null
 */
export const findCategoryInTree = (categoryTree, categoryId) => {
  if (!Array.isArray(categoryTree) || !categoryId) return null;

  for (const category of categoryTree) {
    if (category.category_id === categoryId) {
      return category;
    }

    if (category.children && category.children.length > 0) {
      const found = findCategoryInTree(category.children, categoryId);
      if (found) return found;
    }
  }

  return null;
};

/**
 * Get all parent category IDs for a given category
 * @param {Array} categories - Flat categories array
 * @param {string} categoryId - Category ID
 * @returns {Array} Array of parent category IDs from root to direct parent
 */
export const getCategoryParents = (categories, categoryId) => {
  if (!Array.isArray(categories) || !categoryId) return [];

  const parents = [];
  let currentCategory = categories.find((c) => c.category_id === categoryId);

  while (currentCategory && currentCategory.parent_id) {
    parents.unshift(currentCategory.parent_id);
    currentCategory = categories.find(
      (c) => c.category_id === currentCategory.parent_id
    );
  }

  return parents;
};

/**
 * Get all descendant category IDs for a given category
 * @param {Array} categories - Flat categories array
 * @param {string} categoryId - Parent category ID
 * @returns {Array} Array of descendant category IDs
 */
export const getCategoryDescendants = (categories, categoryId) => {
  if (!Array.isArray(categories) || !categoryId) return [];

  const descendants = [];
  const directChildren = categories.filter((c) => c.parent_id === categoryId);

  directChildren.forEach((child) => {
    descendants.push(child.category_id);
    descendants.push(...getCategoryDescendants(categories, child.category_id));
  });

  return descendants;
};

/**
 * Validate category hierarchy for circular references
 * @param {Array} categories - Categories array
 * @param {string} categoryId - Category being moved
 * @param {string} newParentId - New parent ID
 * @returns {Object} Validation result with isValid boolean and reason
 */
export const validateCategoryHierarchy = (
  categories,
  categoryId,
  newParentId
) => {
  if (!newParentId) return { isValid: true }; // Moving to root is always valid

  if (categoryId === newParentId) {
    return { isValid: false, reason: "Category cannot be its own parent" };
  }

  // Check if new parent is a descendant of current category
  const descendants = getCategoryDescendants(categories, categoryId);
  if (descendants.includes(newParentId)) {
    return { isValid: false, reason: "Cannot move category to its descendant" };
  }

  // Check if new parent exists
  const parentExists = categories.some((c) => c.category_id === newParentId);
  if (!parentExists) {
    return { isValid: false, reason: "Parent category does not exist" };
  }

  return { isValid: true };
};

/**
 * Calculate category depth in hierarchy
 * @param {Array} categories - Categories array
 * @param {string} categoryId - Category ID
 * @returns {number} Depth level (0 for root categories)
 */
export const calculateCategoryDepth = (categories, categoryId) => {
  const parents = getCategoryParents(categories, categoryId);
  return parents.length;
};

/**
 * Sort categories by hierarchy position and name
 * @param {Array} categories - Categories to sort
 * @returns {Array} Sorted categories
 */
export const sortCategoriesHierarchically = (categories) => {
  if (!Array.isArray(categories)) return [];

  return [...categories].sort((a, b) => {
    // First sort by level
    if (a.level !== b.level) {
      return a.level - b.level;
    }

    // Then by position
    if (a.position !== b.position) {
      return (a.position || 0) - (b.position || 0);
    }

    // Finally by name
    return a.category.localeCompare(b.category);
  });
};

/**
 * Filter categories by search term
 * @param {Array} categories - Categories to filter
 * @param {string} searchTerm - Search term
 * @returns {Array} Filtered categories
 */
export const filterCategoriesBySearch = (categories, searchTerm) => {
  if (!Array.isArray(categories) || !searchTerm) return categories;

  const term = searchTerm.toLowerCase().trim();
  if (!term) return categories;

  return categories.filter(
    (category) =>
      category.category.toLowerCase().includes(term) ||
      (category.description &&
        category.description.toLowerCase().includes(term)) ||
      (category.seo_name && category.seo_name.toLowerCase().includes(term))
  );
};

/**
 * Group categories by level
 * @param {Array} categories - Categories to group
 * @returns {Object} Categories grouped by level
 */
export const groupCategoriesByLevel = (categories) => {
  if (!Array.isArray(categories)) return {};

  return categories.reduce((groups, category) => {
    const level = category.level || 0;
    if (!groups[level]) {
      groups[level] = [];
    }
    groups[level].push(category);
    return groups;
  }, {});
};

/**
 * Generate category URL from SEO name or ID
 * @param {Object} category - Category object
 * @param {string} baseUrl - Base URL for categories
 * @returns {string} Complete category URL
 */
export const generateCategoryUrl = (category, baseUrl = "/categories") => {
  if (!category) return baseUrl;

  const identifier = category.seo_name || category.category_id;
  return `${baseUrl}/${identifier}`;
};

/**
 * Extract meta information for SEO
 * @param {Object} category - Category object
 * @param {Object} options - SEO options
 * @returns {Object} SEO meta information
 */
export const extractCategorySeoMeta = (category, options = {}) => {
  if (!category) return {};

  const { siteName = "SHEconomy", baseUrl = "https://sheconomy.com" } = options;

  return {
    title: category.page_title || `${category.category} - ${siteName}`,
    description:
      category.meta_description ||
      category.description ||
      `Shop ${category.category} products on ${siteName}`,
    keywords: category.meta_keywords || category.category,
    canonical: `${baseUrl}/categories/${
      category.seo_name || category.category_id
    }`,
    openGraph: {
      title: category.page_title || category.category,
      description: category.meta_description || category.description,
      type: "website",
      url: `${baseUrl}/categories/${category.seo_name || category.category_id}`,
      image: category.main_pair?.detailed?.url || category.main_pair?.icon,
    },
  };
};

/**
 * Validate category data structure
 * @param {Object} category - Category object to validate
 * @returns {Object} Validation result
 */
export const validateCategoryStructure = (category) => {
  const errors = [];

  if (!category) {
    return { isValid: false, errors: ["Category object is required"] };
  }

  if (!category.category || typeof category.category !== "string") {
    errors.push("Category name is required and must be a string");
  }

  if (category.category && category.category.length > 200) {
    errors.push("Category name must be less than 200 characters");
  }

  if (category.description && category.description.length > 1000) {
    errors.push("Description must be less than 1000 characters");
  }

  if (
    category.level !== undefined &&
    (typeof category.level !== "number" || category.level < 0)
  ) {
    errors.push("Level must be a non-negative number");
  }

  if (
    category.position !== undefined &&
    (typeof category.position !== "number" || category.position < 0)
  ) {
    errors.push("Position must be a non-negative number");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Transform category data for API submission
 * @param {Object} category - Category data
 * @returns {Object} Transformed category data
 */
export const transformCategoryForApi = (category) => {
  if (!category) return null;

  return {
    ...category,
    // Ensure required fields
    category: category.category?.trim(),
    description: category.description?.trim() || null,
    position: category.position || 0,
    status: category.status || "A",
    lang_code: category.lang_code || "en",

    // Transform JSONB fields
    main_pair: category.main_pair || {},
    category_meta: category.category_meta || {},

    // Generate SEO name if not provided
    seo_name: category.seo_name || generateSeoName(category.category),

    // Add timestamp for CS-Cart compatibility
    timestamp: Math.floor(Date.now() / 1000),
  };
};

export default {
  generateSeoName,
  buildHierarchyPath,
  extractCategoryLevel,
  buildBreadcrumb,
  buildCategoryTree,
  flattenCategoryTree,
  findCategoryInTree,
  getCategoryParents,
  getCategoryDescendants,
  validateCategoryHierarchy,
  calculateCategoryDepth,
  sortCategoriesHierarchically,
  filterCategoriesBySearch,
  groupCategoriesByLevel,
  generateCategoryUrl,
  extractCategorySeoMeta,
  validateCategoryStructure,
  transformCategoryForApi,
};

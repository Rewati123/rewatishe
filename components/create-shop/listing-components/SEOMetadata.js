"use client";

import React, { useEffect } from "react";

/**
 * SEOMetadata Component
 * SEO and metadata fields for listings
 */
const SEOMetadata = ({
  formData,
  onFieldChange,
  onFieldsChange,
  validationErrors = {},
  isDisabled = false,
}) => {
  const handleChange = (field, value) => {
    onFieldChange(field, value);
  };

  // Auto-generate slug from title
  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, "-")
      .substring(0, 50);
  };

  // Auto-update slug when title changes (if slug is empty)
  useEffect(() => {
    if (formData.title && !formData.slug) {
      const autoSlug = generateSlug(formData.title);
      handleChange("slug", autoSlug);
    }
  }, [formData.title, formData.slug, handleChange]);

  // Auto-generate meta title from title (if empty)
  useEffect(() => {
    if (formData.title && !formData.meta_title) {
      handleChange("meta_title", formData.title.substring(0, 60));
    }
  }, [formData.title, formData.meta_title, handleChange]);

  return (
    <div className="space-y-6">
      {/* URL Slug */}
      <div>
        <label
          htmlFor="slug"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          URL Slug
        </label>
        <div className="flex">
          <span className="inline-flex items-center px-3 py-3 border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm rounded-l-lg">
            /product/
          </span>
          <input
            type="text"
            id="slug"
            value={formData.slug || ""}
            onChange={(e) => handleChange("slug", e.target.value)}
            placeholder="product-name"
            disabled={isDisabled}
            className={`flex-1 px-4 py-3 border rounded-r-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
              validationErrors.slug
                ? "border-red-300 bg-red-50"
                : "border-gray-300"
            }`}
            maxLength={50}
          />
        </div>
        {validationErrors.slug && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.slug}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          URL-friendly version of your listing title. Auto-generated from title
          if left empty.
        </p>
      </div>

      {/* Meta Title */}
      <div>
        <label
          htmlFor="meta_title"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          SEO Title
        </label>
        <input
          type="text"
          id="meta_title"
          value={formData.meta_title || ""}
          onChange={(e) => handleChange("meta_title", e.target.value)}
          placeholder="SEO-optimized title for search engines"
          disabled={isDisabled}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.meta_title
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
          maxLength={60}
        />
        {validationErrors.meta_title && (
          <p className="mt-1 text-sm text-red-600">
            {validationErrors.meta_title}
          </p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          {(formData.meta_title || "").length}/60 characters. This appears in
          search engine results.
        </p>
      </div>

      {/* Meta Description */}
      <div>
        <label
          htmlFor="meta_description"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          SEO Description
        </label>
        <textarea
          id="meta_description"
          rows={3}
          value={formData.meta_description || ""}
          onChange={(e) => handleChange("meta_description", e.target.value)}
          placeholder="Compelling description that appears in search results..."
          disabled={isDisabled}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none ${
            validationErrors.meta_description
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
          maxLength={160}
        />
        {validationErrors.meta_description && (
          <p className="mt-1 text-sm text-red-600">
            {validationErrors.meta_description}
          </p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          {(formData.meta_description || "").length}/160 characters. This
          appears below the title in search results.
        </p>
      </div>

      {/* Search Keywords */}
      <div>
        <label
          htmlFor="search_keywords"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Search Keywords
        </label>
        <input
          type="text"
          id="search_keywords"
          value={formData.listing_metadata?.search_keywords || ""}
          onChange={(e) =>
            handleChange("listing_metadata", {
              ...formData.listing_metadata,
              search_keywords: e.target.value,
            })
          }
          placeholder="keyword1, keyword2, keyword3"
          disabled={isDisabled}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
        />
        <p className="mt-1 text-sm text-gray-500">
          Keywords that customers might use to find this product (separate with
          commas)
        </p>
      </div>

      {/* SEO Settings */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="text-sm font-medium text-gray-700 mb-3">SEO Settings</h3>
        <div className="space-y-3">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="index_listing"
              checked={formData.listing_metadata?.index_listing !== false}
              onChange={(e) =>
                handleChange("listing_metadata", {
                  ...formData.listing_metadata,
                  index_listing: e.target.checked,
                })
              }
              disabled={isDisabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label
              htmlFor="index_listing"
              className="ml-2 text-sm text-gray-700"
            >
              Allow search engines to index this listing
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="featured_snippet"
              checked={formData.listing_metadata?.featured_snippet || false}
              onChange={(e) =>
                handleChange("listing_metadata", {
                  ...formData.listing_metadata,
                  featured_snippet: e.target.checked,
                })
              }
              disabled={isDisabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label
              htmlFor="featured_snippet"
              className="ml-2 text-sm text-gray-700"
            >
              Optimize for featured snippets
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="social_sharing"
              checked={formData.listing_metadata?.social_sharing !== false}
              onChange={(e) =>
                handleChange("listing_metadata", {
                  ...formData.listing_metadata,
                  social_sharing: e.target.checked,
                })
              }
              disabled={isDisabled}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
            />
            <label
              htmlFor="social_sharing"
              className="ml-2 text-sm text-gray-700"
            >
              Enable social media sharing
            </label>
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-blue-50 p-4 rounded-lg">
        <h4 className="text-sm font-medium text-blue-800 mb-2">
          Search Engine Preview
        </h4>
        <div className="bg-white p-3 rounded border">
          <div className="text-blue-600 text-lg hover:underline cursor-pointer">
            {formData.meta_title ||
              formData.title ||
              "Your listing title will appear here"}
          </div>
          <div className="text-green-600 text-sm">
            yoursite.com/product/{formData.slug || "your-product-slug"}
          </div>
          <div className="text-gray-600 text-sm mt-1">
            {formData.meta_description ||
              "Your SEO description will appear here..."}
          </div>
        </div>
      </div>

      {/* SEO Tips */}
      <div className="bg-yellow-50 p-4 rounded-lg">
        <h4 className="text-sm font-medium text-yellow-800 mb-2">SEO Tips</h4>
        <ul className="text-sm text-yellow-700 space-y-1">
          <li>• Include your main keyword in the title and description</li>
          <li>• Write compelling meta descriptions that encourage clicks</li>
          <li>• Use relevant keywords naturally in your content</li>
          <li>• Keep URLs short and descriptive</li>
          <li>• Add alt text to all your images</li>
        </ul>
      </div>
    </div>
  );
};

export default SEOMetadata;

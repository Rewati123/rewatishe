"use client";

import React, { useState, useCallback } from "react";
import {
  Image as ImageIcon,
  AlertTriangle,
  CheckCircle,
  Upload,
  X,
  Star,
  Info,
} from "lucide-react";

// Get image dimensions from file
const getImageDimensions = (file) => {
  return new Promise((resolve) => {
    const img = new window.Image(); // Use window.Image to avoid conflict with Lucide React Image
    const objectUrl = URL.createObjectURL(file);

    img.onload = function () {
      URL.revokeObjectURL(objectUrl);
      resolve({
        width: this.naturalWidth,
        height: this.naturalHeight,
      });
    };

    img.onerror = function () {
      URL.revokeObjectURL(objectUrl);
      resolve({
        width: null,
        height: null,
      });
    };

    img.src = objectUrl;
  });
};

// Generate smart alt text suggestion
const generateAltTextSuggestion = (index, title, listingType) => {
  const productTitle = title || "Product";
  const type = listingType || "product";

  if (index === 0) {
    return `${productTitle} - Main ${type} image`;
  }

  const viewTypes = [
    "side view",
    "back view",
    "detail view",
    "in use",
    "close-up",
    "alternative angle",
  ];
  const randomView = viewTypes[index % viewTypes.length];

  return `${productTitle} - ${randomView}`;
};

/**
 * ListingImages Component
 * Image upload and management for listings
 */
const ListingImages = ({
  formData,
  onFieldChange,
  onFieldsChange,
  validationErrors = {},
  isDisabled = false,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [focusedInput, setFocusedInput] = useState(null); // Track which input is focused

  const handleChange = (field, value) => {
    onFieldChange(field, value);
  };
  const getGridColumns = () => {
    if (images.length <= 2) return "grid-cols-1 sm:grid-cols-2";
    if (images.length <= 4) return "grid-cols-1 sm:grid-cols-2 md:grid-cols-3";
    return "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4";
  };
  // Handle file upload
  const handleFileUpload = useCallback(
    async (files) => {
      if (!files || files.length === 0) return;

      setUploadingImages(true);

      try {
        const currentImages = formData.listing_metadata?.images || [];
        const newImages = [];

        for (const file of files) {
          // Validate file type
          if (!file.type.startsWith("image/")) {
            console.warn("Skipping non-image file:", file.name);
            continue;
          }

          // Validate file size (max 5MB)
          if (file.size > 5 * 1024 * 1024) {
            console.warn("File too large:", file.name);
            continue;
          } // Create file preview
          const imageUrl = URL.createObjectURL(file);

          // Get image dimensions
          const dimensions = await getImageDimensions(file);
          newImages.push({
            id: `temp_${Date.now()}_${Math.random()}`,
            file,
            url: imageUrl,
            alt: generateAltTextSuggestion(
              currentImages.length + newImages.length,
              formData.title,
              formData.listing_type
            ),
            is_primary: currentImages.length === 0 && newImages.length === 0,
            display_order: currentImages.length + newImages.length,
            width: dimensions.width,
            height: dimensions.height,
          });
        }

        if (newImages.length > 0) {
          handleChange("listing_metadata", {
            ...formData.listing_metadata,
            images: [...currentImages, ...newImages],
          });
        }
      } catch (error) {
        console.error("Error uploading images:", error);
      } finally {
        setUploadingImages(false);
      }
    },
    [
      formData.listing_metadata,
      formData.title,
      formData.listing_type,
      handleChange,
    ]
  );

  // Handle drag and drop
  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragOver(false);

      const files = Array.from(e.dataTransfer.files);
      handleFileUpload(files);
    },
    [handleFileUpload]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  // Handle file input change
  const handleFileInputChange = useCallback(
    (e) => {
      const files = Array.from(e.target.files || []);
      handleFileUpload(files);
    },
    [handleFileUpload]
  );

  // Remove image
  const removeImage = useCallback(
    (imageId) => {
      const currentImages = formData.listing_metadata?.images || [];
      const updatedImages = currentImages.filter((img) => img.id !== imageId);

      // Update display order
      const reorderedImages = updatedImages.map((img, index) => ({
        ...img,
        display_order: index,
        is_primary: index === 0,
      }));

      handleChange("listing_metadata", {
        ...formData.listing_metadata,
        images: reorderedImages,
      });
    },
    [formData.listing_metadata, handleChange]
  );

  // Set primary image
  const setPrimaryImage = useCallback(
    (imageId) => {
      const currentImages = formData.listing_metadata?.images || [];
      const updatedImages = currentImages.map((img) => ({
        ...img,
        is_primary: img.id === imageId,
      }));

      handleChange("listing_metadata", {
        ...formData.listing_metadata,
        images: updatedImages,
      });
    },
    [formData.listing_metadata, handleChange]
  );

  // Update image alt text
  const updateImageAlt = useCallback(
    (imageId, alt) => {
      const currentImages = formData.listing_metadata?.images || [];
      const updatedImages = currentImages.map((img) =>
        img.id === imageId ? { ...img, alt } : img
      );

      handleChange("listing_metadata", {
        ...formData.listing_metadata,
        images: updatedImages,
      });
    },
    [formData.listing_metadata, handleChange]
  );

  const images = formData.listing_metadata?.images || [];

  return (
    <div className="space-y-6">
      {/* Images Requirement Notice */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <AlertTriangle className="h-5 w-5 text-blue-400" />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              Images Required
            </h3>
            <p className="mt-1 text-sm text-blue-700">
              At least one image is required to publish your listing. Please
              upload images in the Images section below.
            </p>
          </div>
        </div>
      </div>

      {/* Upload Area */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Product Images
        </label>

        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors duration-200 ${
            dragOver
              ? "border-blue-400 bg-blue-50"
              : validationErrors.images
              ? "border-red-300 bg-red-50"
              : "border-gray-300 hover:border-gray-400"
          }`}
        >
          <div className="space-y-4">
            <div className="flex justify-center">
              <ImageIcon className="w-12 h-12 text-gray-400" />
            </div>

            <div>
              <p className="text-lg font-medium text-gray-700">
                {dragOver ? "Drop images here" : "Add product images"}
              </p>
              <p className="text-sm text-gray-500">
                Drag and drop or click to select files
              </p>
            </div>

            <div>
              <label
                htmlFor="image-upload"
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-4 h-4 mr-2" />
                {uploadingImages ? "Uploading..." : "Select Images"}
              </label>
              <input
                id="image-upload"
                type="file"
                multiple
                accept="image/*"
                onChange={handleFileInputChange}
                disabled={isDisabled || uploadingImages}
                className="hidden"
              />
            </div>

            <p className="text-xs text-gray-400">
              Supports JPG, PNG, GIF up to 5MB each. First image will be the
              main image.
            </p>
          </div>
        </div>

        {validationErrors.images && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.images}</p>
        )}
      </div>

      {/* Image Preview and Management */}
      {images.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-3">
            Uploaded Images ({images.length})
          </h3>

          <div className={`grid ${getGridColumns()} gap-4 p-4`}>
            {images.map((image, index) => (
              <div
                key={image.id}
                className={`relative group rounded-lg overflow-hidden transition-all duration-200 shadow-sm hover:shadow-md ${
                  image.is_primary
                    ? "ring-2 ring-blue-500"
                    : "border border-gray-200"
                }`}
              >
                {/* Image with aspect ratio maintained */}
                <div className="relative pt-[100%] bg-gray-100">
                  <img
                    src={image.url}
                    alt={image.alt || `Image ${index + 1}`}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                {/* Primary Badge */}
                {image.is_primary && (
                  <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full flex items-center shadow-md">
                    <Star className="w-3 h-3 mr-1" />
                    Main
                  </div>
                )}

                {/* Dimensions Badge */}
                {image.width && image.height && (
                  <div className="absolute top-2 right-2 bg-gray-800/90 text-white text-xs px-2 py-1 rounded-full">
                    {image.width}×{image.height}
                  </div>
                )}

                {/* Floating Action Buttons */}
                <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  {!image.is_primary && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPrimaryImage(image.id);
                      }}
                      className="bg-white/90 hover:bg-white text-gray-700 p-1.5 rounded-full shadow-md hover:shadow-lg transition-all"
                      title="Set as main image"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(image.id);
                    }}
                    className="bg-red-500/90 hover:bg-red-500 text-white p-1.5 rounded-full shadow-md hover:shadow-lg transition-all"
                    title="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Alt Text Input */}
                <div className="p-3 bg-white border-t border-gray-100">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Image Description
                    {(!image.alt || image.alt.trim().length < 10) && (
                      <AlertTriangle className="w-3 h-3 text-orange-500 inline ml-1" />
                    )}
                  </label>
                  <textarea
                    value={image.alt || ""}
                    onChange={(e) => updateImageAlt(image.id, e.target.value)}
                    onFocus={() => setFocusedInput(image.id)}
                    onBlur={() => setFocusedInput(null)}
                    placeholder="Describe what's in this image..."
                    disabled={isDisabled}
                    rows={2}
                    className={`w-full text-xs px-2 py-1 border rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none ${
                      !image.alt || image.alt.trim().length < 10
                        ? "border-orange-300 bg-orange-50"
                        : "border-gray-200"
                    }`}
                  />
                  <p className="text-xs mt-1 flex items-center h-5">
                    {!image.alt || image.alt.trim().length < 10 ? (
                      <>
                        <AlertTriangle className="w-3 h-3 text-orange-500 mr-1" />
                        <span className="text-orange-600">
                          Add descriptive text (min 10 chars)
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-3 h-3 text-green-500 mr-1" />
                        <span className="text-green-600">
                          Good for accessibility & SEO
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 text-sm text-gray-500">
            <p>• The main image appears first in listings and search results</p>
            <p>• Add descriptions to images for better accessibility and SEO</p>
            <p>• Image dimensions are automatically detected when uploading</p>
            <p>• You can reorder images by setting a different main image</p>
          </div>
        </div>
      )}

      {/* Image Guidelines */}
      <div className="bg-blue-50 p-4 rounded-lg">
        <div className="flex items-start">
          <Info className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-800 mb-2">
              Image Guidelines
            </h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Use high-quality images with good lighting</li>
              <li>• Show multiple angles and important details</li>
              <li>• Include lifestyle shots showing the product in use</li>
              <li>
                • Add descriptive alt text for each image (accessibility & SEO)
              </li>
              <li>• Avoid watermarks or excessive text overlays</li>
              <li>• Square images (1:1 ratio) work best for listings</li>
              <li>• Image dimensions are automatically detected and saved</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ListingImages;

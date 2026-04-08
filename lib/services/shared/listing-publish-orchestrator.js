/**
 * Listing Publish Orchestrator Service
 *
 * Comprehensive service that handles the complete listing publishing workflow
 * including sequential data insertion across multiple tables when user clicks "Publish"
 *
 * 🎯 Flow: User creates listing → Clicks publish → This service orchestrates all table insertions
 *  * Tables involved in publishing sequence:
 * 1. listings (main listing)
 * 2. listing_images
 * 3. listing_variations
 * 4. listing_attributes
 * 5. listing_materials
 * 6. listing_tags
 * 7. shop_sections_listings (if sections specified)
 * 8. search indexing updates
 */

import { supabase } from "@/lib/supabase";
import { listingImagesService } from "./listing-images-service";
import { shopSectionsService } from "./shop-sections-service";
import { logError, logListing, universalLogger } from "@/lib/log/logger";
import { generateUniqueSku, normalizeSku } from "@/lib/utils/sku-utils.js";

// Publishing status tracking
const PUBLISH_STEPS = {
  VALIDATION: "validation",
  MAIN_LISTING: "main_listing",
  IMAGES: "images",
  CATEGORIES: "categories",
  VARIATIONS: "variations",
  ATTRIBUTES: "attributes",
  MATERIALS: "materials",
  TAGS: "tags",
  SHOP_SECTIONS: "shop_sections",
  INDEXING: "indexing",
  COMPLETED: "completed",
};

// Step configuration
const STEP_CONFIG = {
  [PUBLISH_STEPS.VALIDATION]: {
    required: true,
    description: "Validating listing data and user permissions",
  },
  [PUBLISH_STEPS.MAIN_LISTING]: {
    required: true,
    description: "Creating main listing record",
  },
  [PUBLISH_STEPS.IMAGES]: {
    required: true,
    description: "Processing and uploading listing images",
  },
  [PUBLISH_STEPS.CATEGORIES]: {
    required: false,
    description: "Assigning categories to listing",
  },
  [PUBLISH_STEPS.VARIATIONS]: {
    required: false,
    description: "Creating product variations",
  },
  [PUBLISH_STEPS.ATTRIBUTES]: {
    required: false,
    description: "Adding product attributes",
  },
  [PUBLISH_STEPS.MATERIALS]: {
    required: false,
    description: "Adding material information",
  },
  [PUBLISH_STEPS.TAGS]: {
    required: false,
    description: "Processing listing tags",
  },
  [PUBLISH_STEPS.SHOP_SECTIONS]: {
    required: false,
    description: "Adding to shop sections",
  },
  [PUBLISH_STEPS.INDEXING]: {
    required: false,
    description: "Updating search indexes",
  },
};

// Utility functions for reducing duplication
const stepExecutor = {
  /**
   * Execute a step with standardized error handling and logging
   * @param {string} stepName - Name of the step
   * @param {Function} executor - Function to execute the step
   * @param {Object} publishResult - Current publish result
   * @param {Object} callbacks - Step callbacks
   * @param {*} data - Data to pass to executor
   * @returns {Object} Step execution result
   */
  async execute(stepName, executor, publishResult, callbacks, ...data) {
    const { onStepProgress, onStepComplete, onError } = callbacks;
    const stepConfig = STEP_CONFIG[stepName];

    try {
      onStepProgress(stepName, stepConfig.description);

      const result = await executor(...data);

      if (result.success) {
        publishResult.detailed_results[stepName] = result;
        publishResult.steps_completed.push(stepName);
        onStepComplete(stepName, result);
        return { success: true, result };
      } else {
        const errorMessage = result.error || "Step failed";

        this._logStepError(stepName, errorMessage, publishResult.listing_id);
        publishResult.error_details = errorMessage;
        publishResult.steps_failed.push(stepName);
        onError(stepName, errorMessage);

        return {
          success: false,
          error: errorMessage,
          shouldContinue: !stepConfig.required,
        };
      }
    } catch (error) {
      const errorMessage = error.message;

      this._logStepError(stepName, errorMessage, publishResult.listing_id);
      publishResult.error_details = errorMessage;
      publishResult.steps_failed.push(stepName);
      onError(stepName, error);

      return {
        success: false,
        error: errorMessage,
        shouldContinue: !stepConfig.required,
      };
    }
  },
  _logStepError(stepName, error, listingId) {
    logError(new Error(error), {
      component: "listing-publish-orchestrator",
      action: stepName,
      listing_id: listingId,
    });
  },
};

// Utility function for batch operations
const batchProcessor = {
  /**
   * Execute batch operations with Promise.allSettled
   * @param {Array} operations - Array of promises to execute
   * @param {String} operationType - Type of operation for logging
   * @returns {Object} Batch operation result
   */
  async executeBatch(operations, operationType) {
    const results = await Promise.allSettled(operations);

    const successful = results.filter(
      (result) => result.status === "fulfilled",
    );
    const failed = results.filter((result) => result.status === "rejected");

    return {
      success: successful.length > 0,
      created: successful.length,
      failed: failed.length,
      total: operations.length,
      failed_reasons: failed.map((f) => f.reason?.message || "Unknown error"),
      message: `Created ${successful.length}/${operations.length} ${operationType} successfully`,
    };
  },
};

export const listingPublishOrchestrator = {
  /**
   * Main orchestrator method - handles complete listing publishing workflow
   * @param {Object} publishData - Complete listing data with all related information
   * @param {Object} options - Publishing options and callbacks
   * @returns {Object} Detailed result with success status and step-by-step results
   */
  async publishListing(publishData, options = {}) {
    const callbacks = {
      onStepProgress: options.onStepProgress || (() => {}),
      onStepComplete: options.onStepComplete || (() => {}),
      onError: options.onError || (() => {}),
    };
    const { rollbackOnFailure = true, publishImmediately = true } = options;

    const publishResult = this._initializePublishResult();
    let currentStep = PUBLISH_STEPS.VALIDATION;

    try {
      universalLogger.info(
        {
          component: "listing-publish-orchestrator",
          action: "start",
          shop_id: publishData?.shop_id,
        },
        "Starting listing publication workflow",
      );

      // Execute all steps sequentially
      const steps = [
        {
          step: PUBLISH_STEPS.VALIDATION,
          executor: this._validatePublishingRequirements,
          data: [publishData],
        },
        {
          step: PUBLISH_STEPS.MAIN_LISTING,
          executor: this._createMainListing,
          data: [publishData, publishImmediately],
        },
        {
          step: PUBLISH_STEPS.IMAGES,
          executor: this._processListingImages,
          data: [null, publishData.images],
        },
        {
          step: PUBLISH_STEPS.CATEGORIES,
          executor: this._assignListingCategories,
          data: [null, publishData.categories],
        },
        {
          step: PUBLISH_STEPS.VARIATIONS,
          executor: this._createListingVariations,
          data: [null, publishData.variations],
        },
        {
          step: PUBLISH_STEPS.ATTRIBUTES,
          executor: this._createListingAttributes,
          data: [null, publishData.attributes],
        },
        {
          step: PUBLISH_STEPS.MATERIALS,
          executor: this._createListingMaterials,
          data: [null, publishData.materials],
        },
        {
          step: PUBLISH_STEPS.TAGS,
          executor: this._processListingTags,
          data: [null, publishData.tags],
        },
        {
          step: PUBLISH_STEPS.SHOP_SECTIONS,
          executor: this._addToShopSections,
          data: [null, publishData.shop_sections],
        },
        {
          step: PUBLISH_STEPS.INDEXING,
          executor: this._updateSearchIndexing,
          data: [null, publishData],
        },
      ];

      for (const { step, executor, data } of steps) {
        currentStep = step;

        // Update data array with listing_id for steps that need it
        if (publishResult.listing_id && data[0] === null) {
          data[0] = publishResult.listing_id;
        }

        const stepResult = await stepExecutor.execute(
          step,
          executor.bind(this),
          publishResult,
          callbacks,
          ...data,
        );

        if (!stepResult.success) {
          if (
            step === PUBLISH_STEPS.MAIN_LISTING &&
            stepResult.result?.listing_id
          ) {
            publishResult.listing_id = stepResult.result.listing_id;
          }

          if (
            step === PUBLISH_STEPS.MAIN_LISTING ||
            step === PUBLISH_STEPS.IMAGES
          ) {
            // Critical steps - fail publication
            if (rollbackOnFailure && publishResult.listing_id) {
              publishResult.rollback_performed =
                await this._performRollback(publishResult);
            }
            return publishResult;
          }

          if (!stepResult.shouldContinue) {
            if (rollbackOnFailure && publishResult.listing_id) {
              publishResult.rollback_performed =
                await this._performRollback(publishResult);
            }
            return publishResult;
          }
        } else if (step === PUBLISH_STEPS.MAIN_LISTING) {
          publishResult.listing_id = stepResult.result.listing_id;
          logListing("published", publishResult.listing_id, {
            shop_id: publishData?.shop_id,
            listing_type: publishData?.listing_type,
          });
        }
      }

      return this._completePublication(publishResult);
    } catch (error) {
      return this._handlePublishError(
        error,
        currentStep,
        publishResult,
        publishData,
        rollbackOnFailure,
        callbacks.onError,
      );
    }
  },

  /**
   * Initialize publish result object
   * @returns {Object} Initial publish result
   */
  _initializePublishResult() {
    return {
      success: false,
      listing_id: null,
      steps_completed: [],
      steps_failed: [],
      total_steps: Object.keys(STEP_CONFIG).length,
      detailed_results: {},
      rollback_performed: false,
      error_details: null,
    };
  },

  /**
   * Complete publication process
   * @param {Object} publishResult - Current publish result
   * @returns {Object} Final publish result
   */
  _completePublication(publishResult) {
    publishResult.success = true;
    publishResult.steps_completed.push(PUBLISH_STEPS.COMPLETED);

    universalLogger.info(
      {
        component: "listing-publish-orchestrator",
        action: "complete",
        listing_id: publishResult.listing_id,
        steps_completed: publishResult.steps_completed.length,
        steps_failed: publishResult.steps_failed.length,
      },
      "Listing published successfully",
    );

    return publishResult;
  },

  /**
   * Handle publication error
   * @param {Error} error - The error that occurred
   * @param {string} currentStep - Current step when error occurred
   * @param {Object} publishResult - Current publish result
   * @param {Object} publishData - Original publish data
   * @param {boolean} rollbackOnFailure - Whether to perform rollback
   * @param {Function} onError - Error callback
   * @returns {Object} Error publish result
   */
  async _handlePublishError(
    error,
    currentStep,
    publishResult,
    publishData,
    rollbackOnFailure,
    onError,
  ) {
    console.error(
      "❌ ListingPublishOrchestrator - Unexpected error during publishing:",
      error,
    );
    logError(error, {
      component: "listing-publish-orchestrator",
      action: "publishListing",
      step: currentStep,
      listing_id: publishResult.listing_id,
      shop_id: publishData?.shop_id,
    });

    publishResult.error_details = {
      step: currentStep,
      message: error.message,
      stack: error.stack,
    };
    publishResult.steps_failed.push(currentStep);

    if (rollbackOnFailure && publishResult.listing_id) {
      publishResult.rollback_performed =
        await this._performRollback(publishResult);
    }

    onError(currentStep, error);
    return publishResult;
  },
  /**
   * Validate all requirements before starting publication
   * @param {Object} publishData - Complete listing data
   * @returns {Object} Validation result
   */
  async _validatePublishingRequirements(publishData) {
    try {
      // Check user authentication
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        logError(userError || new Error("User not authenticated"), {
          component: "listing-publish-orchestrator",
          action: "authentication",
        });
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Validate required fields
      const requiredFields = [
        "shop_id",
        "title",
        "description",
        "listing_type",
        "price",
      ];
      const missingFields = requiredFields.filter(
        (field) => !publishData[field],
      );

      if (missingFields.length > 0) {
        return {
          success: false,
          error: `Missing required fields: ${missingFields.join(", ")}`,
          error_code: "MISSING_REQUIRED_FIELDS",
          missing_fields: missingFields,
        };
      }

      // Validate images are required and present
      if (
        !publishData.images ||
        !Array.isArray(publishData.images) ||
        publishData.images.length === 0
      ) {
        return {
          success: false,
          error: "At least one image is required to publish a listing",
          error_code: "IMAGES_REQUIRED",
          images_count: publishData.images?.length || 0,
        };
      }

      // Validate that images have valid data (file or url)
      const invalidImages = publishData.images.filter((img) => {
        const hasFile = img.file && img.file instanceof File;
        const hasUrl =
          img.url && typeof img.url === "string" && img.url.length > 0;
        return !(hasFile || hasUrl);
      });

      if (invalidImages.length > 0) {
        return {
          success: false,
          error: `${invalidImages.length} image(s) are missing both file data and URL`,
          error_code: "INVALID_IMAGES",
          invalid_images_count: invalidImages.length,
        };
      }

      // Verify shop ownership
      if (!publishData?.shop_id || !user?.id) {
        return {
          success: false,
          error: "Missing shop_id or user.id",
          error_code: "MISSING_SHOP_OR_USER",
        };
      }

      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("id, user_id")
        .match({
          id: publishData.shop_id,
          user_id: user.id,
        })
        .single();

      if (shopError) {
        logError(shopError, {
          component: "listing-publish-orchestrator",
          action: "shop_verification",
          shop_id: publishData.shop_id,
          userId: user.id,
        });
        return {
          success: false,
          error: "Database error while verifying shop ownership",
          error_code: "SHOP_VERIFICATION_ERROR",
          details: shopError,
        };
      }

      if (!shop) {
        logError(new Error("Shop not found or access denied"), {
          component: "listing-publish-orchestrator",
          action: "shop_access_denied",
          shop_id: publishData.shop_id,
          userId: user.id,
        });
        return {
          success: false,
          error: "Shop not found or access denied",
          error_code: "SHOP_ACCESS_DENIED",
        };
      }

      // Type-specific validation
      const typeValidation =
        await this._validateListingTypeRequirements(publishData);
      if (!typeValidation.success) {
        return typeValidation;
      }

      return {
        success: true,
        user_id: user.id,
        shop: shop,
        validation_passed: true,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "VALIDATION_ERROR",
      };
    }
  } /**
   * Validate type-specific requirements
   * @param {Object} publishData - Listing data
   * @returns {Object} Validation result
   */,
  async _validateListingTypeRequirements(publishData) {
    const { listing_type } = publishData;

    try {
      switch (listing_type) {
        case "physical":
          if (!publishData.stock && publishData.stock !== 0) {
            return {
              success: false,
              error: "Stock quantity is required for physical products",
              error_code: "MISSING_STOCK",
            };
          }
          break;

        case "digital":
          if (!publishData.digital_file_url) {
            return {
              success: false,
              error: "Digital file URL is required for digital products",
              error_code: "MISSING_DIGITAL_FILE",
            };
          }
          break;

        case "service":
          if (!publishData.booking_duration_minutes) {
            return {
              success: false,
              error: "Booking duration is required for service listings",
              error_code: "MISSING_BOOKING_DURATION",
            };
          }
          break;

        default:
          return {
            success: false,
            error: "Invalid listing type",
            error_code: "INVALID_LISTING_TYPE",
          };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "TYPE_VALIDATION_ERROR",
      };
    }
  },
  /**
   * Create the main listing record
   * @param {Object} publishData - Listing data
   * @param {Boolean} publishImmediately - Whether to set as active immediately
   * @returns {Object} Creation result
   */
  async _createMainListing(publishData, publishImmediately = true) {
    try {
      // Generate slug if not provided
      const slug = publishData.slug || this._generateSlug(publishData.title);

      // Prepare listing payload
      const listingPayload = {
        shop_id: publishData.shop_id,
        title: publishData.title.trim(),
        description: publishData.description?.trim() || null,
        slug,
        listing_type: publishData.listing_type,
        price: parseFloat(publishData.price),
        quantity: parseInt(publishData.quantity) || 1,
        is_featured: publishData.is_featured || false,
        is_active: publishImmediately,
        listing_status: publishImmediately ? "active" : "draft",
        meta_title: publishData.meta_title || null,
        meta_description: publishData.meta_description || null,
        listing_metadata: publishData.listing_metadata || {},
        published_at: publishImmediately ? new Date().toISOString() : null,
      };

      // Resolve SKU for physical products before adding type-specific fields
      let resolvedSku = null;
      if (publishData.listing_type === "physical") {
        resolvedSku = await this._resolveSku(publishData);
      }

      // Add type-specific fields
      this._addTypeSpecificFields(listingPayload, {
        ...publishData,
        sku: resolvedSku ?? publishData.sku,
      });

      // Insert listing
      const { data: listing, error: insertError } = await supabase
        .from("listings")
        .insert(listingPayload)
        .select()
        .single();

      if (insertError) {
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
          details: insertError,
        };
      }

      return {
        success: true,
        listing: listing,
        listing_id: listing.id,
        message: "Main listing created successfully",
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "LISTING_CREATION_ERROR",
      };
    }
  },

  /**
   * Add type-specific fields to listing payload
   * @param {Object} payload - Listing payload to modify
   * @param {Object} publishData - Source data
   */
  _addTypeSpecificFields(payload, publishData) {
    switch (publishData.listing_type) {
      case "physical":
        payload.stock = parseInt(publishData.stock) || 0;
        payload.sku = publishData.sku || null;
        payload.weight = publishData.weight
          ? parseFloat(publishData.weight)
          : null;
        payload.dimensions = publishData.dimensions || {};
        payload.shipping_required = publishData.shipping_required !== false;
        break;

      case "digital":
        payload.digital_file_url = publishData.digital_file_url;
        payload.digital_file_size = publishData.digital_file_size || null;
        payload.digital_file_type = publishData.digital_file_type || null;
        payload.download_limit = publishData.download_limit || null;
        break;

      case "service":
        payload.is_online = publishData.is_online || false;
        payload.booking_duration_minutes = parseInt(
          publishData.booking_duration_minutes,
        );
        payload.max_attendees = parseInt(publishData.max_attendees) || 1;
        payload.requires_approval = publishData.requires_approval || false;
        break;
    }
  },
  /**
   * Normalize or generate a unique SKU for physical listings.
   * @param {Object} publishData
   * @returns {Promise<string>}
   */
  async _resolveSku(publishData) {
    const normalizedSku = normalizeSku(publishData.sku);
    if (normalizedSku) return normalizedSku;

    return generateUniqueSku({
      supabaseClient: supabase,
      minLength: 8,
      maxLength: 12,
    });
  },
  /**
   * Process listing images - batch upload with NSFW pre-validation and save to database
   * @param {String} listing_id - Listing ID
   * @param {Array} images - Array of image data
   * @returns {Object} Processing result
   */ async _processListingImages(listing_id, images = []) {
    if (!images || images.length === 0) {
      return {
        success: false,
        error: "Images are required for listing publication",
        error_code: "NO_IMAGES_PROVIDED",
        images_processed: 0,
      };
    }

    try {
      // Separate files that need uploading from URLs that are already uploaded
      const filesToUpload = [];
      const existingUrls = [];

      images.forEach((imageData, index) => {
        if (imageData.file && imageData.file instanceof File) {
          filesToUpload.push({
            file: imageData.file,
            originalIndex: index,
            metadata: imageData,
          });
        } else if (imageData.url) {
          existingUrls.push({
            url: imageData.url,
            originalIndex: index,
            metadata: imageData,
          });
        }
      });

      let uploadResults = [];

      // Step 1: Batch upload files with NSFW pre-validation
      if (filesToUpload.length > 0) {
        const batchUploadResult = await listingImagesService.batchUploadImages(
          filesToUpload.map((item) => item.file),
          listing_id,
        );

        if (!batchUploadResult.success) {
          // Check if this is an NSFW rejection
          if (batchUploadResult.error_code === "NSFW_CONTENT_DETECTED") {
            return {
              success: false,
              error: batchUploadResult.error,
              error_code: "NSFW_CONTENT_DETECTED",
              images_processed: 0,
              user_message: batchUploadResult.error,
            };
          }

          return {
            success: false,
            error: batchUploadResult.error,
            error_code: batchUploadResult.error_code || "UPLOAD_FAILED",
            images_processed: 0,
          };
        }

        uploadResults = batchUploadResult.images || [];
      }

      // Step 2: Process all images for database insertion
      const results = [];
      let successCount = 0;
      let failureCount = 0;
      const errors = [];

      for (let i = 0; i < images.length; i++) {
        const imageData = images[i];

        try {
          let imageUrl = imageData.url;
          let imageDimensions = { width: null, height: null };
          let fileSize = null;
          let imageType = null;

          // Find upload result if this was a file upload
          const uploadResult = uploadResults.find((result) =>
            filesToUpload.some(
              (fileItem) =>
                fileItem.originalIndex === i &&
                fileItem.file.name === result.name,
            ),
          );

          if (uploadResult) {
            // Use uploaded image data
            imageUrl = uploadResult.url;
            imageDimensions = {
              width: uploadResult.width,
              height: uploadResult.height,
            };
            fileSize = uploadResult.fileSize;
            imageType = uploadResult.fileType?.split("/")[1];
          } else if (imageData.width && imageData.height) {
            // Use existing dimensions if available
            imageDimensions = {
              width: imageData.width,
              height: imageData.height,
            };
            fileSize = imageData.file?.size;
            imageType =
              imageData.image_type || imageData.file?.type?.split("/")[1];
          }

          // Validate we have an image URL
          if (!imageUrl) {
            const errorMsg = `Image ${i + 1} has no URL available`;
            errors.push(errorMsg);
            results.push({
              index: i,
              success: false,
              error: "No image URL available",
            });
            failureCount++;
            continue;
          }

          // Prepare alt text - convert empty string to null for cleaner database storage
          const altText =
            (imageData.alt_text || imageData.alt || "").trim() || null;

          // Insert image record
          // console.log('💾 Inserting image record to database with data:', {
          //   listing_id,
          //   image_url: imageUrl,
          //   alt_text: altText,
          //   display_order: imageData.display_order || i,
          //   is_primary: imageData.is_primary || (i === 0),
          //   width: imageDimensions.width,
          //   height: imageDimensions.height,
          //   file_size: fileSize
          // })

          const { data: insertData, error: insertError } = await supabase
            .from("listing_images")
            .insert({
              listing_id,
              image_url: imageUrl,
              alt_text: altText,
              display_order: imageData.display_order || i,
              is_primary: imageData.is_primary || i === 0, // First image is primary by default
              file_size: fileSize,
              width: imageDimensions.width || null,
              height: imageDimensions.height || null,
              image_type: imageType,
            })
            .select()
            .single();

          if (insertError) {
            const errorMsg = `Failed to save image ${i + 1} to database: ${insertError.message}`;
            errors.push(errorMsg);

            results.push({
              index: i,
              success: false,
              error: insertError.message,
              error_code: "DATABASE_INSERT_ERROR",
            });
            failureCount++;
          } else {
            results.push({
              index: i,
              success: true,
              url: imageUrl,
              image_id: insertData.id,
              is_primary: insertData.is_primary,
            });
            successCount++;
          }
        } catch (imageError) {
          const errorMsg = `Error processing image ${i + 1}: ${imageError.message}`;
          errors.push(errorMsg);
          results.push({
            index: i,
            success: false,
            error: imageError.message,
            error_code: "IMAGE_PROCESSING_ERROR",
            user_message: errorMsg,
          });
          failureCount++;
        }
      }

      // Enhanced error reporting
      if (successCount === 0) {
        let errorMessage = `All ${images.length} image(s) failed to process. Details: ${errors.join("; ")}`;

        return {
          success: false,
          error: errorMessage,
          error_code: "ALL_IMAGES_FAILED",
          images_processed: 0,
          images_failed: failureCount,
          total_images: images.length,
          detailed_errors: errors,
          detailed_results: results,
        };
      }

      // If some images failed but at least one succeeded, we can proceed but warn
      if (failureCount > 0) {
        console.warn(`⚠️ Some images failed: ${failureCount}/${images.length}`);
        console.warn(
          "⚠️ Failed images details:",
          results.filter((r) => !r.success),
        );
      }

      return {
        success: successCount > 0,
        images_processed: successCount,
        images_failed: failureCount,
        total_images: images.length,
        results,
        has_primary_image: results.some((r) => r.success && r.index === 0),
        message: `Processed ${successCount}/${images.length} images successfully`,
        warnings:
          failureCount > 0 ? [`${failureCount} images failed to process`] : [],
      };
    } catch (error) {
      return {
        success: false,
        error: `Image processing failed: ${error.message}`,
        error_code: "IMAGE_PROCESSING_ERROR",
        stack: error.stack,
      };
    }
  },

  /**
   * Assign categories to listing
   * Uses category_assignments table via RPC function
   * @param {String} listing_id - Listing ID
   * @param {Array} categories - Array of {category_id, is_primary} objects
   * @returns {Object} Assignment result
   */
  async _assignListingCategories(listing_id, categories = []) {
    if (!categories || categories.length === 0) {
      return {
        success: true,
        message: "No categories to assign",
        categories_assigned: 0,
      };
    }

    try {
      // Get current user for assigned_by field
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        console.warn(
          "⚠️ Could not get user for category assignment:",
          userError.message,
        );
      }

      const userId = user?.id || null;

      // Validate categories format
      const validCategories = categories.filter(
        (cat) => cat && cat.category_id && typeof cat.category_id === "string",
      );

      if (validCategories.length === 0) {
        return {
          success: true,
          message: "No valid categories to assign",
          categories_assigned: 0,
        };
      }

      // Ensure exactly one primary category
      const hasPrimary = validCategories.some((c) => c.is_primary);
      if (!hasPrimary && validCategories.length > 0) {
        validCategories[0].is_primary = true;
      }

      // Try RPC function first (atomic operation)
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "assign_categories_to_listing",
        {
          p_listing_id: listing_id,
          p_categories: validCategories.map((c) => ({
            category_id: c.category_id,
            is_primary: c.is_primary || false,
          })),
          p_user_id: userId,
        },
      );

      if (!rpcError) {
        return {
          success: true,
          categories_assigned: validCategories.length,
          message: `Assigned ${validCategories.length} categories to listing`,
          data: rpcData,
        };
      }

      // Fallback to direct insert if RPC fails
      console.warn(
        "⚠️ RPC failed, falling back to direct insert:",
        rpcError.message,
      );

      // Delete existing assignments first
      await supabase
        .from("category_assignments")
        .delete()
        .eq("listing_id", listing_id);

      // Insert new assignments
      const assignmentPromises = validCategories.map((category) => {
        return supabase.from("category_assignments").insert({
          listing_id,
          category_id: category.category_id,
          is_primary: category.is_primary || false,
          assigned_by: userId,
        });
      });

      const results = await Promise.allSettled(assignmentPromises);

      const successful = results.filter(
        (result) => result.status === "fulfilled",
      );
      const failed = results.filter((result) => result.status === "rejected");

      return {
        success: successful.length > 0,
        categories_assigned: successful.length,
        categories_failed: failed.length,
        total_categories: validCategories.length,
        failed_reasons: failed.map((f) => f.reason?.message || "Unknown error"),
        message: `Assigned ${successful.length}/${validCategories.length} categories successfully`,
      };
    } catch (error) {
      console.error("❌ Category assignment error:", error);
      return {
        success: false,
        error: error.message,
        error_code: "CATEGORY_ASSIGNMENT_ERROR",
      };
    }
  },

  /**
   * Create listing variations
   * @param {String} listing_id - Listing ID
   * @param {Array} variations - Array of variation data
   * @returns {Object} Creation result
   */ async _createListingVariations(listing_id, variations = []) {
    if (!variations || variations.length === 0) {
      return {
        success: true,
        message: "No variations to create",
        variations_created: 0,
      };
    }
    try {
      const variationPromises = variations.map((variation) => {
        return supabase.from("listing_variations").insert({
          listing_id,
          variation_name: variation.variation_name,
          variation_value: variation.variation_value,
          price_adjustment: parseFloat(variation.price_adjustment) || 0,
          stock: parseInt(variation.stock) || null,
          sku: variation.sku || null,
          weight: parseFloat(variation.weight) || null,
          display_order: variation.display_order || 0,
          is_available: variation.is_available !== false,
          variation_metadata: variation.variation_metadata || {},
        });
      });

      const batchResult = await batchProcessor.executeBatch(
        variationPromises,
        "variations",
      );

      return {
        success: batchResult.success,
        variations_created: batchResult.created,
        variations_failed: batchResult.failed,
        total_variations: batchResult.total,
        failed_reasons: batchResult.failed_reasons,
        message: batchResult.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "VARIATIONS_CREATION_ERROR",
      };
    }
  },

  /**
   * Create listing attributes
   * @param {String} listing_id - Listing ID
   * @param {Array} attributes - Array of attribute data
   * @returns {Object} Creation result
   */ async _createListingAttributes(listing_id, attributes = []) {
    if (!attributes || attributes.length === 0) {
      return {
        success: true,
        message: "No attributes to create",
        attributes_created: 0,
      };
    }

    try {
      const attributePromises = attributes.map((attribute, index) => {
        return supabase.from("listing_attributes").insert({
          listing_id,
          attribute_name: attribute.attribute_name,
          attribute_value: attribute.attribute_value,
          attribute_type: attribute.attribute_type || "text",
          display_order: attribute.display_order || 0,
          is_filterable: attribute.is_filterable || false,
        });
      });

      const results = await Promise.allSettled(attributePromises);

      const successful = results.filter(
        (result) => result.status === "fulfilled",
      );
      const failed = results.filter((result) => result.status === "rejected");

      return {
        success: successful.length > 0,
        attributes_created: successful.length,
        attributes_failed: failed.length,
        total_attributes: attributes.length,
        failed_reasons: failed.map((f) => f.reason?.message || "Unknown error"),
        message: `Created ${successful.length}/${attributes.length} attributes successfully`,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "ATTRIBUTES_CREATION_ERROR",
      };
    }
  },

  /**
   * Create listing materials
   * @param {String} listing_id - Listing ID
   * @param {Array} materials - Array of material data
   * @returns {Object} Creation result
   */ async _createListingMaterials(listing_id, materials = []) {
    if (!materials || materials.length === 0) {
      return {
        success: true,
        message: "No materials to create",
        materials_created: 0,
      };
    }

    try {
      const materialPromises = materials.map((material, index) => {
        return supabase.from("listing_materials").insert({
          listing_id,
          material_name: material.material_name,
          percentage: parseFloat(material.percentage) || null,
          is_primary: material.is_primary || false,
          is_sustainable: material.is_sustainable || false,
          certification: material.certification || null,
        });
      });

      // console.log('💾 Executing material database insertions')
      const results = await Promise.allSettled(materialPromises);

      const successful = results.filter(
        (result) => result.status === "fulfilled",
      );
      const failed = results.filter((result) => result.status === "rejected");

      return {
        success: successful.length > 0,
        materials_created: successful.length,
        materials_failed: failed.length,
        total_materials: materials.length,
        failed_reasons: failed.map((f) => f.reason?.message || "Unknown error"),
        message: `Created ${successful.length}/${materials.length} materials successfully`,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "MATERIALS_CREATION_ERROR",
      };
    }
  },

  /**
   * Process listing tags
   * @param {String} listing_id - Listing ID
   * @param {Array} tags - Array of tag strings
   * @returns {Object} Processing result
   */ async _processListingTags(listing_id, tags = []) {
    if (!tags || tags.length === 0) {
      return {
        success: true,
        message: "No tags to process",
        tags_created: 0,
      };
    }
    try {
      // Clean and deduplicate tags
      const cleanTags = [
        ...new Set(
          tags
            .filter((tag) => tag && typeof tag === "string")
            .map((tag) => tag.trim().toLowerCase())
            .filter((tag) => tag.length >= 2),
        ),
      ];

      if (cleanTags.length === 0) {
        return {
          success: true,
          message: "No valid tags found",
          tags_created: 0,
        };
      }

      // Create tag insertion promises
      const tagPromises = cleanTags.map((tag) => {
        return supabase.from("listing_tags").insert({
          listing_id,
          tag_name: tag,
        });
      });

      // Execute batch operation using the batchProcessor utility
      const batchResult = await batchProcessor.executeBatch(
        tagPromises,
        "tags",
      );

      return {
        success: batchResult.success,
        tags_created: batchResult.created,
        tags_failed: batchResult.failed,
        total_tags: batchResult.total,
        processed_tags: cleanTags,
        failed_reasons: batchResult.failed_reasons,
        message: batchResult.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "TAGS_PROCESSING_ERROR",
      };
    }
  },

  /**
   * Add listing to shop sections
   * @param {String} listing_id - Listing ID
   * @param {Array} shop_sections - Array of section IDs
   * @returns {Object} Addition result
   */ async _addToShopSections(listing_id, shop_sections = []) {
    if (!shop_sections || shop_sections.length === 0) {
      return {
        success: true,
        message: "No shop sections specified",
        sections_added: 0,
      };
    }

    try {
      const results = [];
      let successCount = 0;
      let failureCount = 0;

      for (const section_id of shop_sections) {
        try {
          const addResult = await shopSectionsService.addListingToSection(
            section_id,
            listing_id,
          );

          if (addResult.success) {
            results.push({
              section_id,
              success: true,
            });
            successCount++;
          } else {
            results.push({
              section_id,
              success: false,
              error: addResult.error,
            });
            failureCount++;
          }
        } catch (sectionError) {
          results.push({
            section_id,
            success: false,
            error: sectionError.message,
          });
          failureCount++;
        }
      }

      return {
        success: successCount > 0,
        sections_added: successCount,
        sections_failed: failureCount,
        total_sections: shop_sections.length,
        results,
        message: `Added to ${successCount}/${shop_sections.length} sections successfully`,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "SHOP_SECTIONS_ERROR",
      };
    }
  },

  /**
   * Update search indexing for the listing
   * @param {String} listing_id - Listing ID
   * @param {Object} publishData - Listing data for indexing
   * @returns {Object} Indexing result
   */ async _updateSearchIndexing(listing_id, publishData) {
    try {
      // Build search content for full-text search
      const searchContent = [
        publishData.title,
        publishData.description,
        ...(publishData.tags || []),
        ...(publishData.attributes || []).map(
          (attr) => `${attr.attribute_name} ${attr.attribute_value}`,
        ),
        ...(publishData.materials || []).map((mat) => mat.material_name),
      ]
        .filter(Boolean)
        .join(" ");
      const { error: updateError } = await supabase
        .from("listings")
        .update({
          listing_metadata: {
            ...publishData.listing_metadata,
            search_content: searchContent,
            indexed_at: new Date().toISOString(),
          },
        })
        .eq("id", listing_id);

      if (updateError) {
        return {
          success: false,
          error: updateError.message,
          error_code: "INDEXING_UPDATE_ERROR",
        };
      }

      return {
        success: true,
        message: "Search indexing updated successfully",
        search_content_length: searchContent.length,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "INDEXING_ERROR",
      };
    }
  },
  /**
   * Perform rollback of created data if publication fails
   * @param {Object} publishResult - Current publish result with listing_id
   * @returns {Boolean} Whether rollback was successful
   */ async _performRollback(publishResult) {
    if (!publishResult.listing_id) {
      logError(new Error("No listing_id found for rollback"), {
        component: "listing-publish-orchestrator",
        action: "rollback",
        listing_id: publishResult.listing_id,
      });
      return false;
    }

    try {
      // Delete the main listing (cascade will handle related tables)
      const { error: deleteError } = await supabase
        .from("listings")
        .delete()
        .eq("id", publishResult.listing_id);

      if (deleteError) {
        return false;
      }

      return true;
    } catch (error) {
      return false;
    }
  },

  /**
   * Generate URL-friendly slug from title
   * @param {String} title - Listing title
   * @returns {String} Generated slug
   */
  _generateSlug(title) {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "") // Remove special characters
      .replace(/[\s_-]+/g, "-") // Replace spaces and underscores with hyphens
      .replace(/^-+|-+$/g, ""); // Remove leading/trailing hyphens
  },

  /**
   * Get publishing progress for a listing
   * @param {String} listing_id - Listing ID to check
   * @returns {Object} Progress information
   */ async getPublishingProgress(listing_id) {
    try {
      const { data: listing, error } = await supabase
        .from("listings")
        .select(
          `
          id,
          title,
          listing_status,
          is_active,
          published_at,
          created_at,
          listing_images(count),
          listing_variations(count),
          listing_attributes(count),
          listing_materials(count),
          listing_tags(count)
        `,
        )
        .eq("id", listing_id)
        .single();

      if (error || !listing) {
        return {
          success: false,
          error: "Listing not found",
          error_code: "LISTING_NOT_FOUND",
        };
      }

      return {
        success: true,
        listing_id,
        status: listing.listing_status,
        is_published: listing.is_active && listing.published_at,
        published_at: listing.published_at,
        components: {
          images: listing.listing_images?.[0]?.count || 0,
          variations: listing.listing_variations?.[0]?.count || 0,
          attributes: listing.listing_attributes?.[0]?.count || 0,
          materials: listing.listing_materials?.[0]?.count || 0,
          tags: listing.listing_tags?.[0]?.count || 0,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        error_code: "PROGRESS_CHECK_ERROR",
      };
    }
  },
};

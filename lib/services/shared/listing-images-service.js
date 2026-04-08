/**
 * Listing Images Service
 * Service for managing listing images, variations, attributes, and related data
 */

import { supabase } from "@/lib/supabase.js";
import {
  analyzeImageContent,
  analyzeBatchImageContent,
} from "@/lib/nsfwjs/nsfw-classifier.js";

export const listingImagesService = {
  /**
   * Upload image to storage bucket
   * @param {File} file - Image file to upload
   * @param {string} listingId - Optional listing ID for organizing files
   * @returns {Object} Result with success/error status and image URL
   */
  async uploadImage(file, listingId = null) {
    console.log(
      "📤 ListingImagesService.uploadImage - Uploading image file:",
      file.name
    );

    try {
      // Validate file
      if (!file || !(file instanceof File)) {
        return {
          success: false,
          error: "Invalid file provided",
          error_code: "INVALID_FILE",
        };
      }

      // Check file type
      const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
      ];
      if (!allowedTypes.includes(file.type)) {
        return {
          success: false,
          error:
            "Invalid file type. Only JPEG, PNG, WebP, and GIF images are allowed.",
          error_code: "INVALID_FILE_TYPE",
        };
      }

      // Check file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        return {
          success: false,
          error: "File size too large. Maximum size is 10MB.",
          error_code: "FILE_TOO_LARGE",
        };
      }

      // Generate unique file name
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 15);
      const fileExtension = file.name.split(".").pop();
      const fileName = listingId
        ? `${listingId}/${timestamp}-${randomString}.${fileExtension}`
        : `temp/${timestamp}-${randomString}.${fileExtension}`;

      console.log("📤 Uploading to bucket with filename:", fileName); // Detect image dimensions before upload
      const imageDimensions = await this._getImageDimensions(file);
      console.log("📏 Image dimensions detected:", imageDimensions); // NSFW Content Detection - Analyze image before upload
      console.log("🔍 Analyzing image for inappropriate content...");
      try {
        const nsfwAnalysis = await analyzeImageContent(file, {
          includeDebugInfo: false,
        });

        console.log("🔍 NSFW Analysis result:", {
          verdict: nsfwAnalysis.verdict,
          confidence: nsfwAnalysis.confidence,
          rejectionReasons: nsfwAnalysis.rejectionReasons,
        });

        if (nsfwAnalysis.verdict === "rejected") {
          const rejectionDetails =
            nsfwAnalysis.rejectionReasons.length > 0
              ? ` (${nsfwAnalysis.rejectionReasons.join(", ")})`
              : "";

          console.log(
            "❌ Image rejected due to inappropriate content:",
            rejectionDetails
          );
          throw new Error(
            `Image rejected: NSFW content detected.${rejectionDetails}`
          );
        }
        console.log("✅ Image passed content analysis");
      } catch (nsfwError) {
        // If it's our NSFW rejection error, return proper rejection response
        if (
          nsfwError.message.includes("Image rejected: NSFW content detected")
        ) {
          console.log("🚫 Upload aborted due to NSFW content detection");
          return {
            success: false,
            error: nsfwError.message,
            error_code: "NSFW_CONTENT_DETECTED",
          };
        }

        // For other NSFW analysis errors, log and continue (fail-open approach)
        console.warn(
          "⚠️ NSFW analysis failed, proceeding with upload:",
          nsfwError.message
        );
      }

      // Upload to Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("listing-images")
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        console.error("❌ Upload error:", uploadError);
        return {
          success: false,
          error: uploadError.message,
          error_code: "UPLOAD_ERROR",
        };
      }

      // Get public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("listing-images").getPublicUrl(fileName);

      console.log("✅ Image uploaded successfully:", publicUrl);

      return {
        success: true,
        url: publicUrl,
        fileName: fileName,
        fileSize: file.size,
        fileType: file.type,
        width: imageDimensions.width,
        height: imageDimensions.height,
        message: "Image uploaded successfully",
      };
    } catch (error) {
      console.error(
        "❌ ListingImagesService.uploadImage - Unexpected error:",
        error
      );

      // Check if this is an NSFW rejection error that somehow got through
      if (error.message.includes("Image rejected: NSFW content detected")) {
        return {
          success: false,
          error: error.message,
          error_code: "NSFW_CONTENT_DETECTED",
        };
      }

      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Add image to listing
   * @param {string} listingId - Listing ID
   * @param {Object} imageData - Image information
   * @returns {Object} Result with success/error status
   */
  async addImage(listingId, imageData) {
    console.log(
      "🖼️ ListingImagesService.addImage - Adding image to listing:",
      listingId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing
      const { data: listing, error: listingError } = await supabase
        .from("listings")
        .select(
          `
          id,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", listingId)
        .eq("shops.user_id", user.id)
        .single();

      if (listingError || !listing) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      const {
        image_url,
        alt_text = null,
        display_order = 0,
        is_primary = false,
        file_size = null,
        width = null,
        height = null,
        image_type = null,
      } = imageData;

      if (!image_url) {
        return {
          success: false,
          error: "Image URL is required",
          error_code: "MISSING_IMAGE_URL",
        };
      }

      // Validate URL format
      if (
        !image_url.startsWith("http://") &&
        !image_url.startsWith("https://")
      ) {
        console.error("❌ Invalid image URL format:", image_url);
        return {
          success: false,
          error: `Invalid image URL format. Must start with http:// or https://. Got: ${image_url.substring(
            0,
            50
          )}...`,
          error_code: "INVALID_IMAGE_URL",
        };
      }

      const imagePayload = {
        listing_id: listingId,
        image_url,
        alt_text,
        display_order: parseInt(display_order),
        is_primary,
        file_size: file_size ? parseInt(file_size) : null,
        width: width ? parseInt(width) : null,
        height: height ? parseInt(height) : null,
        image_type,
      };

      console.log(
        "🖼️ ListingImagesService.addImage - Inserting image:",
        imagePayload
      );

      const { data: image, error: insertError } = await supabase
        .from("listing_images")
        .insert(imagePayload)
        .select()
        .single();

      if (insertError) {
        console.error(
          "🖼️ ListingImagesService.addImage - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🖼️ ListingImagesService.addImage - Image added successfully:",
        image.id
      );

      return {
        success: true,
        image: image,
        message: "Image added successfully",
      };
    } catch (error) {
      console.error(
        "🖼️ ListingImagesService.addImage - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get images for a listing
   * @param {string} listingId - Listing ID
   * @returns {Object} Result with images array
   */
  async getImages(listingId) {
    console.log(
      "📸 ListingImagesService.getImages - Fetching images for listing:",
      listingId
    );

    try {
      const { data: images, error: queryError } = await supabase
        .from("listing_images")
        .select("*")
        .eq("listing_id", listingId)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (queryError) {
        console.error(
          "📸 ListingImagesService.getImages - Query error:",
          queryError
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        `📸 ListingImagesService.getImages - Found ${images.length} images`
      );

      return {
        success: true,
        images: images || [],
      };
    } catch (error) {
      console.error(
        "📸 ListingImagesService.getImages - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update image
   * @param {string} imageId - Image ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated image
   */
  async updateImage(imageId, updateData) {
    console.log(
      "✏️ ListingImagesService.updateImage - Updating image:",
      imageId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the image through listing
      const { data: image, error: imageError } = await supabase
        .from("listing_images")
        .select(
          `
          id,
          listing_id,
          listings!inner(
            shop_id,
            shops!inner(user_id)
          )
        `
        )
        .eq("id", imageId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (imageError || !image) {
        return {
          success: false,
          error: "Image not found or access denied",
          error_code: "IMAGE_ACCESS_DENIED",
        };
      }

      // Clean update data
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      console.log(
        "✏️ ListingImagesService.updateImage - Update payload:",
        cleanUpdateData
      );

      const { data: updatedImage, error: updateError } = await supabase
        .from("listing_images")
        .update(cleanUpdateData)
        .eq("id", imageId)
        .select()
        .single();

      if (updateError) {
        console.error(
          "��️ ListingImagesService.updateImage - Update error:",
          updateError
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "✏️ ListingImagesService.updateImage - Image updated successfully"
      );

      return {
        success: true,
        image: updatedImage,
        message: "Image updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ ListingImagesService.updateImage - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Delete image
   * @param {string} imageId - Image ID
   * @returns {Object} Result with success/error status
   */
  async deleteImage(imageId) {
    console.log(
      "🗑️ ListingImagesService.deleteImage - Deleting image:",
      imageId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the image through listing
      const { data: image, error: imageError } = await supabase
        .from("listing_images")
        .select(
          `
          id,
          image_url,
          listing_id,
          listings!inner(
            shop_id,
            shops!inner(user_id)
          )
        `
        )
        .eq("id", imageId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (imageError || !image) {
        return {
          success: false,
          error: "Image not found or access denied",
          error_code: "IMAGE_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("listing_images")
        .delete()
        .eq("id", imageId);

      if (deleteError) {
        console.error(
          "🗑️ ListingImagesService.deleteImage - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🗑️ ListingImagesService.deleteImage - Image deleted successfully"
      );

      return {
        success: true,
        message: "Image deleted successfully",
      };
    } catch (error) {
      console.error(
        "🗑️ ListingImagesService.deleteImage - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Reorder images
   * @param {string} listingId - Listing ID
   * @param {Array} imageOrder - Array of image IDs in desired order
   * @returns {Object} Result with success/error status
   */
  async reorderImages(listingId, imageOrder) {
    console.log(
      "🔄 ListingImagesService.reorderImages - Reordering images for listing:",
      listingId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing
      const { data: listing, error: listingError } = await supabase
        .from("listings")
        .select(
          `
          id,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", listingId)
        .eq("shops.user_id", user.id)
        .single();

      if (listingError || !listing) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      // Update display order for each image
      const updatePromises = imageOrder.map((imageId, index) =>
        supabase
          .from("listing_images")
          .update({ display_order: index })
          .eq("id", imageId)
          .eq("listing_id", listingId)
      );

      const results = await Promise.all(updatePromises);

      const hasErrors = results.some((result) => result.error);
      if (hasErrors) {
        console.error(
          "🔄 ListingImagesService.reorderImages - Some updates failed"
        );
        return {
          success: false,
          error: "Failed to reorder some images",
          error_code: "REORDER_PARTIAL_FAILURE",
        };
      }

      console.log(
        "🔄 ListingImagesService.reorderImages - Images reordered successfully"
      );

      return {
        success: true,
        message: "Images reordered successfully",
      };
    } catch (error) {
      console.error(
        "🔄 ListingImagesService.reorderImages - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get image dimensions from file
   * @param {File} file - Image file
   * @returns {Object} Dimensions object with width and height
   */
  async _getImageDimensions(file) {
    return new Promise((resolve) => {
      const img = new window.Image(); // Use window.Image to avoid any potential conflicts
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
  },

  /**
   * Batch upload images with NSFW pre-validation
   * Analyzes ALL images before uploading ANY to prevent inappropriate content
   * @param {Array} files - Array of File objects to upload
   * @param {string} listingId - Optional listing ID for organizing files
   * @param {Function} onProgress - Optional progress callback (status, details)
   * @returns {Object} Result with success/error status and uploaded images
   */
  async batchUploadImages(files, listingId = null, onProgress = null) {
    console.log("🔍 Starting NSFW analysis for all images...", {
      count: files.length,
    });

    // Notify: Starting verification process
    if (onProgress) {
      onProgress("verifying", {
        stage: "initializing",
        total: files.length,
        current: 0,
        message: `Preparing to verify ${files.length} image(s)...`,
      });
    }

    try {
      // Validate input
      if (!Array.isArray(files) || files.length === 0) {
        return {
          success: false,
          error: "No files provided for upload",
          error_code: "NO_FILES_PROVIDED",
        };
      }

      // Step 1: Pre-validate all files before NSFW analysis
      const validFiles = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const filePrefix = `File ${i + 1} (${file.name})`;

        // Validate file
        if (!file || !(file instanceof File)) {
          console.error(`❌ ${filePrefix}: Invalid file object`);
          continue;
        }

        // Check file type
        const allowedTypes = [
          "image/jpeg",
          "image/jpg",
          "image/png",
          "image/webp",
          "image/gif",
        ];
        if (!allowedTypes.includes(file.type)) {
          console.error(`❌ ${filePrefix}: Invalid file type - ${file.type}`);
          continue;
        }

        // Check file size (max 10MB)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
          console.error(
            `❌ ${filePrefix}: File too large - ${(
              file.size /
              1024 /
              1024
            ).toFixed(1)}MB`
          );
          continue;
        }

        validFiles.push({ file, index: i, name: file.name });
      }

      if (validFiles.length === 0) {
        return {
          success: false,
          error: "No valid image files found",
          error_code: "NO_VALID_FILES",
        };
      }

      console.log(
        `🔍 Analyzing ${validFiles.length} valid images for inappropriate content...`
      );

      // Notify: Starting NSFW analysis
      if (onProgress) {
        onProgress("verifying", {
          stage: "analyzing",
          total: validFiles.length,
          current: 0,
          message:
            validFiles.length === 1
              ? `Analyzing image for inappropriate content... (This may take 10-15 seconds on first use while loading AI model)`
              : `Analyzing ${validFiles.length} images for inappropriate content... (This may take 10-15 seconds on first use while loading AI model)`,
        });
      }

      // Step 2: Batch NSFW analysis of ALL images before uploading
      let nsfwResults;
      try {
        // Use batch processing if multiple images, single analysis if one image
        if (validFiles.length === 1) {
          const result = await analyzeImageContent(validFiles[0].file, {
            includeDebugInfo: false,
          });
          nsfwResults = { success: true, results: [result] };
        } else {
          nsfwResults = await analyzeBatchImageContent(
            validFiles.map((f) => f.file),
            {
              includeDebugInfo: false,
              onProgress: (progress) => {
                console.log(
                  `🔍 NSFW Analysis Progress: ${progress.processed}/${
                    progress.total
                  } (${progress.percentage.toFixed(1)}%)`
                );
              },
            }
          );
        }
      } catch (nsfwError) {
        console.error("❌ NSFW analysis failed:", nsfwError.message);
        return {
          success: false,
          error: `Content analysis failed: ${nsfwError.message}`,
          error_code: "NSFW_ANALYSIS_FAILED",
        };
      }

      // Step 3: Check ALL results for rejections
      const rejectedImages = [];
      const approvedImages = [];

      nsfwResults.results.forEach((result, index) => {
        const fileInfo = validFiles[index];

        if (result.verdict === "rejected") {
          const rejectionDetails =
            result.rejectionReasons.length > 0
              ? result.rejectionReasons.join(", ")
              : "Inappropriate content detected";

          console.log(
            `❌ Image rejected: ${fileInfo.name} - ${rejectionDetails}`
          );
          rejectedImages.push({
            name: fileInfo.name,
            index: fileInfo.index,
            reasons: result.rejectionReasons,
            confidence: result.confidence,
          });
        } else {
          console.log(`✅ Image approved: ${fileInfo.name}`);
          approvedImages.push({
            file: fileInfo.file,
            name: fileInfo.name,
            index: fileInfo.index,
          });
        }
      });

      // Step 4: If ANY image is rejected, abort the entire upload process
      if (rejectedImages.length > 0) {
        console.log("🚫 Upload aborted due to NSFW image(s)");

        const rejectionSummary = rejectedImages
          .map((img) => `${img.name} (${img.reasons.join(", ")})`)
          .join("; ");

        return {
          success: false,
          error: `Your listing was rejected because ${
            rejectedImages.length
          } uploaded image${
            rejectedImages.length > 1 ? "s were" : " was"
          } flagged as inappropriate: ${rejectionSummary}`,
          error_code: "NSFW_CONTENT_DETECTED",
          rejected_images: rejectedImages,
          total_images: files.length,
          rejected_count: rejectedImages.length,
        };
      }

      console.log(
        `✅ All ${approvedImages.length} images passed content analysis`
      );

      // Notify: NSFW analysis complete
      if (onProgress) {
        onProgress("verified", {
          stage: "analysis_complete",
          total: approvedImages.length,
          current: approvedImages.length,
          message: `✅ All ${approvedImages.length} image(s) passed verification`,
        });
      }

      // Step 5: Upload ALL approved images
      console.log(
        `📤 Starting upload of ${approvedImages.length} approved images...`
      );

      // Notify: Starting upload
      if (onProgress) {
        onProgress("uploading", {
          stage: "uploading",
          total: approvedImages.length,
          current: 0,
          message: `Uploading ${approvedImages.length} image(s) to storage...`,
        });
      }

      const uploadResults = [];
      const uploadedFiles = []; // Track for cleanup on failure

      for (let i = 0; i < approvedImages.length; i++) {
        const { file, name, index } = approvedImages[i];

        try {
          console.log(
            `📤 Uploading image ${i + 1}/${approvedImages.length}: ${name}`
          );

          // Notify progress for each upload
          if (onProgress) {
            onProgress("uploading", {
              stage: "uploading",
              total: approvedImages.length,
              current: i + 1,
              message: `Uploading image ${i + 1} of ${
                approvedImages.length
              }...`,
            });
          }

          const uploadResult = await this.uploadImage(file, listingId);

          if (uploadResult.success) {
            console.log(`✅ Upload successful: ${name}`);
            uploadResults.push({
              success: true,
              originalIndex: index,
              name: name,
              ...uploadResult,
            });
            uploadedFiles.push(uploadResult.fileName);
          } else {
            console.error(`❌ Upload failed: ${name} - ${uploadResult.error}`);

            // If upload fails after NSFW approval, we need to rollback
            if (uploadedFiles.length > 0) {
              console.log("🧹 Rolling back previously uploaded images...");
              await this._rollbackUploadedImages(uploadedFiles);
            }

            return {
              success: false,
              error: `Upload failed for ${name}: ${uploadResult.error}`,
              error_code: uploadResult.error_code || "UPLOAD_FAILED",
              uploaded_before_failure: uploadedFiles.length,
            };
          }
        } catch (uploadError) {
          console.error(`❌ Upload error: ${name}`, uploadError);

          // Rollback on error
          if (uploadedFiles.length > 0) {
            console.log("🧹 Rolling back previously uploaded images...");
            await this._rollbackUploadedImages(uploadedFiles);
          }

          return {
            success: false,
            error: `Upload error for ${name}: ${uploadError.message}`,
            error_code: "UPLOAD_ERROR",
          };
        }
      }

      console.log("✅ Upload complete - All images processed successfully");

      return {
        success: true,
        images: uploadResults,
        total_uploaded: uploadResults.length,
        message: `Successfully uploaded ${uploadResults.length} images`,
      };
    } catch (error) {
      console.error(
        "❌ ListingImagesService.batchUploadImages - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Rollback uploaded images by deleting them from storage
   * @param {Array} fileNames - Array of file names to delete
   * @private
   */
  async _rollbackUploadedImages(fileNames) {
    if (!Array.isArray(fileNames) || fileNames.length === 0) {
      return;
    }

    console.log("🧹 Rolling back uploaded images:", fileNames);

    try {
      const { error } = await supabase.storage
        .from("listing-images")
        .remove(fileNames);

      if (error) {
        console.error("❌ Rollback failed:", error);
      } else {
        console.log("✅ Rollback completed successfully");
      }
    } catch (error) {
      console.error("❌ Rollback error:", error);
    }
  },
};

export const listingVariationsService = {
  /**
   * Add variation to listing
   * @param {string} listingId - Listing ID
   * @param {Object} variationData - Variation information
   * @returns {Object} Result with success/error status
   */
  async addVariation(listingId, variationData) {
    console.log(
      "🎛️ ListingVariationsService.addVariation - Adding variation to listing:",
      listingId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing
      const { data: listing, error: listingError } = await supabase
        .from("listings")
        .select(
          `
          id,
          listing_type,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", listingId)
        .eq("shops.user_id", user.id)
        .single();

      if (listingError || !listing) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      // Variations are typically for physical products
      if (listing.listing_type !== "physical") {
        return {
          success: false,
          error: "Variations are only supported for physical products",
          error_code: "INVALID_LISTING_TYPE",
        };
      }

      const {
        variation_name,
        variation_value,
        price_adjustment = 0,
        stock = null,
        sku = null,
        weight = null,
        display_order = 0,
        is_available = true,
        variation_metadata = {},
      } = variationData;

      if (!variation_name || !variation_value) {
        return {
          success: false,
          error: "Variation name and value are required",
          error_code: "MISSING_VARIATION_DATA",
        };
      }

      const variationPayload = {
        listing_id: listingId,
        variation_name: variation_name.trim(),
        variation_value: variation_value.trim(),
        price_adjustment: parseFloat(price_adjustment),
        stock: stock !== null ? parseInt(stock) : null,
        sku: sku?.trim() || null,
        weight: weight !== null ? parseFloat(weight) : null,
        display_order: parseInt(display_order),
        is_available,
        variation_metadata,
      };

      console.log(
        "🎛️ ListingVariationsService.addVariation - Inserting variation:",
        variationPayload
      );

      const { data: variation, error: insertError } = await supabase
        .from("listing_variations")
        .insert(variationPayload)
        .select()
        .single();

      if (insertError) {
        console.error(
          "🎛️ ListingVariationsService.addVariation - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🎛️ ListingVariationsService.addVariation - Variation added successfully:",
        variation.id
      );

      return {
        success: true,
        variation: variation,
        message: "Variation added successfully",
      };
    } catch (error) {
      console.error(
        "🎛️ ListingVariationsService.addVariation - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get variations for a listing
   * @param {string} listingId - Listing ID
   * @returns {Object} Result with variations array
   */
  async getVariations(listingId) {
    console.log(
      "📋 ListingVariationsService.getVariations - Fetching variations for listing:",
      listingId
    );

    if (!listingId) {
      console.warn(
        "📋 ListingVariationsService.getVariations - No listing ID provided"
      );
      return {
        success: true,
        data: [],
        variations: [],
      };
    }

    try {
      const { data: variations, error: queryError } = await supabase
        .from("listing_variations")
        .select("*")
        .eq("listing_id", listingId)
        .order("display_order", { ascending: true })
        .order("variation_name", { ascending: true })
        .order("variation_value", { ascending: true });

      if (queryError) {
        console.error(
          "📋 ListingVariationsService.getVariations - Query error:",
          queryError
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        `📋 ListingVariationsService.getVariations - Found ${variations.length} variations`
      );

      return {
        success: true,
        variations: variations || [],
      };
    } catch (error) {
      console.error(
        "📋 ListingVariationsService.getVariations - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update variation
   * @param {string} variationId - Variation ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated variation
   */
  async updateVariation(variationId, updateData) {
    console.log(
      "✏️ ListingVariationsService.updateVariation - Updating variation:",
      variationId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the variation through listing
      const { data: variation, error: variationError } = await supabase
        .from("listing_variations")
        .select(
          `
          id,
          listing_id,
          listings!inner(
            shop_id,
            shops!inner(user_id)
          )
        `
        )
        .eq("id", variationId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (variationError || !variation) {
        return {
          success: false,
          error: "Variation not found or access denied",
          error_code: "VARIATION_ACCESS_DENIED",
        };
      }

      // Clean update data
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      console.log(
        "✏️ ListingVariationsService.updateVariation - Update payload:",
        cleanUpdateData
      );

      const { data: updatedVariation, error: updateError } = await supabase
        .from("listing_variations")
        .update(cleanUpdateData)
        .eq("id", variationId)
        .select()
        .single();

      if (updateError) {
        console.error(
          "✏️ ListingVariationsService.updateVariation - Update error:",
          updateError
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "✏️ ListingVariationsService.updateVariation - Variation updated successfully"
      );

      return {
        success: true,
        variation: updatedVariation,
        message: "Variation updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ ListingVariationsService.updateVariation - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Delete variation
   * @param {string} variationId - Variation ID
   * @returns {Object} Result with success/error status
   */
  async deleteVariation(variationId) {
    console.log(
      "🗑️ ListingVariationsService.deleteVariation - Deleting variation:",
      variationId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the variation through listing
      const { data: variation, error: variationError } = await supabase
        .from("listing_variations")
        .select(
          `
          id,
          variation_name,
          variation_value,
          listing_id,
          listings!inner(
            shop_id,
            shops!inner(user_id)
          )
        `
        )
        .eq("id", variationId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (variationError || !variation) {
        return {
          success: false,
          error: "Variation not found or access denied",
          error_code: "VARIATION_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("listing_variations")
        .delete()
        .eq("id", variationId);

      if (deleteError) {
        console.error(
          "🗑️ ListingVariationsService.deleteVariation - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🗑️ ListingVariationsService.deleteVariation - Variation deleted successfully"
      );

      return {
        success: true,
        message: `Variation "${variation.variation_name}: ${variation.variation_value}" deleted successfully`,
      };
    } catch (error) {
      console.error(
        "🗑️ ListingVariationsService.deleteVariation - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
};

export const listingAttributesService = {
  /**
   * Add attribute to listing
   * @param {string} listingId - Listing ID
   * @param {Object} attributeData - Attribute information
   * @returns {Object} Result with success/error status
   */
  async addAttribute(listingId, attributeData) {
    console.log(
      "📝 ListingAttributesService.addAttribute - Adding attribute to listing:",
      listingId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the listing
      const { data: listing, error: listingError } = await supabase
        .from("listings")
        .select(
          `
          id,
          shop_id,
          shops!inner(user_id)
        `
        )
        .eq("id", listingId)
        .eq("shops.user_id", user.id)
        .single();

      if (listingError || !listing) {
        return {
          success: false,
          error: "Listing not found or access denied",
          error_code: "LISTING_ACCESS_DENIED",
        };
      }

      const {
        attribute_name,
        attribute_value,
        attribute_type = "text",
        display_order = 0,
        is_filterable = false,
      } = attributeData;

      if (!attribute_name || !attribute_value) {
        return {
          success: false,
          error: "Attribute name and value are required",
          error_code: "MISSING_ATTRIBUTE_DATA",
        };
      }

      const attributePayload = {
        listing_id: listingId,
        attribute_name: attribute_name.trim(),
        attribute_value: attribute_value.toString().trim(),
        attribute_type,
        display_order: parseInt(display_order),
        is_filterable,
      };

      console.log(
        "📝 ListingAttributesService.addAttribute - Inserting attribute:",
        attributePayload
      );

      const { data: attribute, error: insertError } = await supabase
        .from("listing_attributes")
        .insert(attributePayload)
        .select()
        .single();

      if (insertError) {
        console.error(
          "📝 ListingAttributesService.addAttribute - Insert error:",
          insertError
        );
        return {
          success: false,
          error: insertError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "📝 ListingAttributesService.addAttribute - Attribute added successfully:",
        attribute.id
      );

      return {
        success: true,
        attribute: attribute,
        message: "Attribute added successfully",
      };
    } catch (error) {
      console.error(
        "📝 ListingAttributesService.addAttribute - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Get attributes for a listing
   * @param {string} listingId - Listing ID
   * @returns {Object} Result with attributes array
   */
  async getAttributes(listingId) {
    console.log(
      "📋 ListingAttributesService.getAttributes - Fetching attributes for listing:",
      listingId
    );

    try {
      const { data: attributes, error: queryError } = await supabase
        .from("listing_attributes")
        .select("*")
        .eq("listing_id", listingId)
        .order("display_order", { ascending: true })
        .order("attribute_name", { ascending: true });

      if (queryError) {
        console.error(
          "📋 ListingAttributesService.getAttributes - Query error:",
          queryError
        );
        return {
          success: false,
          error: queryError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        `📋 ListingAttributesService.getAttributes - Found ${attributes.length} attributes`
      );

      return {
        success: true,
        attributes: attributes || [],
      };
    } catch (error) {
      console.error(
        "📋 ListingAttributesService.getAttributes - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Update attribute
   * @param {string} attributeId - Attribute ID
   * @param {Object} updateData - Fields to update
   * @returns {Object} Result with updated attribute
   */
  async updateAttribute(attributeId, updateData) {
    console.log(
      "✏️ ListingAttributesService.updateAttribute - Updating attribute:",
      attributeId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the attribute through listing
      const { data: attribute, error: attributeError } = await supabase
        .from("listing_attributes")
        .select(
          `
          id,
          listing_id,
          listings!inner(
            shop_id,
            shops!inner(user_id)
          )
        `
        )
        .eq("id", attributeId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (attributeError || !attribute) {
        return {
          success: false,
          error: "Attribute not found or access denied",
          error_code: "ATTRIBUTE_ACCESS_DENIED",
        };
      }

      // Clean update data
      const cleanUpdateData = Object.fromEntries(
        Object.entries(updateData).filter(([_, value]) => value !== undefined)
      );

      console.log(
        "✏️ ListingAttributesService.updateAttribute - Update payload:",
        cleanUpdateData
      );

      const { data: updatedAttribute, error: updateError } = await supabase
        .from("listing_attributes")
        .update(cleanUpdateData)
        .eq("id", attributeId)
        .select()
        .single();

      if (updateError) {
        console.error(
          "✏️ ListingAttributesService.updateAttribute - Update error:",
          updateError
        );
        return {
          success: false,
          error: updateError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "✏️ ListingAttributesService.updateAttribute - Attribute updated successfully"
      );

      return {
        success: true,
        attribute: updatedAttribute,
        message: "Attribute updated successfully",
      };
    } catch (error) {
      console.error(
        "✏️ ListingAttributesService.updateAttribute - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },

  /**
   * Delete attribute
   * @param {string} attributeId - Attribute ID
   * @returns {Object} Result with success/error status
   */
  async deleteAttribute(attributeId) {
    console.log(
      "🗑️ ListingAttributesService.deleteAttribute - Deleting attribute:",
      attributeId
    );

    try {
      // Get current user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        return {
          success: false,
          error: "User not authenticated",
          error_code: "NOT_AUTHENTICATED",
        };
      }

      // Verify user owns the attribute through listing
      const { data: attribute, error: attributeError } = await supabase
        .from("listing_attributes")
        .select(
          `
          id,
          attribute_name,
          listing_id,
          listings!inner(
            shop_id,
            shops!inner(user_id)
          )
        `
        )
        .eq("id", attributeId)
        .eq("listings.shops.user_id", user.id)
        .single();

      if (attributeError || !attribute) {
        return {
          success: false,
          error: "Attribute not found or access denied",
          error_code: "ATTRIBUTE_ACCESS_DENIED",
        };
      }

      const { error: deleteError } = await supabase
        .from("listing_attributes")
        .delete()
        .eq("id", attributeId);

      if (deleteError) {
        console.error(
          "🗑️ ListingAttributesService.deleteAttribute - Delete error:",
          deleteError
        );
        return {
          success: false,
          error: deleteError.message,
          error_code: "DATABASE_ERROR",
        };
      }

      console.log(
        "🗑️ ListingAttributesService.deleteAttribute - Attribute deleted successfully"
      );

      return {
        success: true,
        message: `Attribute "${attribute.attribute_name}" deleted successfully`,
      };
    } catch (error) {
      console.error(
        "🗑️ ListingAttributesService.deleteAttribute - Unexpected error:",
        error
      );
      return {
        success: false,
        error: error.message,
        error_code: "UNEXPECTED_ERROR",
      };
    }
  },
};

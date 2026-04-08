/**
 * Promotional Video Validation Schema
 * Zod-based validation for promotional video uploads
 * @module promotionalVideoValidation
 */

import { z } from "zod";
import {
  MAX_VIDEO_SIZE_MB,
  MAX_VIDEO_DURATION,
  MIN_VIDEO_DURATION,
} from "@/lib/utils/videoUtils";

// ============================================================================
// ENUMS
// ============================================================================

export const MEDIA_TYPES = {
  SHOP_VIDEO: "shop_video",
  PRODUCT_VIDEO: "product_video",
};

export const VIDEO_SOURCES = {
  FILE: "file",
  URL: "url",
};

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

/**
 * Shop Video Upload Schema (Step 1)
 */
export const shopVideoSchema = z
  .object({
    // Video source (file or URL) - at least one required
    file: z
      .instanceof(File, { message: "Must be a valid file" })
      .nullable()
      .optional(),
    url: z
      .string()
      .url({ message: "Must be a valid URL" })
      .or(z.literal(""))
      .optional(),

    // Required fields
    title: z
      .string()
      .min(3, { message: "Title must be at least 3 characters" })
      .max(255, { message: "Title must not exceed 255 characters" })
      .trim(),

    description: z
      .string()
      .min(10, { message: "Description must be at least 10 characters" })
      .max(1000, { message: "Description must not exceed 1000 characters" })
      .trim(),

    // Optional thumbnail
    thumbnail: z
      .instanceof(File, { message: "Must be a valid image file" })
      .nullable()
      .optional(),
  })
  .refine((data) => data.file || (data.url && data.url.trim() !== ""), {
    message: "Either video file or video URL is required",
    path: ["file"],
  })
  .refine(
    (data) => {
      // If file is provided, validate size
      if (data.file) {
        const sizeMB = data.file.size / (1024 * 1024);
        return sizeMB <= MAX_VIDEO_SIZE_MB;
      }
      return true;
    },
    {
      message: `Video file size must not exceed ${MAX_VIDEO_SIZE_MB}MB`,
      path: ["file"],
    }
  )
  .refine(
    (data) => {
      // If thumbnail is provided, validate it's an image
      if (data.thumbnail) {
        return data.thumbnail.type.startsWith("image/");
      }
      return true;
    },
    {
      message: "Thumbnail must be a valid image file (JPG, PNG, WebP)",
      path: ["thumbnail"],
    }
  )
  .refine(
    (data) => {
      // If thumbnail is provided, validate size (5MB max)
      if (data.thumbnail) {
        const sizeMB = data.thumbnail.size / (1024 * 1024);
        return sizeMB <= 5;
      }
      return true;
    },
    {
      message: "Thumbnail size must not exceed 5MB",
      path: ["thumbnail"],
    }
  );

/**
 * Product Video Upload Schema (Step 2)
 */
export const productVideoSchema = z
  .object({
    // Video source (file or URL) - at least one required
    file: z
      .instanceof(File, { message: "Must be a valid file" })
      .nullable()
      .optional(),
    url: z
      .string()
      .url({ message: "Must be a valid URL" })
      .or(z.literal(""))
      .optional(),

    // Required fields
    title: z
      .string()
      .min(3, { message: "Title must be at least 3 characters" })
      .max(255, { message: "Title must not exceed 255 characters" })
      .trim(),

    description: z
      .string()
      .min(10, { message: "Description must be at least 10 characters" })
      .max(1000, { message: "Description must not exceed 1000 characters" })
      .trim(),

    // Required product selection for product videos
    listingId: z
      .string()
      .min(1, { message: "Product selection is required for product videos" })
      .uuid({ message: "Invalid product ID" }),

    // Optional thumbnail
    thumbnail: z
      .instanceof(File, { message: "Must be a valid image file" })
      .nullable()
      .optional(),
  })
  .refine((data) => data.file || (data.url && data.url.trim() !== ""), {
    message: "Either video file or video URL is required",
    path: ["file"],
  })
  .refine(
    (data) => {
      // If file is provided, validate size
      if (data.file) {
        const sizeMB = data.file.size / (1024 * 1024);
        return sizeMB <= MAX_VIDEO_SIZE_MB;
      }
      return true;
    },
    {
      message: `Video file size must not exceed ${MAX_VIDEO_SIZE_MB}MB`,
      path: ["file"],
    }
  )
  .refine(
    (data) => {
      // If thumbnail is provided, validate it's an image
      if (data.thumbnail) {
        return data.thumbnail.type.startsWith("image/");
      }
      return true;
    },
    {
      message: "Thumbnail must be a valid image file (JPG, PNG, WebP)",
      path: ["thumbnail"],
    }
  )
  .refine(
    (data) => {
      // If thumbnail is provided, validate size (5MB max)
      if (data.thumbnail) {
        const sizeMB = data.thumbnail.size / (1024 * 1024);
        return sizeMB <= 5;
      }
      return true;
    },
    {
      message: "Thumbnail size must not exceed 5MB",
      path: ["thumbnail"],
    }
  );

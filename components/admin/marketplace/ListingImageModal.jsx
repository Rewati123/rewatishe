"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

const ListingImageModal = ({ isOpen, onClose, onSuccess, listingId, image = null }) => {
  const [formData, setFormData] = useState({
    listing_id: listingId || "",
    image_url: "",
    alt_text: "",
    display_order: 0,
    is_primary: false,
    file_size: null,
    width: null,
    height: null,
    image_type: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [errors, setErrors] = useState({});

  const getImageDimensions = (file) =>
    new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ width: null, height: null });
      };

      img.src = objectUrl;
    });

  // Initialize form data when image prop changes
  useEffect(() => {
    if (image) {
      setFormData({
        listing_id: image.listing_id || listingId,
        image_url: image.image_url || "",
        alt_text: image.alt_text || "",
        display_order: image.display_order || 0,
        is_primary: image.is_primary || false,
        file_size: image.file_size || null,
        width: image.width || null,
        height: image.height || null,
        image_type: image.image_type || "",
      });
    } else {
      setFormData({
        listing_id: listingId || "",
        image_url: "",
        alt_text: "",
        display_order: 0,
        is_primary: false,
        file_size: null,
        width: null,
        height: null,
        image_type: "",
      });
    }

    setSelectedFileName("");
  }, [image, listingId]);

  const uploadImageFile = async (file) => {
    if (!file) return;

    if (!formData.listing_id) {
      toast.error("Listing ID is required before uploading");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, PNG, WebP, and GIF images are allowed");
      return;
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("File size too large. Maximum is 10MB");
      return;
    }

    setIsUploading(true);
    setSelectedFileName(file.name);

    try {
      const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${formData.listing_id}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("listing-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("listing-images").getPublicUrl(filePath);

      const dims = await getImageDimensions(file);

      setFormData((prev) => ({
        ...prev,
        image_url: publicUrl,
        file_size: file.size,
        image_type: file.type.replace("image/", "") || fileExt,
        width: dims.width,
        height: dims.height,
      }));

      setErrors((prev) => {
        const next = { ...prev };
        delete next.image_url;
        return next;
      });

      toast.success("Image uploaded successfully");
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error(error.message || "Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.listing_id) {
      newErrors.listing_id = "Listing ID is required";
    }

    if (!formData.image_url) {
      newErrors.image_url = "Image URL is required";
    } else if (!formData.image_url.match(/^https?:\/\//)) {
      newErrors.image_url = "Image URL must start with http:// or https://";
    }

    if (formData.display_order < 0) {
      newErrors.display_order = "Display order must be >= 0";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fix the validation errors");
      return;
    }

    setIsLoading(true);

    try {
      const url = image
        ? `/api/admin/listing-images`
        : `/api/admin/listing-images`;

      const method = image ? "PUT" : "POST";
      const payload = image ? { id: image.id, ...formData } : formData;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to save image");
      }

      toast.success(
        image ? "Image updated successfully" : "Image created successfully"
      );
      onSuccess?.(result.data);
      onClose();
    } catch (error) {
      console.error("Error saving image:", error);
      toast.error(error.message || "Failed to save image");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {image ? "Edit Listing Image" : "Add Listing Image"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Upload File */}
          <div className="space-y-2">
            <Label htmlFor="upload_image">Upload Image</Label>
            <Input
              id="upload_image"
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
              disabled={isLoading || isUploading}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  await uploadImageFile(file);
                }
                e.target.value = "";
              }}
            />
            <p className="text-xs text-muted-foreground">
              Upload from your device (max 10MB). URL and metadata will auto-fill.
            </p>
            {selectedFileName && (
              <p className="text-xs text-muted-foreground truncate">
                Selected: {selectedFileName}
              </p>
            )}
          </div>

          {/* Image URL */}
          <div className="space-y-2">
            <Label htmlFor="image_url">
              Image URL <span className="text-red-500">*</span>
            </Label>
            <Input
              id="image_url"
              type="url"
              value={formData.image_url}
              onChange={(e) => handleChange("image_url", e.target.value)}
              placeholder="https://example.com/image.jpg"
              className={errors.image_url ? "border-red-500" : ""}
              disabled={isUploading}
            />
            {errors.image_url && (
              <p className="text-sm text-red-500">{errors.image_url}</p>
            )}
          </div>

          {/* Alt Text */}
          <div className="space-y-2">
            <Label htmlFor="alt_text">Alt Text</Label>
            <Input
              id="alt_text"
              type="text"
              value={formData.alt_text}
              onChange={(e) => handleChange("alt_text", e.target.value)}
              placeholder="Describe the image for accessibility"
            />
          </div>

          {/* Display Order */}
          <div className="space-y-2">
            <Label htmlFor="display_order">Display Order</Label>
            <Input
              id="display_order"
              type="number"
              min="0"
              value={formData.display_order}
              onChange={(e) =>
                handleChange("display_order", parseInt(e.target.value) || 0)
              }
              className={errors.display_order ? "border-red-500" : ""}
            />
            {errors.display_order && (
              <p className="text-sm text-red-500">{errors.display_order}</p>
            )}
          </div>

          {/* Is Primary */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_primary"
              checked={formData.is_primary}
              onCheckedChange={(checked) =>
                handleChange("is_primary", checked === true)
              }
            />
            <Label htmlFor="is_primary" className="cursor-pointer">
              Set as primary image
            </Label>
          </div>

          {/* Image Metadata */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="width">Width (px)</Label>
              <Input
                id="width"
                type="number"
                min="0"
                value={formData.width || ""}
                onChange={(e) =>
                  handleChange("width", parseInt(e.target.value) || null)
                }
                placeholder="1920"
                disabled={isUploading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="height">Height (px)</Label>
              <Input
                id="height"
                type="number"
                min="0"
                value={formData.height || ""}
                onChange={(e) =>
                  handleChange("height", parseInt(e.target.value) || null)
                }
                placeholder="1080"
                disabled={isUploading}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="file_size">File Size (bytes)</Label>
              <Input
                id="file_size"
                type="number"
                min="0"
                value={formData.file_size || ""}
                onChange={(e) =>
                  handleChange("file_size", parseInt(e.target.value) || null)
                }
                placeholder="1024000"
                disabled={isUploading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="image_type">Image Type</Label>
              <Input
                id="image_type"
                type="text"
                value={formData.image_type}
                onChange={(e) => handleChange("image_type", e.target.value)}
                placeholder="jpg, png, webp"
                disabled={isUploading}
              />
            </div>
          </div>

          {/* Image Preview */}
          {formData.image_url && (
            <div className="space-y-2">
              <Label>Preview</Label>
              <div className="border rounded-lg p-4">
                <img
                  src={formData.image_url}
                  alt={formData.alt_text || "Preview"}
                  className="max-w-full h-auto max-h-64 mx-auto"
                  onError={(e) => {
                    e.target.src = "/placeholder-image.png";
                    e.target.alt = "Failed to load image";
                  }}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading || isUploading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || isUploading}>
              {(isLoading || isUploading) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {isUploading
                ? "Uploading..."
                : image
                  ? "Update Image"
                  : "Add Image"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ListingImageModal;

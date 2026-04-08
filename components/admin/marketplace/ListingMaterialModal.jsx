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
import { Loader2, Leaf } from "lucide-react";
import { toast } from "sonner";

const ListingMaterialModal = ({
  isOpen,
  onClose,
  onSuccess,
  listingId,
  material = null,
}) => {
  const [formData, setFormData] = useState({
    listing_id: listingId || "",
    material_name: "",
    percentage: null,
    is_primary: false,
    is_sustainable: false,
    certification: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (material) {
      setFormData({
        listing_id: material.listing_id || listingId,
        material_name: material.material_name || "",
        percentage: material.percentage || null,
        is_primary: material.is_primary || false,
        is_sustainable: material.is_sustainable || false,
        certification: material.certification || "",
      });
    } else {
      setFormData({
        listing_id: listingId || "",
        material_name: "",
        percentage: null,
        is_primary: false,
        is_sustainable: false,
        certification: "",
      });
    }
  }, [material, listingId]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.listing_id) {
      newErrors.listing_id = "Listing ID is required";
    }
    if (!formData.material_name || formData.material_name.trim().length < 2) {
      newErrors.material_name = "Material name must be at least 2 characters";
    }
    if (
      formData.percentage !== null &&
      (formData.percentage < 0 || formData.percentage > 100)
    ) {
      newErrors.percentage = "Percentage must be between 0 and 100";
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
      const url = `/api/admin/listing-materials`;
      const method = material ? "PUT" : "POST";
      const payload = material ? { id: material.id, ...formData } : formData;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to save material");
      }

      toast.success(
        material
          ? "Material updated successfully"
          : "Material created successfully"
      );
      onSuccess?.(result.data);
      onClose();
    } catch (error) {
      console.error("Error saving material:", error);
      toast.error(error.message || "Failed to save material");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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
          <DialogTitle className="flex items-center gap-2">
            <Leaf className="w-5 h-5" />
            {material ? "Edit Material" : "Add Material"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="material_name">
              Material Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="material_name"
              type="text"
              value={formData.material_name}
              onChange={(e) => handleChange("material_name", e.target.value)}
              placeholder="Cotton, Silk, Recycled Plastic..."
              className={errors.material_name ? "border-red-500" : ""}
            />
            {errors.material_name && (
              <p className="text-sm text-red-500">{errors.material_name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="percentage">Percentage (%)</Label>
            <Input
              id="percentage"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={formData.percentage || ""}
              onChange={(e) =>
                handleChange("percentage", parseFloat(e.target.value) || null)
              }
              placeholder="100"
              className={errors.percentage ? "border-red-500" : ""}
            />
            {errors.percentage && (
              <p className="text-sm text-red-500">{errors.percentage}</p>
            )}
            <p className="text-xs text-gray-500">
              What percentage of the product is made from this material?
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="certification">Certification</Label>
            <Input
              id="certification"
              type="text"
              value={formData.certification}
              onChange={(e) => handleChange("certification", e.target.value)}
              placeholder="Organic, Fair Trade, GOTS..."
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_primary"
                checked={formData.is_primary}
                onCheckedChange={(checked) => handleChange("is_primary", checked)}
              />
              <Label htmlFor="is_primary" className="cursor-pointer">
                Primary material
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="is_sustainable"
                checked={formData.is_sustainable}
                onCheckedChange={(checked) =>
                  handleChange("is_sustainable", checked)
                }
              />
              <Label htmlFor="is_sustainable" className="cursor-pointer">
                Sustainable/Eco-friendly material
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {material ? "Update Material" : "Add Material"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ListingMaterialModal;

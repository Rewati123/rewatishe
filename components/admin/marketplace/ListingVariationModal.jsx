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

const ListingVariationModal = ({
  isOpen,
  onClose,
  onSuccess,
  listingId,
  variation = null,
}) => {
  const [formData, setFormData] = useState({
    listing_id: listingId || "",
    variation_name: "",
    variation_value: "",
    price_adjustment: 0,
    stock: null,
    sku: "",
    weight: null,
    display_order: 0,
    is_available: true,
    variation_metadata: {},
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (variation) {
      setFormData({
        listing_id: variation.listing_id || listingId,
        variation_name: variation.variation_name || "",
        variation_value: variation.variation_value || "",
        price_adjustment: variation.price_adjustment || 0,
        stock: variation.stock || null,
        sku: variation.sku || "",
        weight: variation.weight || null,
        display_order: variation.display_order || 0,
        is_available: variation.is_available !== undefined ? variation.is_available : true,
        variation_metadata: variation.variation_metadata || {},
      });
    } else {
      setFormData({
        listing_id: listingId || "",
        variation_name: "",
        variation_value: "",
        price_adjustment: 0,
        stock: null,
        sku: "",
        weight: null,
        display_order: 0,
        is_available: true,
        variation_metadata: {},
      });
    }
  }, [variation, listingId]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.listing_id) {
      newErrors.listing_id = "Listing ID is required";
    }
    if (!formData.variation_name || formData.variation_name.trim().length < 1) {
      newErrors.variation_name = "Variation name is required";
    }
    if (!formData.variation_value || formData.variation_value.trim().length < 1) {
      newErrors.variation_value = "Variation value is required";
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
      const url = `/api/admin/listing-variations`;
      const method = variation ? "PUT" : "POST";
      const payload = variation ? { id: variation.id, ...formData } : formData;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to save variation");
      }

      toast.success(
        variation
          ? "Variation updated successfully"
          : "Variation created successfully"
      );
      onSuccess?.(result.data);
      onClose();
    } catch (error) {
      console.error("Error saving variation:", error);
      toast.error(error.message || "Failed to save variation");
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
          <DialogTitle>
            {variation ? "Edit Listing Variation" : "Add Listing Variation"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="variation_name">
                Variation Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="variation_name"
                type="text"
                value={formData.variation_name}
                onChange={(e) => handleChange("variation_name", e.target.value)}
                placeholder="Size, Color, Material..."
                className={errors.variation_name ? "border-red-500" : ""}
              />
              {errors.variation_name && (
                <p className="text-sm text-red-500">{errors.variation_name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="variation_value">
                Variation Value <span className="text-red-500">*</span>
              </Label>
              <Input
                id="variation_value"
                type="text"
                value={formData.variation_value}
                onChange={(e) => handleChange("variation_value", e.target.value)}
                placeholder="Large, Red, Cotton..."
                className={errors.variation_value ? "border-red-500" : ""}
              />
              {errors.variation_value && (
                <p className="text-sm text-red-500">{errors.variation_value}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price_adjustment">Price Adjustment</Label>
              <Input
                id="price_adjustment"
                type="number"
                step="0.01"
                value={formData.price_adjustment}
                onChange={(e) =>
                  handleChange("price_adjustment", parseFloat(e.target.value) || 0)
                }
                placeholder="0.00"
              />
              <p className="text-xs text-gray-500">
                Positive for increase, negative for discount
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Stock</Label>
              <Input
                id="stock"
                type="number"
                min="0"
                value={formData.stock || ""}
                onChange={(e) =>
                  handleChange("stock", parseInt(e.target.value) || null)
                }
                placeholder="100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sku">SKU</Label>
              <Input
                id="sku"
                type="text"
                value={formData.sku}
                onChange={(e) => handleChange("sku", e.target.value)}
                placeholder="PROD-VAR-001"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                step="0.001"
                min="0"
                value={formData.weight || ""}
                onChange={(e) =>
                  handleChange("weight", parseFloat(e.target.value) || null)
                }
                placeholder="0.5"
              />
            </div>
          </div>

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
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_available"
              checked={formData.is_available}
              onCheckedChange={(checked) => handleChange("is_available", checked)}
            />
            <Label htmlFor="is_available" className="cursor-pointer">
              Available for purchase
            </Label>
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
              {variation ? "Update Variation" : "Add Variation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ListingVariationModal;

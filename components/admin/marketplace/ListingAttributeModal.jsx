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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const ListingAttributeModal = ({
  isOpen,
  onClose,
  onSuccess,
  listingId,
  attribute = null,
}) => {
  const [formData, setFormData] = useState({
    listing_id: listingId || "",
    attribute_name: "",
    attribute_value: "",
    attribute_type: "text",
    display_order: 0,
    is_filterable: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (attribute) {
      setFormData({
        listing_id: attribute.listing_id || listingId,
        attribute_name: attribute.attribute_name || "",
        attribute_value: attribute.attribute_value || "",
        attribute_type: attribute.attribute_type || "text",
        display_order: attribute.display_order || 0,
        is_filterable: attribute.is_filterable || false,
      });
    } else {
      setFormData({
        listing_id: listingId || "",
        attribute_name: "",
        attribute_value: "",
        attribute_type: "text",
        display_order: 0,
        is_filterable: false,
      });
    }
  }, [attribute, listingId]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.listing_id) {
      newErrors.listing_id = "Listing ID is required";
    }
    if (!formData.attribute_name || formData.attribute_name.trim().length < 1) {
      newErrors.attribute_name = "Attribute name is required";
    }
    if (!formData.attribute_value) {
      newErrors.attribute_value = "Attribute value is required";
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
      const url = `/api/admin/listing-attributes`;
      const method = attribute ? "PUT" : "POST";
      const payload = attribute ? { id: attribute.id, ...formData } : formData;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to save attribute");
      }

      toast.success(
        attribute
          ? "Attribute updated successfully"
          : "Attribute created successfully"
      );
      onSuccess?.(result.data);
      onClose();
    } catch (error) {
      console.error("Error saving attribute:", error);
      toast.error(error.message || "Failed to save attribute");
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
            {attribute ? "Edit Listing Attribute" : "Add Listing Attribute"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="attribute_name">
              Attribute Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="attribute_name"
              type="text"
              value={formData.attribute_name}
              onChange={(e) => handleChange("attribute_name", e.target.value)}
              placeholder="Brand, Material, Care Instructions..."
              className={errors.attribute_name ? "border-red-500" : ""}
            />
            {errors.attribute_name && (
              <p className="text-sm text-red-500">{errors.attribute_name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="attribute_value">
              Attribute Value <span className="text-red-500">*</span>
            </Label>
            <Input
              id="attribute_value"
              type="text"
              value={formData.attribute_value}
              onChange={(e) => handleChange("attribute_value", e.target.value)}
              placeholder="Nike, 100% Cotton, Machine Wash Cold..."
              className={errors.attribute_value ? "border-red-500" : ""}
            />
            {errors.attribute_value && (
              <p className="text-sm text-red-500">{errors.attribute_value}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="attribute_type">Attribute Type</Label>
              <Select
                value={formData.attribute_type}
                onValueChange={(value) => handleChange("attribute_type", value)}
              >
                <SelectTrigger id="attribute_type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                  <SelectItem value="boolean">Boolean</SelectItem>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="url">URL</SelectItem>
                </SelectContent>
              </Select>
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
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_filterable"
              checked={formData.is_filterable}
              onCheckedChange={(checked) =>
                handleChange("is_filterable", checked)
              }
            />
            <Label htmlFor="is_filterable" className="cursor-pointer">
              Use this attribute for filtering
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
              {attribute ? "Update Attribute" : "Add Attribute"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ListingAttributeModal;

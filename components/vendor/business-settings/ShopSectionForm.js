/**
 * Shop Section Form Component
 * Reusable form for creating and editing shop sections
 */

"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

export default function ShopSectionForm({
  formData,
  onInputChange,
  onSubmit,
  onCancel,
  isLoading = false,
  isEditing = false,
  errors = {},
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-2">
      {/* Section Name */}
      <div>
        <Label htmlFor="section_name">Section Name *</Label>
        <Input
          id="section_name"
          value={formData.section_name}
          onChange={(e) => onInputChange("section_name", e.target.value)}
          placeholder="e.g., Featured Items, New Arrivals, Best Sellers"
          className={errors.section_name ? "border-red-500" : ""}
        />
        {errors.section_name && (
          <p className="text-sm text-red-600 mt-1">{errors.section_name}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          Choose a clear, descriptive name for your section
        </p>
      </div>

      {/* Description */}
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => onInputChange("description", e.target.value)}
          placeholder="Optional description to help customers understand this section (e.g., 'Our most popular items this month')"
          rows={3}
          className={errors.description ? "border-red-500" : ""}
        />
        {errors.description && (
          <p className="text-sm text-red-600 mt-1">{errors.description}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          Add a helpful description to guide your customers
        </p>
      </div>

      {/* Display Order */}
      <div>
        <Label htmlFor="display_order">Display Order</Label>
        <Input
          id="display_order"
          type="number"
          min="0"
          max="999"
          value={formData.display_order}
          onChange={(e) =>
            onInputChange("display_order", parseInt(e.target.value) || 0)
          }
          className={errors.display_order ? "border-red-500" : ""}
        />
        {errors.display_order && (
          <p className="text-sm text-red-600 mt-1">{errors.display_order}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          Lower numbers appear first (0 = first, 1 = second, etc.)
        </p>
      </div>

      {/* Section Settings */}
      <div className="space-y-3">
        <Label>Section Settings</Label>
        <div className="flex items-center justify-between p-3 border rounded-lg">
          <div>
            <Label htmlFor="is_active" className="font-medium">
              Active Section
            </Label>
            <p className="text-sm text-gray-600">
              Section is visible to customers and can be used
            </p>
          </div>
          <Switch
            id="is_active"
            checked={formData.is_active}
            onCheckedChange={(checked) => onInputChange("is_active", checked)}
          />
        </div>
      </div>

      {/* General Form Errors */}
      {errors.general && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-800 font-medium text-sm mb-1">Error:</p>
          <p className="text-red-700 text-sm">{errors.general}</p>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isEditing ? "Update Section" : "Create Section"}
        </Button>
      </div>
    </form>
  );
}

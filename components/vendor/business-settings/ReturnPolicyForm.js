/**
 * Return Policy Form Component
 * Reusable form for creating and editing return policies
 */

"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

export default function ReturnPolicyForm({
  formData,
  onInputChange,
  onSubmit,
  onCancel,
  isLoading = false,
  isEditing = false,
  errors = [],
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Policy Name */}
      <div>
        <Label htmlFor="policy_name">Policy Name *</Label>
        <Input
          id="policy_name"
          value={formData.policy_name}
          onChange={(e) => onInputChange("policy_name", e.target.value)}
          placeholder="e.g., Standard Return Policy"
          className={
            errors.some((e) => e.includes("Policy name"))
              ? "border-red-500"
              : ""
          }
          required
          aria-required="true"
        />
      </div>

      {/* Return Window */}
      <div>
        <Label htmlFor="return_window_days">Return Window (Days) *</Label>
        <Input
          id="return_window_days"
          type="number"
          min="1"
          max="365"
          value={formData.return_window_days}
          onChange={(e) =>
            onInputChange("return_window_days", parseInt(e.target.value) || 0)
          }
          className={
            errors.some((e) => e.includes("Return window"))
              ? "border-red-500"
              : ""
          }
          required
          aria-required="true"
        />
      </div>

      {/* Accepted Services */}
      <div className="space-y-3">
        <Label>Accepted Services *</Label>
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="accepts_returns"
              checked={formData.accepts_returns}
              onCheckedChange={(checked) =>
                onInputChange("accepts_returns", checked)
              }
            />
            <Label htmlFor="accepts_returns">Accept Returns</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="accepts_exchanges"
              checked={formData.accepts_exchanges}
              onCheckedChange={(checked) =>
                onInputChange("accepts_exchanges", checked)
              }
            />
            <Label htmlFor="accepts_exchanges">Accept Exchanges</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="accepts_refunds"
              checked={formData.accepts_refunds}
              onCheckedChange={(checked) =>
                onInputChange("accepts_refunds", checked)
              }
            />
            <Label htmlFor="accepts_refunds">Accept Refunds</Label>
          </div>
        </div>
        {errors.some((e) => e.includes("service")) && (
          <p className="text-red-500 text-sm">
            At least one service must be selected
          </p>
        )}
      </div>

      {/* Return Shipping */}
      <div>
        <Label htmlFor="return_shipping_paid_by">
          Return Shipping Paid By *
        </Label>
        <Select
          value={formData.return_shipping_paid_by}
          onValueChange={(value) =>
            onInputChange("return_shipping_paid_by", value)
          }
        >
          <SelectTrigger
            className={
              errors.some((e) => e.includes("shipping")) ? "border-red-500" : ""
            }
            aria-required="true"
          >
            <SelectValue placeholder="Select who pays for return shipping" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="buyer">Buyer pays</SelectItem>
            <SelectItem value="seller">Seller pays</SelectItem>
            <SelectItem value="shared">Shared cost</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Condition Description */}
      <div>
        <Label htmlFor="condition_description">Condition Description</Label>
        <Textarea
          id="condition_description"
          value={formData.condition_description}
          onChange={(e) =>
            onInputChange("condition_description", e.target.value)
          }
          placeholder="Describe the condition items must be in for returns (e.g., 'Items must be unused with original packaging')"
          rows={2}
        />
      </div>

      {/* Policy Details */}
      <div>
        <Label htmlFor="policy_details">Additional Policy Details</Label>
        <Textarea
          id="policy_details"
          value={formData.policy_details}
          onChange={(e) => onInputChange("policy_details", e.target.value)}
          placeholder="Additional terms, conditions, and policy details"
          rows={3}
        />
      </div>

      {/* Policy Settings */}
      <div className="space-y-3">
        <Label>Policy Settings</Label>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label htmlFor="is_default" className="font-medium">
                Default Policy
              </Label>
              <p className="text-sm text-gray-600">
                Set as the default return policy for new products
              </p>
            </div>
            <Switch
              id="is_default"
              checked={formData.is_default}
              onCheckedChange={(checked) =>
                onInputChange("is_default", checked)
              }
            />
          </div>
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label htmlFor="is_active" className="font-medium">
                Active Policy
              </Label>
              <p className="text-sm text-gray-600">
                Policy is active and can be used
              </p>
            </div>
            <Switch
              id="is_active"
              checked={formData.is_active}
              onCheckedChange={(checked) => onInputChange("is_active", checked)}
            />
          </div>
        </div>
      </div>

      {/* Form Errors */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-800 font-medium text-sm mb-1">
            Please fix the following errors:
          </p>
          <ul className="text-red-700 text-sm space-y-1">
            {errors.map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isEditing ? "Update Policy" : "Create Policy"}
        </Button>
      </div>
    </form>
  );
}

"use client";

/**
 * Shop Edit Modal Component
 * Modal for editing shop information
 */

import { useState, useEffect } from "react";
import {
  X,
  Save,
  Loader2,
  Upload,
  Globe,
  Mail,
  Phone,
  MapPin,
  Scroll,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import useShopStore from "@/stores/shopStore";
import {
  validateShopData,
  COMMON_SHOP_CATEGORIES,
  SUPPORTED_CURRENCIES,
} from "@/lib/utils/shop-utils";


export default function ShopEditModal({ shop, isOpen, onClose }) {
  const { updateShop, isUpdatingShop, error } = useShopStore();

  const [formData, setFormData] = useState({
    shop_name: "",
    shop_description: "",
    logo_url: "",
    website_url: "",
    shop_phone_number: "",
    shop_email: "",
    shop_categories: [],
    shop_currency: SUPPORTED_CURRENCIES[0].code,
    social_links: {
      instagram: "",
      facebook: "",
      twitter: "",
      linkedin: "",
    },
  });
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (shop && isOpen) {
      setFormData({
        shop_name: shop.shop_name || "",
        shop_description: shop.shop_description || "",
        logo_url: shop.logo_url || "",
        website_url: shop.website_url || "",
        shop_phone_number: shop.shop_phone_number || "",
        shop_email: shop.shop_email || "",
        shop_categories: shop.shop_categories || [],
        shop_currency: shop.shop_currency || SUPPORTED_CURRENCIES[0].code,
        social_links: {
          instagram: shop.social_links?.instagram || "",
          facebook: shop.social_links?.facebook || "",
          twitter: shop.social_links?.twitter || "",
          linkedin: shop.social_links?.linkedin || "",
        },
      });
      setValidationErrors({});
    }
  }, [shop, isOpen]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear field error when user starts typing
    if (validationErrors[field]) {
      setValidationErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSocialLinkChange = (platform, value) => {
    setFormData((prev) => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [platform]: value,
      },
    }));
  };

  const handleCategoryToggle = (category) => {
    setFormData((prev) => ({
      ...prev,
      shop_categories: prev.shop_categories.includes(category)
        ? prev.shop_categories.filter((c) => c !== category)
        : [...prev.shop_categories, category],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form data
    const validation = validateShopData(formData);
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }

    try {
      const result = await updateShop(shop.id, formData);

      if (result.success) {
        toast({
          title: "Shop Updated",
          description: "Your shop information has been updated successfully.",
        });
        onClose();
      } else {
        toast({
          title: "Update Failed",
          description:
            result.error || "Failed to update shop. Please try again.",
          variant: "destructive",
        });
      }
    } catch (err) {
      toast({
        title: "Update Failed",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    if (!isUpdatingShop) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
   <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Edit Shop Information</DialogTitle>
          <DialogDescription>
            Update your shop details and settings
          </DialogDescription>
        </DialogHeader>
      <ScrollArea className="flex-1 overflow-y-auto px-1">
     <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h3 className="font-semibold">Basic Information</h3>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="shop_name">Shop Name *</Label>
                  <Input
                    id="shop_name"
                    value={formData.shop_name}
                    onChange={(e) =>
                      handleInputChange("shop_name", e.target.value)
                    }
                    placeholder="Enter shop name"
                    className={
                      validationErrors.shop_name ? "border-red-500" : ""
                    }
                  />
                  {validationErrors.shop_name && (
                    <p className="text-sm text-red-600 mt-1">
                      {validationErrors.shop_name}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="logo_url">Logo URL</Label>
                  <Input
                    id="logo_url"
                    value={formData.logo_url}
                    onChange={(e) =>
                      handleInputChange("logo_url", e.target.value)
                    }
                    placeholder="https://example.com/logo.jpg"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div>
                  <Label htmlFor="shop_currency">Shop Currency</Label>
                  <select
                    id="shop_currency"
                    value={formData.shop_currency}
                    onChange={(e) =>
                      handleInputChange("shop_currency", e.target.value)
                    }
                    className={`w-full border rounded-lg p-2 ${
                      validationErrors.shop_currency ? "border-red-500" : ""
                    }`}
                  >
                    {SUPPORTED_CURRENCIES.map((currency) => (
                      <option key={currency.code} value={currency.code}>
                        {currency.name} ({currency.symbol})
                      </option>
                    ))}
                  </select>
                  {validationErrors.shop_currency && (
                    <p className="text-sm text-red-600 mt-1">
                      {validationErrors.shop_currency}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="shop_description">Description</Label>
                <Textarea
                  id="shop_description"
                  value={formData.shop_description}
                  onChange={(e) =>
                    handleInputChange("shop_description", e.target.value)
                  }
                  placeholder="Describe your shop and what you offer..."
                  rows={3}
                  className={
                    validationErrors.shop_description ? "border-red-500" : ""
                  }
                />
                {validationErrors.shop_description && (
                  <p className="text-sm text-red-600 mt-1">
                    {validationErrors.shop_description}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h3 className="font-semibold">Contact Information</h3>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="shop_email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <Input
                      id="shop_email"
                      type="email"
                      value={formData.shop_email}
                      onChange={(e) =>
                        handleInputChange("shop_email", e.target.value)
                      }
                      placeholder="shop@example.com"
                      className={`pl-10 ${
                        validationErrors.shop_email ? "border-red-500" : ""
                      }`}
                    />
                  </div>
                  {validationErrors.shop_email && (
                    <p className="text-sm text-red-600 mt-1">
                      {validationErrors.shop_email}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="shop_phone_number">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <Input
                      id="shop_phone_number"
                      value={formData.shop_phone_number}
                      onChange={(e) =>
                        handleInputChange("shop_phone_number", e.target.value)
                      }
                      placeholder="+1 (555) 123-4567"
                      className={`pl-10 ${
                        validationErrors.shop_phone_number
                          ? "border-red-500"
                          : ""
                      }`}
                    />
                  </div>
                  {validationErrors.shop_phone_number && (
                    <p className="text-sm text-red-600 mt-1">
                      {validationErrors.shop_phone_number}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="website_url">Website URL</Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <Input
                    id="website_url"
                    value={formData.website_url}
                    onChange={(e) =>
                      handleInputChange("website_url", e.target.value)
                    }
                    placeholder="https://yourshop.com"
                    className={`pl-10 ${
                      validationErrors.website_url ? "border-red-500" : ""
                    }`}
                  />
                </div>
                {validationErrors.website_url && (
                  <p className="text-sm text-red-600 mt-1">
                    {validationErrors.website_url}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Categories */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h3 className="font-semibold">Categories</h3>
              <p className="text-sm text-gray-600">
                Select categories that best describe your shop (select multiple)
              </p>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {COMMON_SHOP_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategoryToggle(category)}
                    className={`text-left p-2 border rounded-lg text-sm transition-colors ${
                      formData.shop_categories.includes(category)
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              {formData.shop_categories.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {formData.shop_categories.map((category) => (
                    <Badge key={category} variant="secondary">
                      {category}
                    </Badge>
                  ))}
                </div>
              )}

              {validationErrors.shop_categories && (
                <p className="text-sm text-red-600">
                  {validationErrors.shop_categories}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Social Media */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h3 className="font-semibold">Social Media Links</h3>

              <div className="grid md:grid-cols-2 gap-4">
                {Object.entries(formData.social_links).map(
                  ([platform, url]) => (
                    <div key={platform}>
                      <Label htmlFor={platform} className="capitalize">
                        {platform}
                      </Label>
                      <Input
                        id={platform}
                        value={url}
                        onChange={(e) =>
                          handleSocialLinkChange(platform, e.target.value)
                        }
                        placeholder={`https://${platform}.com/yourshop`}
                      />
                    </div>
                  )
                )}
              </div>
            </CardContent>
          </Card>

          {/* Error Display */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800">{error}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isUpdatingShop}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isUpdatingShop}>
              {isUpdatingShop ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Update Shop
                </>
              )}
            </Button>
          </div>
        </form>
 </ScrollArea>
   
      </DialogContent>
    </Dialog>
  );
}

/**
 * Delivery Profiles Section Component
 * Updated with clear tier summary + tooltip
 */

"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Plus,
  Edit,
  Trash2,
  Package,
  Clock,
  DollarSign,
  Loader2,
  AlertTriangle,
  Truck,
  Info,
} from "lucide-react";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import {
  validateDeliveryProfile,
  sortDeliveryProfiles,
  getBusinessMarketplaceUtils,
} from "@/lib/utils/businessMarketplaceUtils";
import useShopStore from "@/stores/shopStore";
import { useAddresses, useAddressActions } from "@/stores/addressStore";
import DeliveryProfileForm from "./DeliveryProfileForm";

const getDefaultProfile = () => ({
  profile_name: "",
  is_default: false,
  shipping_zones: [],
  processing_time_min: 1,
  processing_time_max: 3,
  free_shipping_threshold: null,
  delivery_metadata: {},
  is_active: true,
  shipping_rate_type: "fixed",
  fixed_fee: 0,
});

function getCountryCodeFromAddress(address) {
  if (!address?.country) return null;
  const countryStr = String(address.country).toLowerCase().trim();

  const countryMappings = {
    india: "IN",
    "united states": "US",
    "united states of america": "US",
    usa: "US",
    us: "US",
    "united kingdom": "GB",
    uk: "GB",
    gb: "GB",
    "great britain": "GB",
    england: "GB",
    germany: "DE",
    de: "DE",
    deutschland: "DE",
    france: "FR",
    fr: "FR",
    italy: "IT",
    it: "IT",
    spain: "ES",
    es: "ES",
    canada: "CA",
    ca: "CA",
    australia: "AU",
    au: "AU",
    japan: "JP",
    jp: "JP",
    singapore: "SG",
    sg: "SG",
    "united arab emirates": "AE",
    uae: "AE",
    ae: "AE",
    brazil: "BR",
    br: "BR",
    netherlands: "NL",
    nl: "NL",
    switzerland: "CH",
    ch: "CH",
    sweden: "SE",
    se: "SE",
    norway: "NO",
    no: "NO",
  };

  if (countryStr.length === 2) return countryStr.toUpperCase();
  return countryMappings[countryStr] || null;
}

export default function DeliveryProfilesSection({ shopId }) {
  const { currentShop } = useShopStore();
  const businessUtils = getBusinessMarketplaceUtils(currentShop);
  const shopCurrency = businessUtils?.currencySymbol || "€";
  const shopCurrencyCode =
    currentShop?.shop_currency || businessUtils?.currency || "EUR";

  const addresses = useAddresses();
  const { fetchAddresses } = useAddressActions();

  const shopAddress = addresses.find(
    (addr) => addr.id === currentShop?.shop_address_id
  );
  const shopCountry = getCountryCodeFromAddress(shopAddress);

  const [dialogStates, setDialogStates] = useState({
    create: false,
    edit: false,
  });
  const [editingProfile, setEditingProfile] = useState(null);
  const [formData, setFormData] = useState(getDefaultProfile());
  const [formErrors, setFormErrors] = useState([]);
  const [showContent, setShowContent] = useState(false);

  const {
    deliveryProfiles,
    fetchDeliveryProfiles,
    createDeliveryProfile,
    updateDeliveryProfile,
    deleteDeliveryProfile,
    isLoading,
    error,
  } = useBusinessMarketplaceStore();

  const sortedProfiles = sortDeliveryProfiles(deliveryProfiles);

  useEffect(() => {
    const timer = setTimeout(() => setShowContent(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  useEffect(() => {
    if (shopId) {
      fetchDeliveryProfiles(shopId);
    }
  }, [shopId, fetchDeliveryProfiles]);

  const openDialog = useCallback((type, profile = null) => {
    if (type === "edit" && profile) {
      setEditingProfile(profile);

      const rates = profile.shipping_zones?.[0]?.rates || [];
      let shippingRateType = profile.shipping_rate_type || "fixed";
      let fixedFee = profile.fixed_fee || 0;

      if (!profile.shipping_rate_type && rates.length > 0) {
        const hasFreeThreshold = rates.some(
          (r) => r.fee === 0 && r.min_order > 0
        );
        const allSameFee = rates.every(
          (r) => r.fee === rates[0]?.fee && r.fee > 0
        );
        if (hasFreeThreshold || !allSameFee || rates.length > 1) {
          shippingRateType = "variable";
        } else {
          shippingRateType = "fixed";
          fixedFee = rates[0]?.fee || 0;
        }
      }

      setFormData({
        profile_name: profile.profile_name,
        is_default: profile.is_default,
        shipping_zones: profile.shipping_zones || [],
        processing_time_min: profile.processing_time_min,
        processing_time_max: profile.processing_time_max,
        free_shipping_threshold: profile.free_shipping_threshold || null,
        delivery_metadata: profile.delivery_metadata || {},
        is_active: profile.is_active !== undefined ? profile.is_active : true,
        shipping_rate_type: shippingRateType,
        fixed_fee: fixedFee,
      });
    } else {
      resetForm();
    }
    setDialogStates((prev) => ({ ...prev, [type]: true }));
  }, []);

  const closeDialog = useCallback((type) => {
    setDialogStates((prev) => ({ ...prev, [type]: false }));
    if (type === "edit") setEditingProfile(null);
    setFormErrors([]);
  }, []);

  const resetForm = useCallback(() => {
    setFormData(getDefaultProfile());
    setFormErrors([]);
    setEditingProfile(null);
  }, []);

  const handleInputChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFormErrors([]);
  }, []);

  const handleShippingZonesChange = useCallback((zones) => {
    setFormData((prev) => ({ ...prev, shipping_zones: zones }));
  }, []);

  const handleSubmit = useCallback(async () => {
    const validation = validateDeliveryProfile(formData);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      return;
    }

    let freeShippingThreshold = formData.free_shipping_threshold;
    if (formData.shipping_rate_type === "variable") {
      const zones = formData.shipping_zones || [];
      for (const zone of zones) {
        if (zone.rates && zone.rates.length > 0) {
          const freeRate = zone.rates.find((rate) => rate.fee === 0);
          if (freeRate) {
            freeShippingThreshold = freeRate.min_order;
            break;
          }
        }
      }
    }

    const submitData = {
      profile_name: formData.profile_name,
      is_default: formData.is_default,
      shipping_zones: formData.shipping_zones,
      processing_time_min: formData.processing_time_min,
      processing_time_max: formData.processing_time_max,
      free_shipping_threshold: freeShippingThreshold,
      delivery_metadata: formData.delivery_metadata,
      is_active: formData.is_active,
      shipping_rate_type: formData.shipping_rate_type,
      fixed_fee: formData.fixed_fee,
    };

    const result = editingProfile
      ? await updateDeliveryProfile(editingProfile.id, submitData)
      : await createDeliveryProfile(shopId, submitData);

    if (result.success) {
      closeDialog(editingProfile ? "edit" : "create");
      resetForm();
    } else {
      setFormErrors([result.error || "An error occurred"]);
    }
  }, [
    formData,
    editingProfile,
    shopId,
    updateDeliveryProfile,
    createDeliveryProfile,
    closeDialog,
    resetForm,
  ]);

  const handleDelete = useCallback(
    async (profileId) => {
      const result = await deleteDeliveryProfile(profileId);
      if (!result.success) {
        console.error("Failed to delete profile:", result.error);
      }
    },
    [deleteDeliveryProfile]
  );

  const getErrorMessage = (err) => {
    if (typeof err === "string") return err;
    if (err?.message) return err.message;
    return "An unexpected error occurred";
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            {showContent ? (
              <>
                <h2 className="text-xl font-semibold">Delivery Profiles</h2>
                <p className="text-gray-600">
                  Manage shipping zones, processing times, and delivery options
                </p>
              </>
            ) : (
              <>
                <div className="h-7 bg-gray-200 rounded animate-pulse w-48 mb-2" />
                <div className="h-4 bg-gray-200 rounded animate-pulse w-64" />
              </>
            )}
          </div>
          {showContent && (
            <Dialog
              open={dialogStates.create}
              onOpenChange={(open) =>
                open ? openDialog("create") : closeDialog("create")
              }
            >
              {sortedProfiles.length === 0 && (
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Profile
                  </Button>
                </DialogTrigger>
              )}
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Delivery Profile</DialogTitle>
                </DialogHeader>
                <ScrollArea className="h-[75vh] p-4">
                  <DeliveryProfileForm
                    formData={formData}
                    onInputChange={handleInputChange}
                    onShippingZonesChange={handleShippingZonesChange}
                    onSubmit={handleSubmit}
                    onCancel={() => closeDialog("create")}
                    isLoading={isLoading}
                    errors={formErrors}
                    currency={shopCurrency}
                    currencyCode={shopCurrencyCode}
                    shopCountry={shopCountry}
                  />
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Edit dialog */}
        <Dialog
          open={dialogStates.edit}
          onOpenChange={(open) => (open ? null : closeDialog("edit"))}
        >
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Delivery Profile</DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-[75vh] p-4">
              <DeliveryProfileForm
                formData={formData}
                onInputChange={handleInputChange}
                onShippingZonesChange={handleShippingZonesChange}
                onSubmit={handleSubmit}
                onCancel={() => closeDialog("edit")}
                isLoading={isLoading}
                isEditing={true}
                errors={formErrors}
                currency={shopCurrency}
                currencyCode={shopCurrencyCode}
                shopCountry={shopCountry}
              />
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Error */}
        {error && showContent && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <div>
              <p className="text-red-800 font-medium">Error</p>
              <p className="text-red-700">{getErrorMessage(error)}</p>
            </div>
          </div>
        )}

        {/* List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Loading delivery profiles...</p>
              </div>
            </div>
          ) : sortedProfiles.length === 0 ? (
            <EmptyState
              onCreate={() => openDialog("create")}
              showContent={showContent}
            />
          ) : (
            sortedProfiles.map((profile) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                currency={shopCurrency}
                onEdit={() => openDialog("edit", profile)}
                onDelete={() => handleDelete(profile.id)}
                showContent={showContent}
              />
            ))
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

function EmptyState({ onCreate, showContent }) {
  if (!showContent) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="w-12 h-12 mx-auto bg-gray-200 rounded-full animate-pulse mb-4" />
          <div className="h-6 bg-gray-200 rounded animate-pulse w-48 mx-auto mb-2" />
          <div className="h-4 bg-gray-200 rounded animate-pulse w-64 mx-auto mb-6" />
          <div className="h-10 bg-gray-200 rounded animate-pulse w-48 mx-auto" />
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardContent className="p-8 text-center">
        <Package className="w-12 h-12 mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          No delivery profiles yet
        </h3>
        <p className="text-gray-600 mb-6">
          Create your first delivery profile to start managing shipping options
          and processing times.
        </p>
        <Button onClick={onCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Create Your First Profile
        </Button>
      </CardContent>
    </Card>
  );
}

function ProfileCard({ profile, currency, onEdit, onDelete, showContent }) {
  if (!showContent) {
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-6 bg-gray-200 rounded animate-pulse w-32" />
                <div className="h-5 bg-gray-200 rounded animate-pulse w-20" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const zones = profile.shipping_zones || [];
  const primaryZone = zones[0] || null;
  const rates = primaryZone?.rates || [];

  const rateTypeLabel = profile.shipping_rate_type
    ? profile.shipping_rate_type.toUpperCase()
    : "VARIABLE";

  const getRateDisplayAndTooltip = () => {
    if (profile.shipping_rate_type === "fixed") {
      return {
        display: `${currency}${profile.fixed_fee || 0} flat for all orders`,
        tooltip: `Flat ${currency}${
          profile.fixed_fee || 0
        } shipping for all order values.`,
      };
    }

    if (!rates.length) {
      return {
        display: "No rates configured",
        tooltip: "Add shipping rates in the edit dialog.",
      };
    }

    const sorted = [...rates].sort(
      (a, b) => (a.min_order || 0) - (b.min_order || 0)
    );

    const displayPieces = sorted.map((r) => {
      const min = r.min_order ?? 0;
      const max = r.max_order;
      const range =
        max == null
          ? `≥ ${currency}${min}`
          : `${currency}${min}–${currency}${max}`;
      if (r.fee === 0) return `${range}: Free`;
      return `${range}: ${currency}${r.fee}`;
    });

    const tooltipLines = sorted.map((r) => {
      const min = r.min_order ?? 0;
      const max = r.max_order;
      const range =
        max == null
          ? `orders ≥ ${currency}${min}`
          : `orders ${currency}${min}–${currency}${max}`;
      if (r.fee === 0) return `✓ ${range}: FREE`;
      return `💰 ${range}: ${currency}${r.fee}`;
    });

    return {
      display: displayPieces.join(", "),
      tooltip: tooltipLines.join("\n"),
    };
  };

  const rateInfo = getRateDisplayAndTooltip();

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <h3 className="text-lg font-semibold">{profile.profile_name}</h3>
              {profile.is_default && (
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-800"
                >
                  Default
                </Badge>
              )}
              {!profile.is_active && (
                <Badge variant="destructive">Inactive</Badge>
              )}
              <Badge
                variant={
                  profile.shipping_rate_type === "fixed" ? "default" : "outline"
                }
                className={
                  profile.shipping_rate_type === "fixed"
                    ? "bg-green-100 text-green-800 border-green-300"
                    : "bg-purple-100 text-purple-800 border-purple-300"
                }
              >
                {rateTypeLabel}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="w-4 h-4 text-blue-500" />
                <span className="text-sm font-medium">
                  {profile.processing_time_min}-{profile.processing_time_max}{" "}
                  days processing
                </span>
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-2 text-gray-600 cursor-help">
                    <Truck className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium">
                      {rateInfo.display}
                    </span>
                    <Info className="w-3 h-3 text-gray-400" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="text-sm whitespace-pre-wrap">
                    {rateInfo.tooltip}
                  </p>
                </TooltipContent>
              </Tooltip>

              {profile.free_shipping_threshold && (
                <div className="flex items-center gap-2 text-gray-600">
                  <DollarSign className="w-4 h-4 text-orange-500" />
                  <span className="text-sm font-medium">
                    Free above: {currency}
                    {profile.free_shipping_threshold}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 ml-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className="hover:bg-blue-50"
            >
              <Edit className="w-4 h-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="hover:bg-red-50">
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Delivery Profile</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete "{profile.profile_name}"?
                    This action cannot be undone and will affect any products
                    using this profile.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onDelete}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete Profile
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

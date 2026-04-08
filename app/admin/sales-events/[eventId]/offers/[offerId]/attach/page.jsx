"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Info, Loader2, Save, Tag, Package, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useSaleEventStore, usePickerLoading } from "@/stores/sales.event-store";
import CategoryPicker from "../../../../../components/sales-events/CategoryPicker";
import ListingPicker from "../../../../../components/sales-events/ListingPicker";
import { OFFER_APPLIES_TO } from "@/lib/schemas/sales.event-validation";
import { saleEventService } from "@/lib/services/shared/sales.event-service";
import { formatDiscountLabel, getCurrencySymbol } from "@/lib/utils/sales.event-utils";

export default function AdminAttachOfferItemsPage() {
  const router = useRouter();
  const { eventId, offerId } = useParams();
  const { replaceOfferCategories, replaceOfferListings } = useSaleEventStore();
  const pickerLoading = usePickerLoading();

  const [offer, setOffer] = useState(null);
  const [loadingOffer, setLoadingOffer] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedListings, setSelectedListings] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!offerId) return;
    (async () => {
      setLoadingOffer(true);
      const result = await saleEventService.getOfferById(offerId);
      if (result.success) {
        setOffer(result.data);
      } else {
        toast.error("Failed to load offer");
      }
      setLoadingOffer(false);
    })();
  }, [offerId]);

  const handleSave = async () => {
    if (!offer) return;
    setSaving(true);

    let result;
    if (offer.applies_to === OFFER_APPLIES_TO.CATEGORY) {
      result = await replaceOfferCategories(offerId, selectedCategories);
    } else if (offer.applies_to === OFFER_APPLIES_TO.PRODUCT) {
      result = await replaceOfferListings(offerId, selectedListings);
    } else {
      // ORDER level — no items needed, just go back
      router.push(`/admin/sales-events/${eventId}`);
      return;
    }

    setSaving(false);
    if (result?.success) {
      toast.success("Items saved successfully!");
      router.push(`/admin/sales-events/${eventId}`);
    } else {
      toast.error(result?.error ?? "Failed to save items");
    }
  };

  // ── Loading state ────────────────────────────────────────────────────────
  if (loadingOffer) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-muted-foreground">Offer not found.</p>
        <Button variant="outline" onClick={() => router.push(`/admin/sales-events/${eventId}`)}>
          Back to Event
        </Button>
      </div>
    );
  }

  const needsCategories = offer.applies_to === OFFER_APPLIES_TO.CATEGORY;
  const needsListings   = offer.applies_to === OFFER_APPLIES_TO.PRODUCT;
  const isOrderLevel    = offer.applies_to === OFFER_APPLIES_TO.ORDER;
  const discountLabel   = formatDiscountLabel(offer.discount_type, offer.discount_value, offer.currency);
  const currencySymbol   = getCurrencySymbol(offer.currency);

  const isSaveDisabled =
    saving ||
    pickerLoading.fetchOfferCategories ||
    pickerLoading.fetchOfferListings ||
    (needsCategories && selectedCategories.length === 0) ||
    (needsListings   && selectedListings.length   === 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back */}
      <Button
        variant="ghost"
        className="gap-2 pl-0"
        onClick={() => router.push(`/admin/sales-events/${eventId}`)}
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Event
      </Button>

      {/* Title */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Attach Items to Offer</h1>
        <p className="text-gray-600 mt-1">
          Control which{" "}
          {needsCategories ? "categories" : needsListings ? "products" : "items"}{" "}
          this offer applies to
        </p>
      </div>

      {/* Offer summary banner */}
      <Card className="border-purple-200 bg-purple-50">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 space-y-1">
            <p className="font-semibold text-gray-900">{offer.offer_name}</p>
            <div className="flex items-center gap-2 flex-wrap text-sm text-muted-foreground">
              <Badge className="bg-purple-100 text-purple-700 border-purple-200">
                {discountLabel}
              </Badge>
              <Badge variant="outline" className="capitalize">{offer.applies_to}</Badge>
              {offer.min_order_amount > 0 && (
                <span>Min order: {currencySymbol}{offer.min_order_amount}</span>
              )}
              {offer.max_discount_amount > 0 && (
                <span>Max discount: {currencySymbol}{offer.max_discount_amount}</span>
              )}
            </div>
          </div>

          {/* Current attachment counts */}
          <div className="flex items-center gap-4 text-sm shrink-0">
            {needsCategories && (
              <div className="flex items-center gap-1.5 text-purple-700">
                <Tag className="h-4 w-4" />
                <span>
                  {offer.event_offer_categories?.length ?? 0} categories attached
                </span>
              </div>
            )}
            {needsListings && (
              <div className="flex items-center gap-1.5 text-purple-700">
                <Package className="h-4 w-4" />
                <span>
                  {offer.event_offer_listings?.length ?? 0} products attached
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ORDER level — nothing to attach */}
      {isOrderLevel && (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <ShoppingCart className="h-10 w-10 text-purple-400 mx-auto opacity-60" />
            <p className="font-medium text-gray-700">
              This offer applies to the entire order — no categories or products need to be selected.
            </p>
            <Button
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              onClick={() => router.push(`/admin/sales-events/${eventId}`)}
            >
              Back to Event
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Category / Product picker */}
      {!isOrderLevel && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {needsCategories ? (
                <><Tag className="h-5 w-5 text-purple-600" /> Select Categories</>
              ) : (
                <><Package className="h-5 w-5 text-purple-600" /> Select Products</>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-2 text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
              <Info className="h-4 w-4 mt-0.5 text-blue-500 shrink-0" />
              <span>
                {needsCategories
                  ? "Select the categories this offer applies to. All products in the selected categories will be eligible for the discount."
                  : "Select the individual products this offer applies to."}
                {" "}Previously attached items are pre-selected — saving will replace the entire selection.
              </span>
            </div>

            {needsCategories && (
              <CategoryPicker
                offerId={offerId}
                selected={selectedCategories}
                onChange={setSelectedCategories}
                flatMode
              />
            )}

            {needsListings && (
              <ListingPicker
                offerId={offerId}
                selected={selectedListings}
                onChange={setSelectedListings}
              />
            )}

            <Separator />

            <div className="flex items-center gap-3">
              <Button
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                onClick={handleSave}
                disabled={isSaveDisabled}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/admin/sales-events/${eventId}`)}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useSaleEventStore, useEventLoading } from "@/stores/sales.event-store";
import OfferForm from "../../../../components/sales-events/OfferForm";
import CategoryPicker from "../../../../components/sales-events/CategoryPicker";
import ListingPicker from "../../../../components/sales-events/ListingPicker";
import { OFFER_APPLIES_TO } from "@/lib/schemas/sales.event-validation";

export default function AdminCreateOfferPage() {
  const router = useRouter();
  const { eventId } = useParams();
  const { createOffer, attachCategoriesToOffer, attachListingsToOffer, currentEvent, setCurrentEvent } = useSaleEventStore();
  const loading = useEventLoading();

  const [createdOffer, setCreatedOffer] = useState(null);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedListings, setSelectedListings] = useState([]);
  const [attachingItems, setAttachingItems] = useState(false);

  // Fetch event to get currency if not already loaded
  useEffect(() => {
    if (!currentEvent || currentEvent.id !== eventId) {
      const { saleEventService } = require("@/lib/services/shared/sales.event-service");
      saleEventService.getEventById(eventId).then((res) => {
        if (res.success) setCurrentEvent(res.data);
      });
    }
  }, [eventId, currentEvent, setCurrentEvent]);

  const eventCurrency = currentEvent?.currency || "INR";

  // Step 1: create the offer
  const handleCreateOffer = async (formData) => {
    const result = await createOffer({ ...formData, event_id: eventId });
    if (result?.success) {
      setCreatedOffer(result.data);
      toast.success("Offer created! Now attach categories or products if needed.");
    }
    return result;
  };

  // Step 2: attach categories/listings and navigate back
  const handleAttach = async () => {
    if (!createdOffer) return;
    setAttachingItems(true);

    const promises = [];
    if (selectedCategories.length > 0) {
      promises.push(attachCategoriesToOffer(createdOffer.id, selectedCategories));
    }
    if (selectedListings.length > 0) {
      promises.push(attachListingsToOffer(createdOffer.id, selectedListings));
    }

    const results = await Promise.all(promises);
    setAttachingItems(false);

    const anyFailed = results.some((r) => !r?.success);
    if (anyFailed) {
      toast.error("Some items failed to attach. Please retry.");
    } else {
      toast.success("Items attached successfully!");
      router.push(`/admin/sales-events/${eventId}`);
    }
  };

  const appliesTo = createdOffer?.applies_to;
  const needsCategories = appliesTo === OFFER_APPLIES_TO.CATEGORY;
  const needsListings = appliesTo === OFFER_APPLIES_TO.PRODUCT;
  const skipAttach = appliesTo === OFFER_APPLIES_TO.ORDER;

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
        <h1 className="text-3xl font-bold text-gray-900">Create Offer</h1>
        <p className="text-gray-600 mt-1">Add a discount offer to this sale event</p>
      </div>

      {/* Step 1: Offer details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${createdOffer ? "bg-green-600" : "bg-purple-600"}`}>
              {createdOffer ? "✓" : "1"}
            </span>
            Offer Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          {createdOffer ? (
            <div className="bg-green-50 border border-green-200 rounded-md px-4 py-3 text-sm text-green-700">
              ✓ Offer <strong>{createdOffer.offer_name}</strong> created.
              {skipAttach && " Applies to entire order — no items to attach."}
            </div>
          ) : (
            <OfferForm
              eventId={eventId}
              eventCurrency={eventCurrency}
              onSubmit={handleCreateOffer}
              isLoading={loading.createOffer}
              onCancel={() => router.push(`/admin/sales-events/${eventId}`)}
            />
          )}
        </CardContent>
      </Card>

      {/* Step 2: Attach items (only if offer is created and not order-level) */}
      {createdOffer && !skipAttach && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white bg-purple-600">
                2
              </span>
              {needsCategories ? "Attach Categories" : "Attach Products"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-2 text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
              <Info className="h-4 w-4 mt-0.5 text-blue-500 shrink-0" />
              <span>
                {needsCategories
                  ? "Select categories this offer applies to. Vendors' products in those categories will be eligible."
                  : "Select specific products this offer applies to."}
              </span>
            </div>

            {needsCategories && (
              <CategoryPicker
                selected={selectedCategories}
                onChange={setSelectedCategories}
                flatMode
              />
            )}

            {needsListings && (
              <ListingPicker
                selected={selectedListings}
                onChange={setSelectedListings}
              />
            )}

            <Separator />

            <div className="flex items-center gap-3">
              <Button
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                onClick={handleAttach}
                disabled={
                  attachingItems ||
                  (needsCategories && selectedCategories.length === 0) ||
                  (needsListings && selectedListings.length === 0)
                }
              >
                {attachingItems ? "Attaching…" : "Attach & Finish"}
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/admin/sales-events/${eventId}`)}
              >
                Skip for now
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Skip attach for order-level */}
      {createdOffer && skipAttach && (
        <Button
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          onClick={() => router.push(`/admin/sales-events/${eventId}`)}
        >
          Done — Back to Event
        </Button>
      )}
    </div>
  );
}

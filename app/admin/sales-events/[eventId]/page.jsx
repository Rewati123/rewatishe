"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft, Edit, Plus, Package, Tag, Users, Loader2, ChevronDown, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useSaleEventStore, useEventLoading, useEnrollmentLoading } from "@/stores/sales.event-store";
import EventStatusBadge from "../../components/sales-events/EventStatusBadge";
import EnrollmentTable from "../../components/sales-events/EnrollmentTable";
import { formatEventDate, getEventDurationLabel, formatDiscountLabel, getCurrencySymbol, getRegistrationLabel, isRegistrationOpen } from "@/lib/utils/sales.event-utils";
import { saleEventService } from "@/lib/services/shared/sales.event-service";

export default function AdminEventDetailPage() {
  const router = useRouter();
  const { eventId } = useParams();

  const { enrollments, fetchEventEnrollments, updateEnrollmentStatus, error, successMessage, clearMessages } =
    useSaleEventStore();
  const loadingEvent = useEventLoading();
  const loadingEnrollment = useEnrollmentLoading();

  const [event, setEvent] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [loadingEnrId, setLoadingEnrId] = useState(null);
  const [offersOpen, setOffersOpen] = useState(true);
  const [enrollmentsOpen, setEnrollmentsOpen] = useState(true);

  // Load event detail + enrollments
  useEffect(() => {
    if (!eventId) return;

    (async () => {
      setLoadingDetail(true);
      const result = await saleEventService.getEventById(eventId);
      if (result.success) setEvent(result.data);
      setLoadingDetail(false);
    })();

    fetchEventEnrollments(eventId);
  }, [eventId]);

  useEffect(() => {
    if (successMessage) { toast.success(successMessage); clearMessages(); }
  }, [successMessage]);

  useEffect(() => {
    if (error) { toast.error(error); clearMessages(); }
  }, [error]);

  const handleStatusChange = async (enrollment, newStatus) => {
    setLoadingEnrId(enrollment.id);
    const result = await updateEnrollmentStatus(enrollment.id, newStatus);
    setLoadingEnrId(null);
    if (result?.success) {
      toast.success(`Enrollment ${newStatus}`);
    } else {
      toast.error(result?.error ?? "Failed to update enrollment");
    }
  };

  if (loadingDetail) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-muted-foreground">Event not found.</p>
        <Button variant="outline" onClick={() => router.push("/admin/sales-events")}>
          Back to Events
        </Button>
      </div>
    );
  }

  const durationLabel = getEventDurationLabel(event);

  return (
    <div className="space-y-6">
      {/* Back + actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Button variant="ghost" className="gap-2 pl-0 w-fit" onClick={() => router.push("/admin/sales-events")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={() => router.push(`/admin/sales-events/${eventId}/edit`)}>
            <Edit className="h-4 w-4" />
            Edit Event
          </Button>
          <Button
            className="gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            onClick={() => router.push(`/admin/sales-events/${eventId}/offers/create`)}
          >
            <Plus className="h-4 w-4" />
            Add Offer
          </Button>
        </div>
      </div>

      {/* Event header card */}
      <Card className="overflow-hidden">
        {event.banner_image && (
          <div className="relative w-full h-40 bg-gray-100">
            <img
              src={event.banner_image}
              alt={event.event_name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-900">{event.event_name}</h1>
                <EventStatusBadge status={event.status} />
              </div>
              <p className="text-sm text-muted-foreground">/{event.event_slug}</p>
              {event.description && <p className="text-sm text-gray-600">{event.description}</p>}
            </div>
            <div className="text-sm text-muted-foreground space-y-1 shrink-0">
              <p>📅 {formatEventDate(event.start_date)} → {formatEventDate(event.end_date)}</p>
              <p className="text-purple-600 font-medium">{durationLabel}</p>
              <p>💰 Currency: <span className="font-medium text-gray-900">{event.currency ?? "INR"}</span></p>
              {(event.registration_start_date || event.registration_end_date) && (
                <p className={isRegistrationOpen(event) ? "text-green-600" : "text-red-500"}>
                  {getRegistrationLabel(event)}
                </p>
              )}
            </div>
          </div>

          {/* Quick stats */}
          <div className="mt-4 pt-4 border-t grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-gray-900">{event.offer_count ?? 0}</p>
              <p className="text-xs text-muted-foreground">Offers</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{event.enrollment_count ?? 0}</p>
              <p className="text-xs text-muted-foreground">Enrolled</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">{event.accepted_count ?? 0}</p>
              <p className="text-xs text-muted-foreground">Accepted</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Offers section */}
      <Collapsible open={offersOpen} onOpenChange={setOffersOpen}>
        <Card>
          <CardHeader className="pb-3">
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between cursor-pointer select-none">
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-5 w-5 text-purple-600" />
                  Offers
                  <Badge variant="outline" className="ml-1">{event.event_offers?.length ?? 0}</Badge>
                </CardTitle>
                {offersOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </div>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent className="pt-0">
              {!event.event_offers || event.event_offers.length === 0 ? (
                <div className="flex flex-col items-center py-10 gap-3 text-muted-foreground">
                  <Package className="h-8 w-8 opacity-30" />
                  <p className="text-sm">No offers yet.</p>
                  <Button
                    size="sm"
                    className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                    onClick={() => router.push(`/admin/sales-events/${eventId}/offers/create`)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Offer
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {event.event_offers.map((offer) => (
                    <OfferRow key={offer.id} offer={offer} eventId={eventId} router={router} eventCurrency={event.currency ?? "INR"} />
                  ))}
                </div>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Enrollments section */}
      <Collapsible open={enrollmentsOpen} onOpenChange={setEnrollmentsOpen}>
        <Card>
          <CardHeader className="pb-3">
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between cursor-pointer select-none">
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600" />
                  Vendor Enrollments
                  <Badge variant="outline" className="ml-1">{enrollments.length}</Badge>
                </CardTitle>
                {enrollmentsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </div>
            </CollapsibleTrigger>
          </CardHeader>
          <CollapsibleContent>
            <CardContent className="pt-0">
              {loadingEnrollment.fetchEnrollments ? (
                <div className="flex items-center gap-2 py-8 justify-center text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading enrollments...
                </div>
              ) : (
                <EnrollmentTable
                  enrollments={enrollments}
                  variant="admin"
                  loadingId={loadingEnrId}
                  onAccept={(enr) => handleStatusChange(enr, "accepted")}
                  onReject={(enr) => handleStatusChange(enr, "rejected")}
                />
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}

function OfferRow({ offer, eventId, router, eventCurrency = "INR" }) {
  const currency = offer.currency ?? eventCurrency;
  const discountLabel = formatDiscountLabel(offer.discount_type, offer.discount_value, currency);
  const categoryCount = offer.event_offer_categories?.length ?? 0;
  const listingCount = offer.event_offer_listings?.length ?? 0;

  return (
    <div className="flex items-start sm:items-center justify-between gap-3 p-3 rounded-lg border bg-gray-50 hover:bg-gray-100 transition-colors">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-sm">{offer.offer_name}</p>
          <Badge className="bg-purple-100 text-purple-700 border-purple-200">
            {discountLabel}
          </Badge>
          <Badge variant="outline" className="text-xs capitalize">{offer.applies_to}</Badge>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {offer.min_order_amount > 0 && <span>Min order: {getCurrencySymbol(currency)}{offer.min_order_amount}</span>}
          {categoryCount > 0 && <span>{categoryCount} categories</span>}
          {listingCount > 0 && <span>{listingCount} products</span>}
        </div>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="shrink-0"
        onClick={() => router.push(`/admin/sales-events/${eventId}/offers/${offer.id}/attach`)}
      >
        Attach Items
      </Button>
    </div>
  );
}

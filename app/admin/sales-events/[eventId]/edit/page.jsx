"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSaleEventStore, useEventLoading } from "@/stores/sales.event-store";
import EventForm from "../../../components/sales-events/EventForm";
import { saleEventService } from "@/lib/services/shared/sales.event-service";

export default function AdminEditSaleEventPage() {
  const router = useRouter();
  const { eventId } = useParams();
  const { updateEvent } = useSaleEventStore();
  const loading = useEventLoading();

  const [event, setEvent] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(true);

  useEffect(() => {
    if (!eventId) return;
    (async () => {
      setLoadingDetail(true);
      // Find from the global events list or fetch by slug — use getAllEvents as a fallback
      const result = await saleEventService.getAllEvents();
      if (result.success) {
        const found = result.data.find((e) => e.id === eventId);
        if (found) setEvent(found);
        else toast.error("Event not found");
      } else {
        toast.error(result.error ?? "Failed to load event");
      }
      setLoadingDetail(false);
    })();
  }, [eventId]);

  const handleSubmit = async (formData) => {
    const result = await updateEvent(eventId, formData);
    if (result?.success) {
      toast.success("Event updated!");
      router.push(`/admin/sales-events/${eventId}`);
    }
    return result;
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

  return (
    <div className=" mx-auto space-y-6">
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
        <h1 className="text-3xl font-bold text-gray-900">Edit Event</h1>
        <p className="text-gray-600 mt-1">{event.event_name}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Event Details</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm
            initialValues={{
              id: event.id,
              event_name: event.event_name,
              event_slug: event.event_slug,
              description: event.description ?? "",
              start_date: event.start_date,
              end_date: event.end_date,
              banner_image: event.banner_image ?? "",
              currency: event.currency ?? "INR",
              registration_start_date: event.registration_start_date ?? "",
              registration_end_date: event.registration_end_date ?? "",
              status: event.status,
            }}
            onSubmit={handleSubmit}
            isLoading={loading.updateEvent}
            submitLabel="Save Changes"
            onCancel={() => router.push(`/admin/sales-events/${eventId}`)}
          />
        </CardContent>
      </Card>
    </div>
  );
}

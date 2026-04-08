"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSaleEventStore, useEventLoading } from "@/stores/sales.event-store";
import EventForm from "../../components/sales-events/EventForm";

export default function AdminCreateSaleEventPage() {
  const router = useRouter();
  const { createEvent } = useSaleEventStore();
  const loading = useEventLoading();

  const handleSubmit = async (formData) => {
    const result = await createEvent(formData);
    if (result?.success) {
      toast.success("Event created successfully!");
      router.push(`/admin/sales-events/${result.data.id}`);
    }
    return result;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back */}
      <Button variant="ghost" className="gap-2 pl-0" onClick={() => router.push("/admin/sales-events")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Button>

      {/* Page title */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Create Sale Event</h1>
        <p className="text-gray-600 mt-1">Set up a new marketplace-wide sale event</p>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Event Details</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm
            onSubmit={handleSubmit}
            isLoading={loading.createEvent}
            submitLabel="Create Event"
            onCancel={() => router.push("/admin/sales-events")}
          />
        </CardContent>
      </Card>
    </div>
  );
}

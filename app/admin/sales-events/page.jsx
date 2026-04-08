"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, RefreshCw, Loader2, Search, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSaleEventStore, useEventLoading } from "@/stores/sales.event-store";
import SaleEventStats from "../components/sales-events/SaleEventStats";
import EventCard from "../components/sales-events/EventCard";

export default function AdminSaleEventsPage() {
  const router = useRouter();
  const { events, fetchEvents, deleteEvent, error, successMessage, clearMessages } = useSaleEventStore();
  const loading = useEventLoading();

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  // Toast on store messages
  useEffect(() => {
    if (successMessage) { toast.success(successMessage); clearMessages(); }
  }, [successMessage]);

  useEffect(() => {
    if (error) { toast.error(error); clearMessages(); }
  }, [error]);

  const filtered = events.filter((ev) => {
    const matchesSearch =
      !search ||
      ev.event_name?.toLowerCase().includes(search.toLowerCase()) ||
      ev.event_slug?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === "all" || ev.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: events.length,
    active: events.filter((e) => e.status === "active").length,
    draft: events.filter((e) => e.status === "draft").length,
    expired: events.filter((e) => e.status === "expired").length,
    totalEnrollments: events.reduce((sum, e) => sum + (e.enrollment_count ?? 0), 0),
    acceptedEnrollments: events.reduce((sum, e) => sum + (e.accepted_count ?? 0), 0),
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteEvent(deleteTarget.id);
    if (result?.success) {
      toast.success("Event deleted");
      setDeleteTarget(null);
    } else {
      toast.error(result?.error ?? "Failed to delete");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sale Events</h1>
          <p className="text-gray-600 mt-1">Create and manage marketplace sale events</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchEvents()}
            disabled={loading.fetchEvents}
          >
            {loading.fetchEvents ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
          <Button
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            onClick={() => router.push("/admin/sales-events/create")}
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Event
          </Button>
        </div>
      </div>

      {/* Stats */}
      <SaleEventStats stats={stats} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search events..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {["all", "draft", "active", "expired"].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={filterStatus === s ? "default" : "outline"}
              onClick={() => setFilterStatus(s)}
              className={filterStatus === s ? "bg-purple-600 hover:bg-purple-700" : ""}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading.fetchEvents ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <Tag className="h-10 w-10 opacity-30" />
          <p className="text-lg">No events found</p>
          {events.length === 0 && (
            <Button
              className="mt-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
              onClick={() => router.push("/admin/sales-events/create")}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create your first event
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              variant="admin"
              onManage={(ev) => router.push(`/admin/sales-events/${ev.id}`)}
              onEdit={(ev) => router.push(`/admin/sales-events/${ev.id}/edit`)}
              onDelete={(ev) => setDeleteTarget(ev)}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Sale Event</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.event_name}</strong>? All offers
              and enrollments will be permanently removed. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleDelete}
              disabled={loading.deleteEvent}
            >
              {loading.deleteEvent && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

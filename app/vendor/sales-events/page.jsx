"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, Tag, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useVendorProtection } from "@/hooks/useRouteProtection";
import useShopStore from "@/stores/shopStore";
import { useSaleEventStore, useEventLoading } from "@/stores/sales.event-store";
import EventCard from "@/app/admin/components/sales-events/EventCard";

export default function VendorSaleEventsPage() {
  const router = useRouter();
  const { isAuthorized, isChecking } = useVendorProtection({ requireVerification: true });
  const { currentShop } = useShopStore();
  const {
    activeEvents,
    enrollments,
    fetchActiveEvents,
    fetchVendorEnrollments,
    joinEvent,
    withdrawEnrollment,
    error,
    successMessage,
    clearMessages,
  } = useSaleEventStore();
  const loading = useEventLoading();

  const [search, setSearch] = useState("");
  const [joiningId, setJoiningId] = useState(null);
  const [withdrawingId, setWithdrawingId] = useState(null);

  const shopId = currentShop?.id ?? null;

  useEffect(() => {
    fetchActiveEvents();
  }, []);

  useEffect(() => {
    if (shopId) {
      fetchVendorEnrollments(shopId);
    }
  }, [shopId]);

  useEffect(() => {
    if (successMessage) { toast.success(successMessage); clearMessages(); }
  }, [successMessage]);

  useEffect(() => {
    if (error) { toast.error(error); clearMessages(); }
  }, [error]);

  const enrollmentByEvent = enrollments.reduce((map, enr) => {
    map[enr.event_id] = enr;
    return map;
  }, {});

  const filtered = activeEvents.filter(
    (ev) =>
      !search ||
      ev.event_name?.toLowerCase().includes(search.toLowerCase())
  );

  const handleJoin = async (event) => {
    if (!shopId) {
      toast.error("Shop not loaded. Please wait.");
      return;
    }
    setJoiningId(event.id);
    const result = await joinEvent(event.id, shopId);
    setJoiningId(null);
    if (result?.success) {
      toast.success(`Joined "${event.event_name}"! Your enrollment is pending review.`);
    } else {
      toast.error(result?.error ?? "Failed to join event");
    }
  };

  const handleWithdraw = async (enrollment) => {
    setWithdrawingId(enrollment.event_id);
    const result = await withdrawEnrollment(enrollment.id);
    setWithdrawingId(null);
    if (result?.success) {
      toast.success("Enrollment withdrawn.");
    } else {
      toast.error(result?.error ?? "Failed to withdraw");
    }
  };

  if (isChecking) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!isAuthorized) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sale Events</h1>
          <p className="text-gray-600 mt-1 text-sm">
            Join active events and boost your shop visibility during sales.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => { fetchActiveEvents(); shopId && fetchVendorEnrollments(shopId); }}
            disabled={loading.fetchActiveEvents}
          >
            {loading.fetchActiveEvents ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/vendor/sales-events/enrolled")}
          >
            My Enrollments
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-lg">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search events..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Events grid */}
      {loading.fetchActiveEvents ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <Tag className="h-10 w-10 opacity-30" />
          <p className="text-lg">No active sale events right now.</p>
          <p className="text-sm">Check back soon for upcoming events.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((event) => {
            const enrollment = enrollmentByEvent[event.id];
            return (
              <EventCard
                key={event.id}
                event={event}
                variant="vendor"
                enrollment={enrollment}
                onManage={(ev) => router.push(`/vendor/sales-events/${ev.id}`)}
                onJoin={handleJoin}
                onWithdraw={handleWithdraw}
                isJoining={joiningId === event.id}
                isWithdrawing={withdrawingId === event.id}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

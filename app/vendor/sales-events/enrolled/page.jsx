"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, RefreshCw, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useVendorProtection } from "@/hooks/useRouteProtection";
import useShopStore from "@/stores/shopStore";
import { useSaleEventStore, useEventLoading } from "@/stores/sales.event-store";
import EnrollmentTable from "@/app/admin/components/sales-events/EnrollmentTable";

export default function VendorEnrolledEventsPage() {
  const router = useRouter();
  const { isAuthorized, isChecking } = useVendorProtection({ requireVerification: true });
  const { currentShop } = useShopStore();
  const {
    enrollments,
    fetchVendorEnrollments,
    withdrawEnrollment,
    error,
    successMessage,
    clearMessages,
  } = useSaleEventStore();
  const loading = useEventLoading();

  const [withdrawingId, setWithdrawingId] = useState(null);
  const shopId = currentShop?.id ?? null;

  useEffect(() => {
    if (shopId) fetchVendorEnrollments(shopId);
  }, [shopId]);

  useEffect(() => {
    if (successMessage) { toast.success(successMessage); clearMessages(); }
  }, [successMessage]);

  useEffect(() => {
    if (error) { toast.error(error); clearMessages(); }
  }, [error]);

  const handleWithdraw = async (enrollment) => {
    setWithdrawingId(enrollment.id);
    const result = await withdrawEnrollment(enrollment.id);
    setWithdrawingId(null);
    if (result?.success) {
      toast.success("Enrollment withdrawn successfully.");
    } else {
      toast.error(result?.error ?? "Failed to withdraw");
    }
  };

  // Group enrollments by status
  const pending = enrollments.filter((e) => e.enrollment_status === "pending");
  const accepted = enrollments.filter((e) => e.enrollment_status === "accepted");
  const rejected = enrollments.filter((e) => e.enrollment_status === "rejected");

  if (isChecking) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!isAuthorized) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Button
            variant="ghost"
            className="gap-2 pl-0 mb-2"
            onClick={() => router.push("/vendor/sales-events")}
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Events
          </Button>
          <h1 className="text-2xl font-bold text-gray-900">My Enrollments</h1>
          <p className="text-gray-600 mt-1 text-sm">
            Track your sale event enrollment statuses.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => shopId && fetchVendorEnrollments(shopId)}
          disabled={loading.fetchEnrollments}
        >
          {loading.fetchEnrollments ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
        </Button>
      </div>

      {loading.fetchEnrollments ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      ) : enrollments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <CalendarDays className="h-10 w-10 opacity-30" />
          <p className="text-lg">No enrollments yet.</p>
          <Button
            className="mt-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            onClick={() => router.push("/vendor/sales-events")}
          >
            Browse Sale Events
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Pending */}
          {pending.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                  Pending Review ({pending.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <EnrollmentTable
                  enrollments={pending}
                  variant="vendor"
                  showEventName
                  loadingId={withdrawingId}
                  onWithdraw={handleWithdraw}
                />
              </CardContent>
            </Card>
          )}

          {/* Accepted */}
          {accepted.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                  Active Enrollments ({accepted.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <EnrollmentTable
                  enrollments={accepted}
                  variant="vendor"
                  showEventName
                  loadingId={withdrawingId}
                  onWithdraw={handleWithdraw}
                />
              </CardContent>
            </Card>
          )}

          {/* Rejected */}
          {rejected.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  Rejected ({rejected.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <EnrollmentTable
                  enrollments={rejected}
                  variant="vendor"
                  showEventName
                  loadingId={withdrawingId}
                  onWithdraw={handleWithdraw}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

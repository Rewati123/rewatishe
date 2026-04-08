"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Loader2, Store } from "lucide-react";
import EnrollmentStatusBadge from "./EnrollmentStatusBadge";
import { formatEventDate, canWithdrawEnrollment } from "@/lib/utils/sales.event-utils";

/**
 * EnrollmentTable — shows vendor enrollments for an event.
 *
 * Props:
 *   enrollments       — array of enrollment rows (with shop joined)
 *   onAccept          — (enrollment) => void  — admin only
 *   onReject          — (enrollment) => void  — admin only
 *   onWithdraw        — (enrollment) => void  — vendor only
 *   loadingId         — string | null  — enrollment id currently processing
 *   variant           — "admin" | "vendor" (default "admin")
 *   showEventName     — boolean — show event name column (for vendor enrolled list)
 */
export default function EnrollmentTable({
  enrollments = [],
  onAccept,
  onReject,
  onWithdraw,
  loadingId,
  variant = "admin",
  showEventName = false,
}) {
  if (enrollments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
        <Store className="h-8 w-8 opacity-40" />
        <p className="text-sm">No enrollments yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-white shadow-sm overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {showEventName && <TableHead>Event</TableHead>}
            {variant === "admin" && <TableHead>Shop</TableHead>}
            <TableHead>Status</TableHead>
            <TableHead className="hidden sm:table-cell">Enrolled At</TableHead>
            <TableHead className="hidden md:table-cell">Updated At</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {enrollments.map((enr) => {
            const isBusy = loadingId === enr.id || (enr._optimistic);
            return (
              <TableRow key={enr.id} className={enr._optimistic ? "opacity-60" : ""}>
                {showEventName && (
                  <TableCell className="font-medium">
                    {enr.sale_events?.event_name ?? enr.event_id}
                  </TableCell>
                )}
                {variant === "admin" && (
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {enr.shops?.logo_url ? (
                        <img
                          src={enr.shops.logo_url}
                          alt={enr.shops.shop_name}
                          className="w-7 h-7 rounded-full object-cover border"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center">
                          <Store className="h-4 w-4 text-gray-400" />
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium leading-none">
                          {enr.shops?.shop_name ?? "Unknown Shop"}
                        </p>
                        {enr.shops?.shop_slug && (
                          <p className="text-xs text-muted-foreground">@{enr.shops.shop_slug}</p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                )}
                <TableCell>
                  <EnrollmentStatusBadge status={enr.enrollment_status} />
                </TableCell>
                <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                  {formatEventDate(enr.enrolled_at)}
                </TableCell>
                <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                  {formatEventDate(enr.updated_at)}
                </TableCell>
                <TableCell className="text-right">
                  {variant === "admin" ? (
                    <div className="flex items-center justify-end gap-2">
                      {enr.enrollment_status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            className="h-7 text-xs bg-green-600 hover:bg-green-700 text-white"
                            onClick={() => onAccept?.(enr)}
                            disabled={isBusy}
                          >
                            {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : "Accept"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => onReject?.(enr)}
                            disabled={isBusy}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {enr.enrollment_status === "accepted" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => onReject?.(enr)}
                          disabled={isBusy}
                        >
                          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : "Revoke"}
                        </Button>
                      )}
                      {enr.enrollment_status === "rejected" && (
                        <Button
                          size="sm"
                          className="h-7 text-xs bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => onAccept?.(enr)}
                          disabled={isBusy}
                        >
                          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : "Re-accept"}
                        </Button>
                      )}
                    </div>
                  ) : (
                    // Vendor view
                    canWithdrawEnrollment(enr) ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                        onClick={() => onWithdraw?.(enr)}
                        disabled={isBusy}
                      >
                        {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : "Withdraw"}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

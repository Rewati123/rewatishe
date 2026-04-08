"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CalendarDays, Edit, Trash2, Users, Tag } from "lucide-react";
import EventStatusBadge from "./EventStatusBadge";
import { formatEventBanner, formatEventDate, getEventDurationLabel, getRegistrationLabel, isRegistrationOpen, getCurrencySymbol } from "@/lib/utils/sales.event-utils";

/**
 * EventCard — usable by both admin and vendor views.
 *
 * Props:
 *   event       — the sale_event row (with optional offer_count, enrollment_count)
 *   onEdit      — (event) => void  — admin only
 *   onDelete    — (event) => void  — admin only
 *   onManage    — (event) => void  — navigate to detail page
 *   onJoin      — (event) => void  — vendor only
 *   onWithdraw  — (enrollment) => void  — vendor only
 *   enrollment  — vendor's enrollment row for this event (if any)
 *   isJoining   — boolean loading state for join action
 *   isWithdrawing — boolean loading state for withdraw action
 *   variant     — "admin" | "vendor" (default "admin")
 */
export default function EventCard({
  event,
  onEdit,
  onDelete,
  onManage,
  onJoin,
  onWithdraw,
  enrollment,
  isJoining = false,
  isWithdrawing = false,
  variant = "admin",
}) {
  const bannerUrl = formatEventBanner(event.banner_image);
  const durationLabel = getEventDurationLabel(event);
  const registrationLabel = getRegistrationLabel(event);
  const registrationOpen = isRegistrationOpen(event);
  const currencySymbol = getCurrencySymbol(event.currency);

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      {/* Banner */}
      <div className="relative w-full h-36 bg-gray-100 overflow-hidden">
        <img
          src={bannerUrl}
          alt={event.event_name}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src = "/images/defaults/sale-event-banner.png";
          }}
        />
        <div className="absolute top-2 left-2">
          <EventStatusBadge status={event.status} />
        </div>
        {event.currency && (
          <span className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
            {event.currency}
          </span>
        )}
      </div>

      <CardContent className="p-4 space-y-3">
        {/* Title */}
        <div>
          <h3 className="font-semibold text-gray-900 line-clamp-1">{event.event_name}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{durationLabel}</p>
        </div>

        {/* Dates */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarDays className="h-3.5 w-3.5 shrink-0" />
          <span>
            {formatEventDate(event.start_date)} – {formatEventDate(event.end_date)}
          </span>
        </div>

        {/* Registration window */}
        {(event.registration_start_date || event.registration_end_date) && (
          <p className={`text-xs ${registrationOpen ? "text-green-600" : "text-red-500"}`}>
            {registrationLabel}
          </p>
        )}

        {/* Meta row */}
        {variant === "admin" && (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" />
              {event.offer_count ?? 0} offers
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {event.enrollment_count ?? 0} enrolled
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          {variant === "admin" ? (
            <>
              <Button size="sm" variant="outline" className="flex-1" onClick={() => onManage?.(event)}>
                Manage
              </Button>
              <Button size="sm" variant="ghost" className="p-2" onClick={() => onEdit?.(event)}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" className="p-2 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => onDelete?.(event)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="outline" className="flex-1" onClick={() => onManage?.(event)}>
                View Details
              </Button>
              {!enrollment ? (
                registrationOpen ? (
                  <Button
                    size="sm"
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                    onClick={() => onJoin?.(event)}
                    disabled={isJoining}
                  >
                    {isJoining ? "Joining…" : "Join Event"}
                  </Button>
                ) : (
                  <span className="flex-1 text-center text-xs text-muted-foreground py-1">
                    {registrationLabel}
                  </span>
                )
              ) : enrollment.enrollment_status === "pending" ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => onWithdraw?.(enrollment)}
                  disabled={isWithdrawing}
                >
                  {isWithdrawing ? "Withdrawing…" : "Withdraw"}
                </Button>
              ) : (
                <span className="flex-1 text-center text-xs text-muted-foreground py-1">
                  {enrollment.enrollment_status === "accepted" ? "✓ Enrolled" : "✗ Rejected"}
                </span>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

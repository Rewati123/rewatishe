"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Video,
  Clock,
  Trash2,
  Copy,
  Play,
  Edit,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Users,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Beautiful custom calendar (matching HomeTab style) ─────────────────────
function StyledCalendar({ selected, onSelect, meetingDates = [] }) {
  const [viewDate, setViewDate] = useState(selected || new Date());

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const monthNames = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];
  const dayNames = ["Su","Mo","Tu","We","Th","Fr","Sa"];

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date();
  const isToday = (d) =>
    d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
  const isSelected = (d) =>
    selected &&
    d === selected.getDate() &&
    month === selected.getMonth() &&
    year === selected.getFullYear();
  const hasMeeting = (d) =>
    meetingDates.some(
      (md) => md.getDate() === d && md.getMonth() === month && md.getFullYear() === year
    );

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="select-none">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4 px-1">
        <button
          onClick={prevMonth}
          className="h-7 w-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold text-gray-700 tracking-wide">
          {monthNames[month]} {year}
        </span>
        <button
          onClick={nextMonth}
          className="h-7 w-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Day-of-week labels */}
      <div className="grid grid-cols-7 mb-2">
        {dayNames.map((d) => (
          <div
            key={d}
            className="text-center text-[10px] font-bold text-gray-400 tracking-widest uppercase py-1"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((d, i) => {
          if (!d) return <div key={`empty-${i}`} />;

          const _today = isToday(d);
          const _selected = isSelected(d);
          const _meeting = hasMeeting(d);

          return (
            <button
              key={d}
              onClick={() => onSelect && onSelect(new Date(year, month, d))}
              className={`
                relative mx-auto h-8 w-8 rounded-xl text-sm font-medium
                flex items-center justify-center transition-all duration-150
                ${
                  _selected
                    ? "bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-blue-500/30 scale-110"
                    : _today
                    ? "bg-gradient-to-br from-orange-500 to-pink-600 text-white shadow-md shadow-orange-500/30"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }
              `}
            >
              {d}
              {/* Meeting dot */}
              {_meeting && !_selected && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-blue-400" />
              )}
              {/* Glow ring on selected */}
              {_selected && (
                <span className="absolute inset-0 rounded-xl ring-2 ring-blue-400/40" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function MeetingsTab({
  meetings = [],
  upcomingMeetings = [],
  isLoading = false,
  onDelete,
  onRefresh,
  onEdit,
}) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [viewFilter, setViewFilter] = useState("upcoming"); // 'upcoming' | 'previous'

  // All combined meetings
  const allMeetings = useMemo(() => {
    const map = new Map();
    [...meetings, ...upcomingMeetings].forEach((m) => map.set(m.id, m));
    return Array.from(map.values());
  }, [meetings, upcomingMeetings]);

  // Filter meetings based on view
  const filteredMeetings = useMemo(() => {
    const now = new Date();
    if (viewFilter === "upcoming") {
      return allMeetings
        .filter(
          (m) => m.status !== "ended" && (!m.ended_at || new Date(m.ended_at) > now),
        )
        .sort(
          (a, b) =>
            new Date(a.scheduled_at || a.created_at) -
            new Date(b.scheduled_at || b.created_at),
        );
    }
    return allMeetings
      .filter(
        (m) => m.status === "ended" || (m.ended_at && new Date(m.ended_at) <= now),
      )
      .sort(
        (a, b) =>
          new Date(b.ended_at || b.created_at) -
          new Date(a.ended_at || a.created_at),
      );
  }, [allMeetings, viewFilter]);

  // Meetings for calendar highlight
  const meetingDates = useMemo(
    () =>
      allMeetings
        .filter((m) => m.scheduled_at)
        .map((m) => new Date(m.scheduled_at)),
    [allMeetings],
  );

  // Meetings for selected date
  const selectedDateMeetings = useMemo(() => {
    if (!selectedDate) return [];
    return allMeetings.filter((m) => {
      const mDate = m.scheduled_at
        ? new Date(m.scheduled_at)
        : new Date(m.created_at);
      return (
        mDate.getFullYear() === selectedDate.getFullYear() &&
        mDate.getMonth() === selectedDate.getMonth() &&
        mDate.getDate() === selectedDate.getDate()
      );
    });
  }, [allMeetings, selectedDate]);

  const handleCopyLink = (meeting) => {
    if (!meeting.room_id) {
      toast.error("This meeting has an invalid room ID");
      return;
    }
    const link = `${window.location.origin}/co-work/${meeting.room_id}`;
    navigator.clipboard.writeText(link);
    toast.success("Meeting link copied!");
  };

  const handleCopyInvitation = (meeting) => {
    const passcode =
      typeof meeting.security_settings === "string"
        ? JSON.parse(meeting.security_settings)?.passcode
        : meeting.security_settings?.passcode;

    const invitation = [
      `${meeting.title}`,
      "",
      `Join Meeting:`,
      `${window.location.origin}/co-work/${meeting.room_id}`,
      "",
      `Meeting Code: ${meeting.meeting_code}`,
      passcode ? `Passcode: ${passcode}` : "",
      meeting.scheduled_at
        ? `Scheduled: ${new Date(meeting.scheduled_at).toLocaleString()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    navigator.clipboard.writeText(invitation);
    toast.success("Meeting invitation copied!");
  };

  const statusColor = (status) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700 border-green-200";
      case "scheduled":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "ended":
        return "bg-gray-100 text-gray-600 border-gray-200";
      case "instant":
        return "bg-orange-100 text-orange-700 border-orange-200";
      default:
        return "bg-gray-100 text-gray-600 border-gray-200";
    }
  };

  // Active/selected meeting for detail panel
  const detailMeeting = selectedMeeting || filteredMeetings[0] || null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden ">
      {/* Left panel: meeting list */}
      <div className="lg:w-[420px] border-r border-gray-200 flex flex-col bg-white">
        {/* Tabs: Upcoming / Previous */}
        <div className="flex items-center gap-2 p-4 border-b border-gray-200">
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="text-gray-500 hover:text-gray-700 hover:bg-gray-100"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
          <div className="flex-1 flex bg-gray-100 rounded-lg p-0.5">
            <button
              onClick={() => setViewFilter("upcoming")}
              className={cn(
                "flex-1 text-sm py-1.5 px-3 rounded-md transition-colors font-medium",
                viewFilter === "upcoming"
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:text-gray-900",
              )}
            >
              Upcoming
            </button>
            <button
              onClick={() => setViewFilter("previous")}
              className={cn(
                "flex-1 text-sm py-1.5 px-3 rounded-md transition-colors font-medium",
                viewFilter === "previous"
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:text-gray-900",
              )}
            >
              Previous
            </button>
          </div>
        </div>

        {/* Meeting list */}
        <ScrollArea className="flex-1">
          {filteredMeetings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <CalendarDays className="h-10 w-10 mb-3 opacity-40" />
              <p className="text-sm">
                No {viewFilter} meetings
              </p>
            </div>
          ) : (
            <div className="p-2">
              {filteredMeetings.map((meeting) => (
                <button
                  key={meeting.id}
                  onClick={() => setSelectedMeeting(meeting)}
                  className={cn(
                    "w-full text-left p-4 rounded-xl mb-1 transition-all",
                    detailMeeting?.id === meeting.id
                      ? "bg-blue-600 text-white"
                      : "hover:bg-gray-50 text-gray-700",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm truncate">
                          {meeting.meeting_code}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] px-1.5 py-0",
                            detailMeeting?.id === meeting.id
                              ? "border-white/30 text-white/80"
                              : statusColor(meeting.status),
                          )}
                        >
                          {meeting.status}
                        </Badge>
                      </div>
                      <p
                        className={cn(
                          "text-xs mt-1 truncate",
                          detailMeeting?.id === meeting.id
                            ? "text-white/70"
                            : "text-gray-500",
                        )}
                      >
                        {meeting.title}
                      </p>
                      {meeting.scheduled_at && (
                        <p
                          className={cn(
                            "text-xs mt-1 flex items-center gap-1",
                            detailMeeting?.id === meeting.id
                              ? "text-white/60"
                              : "text-gray-600",
                          )}
                        >
                          <Clock className="h-3 w-3" />
                          {new Date(meeting.scheduled_at).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Calendar at bottom */}
        <div className="border-t border-gray-200 p-4">
          <StyledCalendar
            selected={selectedDate}
            onSelect={(date) => date && setSelectedDate(date)}
            meetingDates={meetingDates}
          />
          {selectedDateMeetings.length > 0 && (
            <div className="mt-3 text-xs text-gray-500">
              {selectedDateMeetings.length} meeting
              {selectedDateMeetings.length > 1 ? "s" : ""} on{" "}
              {selectedDate.toLocaleDateString([], {
                month: "short",
                day: "numeric",
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right panel: meeting details */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {detailMeeting ? (
          <MeetingDetailPanel
            meeting={detailMeeting}
            onStart={() => {
              if (!detailMeeting.room_id) {
                toast.error("This meeting has an invalid room ID");
                return;
              }
              router.push(`/co-work/${detailMeeting.room_id}`);
            }}
            onCopyInvitation={() => handleCopyInvitation(detailMeeting)}
            onCopyLink={() => handleCopyLink(detailMeeting)}
            onEdit={() => onEdit?.(detailMeeting)}
            onDelete={() => onDelete?.(detailMeeting.id)}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <Video className="h-12 w-12 mb-3 opacity-30" />
            <p className="text-sm">Select a meeting to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Meeting Detail Panel (light theme) ----
function MeetingDetailPanel({
  meeting,
  onStart,
  onCopyInvitation,
  onCopyLink,
  onEdit,
  onDelete,
}) {
  const passcode =
    typeof meeting.security_settings === "string"
      ? JSON.parse(meeting.security_settings)?.passcode
      : meeting.security_settings?.passcode;

  const inviteeCount = meeting.invitees?.length || 0;
  const isActive = meeting.status === "active";
  const isEnded = meeting.status === "ended";
  const isScheduled = meeting.status === "scheduled";

  return (
    <div className="flex-1 p-8 overflow-y-auto">
      <div className="max-w-lg mx-auto">
        {/* Title */}
        <h2 className="text-2xl font-bold text-gray-900 mb-1">{meeting.title}</h2>
        {meeting.description && (
          <p className="text-sm text-gray-500 mb-4">{meeting.description}</p>
        )}

        {/* Meeting code */}
        <div className="text-gray-500 text-sm mb-6 flex items-center gap-2">
          <span className="font-mono">
            {meeting.meeting_code
              ? meeting.meeting_code.replace(/(.{3})/g, "$1 ").trim()
              : meeting.room_id}
          </span>
          <button
            onClick={onCopyLink}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-3 mb-8">
          {!isEnded && (
            <Button
              onClick={onStart}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6"
            >
              <Play className="h-4 w-4 mr-2" />
              {isActive ? "Join" : "Start"}
            </Button>
          )}

          <Button
            variant="outline"
            onClick={onCopyInvitation}
            className="border-gray-300 text-gray-700 hover:text-gray-900 hover:bg-gray-100"
          >
            <Copy className="h-4 w-4 mr-2" />
            Copy Invitation
          </Button>

          {!isEnded && (
            <Button
              variant="outline"
              onClick={onEdit}
              className="border-gray-300 text-gray-700 hover:text-gray-900 hover:bg-gray-100"
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          )}
        </div>

        {/* Meeting info */}
        <div className="space-y-4">
          {/* Scheduled time */}
          {meeting.scheduled_at && (
            <div className=" border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                <CalendarDays className="h-4 w-4" />
                Scheduled
              </div>
              <p className="text-gray-900 text-sm">
                {new Date(meeting.scheduled_at).toLocaleString([], {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              {meeting.is_recurring && (
                <Badge variant="outline" className="mt-2 text-xs border-blue-200 text-blue-600 bg-blue-50">
                  Recurring: {meeting.repeat}
                </Badge>
              )}
            </div>
          )}

          {/* Passcode */}
          {passcode && (
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="text-sm text-gray-500 mb-1">Passcode</div>
              <p className="text-gray-900 font-mono text-lg">{passcode}</p>
            </div>
          )}

          {/* Invitees */}
          {inviteeCount > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                <Users className="h-4 w-4" />
                Invitees ({inviteeCount})
              </div>
              <div className="flex flex-wrap gap-2">
                {meeting.invitees.slice(0, 8).map((inv, idx) => (
                  <Badge
                    key={inv.id || idx}
                    variant="secondary"
                    className="bg-gray-100 text-gray-700 text-xs"
                  >
                    {inv.name || inv.email}
                  </Badge>
                ))}
                {inviteeCount > 8 && (
                  <Badge variant="outline" className="text-xs text-gray-500 border-gray-300">
                    +{inviteeCount - 8} more
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Meeting link */}
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="text-sm text-gray-500 mb-1">Meeting Link</div>
            <div className="flex items-center gap-2">
              <code className="text-sm text-blue-600 truncate flex-1">
                {typeof window !== "undefined"
                  ? `${window.location.origin}/co-work/${meeting.room_id}`
                  : `/co-work/${meeting.room_id}`}
              </code>
              <Button
                variant="ghost"
                size="sm"
                onClick={onCopyLink}
                className="text-gray-400 hover:text-gray-600"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Show meeting invitation */}
          <button
            onClick={onCopyInvitation}
            className="text-sm text-blue-600 hover:text-blue-700 transition-colors"
          >
            Show Meeting Invitation
          </button>

          {/* Delete option */}
          {!isActive && (
            <div className="pt-4 border-t border-gray-200">
              <Button
                variant="ghost"
                size="sm"
                onClick={onDelete}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Meeting
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
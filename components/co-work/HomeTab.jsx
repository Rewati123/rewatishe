"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Video,
  VideoOff,
  Plus,
  CalendarDays,
  Link2,
  Loader2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { createBrowserClient } from "@supabase/ssr";
import MeetingInfoModal from "./MeetingInfoModal";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

// ─── Beautiful custom calendar ─────────────────────────────────────────────────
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
        <span className="text-sm font-semibold text-slate-900 tracking-wide">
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
                    : "text-gray-600 hover:bg-gray-200 hover:text-slate-900"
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

// ─── Main HomeTab ──────────────────────────────────────────────────────────────
export default function HomeTab({
  onSchedule,
  onJoin,
  upcomingMeetings = [],
  currentUserId,
  onEditMeeting,
  onDeleteMeeting,
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showInstantOptions, setShowInstantOptions] = useState(false);
  const [instantRequirePasscode, setInstantRequirePasscode] = useState(true);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [meetingInfoOpen, setMeetingInfoOpen] = useState(false);

  // Generate random passcode
  const generatePasscode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Instant meeting — start right away
  const handleInstantMeeting = async (withVideo = true, requirePasscode = true) => {
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please sign in first");
        router.push("/auth/login");
        return;
      }

      const res = await fetch("/api/meeting/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title: `Meeting - ${new Date().toLocaleDateString()}`,
          securitySettings: requirePasscode
            ? {
                passcode: generatePasscode(),
                waitingRoom: false,
                authenticatedUsersOnly: false,
                encryption: "Enhanced",
              }
            : {
                waitingRoom: false,
                authenticatedUsersOnly: false,
                encryption: "Enhanced",
              },
          meetingOptions: {
            enableMeetingChat: true,
            hostVideoOn: withVideo,
            participantVideoOn: withVideo,
          },
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create meeting");
      }

      const meeting = await res.json();
      if (meeting?.room_id) {
        router.push(`/co-work/${meeting.room_id}`);
      } else {
        throw new Error("Meeting created but no room_id returned");
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Filter meetings for the selected calendar date
  const selectedDateMeetings = useMemo(() => {
    if (!calendarDate || !upcomingMeetings.length) return [];

    const selectedDay = calendarDate.getDate();
    const selectedMonth = calendarDate.getMonth();
    const selectedYear = calendarDate.getFullYear();

    return upcomingMeetings.filter((m) => {
      if (!m.scheduled_at) return false;
      const meetingDate = new Date(m.scheduled_at);
      return (
        meetingDate.getDate() === selectedDay &&
        meetingDate.getMonth() === selectedMonth &&
        meetingDate.getFullYear() === selectedYear
      );
    });
  }, [calendarDate, upcomingMeetings]);

  // Get meeting dates for calendar highlights
  const meetingDates = upcomingMeetings
    .filter((m) => m.scheduled_at)
    .map((m) => new Date(m.scheduled_at));

  // Handle meeting click — show info modal instead of direct navigation
  const handleMeetingClick = (meeting) => {
    if (!meeting.room_id) {
      toast.error("This meeting has an invalid room ID. Please contact support.");
      return;
    }
    setSelectedMeeting(meeting);
    setMeetingInfoOpen(true);
  };

  // Format current time
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const dateStr = now.toLocaleDateString([], {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const displayMeetings =
    selectedDateMeetings.length > 0 ? selectedDateMeetings : upcomingMeetings.slice(0, 3);

  const sectionLabel =
    selectedDateMeetings.length > 0
      ? `${calendarDate.toLocaleDateString([], { month: "short", day: "numeric" })} (${selectedDateMeetings.length})`
      : "Upcoming";

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-8 p-6 lg:p-10">

      {/* ── Left: Action buttons ── */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="grid grid-cols-2 gap-6 max-w-md w-full">

          {/* New Meeting — dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                disabled={loading}
                onClick={() => setShowInstantOptions(true)}
                className="group flex flex-col items-center gap-3 p-6 rounded-2xl transition-all hover:scale-105 focus:outline-none"
              >
                <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center shadow-lg shadow-orange-500/30 group-hover:shadow-orange-500/50 transition-all duration-300 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
                  {loading ? (
                    <Loader2 className="h-9 w-9 text-white animate-spin" />
                  ) : (
                    <VideoOff className="h-9 w-9 text-white" />
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-semibold  transition-colors">
                    Meet
                  </span>
                </div>
              </button>
            </DropdownMenuTrigger>
            {/* <DropdownMenuContent
              align="center"
              className="w-56 rounded-2xl overflow-hidden border border-gray-200 shadow-lg shadow-gray-200/50 backdrop-blur-xl bg-white"
            >
              <DropdownMenuItem
                onClick={() => handleInstantMeeting(true)}
                className="text-zinc-200 focus:bg-white/10 focus:text-white cursor-pointer px-4 py-3"
              >
                <Video className="h-4 w-4 mr-2 text-blue-400" />
                Start with video
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleInstantMeeting(false)}
                className="text-zinc-200 focus:bg-white/10 focus:text-white cursor-pointer px-4 py-3"
              >
                <VideoOff className="h-4 w-4 mr-2 text-orange-400" />
                Start without video
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/co-work`);
                  toast.success("Meeting link copied!");
                }}
                className="text-zinc-200 focus:bg-white/10 focus:text-white cursor-pointer px-4 py-3"
              >
                <Link2 className="h-4 w-4 mr-2 text-emerald-400" />
                Copy invitation
              </DropdownMenuItem>
            </DropdownMenuContent> */}
          </DropdownMenu>

          {/* Join */}
          <button
            onClick={onJoin}
            className="group flex flex-col items-center gap-3 p-6 rounded-2xl transition-all hover:scale-105 focus:outline-none"
          >
            <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:shadow-blue-500/50 transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
              <Plus className="h-9 w-9 text-white" />
            </div>
            <span className="text-sm font-semibold  transition-colors">
              Join
            </span>
          </button>

          {/* Schedule */}
          <button
            onClick={onSchedule}
            className="group flex flex-col items-center gap-3 p-6 rounded-2xl transition-all hover:scale-105 focus:outline-none"
          >
            <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30 group-hover:shadow-violet-500/50 transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
              <CalendarDays className="h-9 w-9 text-white" />
            </div>
            <span className="text-sm font-semibold  transition-colors">
              Schedule
            </span>
          </button>

          {/* Share Screen */}
          <button
            onClick={() => toast.info("Screen sharing is available during meetings")}
            className="group flex flex-col items-center gap-3 p-6 rounded-2xl transition-all hover:scale-105 focus:outline-none"
          >
            <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/30 group-hover:shadow-emerald-500/50 transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
              <svg
                className="h-9 w-9 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25"
                />
              </svg>
            </div>
            <span className="text-sm font-semibold  transition-colors">
              Share
            </span>
          </button>
        </div>
      </div>

      {/* ── Right: Clock + Calendar ── */}
      <div className="lg:w-[380px] flex flex-col gap-4">

        {/* Clock widget */}
        <div
          className="relative overflow-hidden rounded-2xl p-6"
          style={{
            background: "linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)",
            border: "1px solid rgba(0,0,0,0.1)",
          }}
        >
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-violet-600/15 blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <div className="text-5xl font-light text-slate-900 tracking-tight tabular-nums">
              {timeStr}
            </div>
            <div className="text-sm text-gray-600 mt-1 font-medium">{dateStr}</div>
          </div>
          {/* Decorative plant */}
          <div className="absolute right-4 bottom-2 opacity-20">
            <svg width="80" height="100" viewBox="0 0 80 100" fill="none" className="text-emerald-400">
              <rect x="25" y="65" width="30" height="35" rx="4" fill="currentColor" opacity="0.5" />
              <path d="M40 65 C40 40, 20 30, 15 10 C15 10, 35 25, 40 50Z" fill="currentColor" />
              <path d="M40 65 C40 35, 60 25, 65 5 C65 5, 45 20, 40 50Z" fill="currentColor" />
              <path d="M40 60 C40 45, 50 35, 55 20 C55 20, 42 30, 40 55Z" fill="currentColor" opacity="0.7" />
            </svg>
          </div>
        </div>

        {/* Calendar card */}
        <div
          className="rounded-2xl p-5 relative overflow-hidden"
          style={{
            background: "linear-gradient(145deg, #ffffff 0%, #f9fafb 100%)",
            border: "1px solid rgba(0,0,0,0.1)",
          }}
        >
          {/* Top accent line */}
          <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />

          <StyledCalendar
            selected={calendarDate}
            onSelect={(date) => date && setCalendarDate(date)}
            meetingDates={meetingDates}
          />

          {/* Meeting list */}
          {upcomingMeetings.length > 0 && (
            <div
              className="mt-4 pt-4 border-t border-gray-200"
            >
              <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">
                {sectionLabel}
              </h4>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {displayMeetings.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer transition-all hover:bg-gray-100 group"
                    onClick={() => handleMeetingClick(m)}
                  >
                    <div className="h-1.5 w-1.5 rounded-full bg-blue-500 flex-shrink-0 group-hover:scale-125 transition-transform" />
                    <span className="text-sm text-slate-700 truncate flex-1 group-hover:text-slate-900 transition-colors">
                      {m.title}
                    </span>
                    {m.scheduled_at && (
                      <span className="text-xs text-gray-500 font-mono">
                        {new Date(m.scheduled_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {upcomingMeetings.length === 0 && (
            <div
              className="mt-4 pt-4 text-center border-t border-gray-200"
            >
              <button
                onClick={onSchedule}
                className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 transition-colors font-medium"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Add a calendar
              </button>
            </div>
          )}
        </div>
      </div>
      {/* Meeting Info Modal — logic untouched */}
      <MeetingInfoModal
        open={meetingInfoOpen}
        onOpenChange={setMeetingInfoOpen}
        meeting={selectedMeeting}
        currentUserId={currentUserId}
        onEdit={(meeting) => {
          setMeetingInfoOpen(false);
          onEditMeeting?.(meeting);
        }}
        onDelete={(meetingId) => {
          setMeetingInfoOpen(false);
          onDeleteMeeting?.(meetingId);
        }}
      />

      {/* Instant meeting options dialog */}
      {showInstantOptions && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-slate-900">
            <h2 className="text-lg font-semibold mb-2">Start an instant meeting</h2>
            <p className="text-sm text-gray-600 mb-4">
              Choose whether participants need a passcode to join this meeting.
            </p>
            <div className="flex items-center justify-between border rounded-xl px-4 py-3 mb-4">
              <div>
                <p className="text-sm font-medium text-slate-900">Require passcode</p>
                <p className="text-xs text-gray-600">
                  Recommended to keep your meeting secure.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstantRequirePasscode(!instantRequirePasscode)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  instantRequirePasscode ? 'bg-blue-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    instantRequirePasscode ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <div className="flex justify-end gap-3 mt-2">
              <button
                type="button"
                className="px-4 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
                onClick={() => {
                  setShowInstantOptions(false);
                  setInstantRequirePasscode(true);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                onClick={() => {
                  setShowInstantOptions(false);
                  handleInstantMeeting(true, instantRequirePasscode);
                }}
                disabled={loading}
              >
                Start meeting
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

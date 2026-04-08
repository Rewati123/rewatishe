"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useRouteProtection } from "@/hooks/useRouteProtection";
import useMeetingStore from "@/stores/meeting-store";
import useProfileStore from "@/stores/profilesStore";

// Components
import CoWorkSidebar from "@/components/co-work/CoWorkSidebar";
import HomeTab from "@/components/co-work/HomeTab";
import MeetingsTab from "@/components/co-work/MeetingsTab";
import TeamChatTab from "@/components/co-work/TeamChatTab";
import ScheduleMeetingModal from "@/components/co-work/ScheduleMeetingModal";
import JoinMeetingModal from "@/components/co-work/JoinMeetingModal";

// Lucide icons for header
import { Search, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function CoWorkPage() {
  const router = useRouter();

  // Route protection - ensures user is authenticated
  const { user, profile: protectionProfile, isChecking } = useRouteProtection([]);

  // Store access
  const {
    meetings,
    upcomingMeetings,
    isLoading,
    loadUserMeetings,
    loadUpcomingMeetings,
    deleteMeeting: deleteMeetingFromStore,
  } = useMeetingStore();

  // Profile store
  const { profile: profileData, loadProfile } = useProfileStore();

  // Local state
  const [activeTab, setActiveTab] = useState("home");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [editMeeting, setEditMeeting] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Use profile from protection hook or profile store
  const profile = protectionProfile || profileData;

  // Load meetings and profile when user is authenticated
  useEffect(() => {
    if (isChecking) return;

    if (user?.id) {
      // Load meetings
      Promise.all([
        loadUserMeetings(user.id),
        loadUpcomingMeetings(user.id, 20),
      ]).catch((err) => {
        console.error("Failed to load meetings:", err);
        toast.error("Failed to load meetings");
      });

      // Load profile if not already loaded
      if (!profileData?.id) {
        loadProfile(user.id).catch((err) => {
          console.error("Failed to load profile:", err);
        });
      }
    }
  }, [user?.id, isChecking, profileData?.id, loadUserMeetings, loadUpcomingMeetings, loadProfile]);

  // Refresh meetings
  const refreshMeetings = useCallback(async () => {
    if (!user?.id) return;
    try {
      await Promise.all([
        loadUserMeetings(user.id),
        loadUpcomingMeetings(user.id, 20),
      ]);
    } catch {
      toast.error("Failed to refresh meetings");
    }
  }, [user?.id, loadUserMeetings, loadUpcomingMeetings]);

  // Delete meeting
  const handleDelete = useCallback(
    async (meetingId) => {
      if (!user?.id) return;
      try {
        await deleteMeetingFromStore(meetingId, user.id);
        toast.success("Meeting deleted");
      } catch {
        toast.error("Failed to delete meeting");
      }
    },
    [user?.id, deleteMeetingFromStore],
  );

  // After meeting created
  const handleMeetingCreated = useCallback(
    (meeting) => {
      refreshMeetings();
      setEditMeeting(null);
    },
    [refreshMeetings],
  );

  // Edit meeting
  const handleEditMeeting = useCallback((meeting) => {
    setEditMeeting(meeting);
    setScheduleOpen(true);
  }, []);

  // Render active tab
  const renderTab = () => {
    switch (activeTab) {
      case "home":
        return (
          <HomeTab
            onSchedule={() => {
              setEditMeeting(null);
              setScheduleOpen(true);
            }}
            onJoin={() => setJoinOpen(true)}
            upcomingMeetings={upcomingMeetings}
            currentUserId={user?.id}
            onEditMeeting={handleEditMeeting}
            onDeleteMeeting={handleDelete}
          />
        );
      case "meetings":
        return (
          <MeetingsTab
            meetings={meetings}
            upcomingMeetings={upcomingMeetings}
            isLoading={isLoading}
            onDelete={handleDelete}
            onRefresh={refreshMeetings}
            onEdit={handleEditMeeting}
          />
        );
      case "chat":
        return <TeamChatTab />;
      case "more":
      case "settings":
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 p-8">
            <p className="text-sm">Settings coming soon</p>
          </div>
        );
      default:
        return null;
    }
  };

  if (isChecking) {
    return (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 p-8">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center animate-pulse">
            <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-sm text-gray-500">Loading Co-Work...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-50">
      {/* Top header bar - Zoom style */}
      <header className="h-12 bg-white border-b border-gray-200 flex items-center px-4 gap-3 flex-shrink-0">
        {/* Left: branding */}
        <div className="flex items-center gap-2 mr-4">
          <div className="h-6 w-6 rounded bg-blue-600 flex items-center justify-center">
            <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-slate-900 hidden md:block">
            Co-Work
          </span>
        </div>

        {/* Navigation arrows */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => router.back()}
            className="p-1 text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => router.forward()}
            className="p-1 text-zinc-400 hover:text-white transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Search bar */}
        <div className="flex-1 max-w-lg mx-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search   Ctrl+K"
              className="bg-gray-100 border-gray-300 text-slate-900 text-sm h-8 pl-9 focus:bg-gray-50 focus:border-gray-400"
            />
          </div>
        </div>

        {/* Right: user avatar */}
        <div className="flex items-center gap-2">
          <Avatar className="h-7 w-7">
            <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
            <AvatarFallback className="bg-gray-300 text-xs text-slate-900">
              {(profile?.full_name || profile?.username || "U")?.[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>
      </header>

      {/* Main area: sidebar + content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <CoWorkSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          meetingCount={upcomingMeetings.length}
        />

        {/* Content area - with proper scrolling */}
        <main className="flex-1 flex flex-col overflow-y-auto ">
          {renderTab()}
        </main>
      </div>

      {/* Modals */}
      <ScheduleMeetingModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        onMeetingCreated={handleMeetingCreated}
        editMeeting={editMeeting}
      />

      <JoinMeetingModal open={joinOpen} onOpenChange={setJoinOpen} />
    </div>
  );
}

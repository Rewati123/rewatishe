"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  CalendarDays,
  Clock,
  Users,
  Copy,
  Play,
  Edit,
  Trash2,
  Video,
  Lock,
  Link2,
  Check,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * MeetingInfoModal - Shows detailed meeting information with actions
 * 
 * @param {object} props
 * @param {boolean} props.open - Dialog open state
 * @param {function} props.onOpenChange - Dialog state handler
 * @param {object} props.meeting - Meeting object to display
 * @param {string} props.currentUserId - Current user's ID to check if host
 * @param {function} props.onEdit - Edit meeting callback
 * @param {function} props.onDelete - Delete meeting callback
 * @param {boolean} props.isLoading - Loading state for meeting data
 */
export default function MeetingInfoModal({
  open,
  onOpenChange,
  meeting,
  currentUserId,
  onEdit,
  onDelete,
  isLoading = false,
}) {
  const router = useRouter();
  const [isJoining, setIsJoining] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  // Check if current user is the host
  const isHost = useMemo(() => {
    if (!meeting || !currentUserId) return false;
    return meeting.host_id === currentUserId;
  }, [meeting, currentUserId]);

  // Extract passcode if available
  const passcode = useMemo(() => {
    if (!meeting?.security_settings) return null;
    try {
      const settings = typeof meeting.security_settings === "string"
        ? JSON.parse(meeting.security_settings)
        : meeting.security_settings;
      return settings?.passcode || null;
    } catch {
      return null;
    }
  }, [meeting]);

  // Meeting status
  const isActive = meeting?.status === "active";
  const isEnded = meeting?.status === "ended";
  const isScheduled = meeting?.status === "scheduled";

  // Invitees count
  const inviteeCount = meeting?.invitees?.length || 0;

  // Meeting URL
  const meetingUrl = useMemo(() => {
    if (typeof window === "undefined" || !meeting?.room_id) return "";
    return `${window.location.origin}/co-work/${meeting.room_id}`;
  }, [meeting?.room_id]);

  // Format meeting code for display
  const formattedMeetingCode = useMemo(() => {
    const code = meeting?.meeting_code || meeting?.room_id;
    if (!code) return "";
    return code.replace(/(.{3})/g, "$1 ").trim();
  }, [meeting?.meeting_code, meeting?.room_id]);

  const handleCopy = useCallback(async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(`${field} copied!`);
      
      // Reset copied state after 2 seconds
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error(`Failed to copy ${field.toLowerCase()}`);
    }
  }, []);

  const handleJoinMeeting = useCallback(() => {
    if (!meeting?.room_id) {
      toast.error("Invalid meeting - no room ID");
      return;
    }
    setIsJoining(true);
    router.push(`/co-work/${meeting.room_id}`);
  }, [meeting?.room_id, router]);

  const handleCopyInvitation = useCallback(() => {
    if (!meeting) return;

    const invitation = `
You're invited to join a meeting!

Meeting: ${meeting.title}
${meeting.description ? `Description: ${meeting.description}\n` : ""}
${meeting.scheduled_at ? `Time: ${new Date(meeting.scheduled_at).toLocaleString()}\n` : ""}
Meeting ID: ${meeting.meeting_code || meeting.room_id}
${passcode ? `Passcode: ${passcode}\n` : ""}
Link: ${meetingUrl}

Join the meeting at the scheduled time.
    `.trim();

    handleCopy(invitation, "Invitation");
  }, [meeting, passcode, meetingUrl, handleCopy]);

  const handleEdit = useCallback(() => {
    onOpenChange(false);
    onEdit?.(meeting);
  }, [onOpenChange, onEdit, meeting]);

  const handleDelete = useCallback(() => {
    if (window.confirm("Are you sure you want to delete this meeting? This action cannot be undone.")) {
      onOpenChange(false);
      onDelete?.(meeting.id);
    }
  }, [onOpenChange, onDelete, meeting?.id]);

  // Loading state
  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[540px] bg-white border-gray-200 text-slate-900">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2">
              <Video className="h-5 w-5 text-blue-500" />
              <Skeleton className="h-6 w-48 bg-gray-200" />
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <Skeleton className="h-20 w-full bg-gray-200" />
            <Skeleton className="h-24 w-full bg-gray-200" />
            <Skeleton className="h-24 w-full bg-gray-200" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!meeting) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] bg-white border-gray-200 text-slate-900 p-0 gap-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="text-xl flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Video className="h-5 w-5" />
            </div>
            <span className="truncate">{meeting.title}</span>
          </DialogTitle>
          {meeting.description && (
            <DialogDescription className="text-gray-500 text-sm mt-2 line-clamp-2">
              {meeting.description}
            </DialogDescription>
          )}
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-200px)] px-6">
          <div className="space-y-4 pb-6">
            {/* Meeting Code & Status Row */}
            <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg p-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">ID:</span>
                  <code className="text-sm font-mono text-blue-600 bg-white border border-gray-200 px-2 py-1 rounded">
                    {formattedMeetingCode}
                  </code>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-gray-400 hover:text-slate-900 hover:bg-gray-200"
                        onClick={() => handleCopy(meetingUrl, "Link")}
                      >
                        {copiedField === "Link" ? (
                          <Check className="h-3.5 w-3.5 text-green-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Copy meeting link</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs capitalize",
                  isActive && "border-green-200 text-green-700 bg-green-50",
                  isScheduled && "border-blue-200 text-blue-700 bg-blue-50",
                  isEnded && "border-gray-200 text-gray-500 bg-gray-50"
                )}
              >
                {meeting.status}
              </Badge>
            </div>

            {/* Scheduled Time */}
            {meeting.scheduled_at && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                  <CalendarDays className="h-4 w-4" />
                  <span>Scheduled Time</span>
                </div>
                <p className="text-slate-900 font-medium">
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
                  <Badge
                    variant="outline"
                    className="mt-2 text-xs border-blue-200 text-blue-600 bg-blue-50"
                  >
                    Recurring: {meeting.repeat}
                  </Badge>
                )}
              </div>
            )}

            {/* Passcode */}
            {passcode && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Lock className="h-4 w-4" />
                    <span>Passcode</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-gray-400 hover:text-slate-900 hover:bg-gray-100"
                    onClick={() => handleCopy(passcode, "Passcode")}
                  >
                    {copiedField === "Passcode" ? (
                      <Check className="h-3.5 w-3.5 text-green-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
                <p className="text-slate-900 font-mono text-lg tracking-wider bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                  {passcode}
                </p>
              </div>
            )}

            {/* Invitees */}
            {inviteeCount > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                  <Users className="h-4 w-4" />
                  <span>Invitees ({inviteeCount})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {meeting.invitees.slice(0, 8).map((inv, idx) => (
                    <Badge
                      key={inv.id || idx}
                      variant="secondary"
                      className="bg-gray-100 text-gray-700 text-xs hover:bg-gray-200"
                    >
                      {inv.name || inv.email}
                    </Badge>
                  ))}
                  {inviteeCount > 8 && (
                    <Badge variant="outline" className="text-xs text-gray-500 border-gray-200">
                      +{inviteeCount - 8} more
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* Meeting Link */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                <Link2 className="h-4 w-4" />
                <span>Meeting Link</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="text-xs text-blue-600 truncate flex-1 bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                  {meetingUrl || "Link not available"}
                </code>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleCopy(meetingUrl, "Link")}
                        disabled={!meetingUrl}
                        className="text-gray-400 hover:text-slate-900 hover:bg-gray-100"
                      >
                        {copiedField === "Link" ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Copy meeting link</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          </div>
        </ScrollArea>

        <Separator className="bg-gray-200" />

        {/* Action Buttons */}
        <div className="p-6 pt-4">
          <div className="flex flex-col gap-3">
            {/* Primary Actions */}
            <div className="flex gap-2">
              {!isEnded && (
                <Button
                  onClick={handleJoinMeeting}
                  disabled={isJoining || !meeting.room_id}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
                >
                  <Play className="h-4 w-4 mr-2" />
                  {isJoining ? "Joining..." : isActive ? "Join Meeting" : "Start Meeting"}
                </Button>
              )}

              <Button
                variant="outline"
                onClick={handleCopyInvitation}
                className="flex-1 border-gray-300 text-slate-700 hover:text-slate-900 hover:bg-gray-100"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Invite
              </Button>
            </div>

            {/* Host-only Actions */}
            {isHost && !isEnded && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleEdit}
                  className="flex-1 border-gray-300 text-slate-700 hover:text-slate-900 hover:bg-gray-100"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>

                <Button
                  variant="outline"
                  onClick={handleDelete}
                  className="flex-1 border-red-200 text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            )}

            {/* Non-host info */}
            {!isHost && meeting.host && (
              <div className="flex items-center gap-2 text-xs text-gray-500 justify-center pt-2">
                <Users className="h-3 w-3" />
                <span>Hosted by {meeting.host.full_name || "Someone"}</span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
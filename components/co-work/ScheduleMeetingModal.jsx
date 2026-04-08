"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Calendar,
  Loader2,
  Search,
  X,
  UserPlus,
  Lock,
  LockOpen,
  Mail,
  Shield,
  Plus,
  Repeat,
  Users,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { createBrowserClient } from "@supabase/ssr";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export default function ScheduleMeetingModal({
  open,
  onOpenChange,
  onMeetingCreated,
  editMeeting = null,
}) {
  const isEdit = !!editMeeting;

  // Form state
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(editMeeting?.title || "");
  const [description, setDescription] = useState(
    editMeeting?.description || "",
  );
  const [scheduledAt, setScheduledAt] = useState(
    editMeeting?.scheduled_at
      ? new Date(editMeeting.scheduled_at).toISOString().slice(0, 16)
      : "",
  );
  const [maxParticipants, setMaxParticipants] = useState(
    String(editMeeting?.max_participants || 100),
  );
  const [isRecurring, setIsRecurring] = useState(
    editMeeting?.is_recurring || false,
  );
  const [repeat, setRepeat] = useState(editMeeting?.repeat || "");

  // Security settings
  const [requirePasscode, setRequirePasscode] = useState(true);
  const [waitingRoom, setWaitingRoom] = useState(false);

  // Invitees
  const [invitees, setInvitees] = useState(editMeeting?.invitees || []);
  const [inviteeSearch, setInviteeSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [emailInvite, setEmailInvite] = useState("");
  const searchTimeoutRef = useRef(null);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      if (editMeeting) {
        setTitle(editMeeting.title || "");
        setDescription(editMeeting.description || "");
        setScheduledAt(
          editMeeting.scheduled_at
            ? new Date(editMeeting.scheduled_at).toISOString().slice(0, 16)
            : "",
        );
        setMaxParticipants(String(editMeeting.max_participants || 100));
        setIsRecurring(editMeeting.is_recurring || false);
        setRepeat(editMeeting.repeat || "");
        setInvitees(editMeeting.invitees || []);

        const secSettings =
          typeof editMeeting.security_settings === "string"
            ? JSON.parse(editMeeting.security_settings)
            : editMeeting.security_settings;
        setRequirePasscode(!!secSettings?.passcode);
        setWaitingRoom(!!secSettings?.waitingRoom);
      } else {
        setTitle("");
        setDescription("");
        setScheduledAt("");
        setMaxParticipants("100");
        setIsRecurring(false);
        setRepeat("");
        setInvitees([]);
        setRequirePasscode(true);
        setWaitingRoom(false);
      }
    }
  }, [open, editMeeting]);

  // Search profiles
  const searchProfiles = useCallback(
    async (query) => {
      if (!query || query.length < 2) {
        setSearchResults([]);
        return;
      }
      setIsSearching(true);
      try {
        const term = `%${query.trim()}%`;
        const { data, error } = await supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url, email, headline")
          .eq("is_active", true)
          .or(
            `username.ilike.${term},full_name.ilike.${term},email.ilike.${term}`,
          )
          .limit(10);
        if (error) throw error;
        const filtered = (data || []).filter(
          (profile) => !invitees.some((inv) => inv.id === profile.id),
        );
        setSearchResults(filtered);
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [invitees],
  );

  // Debounced search
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      searchProfiles(inviteeSearch);
    }, 300);
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [inviteeSearch, searchProfiles]);

  const addInvitee = (profile) => {
    setInvitees((prev) => [
      ...prev,
      {
        id: profile.id,
        name: profile.full_name || profile.username,
        email: profile.email,
        avatar: profile.avatar_url,
        headline: profile.headline,
        type: "user",
      },
    ]);
    setInviteeSearch("");
    setSearchResults([]);
  };

  const addEmailInvitee = () => {
    const email = emailInvite.trim();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (invitees.some((inv) => inv.email === email)) {
      toast.error("This email is already added");
      return;
    }
    setInvitees((prev) => [
      ...prev,
      { id: `email-${email}`, name: email, email, type: "email" },
    ]);
    setEmailInvite("");
    toast.success("Email invitee added");
  };

  const removeInvitee = (id) => {
    setInvitees((prev) => prev.filter((inv) => inv.id !== id));
  };

  const generatePasscode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a meeting title");
      return;
    }

    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please sign in first");
        return;
      }

      const passcode = requirePasscode ? generatePasscode() : null;

      const res = await fetch("/api/meeting/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          scheduledAt: scheduledAt || null,
          maxParticipants: parseInt(maxParticipants, 10),
          isRecurring,
          repeat: isRecurring ? repeat : null,
          invitees,
          securitySettings: {
            passcode,
            waitingRoom,
            authenticatedUsersOnly: false,
            encryption: "Enhanced",
          },
          meetingOptions: {
            enableMeetingChat: true,
            hostVideoOn: true,
            participantVideoOn: true,
          },
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create meeting");
      }

      const meeting = await res.json();
      toast.success(isEdit ? "Meeting updated!" : "Meeting scheduled!");
      onMeetingCreated?.(meeting);
      onOpenChange(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] bg-white border-gray-200 text-slate-900 max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-400" />
            {isEdit ? "Edit Meeting" : "Schedule a Meeting"}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-80px)]">
          <form onSubmit={handleSubmit} className="p-6 pt-4 space-y-4">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="sch-title" className="text-gray-700 text-sm">
                Meeting Title *
              </Label>
              <Input
                id="sch-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Weekly standup"
                className="bg-gray-50 border-gray-300 text-slate-900"
                required
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="sch-desc" className="text-gray-700 text-sm">
                Description
              </Label>
              <Textarea
                id="sch-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this meeting about?"
                className="bg-gray-50 border-gray-300 text-slate-900 resize-none"
                rows={2}
              />
            </div>

            {/* Date & Max participants */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-gray-700 text-sm flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Date & Time
                </Label>
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="bg-gray-50 border-gray-300 text-slate-900"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-gray-700 text-sm flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Max Participants
                </Label>
                <Select
                  value={maxParticipants}
                  onValueChange={setMaxParticipants}
                >
                  <SelectTrigger className="bg-gray-50 border-gray-300 text-slate-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator className="bg-gray-200" />

            {/* Recurring */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-gray-400" />
                <div>
                  <Label className="text-gray-700 text-sm">
                    Recurring Meeting
                  </Label>
                  <p className="text-xs text-gray-500">
                    Repeat on a schedule
                  </p>
                </div>
              </div>
              <Switch
                checked={isRecurring}
                onCheckedChange={setIsRecurring}
              />
            </div>

            {isRecurring && (
              <Select value={repeat} onValueChange={setRepeat}>
                <SelectTrigger className="bg-gray-50 border-gray-300 text-slate-900">
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="biweekly">Bi-weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            )}

            <Separator className="bg-gray-200" />

            {/* Invitees */}
            <div className="space-y-3">
              <Label className="text-gray-700 text-sm flex items-center gap-1.5">
                <UserPlus className="h-4 w-4" />
                Invite Participants
              </Label>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  value={inviteeSearch}
                  onChange={(e) => setInviteeSearch(e.target.value)}
                  placeholder="Search by name or email..."
                  className="bg-gray-50 border-gray-300 text-slate-900 pl-10"
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 animate-spin" />
                )}
              </div>

              {/* Results */}
              {searchResults.length > 0 && (
                <div className="bg-gray-50 border border-gray-300 rounded-lg overflow-hidden max-h-40 overflow-y-auto">
                  {searchResults.map((profile) => (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => addInvitee(profile)}
                      className="w-full flex items-center gap-3 p-2.5 hover:bg-gray-100 transition-colors text-left"
                    >
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={profile.avatar_url} />
                        <AvatarFallback className="bg-gray-300 text-xs text-slate-900">
                          {(
                            profile.full_name || profile.username
                          )?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-900 truncate">
                          {profile.full_name || profile.username}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {profile.email || `@${profile.username}`}
                        </p>
                      </div>
                      <Plus className="h-3.5 w-3.5 text-gray-400" />
                    </button>
                  ))}
                </div>
              )}

              {/* Email invite */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    value={emailInvite}
                    onChange={(e) => setEmailInvite(e.target.value)}
                    placeholder="Add by email..."
                    className="bg-gray-50 border-gray-300 text-slate-900 pl-10"
                    type="email"
                    onKeyDown={(e) =>
                      e.key === "Enter" &&
                      (e.preventDefault(), addEmailInvitee())
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-gray-300 text-slate-900 hover:bg-gray-100"
                  onClick={addEmailInvitee}
                >
                  Add
                </Button>
              </div>

              {/* Selected invitees */}
              {invitees.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {invitees.map((inv) => (
                    <Badge
                      key={inv.id}
                      variant="secondary"
                      className="bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs flex items-center gap-1 pl-1.5 pr-1 border border-blue-200"
                    >
                      {inv.avatar ? (
                        <Avatar className="h-4 w-4">
                          <AvatarImage src={inv.avatar} />
                          <AvatarFallback className="text-[8px]">
                            {inv.name?.[0]?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      ) : (
                        <div className="h-4 w-4 rounded-full bg-blue-200 flex items-center justify-center text-[8px] text-blue-600">
                          {inv.type === "email" ? (
                            <Mail className="h-2.5 w-2.5" />
                          ) : (
                            inv.name?.[0]?.toUpperCase()
                          )}
                        </div>
                      )}
                      <span className="px-0.5">{inv.name}</span>
                      <button
                        type="button"
                        onClick={() => removeInvitee(inv.id)}
                        className="hover:bg-blue-200 rounded p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <Separator className="bg-gray-200" />

            {/* Security */}
            <div className="space-y-3">
              <Label className="text-gray-700 text-sm flex items-center gap-1.5">
                <Shield className="h-4 w-4" />
                Security
              </Label>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {requirePasscode ? (
                    <Lock className="h-4 w-4 text-gray-600" />
                  ) : (
                    <LockOpen className="h-4 w-4 text-gray-400" />
                  )}
                  <div>
                    <Label className="text-gray-700 text-sm">Passcode</Label>
                    <p className="text-xs text-gray-500">
                      Auto-generated for non-invited users
                    </p>
                  </div>
                </div>
                <Switch
                  checked={requirePasscode}
                  onCheckedChange={setRequirePasscode}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-gray-700 text-sm">Waiting Room</Label>
                  <p className="text-xs text-gray-500">
                    Host admits participants
                  </p>
                </div>
                <Switch
                  checked={waitingRoom}
                  onCheckedChange={setWaitingRoom}
                />
              </div>
            </div>

            {/* Submit */}
            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 border-gray-300 text-slate-900 hover:bg-gray-100"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Calendar className="h-4 w-4 mr-2" />
                )}
                {isEdit ? "Update Meeting" : "Schedule Meeting"}
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

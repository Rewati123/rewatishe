"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, Search, Mail, UserPlus } from "lucide-react";
import { toast } from "sonner";

export default function InviteParticipantsModal({ open, onOpenChange, meetingId, roomId, existingInvitees = [] }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [emailInvite, setEmailInvite] = useState("");
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setSearch("");
      setResults([]);
      setEmailInvite("");
      setSelected([]);
    }
  }, [open]);

  useEffect(() => {
    let active = true;
    if (!search.trim()) {
      setResults([]);
      return;
    }
    const run = async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, full_name, username, email, avatar_url")
          .ilike("full_name", `%${search}%`)
          .limit(10);
        if (error) return;
        if (!active) return;
        setResults(
          (data || []).filter(
            (p) =>
              !existingInvitees.some((inv) => inv.id === p.id || inv.email === p.email) &&
              !selected.some((inv) => inv.id === p.id),
          ),
        );
      } catch {
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [search, existingInvitees, selected]);

  const addProfileInvitee = (profile) => {
    setSelected((prev) => [
      ...prev,
      {
        id: profile.id,
        name: profile.full_name || profile.username,
        email: profile.email,
        avatar: profile.avatar_url,
        type: "user",
      },
    ]);
    setResults((prev) => prev.filter((p) => p.id !== profile.id));
  };

  const addEmailInvitee = () => {
    const email = emailInvite.trim();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email");
      return;
    }
    if (
      existingInvitees.some((inv) => inv.email === email) ||
      selected.some((inv) => inv.email === email)
    ) {
      toast.error("This email is already invited");
      return;
    }
    setSelected((prev) => [
      ...prev,
      { id: `email-${email}`, name: email, email, type: "email" },
    ]);
    setEmailInvite("");
  };

  const removeSelected = (id) => {
    setSelected((prev) => prev.filter((inv) => inv.id !== id));
  };

  const handleSendInvites = async () => {
    if (!meetingId || selected.length === 0) {
      onOpenChange(false);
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

      const res = await fetch("/api/meeting/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          meetingId,
          invitees: selected,
        }),
      });
      console.log("[InviteParticipantsModal] API response status:", res);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to send invitations");
      }

      toast.success("Invitations sent to selected participants");
      onOpenChange(false);
    } catch (err) {
      toast.error(err.message || "Failed to send invitations");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white text-slate-900">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-blue-500" />
            Invite participants
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-xs text-gray-600">
            Search for people in your network or invite by email. They&apos;ll receive a meeting invitation to join this room.
          </p>

          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
              <Search className="h-3 w-3" />
              Search by name or email
            </label>
            <div className="relative">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type a name or email..."
                className="pl-8 bg-gray-50 border-gray-200 text-slate-900"
              />
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            </div>
          </div>

          {results.length > 0 && (
            <ScrollArea className="max-h-40 rounded-lg border border-gray-200">
              <div className="p-2 space-y-1">
                {results.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => addProfileInvitee(profile)}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-gray-100 text-left"
                  >
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-slate-900">
                        {profile.full_name || profile.username}
                      </span>
                      <span className="text-[11px] text-gray-500">
                        {profile.email}
                      </span>
                    </div>
                    <UserPlus className="h-3.5 w-3.5 text-gray-400" />
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}

          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
              <Mail className="h-3 w-3" />
              Invite by email
            </label>
            <div className="flex gap-2">
              <Input
                value={emailInvite}
                onChange={(e) => setEmailInvite(e.target.value)}
                placeholder="Add email address..."
                className="bg-gray-50 border-gray-200 text-slate-900"
                type="email"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addEmailInvitee}
                className="border-gray-200 text-gray-700"
              >
                Add
              </Button>
            </div>
          </div>

          {selected.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-gray-700">
                Will be invited ({selected.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selected.map((inv) => (
                  <span
                    key={inv.id}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-800 text-[11px]"
                  >
                    {inv.type === "email" ? (
                      <Mail className="h-3 w-3 text-gray-500" />
                    ) : null}
                    <span className="max-w-[120px] truncate">{inv.name}</span>
                    <button
                      type="button"
                      onClick={() => removeSelected(inv.id)}
                      className="ml-1"
                    >
                      <X className="h-3 w-3 text-gray-400" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="border-gray-200 text-gray-700"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleSendInvites}
              disabled={loading || selected.length === 0}
            >
              {loading ? "Sending..." : "Send invitations"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


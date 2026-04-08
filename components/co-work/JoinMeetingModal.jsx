"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, Link2, Hash } from "lucide-react";
import { toast } from "sonner";

export default function JoinMeetingModal({ open, onOpenChange }) {
  const router = useRouter();
  const [meetingInput, setMeetingInput] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [audioOff, setAudioOff] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  const handleJoin = async (e) => {
    e.preventDefault();
    const input = meetingInput.trim();
    if (!input) {
      toast.error("Please enter a meeting ID or link");
      return;
    }

    setLoading(true);

    try {
      // Extract room_id from various formats
      let roomId = input;

      // If it's a full URL, extract the last path segment
      if (input.includes("/co-work/")) {
        const parts = input.split("/co-work/");
        roomId = parts[parts.length - 1].split("?")[0].split("#")[0];
      }

      // Remove spaces and special characters
      roomId = roomId.replace(/\s+/g, "").trim();

      if (!roomId) {
        throw new Error("Invalid meeting ID or link");
      }

      router.push(`/co-work/${roomId}`);
      onOpenChange(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] bg-white border-gray-200 text-slate-900">
        <DialogHeader>
          <DialogTitle className="text-lg flex items-center gap-2">
            <Link2 className="h-5 w-5 text-blue-400" />
            Join a Meeting
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleJoin} className="space-y-4 pt-2">
          {/* Meeting ID / Link */}
          <div className="space-y-2">
            <Label className="text-gray-700 text-sm">
              Meeting ID or Link
            </Label>
            <div className="relative">
              <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={meetingInput}
                onChange={(e) => setMeetingInput(e.target.value)}
                placeholder="Enter meeting ID or paste link"
                className="bg-gray-50 border-gray-300 text-slate-900 pl-10"
                autoFocus
              />
            </div>
          </div>

          {/* Display Name (optional) */}
          <div className="space-y-2">
            <Label className="text-gray-700 text-sm">
              Display Name (optional)
            </Label>
            <Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name in the meeting"
              className="bg-gray-50 border-gray-300 text-slate-900"
            />
          </div>

          {/* Audio/Video toggles */}
          <div className="flex items-center gap-6 py-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={audioOff}
                onChange={(e) => setAudioOff(e.target.checked)}
                className="rounded border-gray-300 bg-gray-50 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Don&apos;t connect audio</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={videoOff}
                onChange={(e) => setVideoOff(e.target.checked)}
                className="rounded border-gray-300 bg-gray-50 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">Turn off video</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1 border-gray-300"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={loading || !meetingInput.trim()}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Join
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

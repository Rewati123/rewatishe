"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  ShieldOff,
  ExternalLink,
} from "lucide-react";

/**
 * UserDetailModal
 * Props:
 *   user   – the user object from the table row
 *   open   – boolean
 *   onClose – () => void
 */
export default function UserDetailModal({ user, open, onClose }) {
  const router = useRouter();

  if (!user) return null;

  const isVendor = user.role === "V";

  const handleViewDetails = () => {
    onClose();
    router.push(`/admin/users/${user.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <User className="h-4 w-4 text-muted-foreground" />
            User Overview
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Name + badges */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-lg font-semibold leading-tight">
                {user.full_name || user.username || "—"}
              </p>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <Badge
                variant={user.account_status === "active" ? "default" : "destructive"}
                className="text-xs"
              >
                {user.account_status}
              </Badge>
              {isVendor && (
                <Badge variant="secondary" className="text-xs">
                  Vendor
                </Badge>
              )}
            </div>
          </div>

          <Separator />

          {/* Quick details */}
          <div className="grid grid-cols-1 gap-2.5 text-sm">
            <InfoRow icon={<Mail className="h-3.5 w-3.5" />} label="Email" value={user.email || "—"} />
            <InfoRow icon={<Phone className="h-3.5 w-3.5" />} label="Phone" value={user.phone || "—"} />
            <InfoRow
              icon={<Calendar className="h-3.5 w-3.5" />}
              label="Joined"
              value={user.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
            />
            <InfoRow
              icon={
                user.email_verified ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-green-500" />
                ) : (
                  <ShieldOff className="h-3.5 w-3.5 text-red-400" />
                )
              }
              label="Email Verified"
              value={user.email_verified ? "Yes" : "No"}
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={handleViewDetails} className="gap-1.5">
            <ExternalLink className="h-3.5 w-3.5" />
            View Full Details
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Small helper row inside the modal */
function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground">{icon}</span>
      <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
      <span className="truncate font-medium">{value}</span>
    </div>
  );
}
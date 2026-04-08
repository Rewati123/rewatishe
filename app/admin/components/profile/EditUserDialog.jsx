"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "react-toastify";
import { Loader2, Save } from "lucide-react";
import useProfileStore from "@/stores/profilesStore";

/**
 * EditUserDialog
 * Props:
 *   user    – full profile object
 *   open    – boolean
 *   onClose – () => void
 */
export default function EditUserDialog({ user, open, onClose }) {
  const { updateProfile, isSaving } = useProfileStore();

  const [form, setForm] = useState(buildForm(user));

  // Sync form when user changes (different row clicked)
  useEffect(() => {
    if (user) setForm(buildForm(user));
  }, [user?.id]);

  if (!user) return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.full_name?.trim()) {
      toast.error("Full name is required");
      return;
    }

    // Only send fields that actually changed
    const changed = {};
    const fields = ["full_name", "bio", "account_status", "website"];
    fields.forEach((f) => {
      if (form[f] !== (user[f] ?? "")) changed[f] = form[f];
    });

    if (Object.keys(changed).length === 0) {
      toast.info("No changes to save");
      return;
    }

    // updateProfile uses optimistic update internally in the store
    const res = await updateProfile(user.id, changed);

    if (res?.success) {
      toast.success("User updated successfully");
      onClose();
    } else {
      toast.error(res?.error || "Failed to update user");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg w-[95vw] max-w-[95vw] sm:w-full p-0 gap-0">
        {/* Header - Fixed */}
        <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-2 border-b">
          <DialogTitle className="text-lg sm:text-xl">Edit User</DialogTitle>
          <DialogDescription className="text-xs mt-1">
            Updating profile for{" "}
            <span className="font-medium text-foreground">
              @{user.username}
            </span>
          </DialogDescription>
        </DialogHeader>

        {/* Scrollable Content */}
        <ScrollArea className="max-h-[calc(90vh-140px)] sm:max-h-[calc(80vh-160px)] overflow-y-auto px-4 sm:px-6 py-4">
          <div className="space-y-4">
            {/* Full name */}
            <Field label="Full Name" required>
              <Input
                value={form.full_name}
                onChange={(e) => handleChange("full_name", e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full"
              />
            </Field>

            {/* Username — read only */}
            <Field label="Username">
              <Input 
                value={user.username || "—"} 
                disabled 
                className="bg-muted/50 text-muted-foreground w-full" 
              />
            </Field>

            {/* Email — read only (auth-managed) */}
            <Field label="Email" hint="Managed via authentication">
              <Input 
                value={user.email || "—"} 
                disabled 
                className="bg-muted/50 text-muted-foreground w-full" 
              />
            </Field>

            {/* Phone — read only (auth-managed) */}
            <Field label="Phone" hint="Managed via authentication">
              <Input 
                value={user.phone || "—"} 
                disabled 
                className="bg-muted/50 text-muted-foreground w-full" 
              />
            </Field>

            {/* Account status */}
            <Field label="Account Status">
              <Select
                value={form.account_status}
                onValueChange={(v) => handleChange("account_status", v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            {/* Website */}
            {/* <Field label="Website">
              <Input
                value={form.website}
                onChange={(e) => handleChange("website", e.target.value)}
                placeholder="https://example.com"
                className="w-full"
              />
            </Field> */}

            {/* Bio */}
            <Field label="Bio">
              <Textarea
                value={form.bio}
                onChange={(e) => handleChange("bio", e.target.value)}
                placeholder="Short bio…"
                rows={3}
                className="resize-none w-full"
              />
            </Field>
          </div>
        </ScrollArea>

        {/* Footer - Fixed */}
        <DialogFooter className="px-4 sm:px-6 py-3 sm:py-4 border-t gap-2 sm:gap-0">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onClose} 
            disabled={isSaving}
            className="flex-1 sm:flex-none"
          >
            Cancel
          </Button>
          <Button 
            size="sm" 
            onClick={handleSubmit} 
            disabled={isSaving} 
            className="gap-1.5 flex-1 sm:flex-none"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            {isSaving ? "Saving…" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ── Helpers ──────────────────────────────────────────────────────────────── */

function buildForm(user) {
  return {
    full_name: user?.full_name ?? "",
    account_status: user?.account_status ?? "pending",
    website: user?.website ?? "",
    bio: user?.bio ?? "",
  };
}

function Field({ label, children, required, hint }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
        {hint && (
          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
            ({hint})
          </span>
        )}
      </Label>
      {children}
    </div>
  );
}
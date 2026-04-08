"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "react-toastify";
import { Loader2, Trash2 } from "lucide-react";
import useProfileStore from "@/stores/profilesStore";

/**
 * DeleteUserDialog
 * Uses softDeleteProfile from the store (marks user inactive, does NOT hard delete).
 * Requires the admin to type the username to confirm.
 *
 * Props:
 *   user    – full profile object
 *   open    – boolean
 *   onClose – () => void
 */
export default function DeleteUserDialog({ user, open, onClose }) {
  const { softDeleteProfile, isLoading } = useProfileStore();
  const [confirm, setConfirm] = useState("");

  if (!user) return null;

  const isMatch = confirm.trim() === (user.username ?? "").trim();

  const handleDelete = async () => {
    if (!isMatch) return;

    const res = await softDeleteProfile(
      user.id,
      "Admin initiated soft delete from admin panel"
    );

    if (res?.success) {
      toast.success(`User @${user.username} has been deactivated`);
      setConfirm("");
      onClose();
    } else {
      toast.error(res?.error || "Failed to delete user");
    }
  };

  const handleClose = () => {
    setConfirm("");
    onClose();
  };

  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="h-4 w-4" />
            Deactivate User
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                This will <span className="font-semibold text-foreground">soft-delete</span> the
                account for{" "}
                <span className="font-semibold text-foreground">
                  {user.full_name || user.username}
                </span>
                . Their data will be retained but the account will be marked
                inactive and inaccessible.
              </p>
              <p>This action can be reversed by restoring the profile.</p>

              {/* Confirmation input */}
              <div className="space-y-1.5 pt-1">
                <Label className="text-xs font-medium text-foreground">
                  Type{" "}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
                    {user.username}
                  </code>{" "}
                  to confirm
                </Label>
                <Input
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder={user.username}
                  className="font-mono text-sm"
                  autoComplete="off"
                />
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel onClick={handleClose} disabled={isLoading}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={!isMatch || isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            {isLoading ? "Deactivating…" : "Deactivate User"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
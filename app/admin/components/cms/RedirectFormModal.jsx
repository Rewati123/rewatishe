"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { CMS_REDIRECT_CODES } from "@/lib/schemas/cms-schema";

export default function RedirectFormModal({
  open,
  onOpenChange,
  redirect = null,
  onSubmit,
  isLoading = false,
}) {
  const isEdit = !!redirect;
  const [form, setForm] = useState({
    from_path: "",
    to_path: "",
    redirect_code: "301",
    is_active: true,
    note: "",
  });

  useEffect(() => {
    if (open) {
      setForm({
        from_path: redirect?.from_path ?? "",
        to_path: redirect?.to_path ?? "",
        redirect_code: String(redirect?.redirect_code ?? "301"),
        is_active: redirect?.is_active ?? true,
        note: redirect?.note ?? "",
      });
    }
  }, [open, redirect]);

  const set = (key) => (e) => {
    const val = e?.target ? e.target.value : e;
    setForm((p) => ({ ...p, [key]: val }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...form, redirect_code: parseInt(form.redirect_code, 10) });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Redirect" : "New Redirect"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>From Path *</Label>
            <Input
              value={form.from_path}
              onChange={set("from_path")}
              required
              placeholder="/old-url"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Must start with /
            </p>
          </div>

          <div>
            <Label>To Path / URL *</Label>
            <Input
              value={form.to_path}
              onChange={set("to_path")}
              required
              placeholder="/new-url or https://…"
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <Label>Redirect Code</Label>
              <Select value={form.redirect_code} onValueChange={set("redirect_code")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CMS_REDIRECT_CODES.map((c) => (
                    <SelectItem key={c} value={String(c)}>
                      {c} – {c === 301 ? "Permanent" : c === 302 ? "Temporary" : c === 307 ? "Temp (method)" : c === 308 ? "Perm (method)" : "Gone"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col justify-end pb-1">
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_active}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, is_active: v }))}
                />
                <Label>Active</Label>
              </div>
            </div>
          </div>

          <div>
            <Label>Note</Label>
            <Textarea
              value={form.note}
              onChange={set("note")}
              rows={2}
              placeholder="Internal note"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {isEdit ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

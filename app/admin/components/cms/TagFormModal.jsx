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
import { Loader2 } from "lucide-react";
import { generateSlug } from "@/lib/utils/cms-utils";

export default function TagFormModal({
  open,
  onOpenChange,
  tag = null,
  onSubmit,
  isLoading = false,
}) {
  const isEdit = !!tag;
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [autoSlug, setAutoSlug] = useState(true);

  useEffect(() => {
    if (open) {
      setName(tag?.name ?? "");
      setSlug(tag?.slug ?? "");
      setAutoSlug(!tag);
    }
  }, [open, tag]);

  const handleNameChange = (e) => {
    setName(e.target.value);
    if (autoSlug) setSlug(generateSlug(e.target.value));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ name: name.trim(), slug: slug.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Tag" : "New Tag"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name *</Label>
            <Input
              value={name}
              onChange={handleNameChange}
              required
              placeholder="Tag name"
              autoFocus
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <Label>Slug *</Label>
              <button
                type="button"
                className="text-xs text-primary hover:underline"
                onClick={() => setAutoSlug((v) => !v)}
              >
                {autoSlug ? "Edit manually" : "Auto-generate"}
              </button>
            </div>
            <Input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              readOnly={autoSlug}
              className={autoSlug ? "bg-muted" : ""}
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

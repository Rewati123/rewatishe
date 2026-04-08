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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, ImageIcon, X } from "lucide-react";
import { generateSlug } from "@/lib/utils/cms-utils";
import MediaPickerModal from "./MediaPickerModal";

export default function CategoryFormModal({
  open,
  onOpenChange,
  category = null, // null → create mode
  categories = [],  // for parent select (exclude self)
  onSubmit,
  isLoading = false,
  mediaItems = [],
  onRefreshMedia,
}) {
  const isEdit = !!category;
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    parent_id: "",
    sort_order: 0,
    is_active: true,
    cover_url: "",
  });
  const [autoSlug, setAutoSlug] = useState(true);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);

  useEffect(() => {
    if (open) {
      if (category) {
        setForm({
          name: category.name ?? "",
          slug: category.slug ?? "",
          description: category.description ?? "",
          parent_id: category.parent_id ?? "",
          sort_order: category.sort_order ?? 0,
          is_active: category.is_active ?? true,
          cover_url: category.cover_url ?? "",
        });
        setAutoSlug(false);
      } else {
        setForm({ name: "", slug: "", description: "", parent_id: "", sort_order: 0, is_active: true, cover_url: "" });
        setAutoSlug(true);
      }
    }
  }, [open, category]);

  const set = (key) => (e) => {
    const val = e?.target ? e.target.value : e;
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (key === "name" && autoSlug) next.slug = generateSlug(val);
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      parent_id: form.parent_id || null,
      sort_order: Number(form.sort_order),
    };
    onSubmit(payload);
  };

  const parentOptions = categories.filter((c) => c.id !== category?.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4">
          <DialogTitle>{isEdit ? "Edit Category" : "New Category"}</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="max-h-[calc(85vh-8rem)] p-1">
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            {/* Name */}
            <div>
              <Label>Name *</Label>
              <Input value={form.name} onChange={set("name")} required placeholder="Category name" />
            </div>

            {/* Slug */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>Slug *</Label>
                <button
                  type="button"
                  className="text-xs text-primary hover:underline"
                  onClick={() => {
                    setAutoSlug(!autoSlug);
                    if (!autoSlug) setForm((p) => ({ ...p, slug: generateSlug(p.name) }));
                  }}
                >
                  {autoSlug ? "Manual" : "Auto-generate"}
                </button>
              </div>
              <Input
                value={form.slug}
                onChange={set("slug")}
                required
                readOnly={autoSlug}
                className={autoSlug ? "bg-muted" : ""}
              />
            </div>

            {/* Description */}
            <div>
              <Label>Description</Label>
              <Textarea value={form.description} onChange={set("description")} rows={2} />
            </div>

            {/* Parent */}
            <div>
              <Label>Parent Category</Label>
              <Select value={form.parent_id || "_none"} onValueChange={(v) => set("parent_id")(v === "_none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="None (top level)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">None (top level)</SelectItem>
                  {parentOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sort order + active */}
            <div className="flex gap-4">
              <div className="flex-1">
                <Label>Sort Order</Label>
                <Input type="number" value={form.sort_order} onChange={set("sort_order")} min={0} />
              </div>
              <div className="flex flex-col justify-end pb-1">
                <div className="flex items-center gap-2">
                  <Switch checked={form.is_active} onCheckedChange={(v) => setForm((p) => ({ ...p, is_active: v }))} />
                  <Label>Active</Label>
                </div>
              </div>
            </div>

            {/* Cover Image */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>Cover Image</Label>
                <span className="text-xs text-muted-foreground">Recommended: 1200 × 630 px</span>
              </div>
              {form.cover_url ? (
                <div className="relative inline-block w-full">
                  <img
                    src={form.cover_url}
                    alt="Cover preview"
                    className="h-28 w-full object-cover rounded-md border"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, cover_url: "" }))}
                    className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 rounded-full p-0.5"
                    title="Remove image"
                  >
                    <X className="h-3.5 w-3.5 text-white" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setCoverPickerOpen(true)}
                  className="flex items-center justify-center gap-2 w-full h-24 rounded-md border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/50 transition-colors text-sm text-muted-foreground"
                >
                  <ImageIcon className="h-5 w-5" />
                  Select cover image
                </button>
              )}
              {form.cover_url && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => setCoverPickerOpen(true)}
                >
                  Change image
                </Button>
              )}
            </div>
          </form>
        </ScrollArea>

        <DialogFooter className="px-6 py-4 border-t">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" onClick={handleSubmit} disabled={isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {isEdit ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Cover image picker — rendered as sibling so it sits on top of this dialog */}
      <MediaPickerModal
        open={coverPickerOpen}
        onOpenChange={setCoverPickerOpen}
        mediaItems={mediaItems}
        onRefreshMedia={onRefreshMedia}
        onSelect={(media) => {
          setForm((p) => ({ ...p, cover_url: media.public_url }));
          setCoverPickerOpen(false);
        }}
      />
    </Dialog>
  );
}
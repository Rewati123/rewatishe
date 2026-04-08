"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Badge from "../ui/tag-badge";
import { Plus } from "lucide-react";

export default function CategoryDialog({
  open,
  onClose,
  onSubmit,
  loading = false,
  initialData = null,
}) {
  const [form, setForm] = useState({
    category: "",
    description: "",
    page_title: "",
    lang_code: "en",
    status: "A",
    meta_keywords: [],
    meta_description: "",
    meta_title: "",
    main_pair_icon: null,
    main_pair_preview: "",
    category_icon: null,
    category_icon_preview: "",
    ug_image: null,
    ug_image_preview: "",
    category_image_url: "",
  });

  const [metaInput, setMetaInput] = useState("");

  /* ================= PREFILL (UPDATE) ================= */
  useEffect(() => {
    if (initialData) {
      setForm((prev) => ({
        ...prev,
        category: initialData.category || "",
        description: initialData.description || "",
        page_title: initialData.page_title || "",
        lang_code: initialData.lang_code || "en",
        status: initialData.status || "A",
        meta_keywords: initialData.meta_keywords
          ? initialData.meta_keywords.split(",")
          : [],
        meta_description: initialData.meta_description || "",
        meta_title: initialData.meta_title || "",
        category_image_url: initialData.category_image_url || "",
        main_pair_preview: initialData.main_pair?.icon || "",
        category_icon_preview: initialData.category_icon || "",
        ug_image_preview: initialData.ug_image || "",
      }));
    }
  }, [initialData]);

  /* ================= HANDLERS ================= */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e, fieldName, previewName) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        [fieldName]: file,
        [previewName]: reader.result,
      }));
    };
    reader.readAsDataURL(file);
  };

  /* ================= META KEYWORDS ================= */
  const addMetaKeyword = () => {
    const value = metaInput.trim();
    if (!value || form.meta_keywords.includes(value)) return;

    setForm((prev) => ({
      ...prev,
      meta_keywords: [...prev.meta_keywords, value],
    }));
    setMetaInput("");
  };

  const removeMetaKeyword = (index) => {
    setForm((prev) => ({
      ...prev,
      meta_keywords: prev.meta_keywords.filter((_, i) => i !== index),
    }));
  };

  const handleMetaKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addMetaKeyword();
    }
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = () => {
    const payload = {
      ...form,
      meta_keywords: form.meta_keywords.join(","),
      main_pair: { icon: form.main_pair_icon },
      category_icon: form.category_icon,
      ug_image: form.ug_image,
    };
    onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-3xl flex flex-col h-[75vh]">
        <DialogHeader>
          <DialogTitle>
            {initialData ? "Update Category" : "Add Category"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-1">

          {/* CATEGORY */}
          <div className="grid gap-2 my-4">
            <Label>Category Name *</Label>
            <Input
              name="category"
              value={form.category}
              onChange={handleChange}
              required
            />
          </div>

          {/* DESCRIPTION */}
          <div className="grid gap-2 my-4">
            <Label>Description</Label>
            <Textarea
              name="description"
              value={form.description}
              onChange={handleChange}
            />
          </div>

          {/* TITLES */}
          <div className="grid sm:grid-cols-2 gap-4 my-4">
            <div>
              <Label>Page Title</Label>
              <Input
                name="page_title"
                value={form.page_title}
                onChange={handleChange}
              />
            </div>
            <div>
              <Label>Meta Title</Label>
              <Input
                name="meta_title"
                value={form.meta_title}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* META KEYWORDS */}
          <div className="grid gap-2 my-4">
            <Label>Meta Keywords</Label>
            <div className="flex gap-2">
              <Input
                value={metaInput}
                onChange={(e) => setMetaInput(e.target.value)}
                onKeyDown={handleMetaKeyDown}
                placeholder="Add keyword"
              />
              <Button type="button" onClick={addMetaKeyword}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 border rounded p-2 min-h-12">
              {form.meta_keywords.length ? (
                form.meta_keywords.map((keyword, index) => (
                  <Badge
                    key={index}
                    label={keyword}
                    variant="secondary"
                    onRemove={() => removeMetaKeyword(index)}
                  />
                ))
              ) : (
                <span className="text-muted-foreground text-sm">
                  No meta keywords added
                </span>
              )}
            </div>
          </div>

          {/* META DESCRIPTION */}
          <div className="grid gap-2 my-4">
            <Label>Meta Description</Label>
            <Textarea
              name="meta_description"
              value={form.meta_description}
              onChange={handleChange}
            />
          </div>

          {/* STATUS */}
          <div className="grid sm:grid-cols-2 gap-4 my-4">
            <div>
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, status: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A">Active</SelectItem>
                  <SelectItem value="D">Disabled</SelectItem>
                  <SelectItem value="H">Hidden</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Language Code</Label>
              <Input
                name="lang_code"
                value={form.lang_code}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* IMAGES */}
          <div className="grid sm:grid-cols-3 gap-4 my-4">
            <ImageInput
              label="Main Icon"
              preview={form.main_pair_preview}
              onChange={(e) =>
                handleFileChange(e, "main_pair_icon", "main_pair_preview")
              }
            />
            <ImageInput
              label="Category Icon"
              preview={form.category_icon_preview}
              onChange={(e) =>
                handleFileChange(e, "category_icon", "category_icon_preview")
              }
            />
            <ImageInput
              label="UG Image"
              preview={form.ug_image_preview}
              onChange={(e) =>
                handleFileChange(e, "ug_image", "ug_image_preview")
              }
            />
          </div>

          {/* <div className="grid gap-2 my-4">
            <Label>Category Image URL</Label>
            <Input
              name="category_image_url"
              value={form.category_image_url}
              onChange={handleChange}
            />
          </div> */}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Saving..." : initialData ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ========== SMALL IMAGE INPUT COMPONENT ========== */
function ImageInput({ label, preview, onChange }) {
  return (
    <div className="grid gap-1">
      <Label>{label}</Label>
      {preview && (
        <img src={preview} className="w-20 h-20 rounded object-cover" />
      )}
      <Input type="file" accept="image/*" onChange={onChange} />
    </div>
  );
}
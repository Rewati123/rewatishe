"use client";

import React, { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Loader2, X } from "lucide-react";

export default function EditCategoryDialog({
  open,
  onClose,
  onSubmit,
  loading = false,
  category = null,
}) {
  const [form, setForm] = useState({
    category: "",
    seo_name: "",
    parent_id: "",
    description: "",
    meta_description: "",
    category_image_url: "",
  });

  useEffect(() => {
    if (open && category) {
      setForm({
        category: category.category ?? "",
        seo_name: category.seo_name ?? "",
        parent_id: category.parent_id ?? "",
        description: category.description ?? "",
        meta_description: category.meta_description ?? "",
        category_image_url: category.category_image_url ?? "",
      });
    }
  }, [open, category]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = () => {
    if (!form.category.trim()) return alert("Category name is required");
    onSubmit(form);
  };

  if (!open) return null;

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
    >
      {/* Modal box — stop click from closing when clicking inside */}
      <div
        className="relative w-full max-w-lg rounded-lg bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Edit Category</h2>
          <button
            onClick={onClose}
            className="rounded p-1 hover:bg-gray-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Fields */}
        <div className="grid gap-4 max-h-[65vh] overflow-y-auto pr-1">
          <div className="flex flex-col gap-1.5">
            <Label>Category Name *</Label>
            <Input
              name="category"
              value={form.category}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>SEO Name</Label>
            <Input
              name="seo_name"
              value={form.seo_name}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Parent Category ID</Label>
            <Input
              name="parent_id"
              value={form.parent_id}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Image URL</Label>
            <Input
              name="category_image_url"
              value={form.category_image_url}
              onChange={handleChange}
              disabled={loading}
            />
            {form.category_image_url && (
              <img
                src={form.category_image_url}
                alt="preview"
                className="mt-1 h-14 w-14 rounded object-cover border"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Description</Label>
            <Textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              disabled={loading}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Meta Description</Label>
            <Textarea
              name="meta_description"
              value={form.meta_description}
              onChange={handleChange}
              rows={2}
              disabled={loading}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
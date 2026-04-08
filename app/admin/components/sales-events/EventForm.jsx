"use client";

import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Upload, X, ImageIcon, Info } from "lucide-react";
import { generateEventSlug, validateBannerFile, BANNER_SPECS, BANNER_ACCEPTED_MIME } from "@/lib/utils/sales.event-utils";
import { SALE_EVENT_STATUS } from "@/lib/schemas/sales.event-validation";
import { SUPPORTED_CURRENCIES } from "@/lib/utils/shop-utils";
import { useSaleEventStore, useEventLoading } from "@/stores/sales.event-store";

/**
 * EventForm — Create or edit a sale event.
 *
 * Props:
 *   initialValues — object from existing event (for edit mode)
 *   onSubmit      — async (formData) => { success, errors }
 *   isLoading     — boolean
 *   submitLabel   — string (default "Save Event")
 *   onCancel      — () => void
 */
export default function EventForm({
  initialValues,
  onSubmit,
  isLoading = false,
  submitLabel = "Save Event",
  onCancel,
}) {
  const { uploadBanner } = useSaleEventStore();
  const loading = useEventLoading();

  const [form, setForm] = useState({
    event_name: "",
    event_slug: "",
    description: "",
    start_date: "",
    end_date: "",
    banner_image: "",
    currency: "INR",
    registration_start_date: "",
    registration_end_date: "",
    status: SALE_EVENT_STATUS.DRAFT,
    ...initialValues,
  });
  const [slugEdited, setSlugEdited] = useState(!!initialValues?.event_slug);
  const [fieldErrors, setFieldErrors] = useState({});

  // Banner upload state
  const [bannerUpload, setBannerUpload] = useState({
    localPreview: null,  // blob URL shown while / after upload
    error: null,
    dims: null,          // { width, height } after validation
  });
  const fileInputRef = useRef(null);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (bannerUpload.localPreview) URL.revokeObjectURL(bannerUpload.localPreview);
    };
  }, [bannerUpload.localPreview]);

  // Auto-generate slug from name (only if user hasn't manually edited it)
  useEffect(() => {
    if (!slugEdited && form.event_name) {
      setForm((f) => ({ ...f, event_slug: generateEventSlug(f.event_name) }));
    }
  }, [form.event_name, slugEdited]);

  const set = (key) => (e) => {
    const val = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [key]: val }));
    setFieldErrors((fe) => ({ ...fe, [key]: undefined }));
  };

  const handleSlugChange = (e) => {
    setSlugEdited(true);
    setForm((f) => ({ ...f, event_slug: e.target.value }));
    setFieldErrors((fe) => ({ ...fe, event_slug: undefined }));
  };

  // ── Banner upload ──────────────────────────────────────────────────────────

  const handleBannerFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset the input so the same file can be re-selected after removal
    if (fileInputRef.current) fileInputRef.current.value = "";

    setBannerUpload({ localPreview: null, error: null, dims: null });
    setFieldErrors((fe) => ({ ...fe, banner_image: undefined }));

    // Validate (type, size, dimensions)
    const validation = await validateBannerFile(file);
    if (!validation.valid) {
      setBannerUpload({ localPreview: null, error: validation.error, dims: null });
      return;
    }

    // Show local preview immediately
    const localPreview = URL.createObjectURL(file);
    setBannerUpload({ localPreview, error: null, dims: { width: validation.width, height: validation.height } });

    // Upload to storage
    const result = await uploadBanner(file, initialValues?.id ?? undefined);

    if (!result.success) {
      URL.revokeObjectURL(localPreview);
      setBannerUpload({ localPreview: null, error: result.error ?? "Upload failed", dims: null });
      return;
    }

    // Store returned public URL in form state
    setForm((f) => ({ ...f, banner_image: result.url }));
  };

  const handleRemoveBanner = () => {
    if (bannerUpload.localPreview) URL.revokeObjectURL(bannerUpload.localPreview);
    setBannerUpload({ localPreview: null, error: null, dims: null });
    setForm((f) => ({ ...f, banner_image: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ── Submit ─────────────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    const result = await onSubmit?.(form);
    if (result && !result.success && result.errors) {
      const mapped = {};
      result.errors.forEach((msg) => {
        const field = Object.keys(form).find((k) => msg.toLowerCase().includes(k.replace(/_/g, " ")));
        if (field) mapped[field] = msg;
        else mapped._general = (mapped._general ? mapped._general + " " : "") + msg;
      });
      setFieldErrors(mapped);
    }
  };

  // Derived state
  const bannerSrc = bannerUpload.localPreview || form.banner_image || null;
  const isUploading = loading.uploadBanner;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {fieldErrors._general && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {fieldErrors._general}
        </p>
      )}

      {/* Event Name */}
      <div className="space-y-1.5">
        <Label htmlFor="event_name">Event Name *</Label>
        <Input
          id="event_name"
          placeholder="e.g. Big Billion Day"
          value={form.event_name}
          onChange={set("event_name")}
          disabled={isLoading}
        />
        {fieldErrors.event_name && <p className="text-xs text-red-500">{fieldErrors.event_name}</p>}
      </div>

      {/* Slug */}
      <div className="space-y-1.5">
        <Label htmlFor="event_slug">URL Slug *</Label>
        <Input
          id="event_slug"
          placeholder="big-billion-day"
          value={form.event_slug}
          onChange={handleSlugChange}
          disabled={isLoading}
        />
        <p className="text-xs text-muted-foreground">Auto-generated from name. Lowercase, hyphens only.</p>
        {fieldErrors.event_slug && <p className="text-xs text-red-500">{fieldErrors.event_slug}</p>}
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          placeholder="Describe the event..."
          rows={3}
          value={form.description}
          onChange={set("description")}
          disabled={isLoading}
        />
        {fieldErrors.description && <p className="text-xs text-red-500">{fieldErrors.description}</p>}
      </div>

      {/* Start & End Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="start_date">Start Date *</Label>
          <Input
            id="start_date"
            type="datetime-local"
            value={form.start_date ? form.start_date.slice(0, 16) : ""}
            onChange={set("start_date")}
            disabled={isLoading}
          />
          {fieldErrors.start_date && <p className="text-xs text-red-500">{fieldErrors.start_date}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="end_date">End Date *</Label>
          <Input
            id="end_date"
            type="datetime-local"
            value={form.end_date ? form.end_date.slice(0, 16) : ""}
            onChange={set("end_date")}
            disabled={isLoading}
          />
          {fieldErrors.end_date && <p className="text-xs text-red-500">{fieldErrors.end_date}</p>}
        </div>
      </div>

      {/* Currency */}
      <div className="space-y-1.5">
        <Label>Event Currency *</Label>
        <Select value={form.currency} onValueChange={set("currency")} disabled={isLoading}>
          <SelectTrigger>
            <SelectValue placeholder="Select currency" />
          </SelectTrigger>
          <SelectContent>
            {SUPPORTED_CURRENCIES.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {c.symbol} {c.name} ({c.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">All offers under this event will use this currency.</p>
        {fieldErrors.currency && <p className="text-xs text-red-500">{fieldErrors.currency}</p>}
      </div>

      {/* Registration Window */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Registration Window (optional)</Label>
        <p className="text-xs text-muted-foreground">
          Limit when vendors can enroll. Leave blank to allow enrollment anytime while the event is active.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="registration_start_date" className="text-xs">Registration Opens</Label>
            <Input
              id="registration_start_date"
              type="datetime-local"
              value={form.registration_start_date ? form.registration_start_date.slice(0, 16) : ""}
              onChange={set("registration_start_date")}
              disabled={isLoading}
            />
            {fieldErrors.registration_start_date && <p className="text-xs text-red-500">{fieldErrors.registration_start_date}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="registration_end_date" className="text-xs">Registration Closes</Label>
            <Input
              id="registration_end_date"
              type="datetime-local"
              value={form.registration_end_date ? form.registration_end_date.slice(0, 16) : ""}
              onChange={set("registration_end_date")}
              disabled={isLoading}
            />
            {fieldErrors.registration_end_date && <p className="text-xs text-red-500">{fieldErrors.registration_end_date}</p>}
          </div>
        </div>
      </div>

      {/* Banner Image Upload */}
      <div className="space-y-2">
        <Label>Banner Image</Label>

        {/* Size guide */}
        <div className="rounded-md bg-blue-50 border border-blue-200 p-3 flex gap-2">
          <Info className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
          <div className="text-xs text-blue-700 space-y-0.5">
            <p className="font-medium mb-1">Recommended banner sizes</p>
            {Object.values(BANNER_SPECS).map((spec) => (
              <p key={spec.label}>
                <span className="font-medium">{spec.label}:</span> {spec.hint}
              </p>
            ))}
            <p className="mt-1 text-blue-600">Accepted: JPEG, PNG, WebP · Max 5 MB · Min width 800 px</p>
          </div>
        </div>

        {/* Upload zone / preview */}
        {bannerSrc ? (
          <div className="relative rounded-md overflow-hidden border bg-gray-50">
            <img
              src={bannerSrc}
              alt="banner preview"
              className="w-full object-cover max-h-48"
            />
            {/* Uploading overlay */}
            {isUploading && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-white animate-spin" />
                <span className="ml-2 text-white text-sm font-medium">Uploading…</span>
              </div>
            )}
            {/* Dimension badge */}
            {bannerUpload.dims && !isUploading && (
              <span className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                {bannerUpload.dims.width} × {bannerUpload.dims.height} px
              </span>
            )}
            {/* Remove button */}
            {!isUploading && (
              <button
                type="button"
                onClick={handleRemoveBanner}
                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-colors"
                title="Remove banner"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          /* Drop / click zone */
          <label
            htmlFor="banner_file_input"
            className={`flex flex-col items-center justify-center gap-2 h-36 border-2 border-dashed rounded-md cursor-pointer transition-colors
              ${isLoading || isUploading ? "opacity-50 cursor-not-allowed" : "border-gray-300 hover:border-purple-400 hover:bg-purple-50"}`}
          >
            {isUploading ? (
              <Loader2 className="h-6 w-6 text-purple-500 animate-spin" />
            ) : (
              <ImageIcon className="h-7 w-7 text-gray-400" />
            )}
            <span className="text-sm text-gray-500">
              {isUploading ? "Uploading…" : "Click to upload banner image"}
            </span>
            <span className="text-xs text-gray-400">JPEG, PNG or WebP · max 5 MB</span>
          </label>
        )}

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          id="banner_file_input"
          type="file"
          accept={BANNER_ACCEPTED_MIME.join(",")}
          className="sr-only"
          disabled={isLoading || isUploading}
          onChange={handleBannerFileChange}
        />

        {/* Change button when preview is shown */}
        {bannerSrc && !isUploading && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={isLoading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Replace image
          </Button>
        )}

        {/* Upload error */}
        {bannerUpload.error && (
          <p className="text-xs text-red-500">{bannerUpload.error}</p>
        )}
        {fieldErrors.banner_image && (
          <p className="text-xs text-red-500">{fieldErrors.banner_image}</p>
        )}
      </div>

      {/* Status */}
      <div className="space-y-1.5">
        <Label>Status</Label>
        <Select value={form.status} onValueChange={set("status")} disabled={isLoading}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SALE_EVENT_STATUS.DRAFT}>Draft</SelectItem>
            <SelectItem value={SALE_EVENT_STATUS.ACTIVE}>Active</SelectItem>
            <SelectItem value={SALE_EVENT_STATUS.EXPIRED}>Expired</SelectItem>
          </SelectContent>
        </Select>
        {fieldErrors.status && <p className="text-xs text-red-500">{fieldErrors.status}</p>}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <Button
          type="submit"
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          disabled={isLoading || isUploading}
        >
          {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading || isUploading}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

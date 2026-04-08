"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Loader2,
  Save,
  Globe,
  Archive,
  Eye,
  Image as ImageIcon,
  Calendar,
  X,
} from "lucide-react";
import { toast } from "sonner";

import MarkdownEditor from "./MarkdownEditor";
import TagsInput from "./TagsInput";
import SeoPanel from "./SeoPanel";
import MediaPickerModal from "./MediaPickerModal";

import { CmsContentService, CmsTagService } from "@/lib/services/cms-service";
import { generateSlug } from "@/lib/utils/cms-utils";
import {
  CMS_CONTENT_TYPES,
  CMS_CONTENT_STATUSES,
  CMS_BODY_FORMATS,
} from "@/lib/schemas/cms-schema";

// ── Human-readable DB / network error messages ────────────────
function friendlyDbError(err) {
  const msg = err?.message ?? "";
  const code = err?.code;
  if (code === "23502") {
    const col = msg.match(/column "([^"]+)"/)?.[1];
    return col
      ? `Required field is missing: "${col}" cannot be empty.`
      : "A required field is missing. Check all fields and try again.";
  }
  if (code === "23505") {
    if (msg.includes("slug")) return "A post with this slug already exists — change the slug and try again.";
    if (msg.includes("name")) return "This name already exists. Please use a different name.";
    return "A duplicate record already exists.";
  }
  if (code === "23503") return "A linked record was not found. Check your category or media selections.";
  if (code === "42703") {
    const col = msg.match(/column "([^"]+)"/)?.[1];
    return col ? `Unknown field sent: "${col}". Please contact support.` : "Unknown field error.";
  }
  if (code === "42501") return "Permission denied. You do not have access to perform this action.";
  return msg || "An unexpected error occurred.";
}

const EMPTY_SEO = {
  seo_title: "",
  seo_description: "",
  canonical_url: "",
  keywords: [],
  og_title: "",
  og_description: "",
  og_image_id: null,        // DB: og_image_id (FK to cms_media)
  og_type: "article",
  twitter_card: "summary_large_image",
  twitter_title: "",
  twitter_description: "",
  twitter_image_id: null,   // DB: twitter_image_id (FK to cms_media)
  robots: "index,follow",
  schema_markup: null,
  sitemap_changefreq: "weekly",
  sitemap_priority: 0.5,
};

const STATUS_LABELS = {
  draft: "Draft",
  review: "In Review",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};

export default function ContentForm({
  contentId = null,   // null → create mode
  categories = [],
  availableTags = [],
  mediaItems = [],
  onSaved,
  onRefreshMedia,
}) {
  const router = useRouter();
  const isEdit = !!contentId;

  // ── form state ─────────────────────────────────────────
  const [form, setForm] = useState({
    title: "",
    slug: "",
    type: "post",
    category_id: "",
    excerpt: "",
    body: "",
    body_format: "markdown",
    status: "draft",
    is_featured: false,
    allow_comments: true,
    scheduled_at: "",
    cover_image_id: null,
    meta_data: "",
  });
  const [seo, setSeo] = useState(EMPTY_SEO);
  const [tags, setTags] = useState([]);
  const [coverPreview, setCoverPreview] = useState(null);
  const [autoSlug, setAutoSlug] = useState(true);
  const [activeTab, setActiveTab] = useState("content");

  // ── modal state ────────────────────────────────────────
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [bodyImagePickerOpen, setBodyImagePickerOpen] = useState(false);
  const [bodyImageInsertFn, setBodyImageInsertFn] = useState(null);
  const [layoutImagePickerOpen, setLayoutImagePickerOpen] = useState(false);
  const [layoutImageInsertFn, setLayoutImageInsertFn] = useState(null);
  const [ogImagePickerOpen, setOgImagePickerOpen] = useState(false);
  const [twitterImagePickerOpen, setTwitterImagePickerOpen] = useState(false);

  // ── loading state ──────────────────────────────────────
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  // ── load existing content ─────────────────────────────
  useEffect(() => {
    if (!contentId) return;
    (async () => {
      setIsFetching(true);
      const { data, error } = await CmsContentService.getById(contentId);
      if (error) {
        toast.error("Failed to load content");
      } else if (data) {
        setForm({
          title: data.title ?? "",
          slug: data.slug ?? "",
          type: data.type ?? "post",
          category_id: data.category_id ?? "",
          excerpt: data.excerpt ?? "",
          body: data.body ?? "",
          body_format: data.body_format ?? "markdown",
          status: data.status ?? "draft",
          is_featured: data.is_featured ?? false,
          allow_comments: data.allow_comments ?? true,
          scheduled_at: data.scheduled_at
            ? new Date(data.scheduled_at).toISOString().slice(0, 16)
            : "",
          cover_image_id: data.cover_image_id ?? null,
          meta_data: data.meta_data ? JSON.stringify(data.meta_data, null, 2) : "",
        });
        // Inline SEO columns
        setSeo({
          seo_title: data.seo_title ?? "",
          seo_description: data.seo_description ?? "",
          canonical_url: data.canonical_url ?? "",
          keywords: data.seo_keywords ?? [],          // DB column: seo_keywords
          og_title: data.og_title ?? "",
          og_description: data.og_description ?? "",
          og_image_id: data.og_image_id ?? null,
          og_type: data.og_type ?? "article",
          twitter_card: data.twitter_card ?? "summary_large_image",
          twitter_title: data.twitter_title ?? "",
          twitter_description: data.twitter_description ?? "",
          twitter_image_id: data.twitter_image_id ?? null,
          robots: [
            data.robots_index === false ? "noindex" : "index",
            data.robots_follow === false ? "nofollow" : "follow",
            ...(data.robots_extra ? [data.robots_extra] : []),
          ].join(","),
          schema_markup: data.schema_org ?? null,     // DB column: schema_org
          sitemap_changefreq: data.sitemap_changefreq ?? "weekly",
          sitemap_priority: data.sitemap_priority ?? 0.5,
        });
        // Tags from join
        setTags(
          (data.cms_content_tag_map ?? []).map((m) => ({
            id: m.tag_id,
            name: m.cms_tags?.name ?? m.tag_id,
          }))
        );
        if (data.cover_image) setCoverPreview(data.cover_image.public_url);
        setAutoSlug(false);
      }
      setIsFetching(false);
    })();
  }, [contentId]);

  // ── field helpers ─────────────────────────────────────
  const setField = (key) => (e) => {
    const val = e?.target ? e.target.value : e;
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (key === "title" && autoSlug) next.slug = generateSlug(val);
      return next;
    });
    // Auto-fill empty SEO title fields from title
    if (key === "title") {
      setSeo((prev) => ({
        ...prev,
        seo_title:   prev.seo_title   || val,
        og_title:    prev.og_title    || val,
        twitter_title: prev.twitter_title || val,
      }));
    }
    // Auto-fill empty SEO description fields from excerpt
    if (key === "excerpt") {
      setSeo((prev) => ({
        ...prev,
        seo_description:    prev.seo_description    || val,
        og_description:     prev.og_description     || val,
        twitter_description: prev.twitter_description || val,
      }));
    }
  };

  const setSeoField = (key, value) => setSeo((prev) => ({ ...prev, [key]: value }));

  // ── build payload ──────────────────────────────────────
  const buildPayload = () => {
    let metadata = null;
    if (form.meta_data?.trim()) {
      try { metadata = JSON.parse(form.meta_data); } catch { /* invalid JSON, skip */ }
    }

    // Parse robots string → DB columns
    const robotsParts = (seo.robots ?? "index,follow").split(",").map((s) => s.trim());
    const robots_index = !robotsParts.includes("noindex");
    const robots_follow = !robotsParts.includes("nofollow");
    const robots_extra = robotsParts
      .filter((r) => !["index", "noindex", "follow", "nofollow"].includes(r))
      .join(",") || null;

    return {
      // Core content (explicit — prevents unknown-column errors)
      title: form.title,
      slug: form.slug,
      type: form.type,
      category_id: form.category_id || null,
      excerpt: form.excerpt,
      body: form.body,
      body_format: form.body_format,
      status: form.status,
      is_featured: form.is_featured,
      allow_comments: form.allow_comments,
      scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
      cover_image_id: form.cover_image_id || null,
      metadata: metadata ?? {},   // DB column is NOT NULL — default to empty object
      // SEO fields mapped to exact DB column names
      seo_title: seo.seo_title,
      seo_description: seo.seo_description,
      seo_keywords: seo.keywords,          // state: keywords → DB: seo_keywords
      canonical_url: seo.canonical_url,
      og_title: seo.og_title,
      og_description: seo.og_description,
      og_image_id: seo.og_image_id || null,
      og_type: seo.og_type,
      twitter_card: seo.twitter_card,
      twitter_title: seo.twitter_title,
      twitter_description: seo.twitter_description || null,
      twitter_image_id: seo.twitter_image_id || null,
      robots_index,
      robots_follow,
      robots_extra,
      schema_org: seo.schema_markup ?? [],   // NOT NULL — default to empty array
      sitemap_changefreq: seo.sitemap_changefreq,
      sitemap_priority: seo.sitemap_priority,
      // Tags
      tag_ids: tags.filter((t) => !t.id.startsWith("new:")).map((t) => t.id),
      new_tags: tags.filter((t) => t.id.startsWith("new:")).map((t) => t.name),
    };
  };

  // ── save draft ─────────────────────────────────────────
  const handleSave = async (overrideStatus) => {
    // Client-side validation
    if (!form.title.trim()) {
      toast.error("Title is required before saving.");
      setActiveTab("content");
      return;
    }
    if (!form.slug.trim()) {
      toast.error("Slug is required before saving.");
      return;
    }
    setIsSaving(true);
    try {
      const payload = { ...buildPayload() };
      if (overrideStatus) payload.status = overrideStatus;

      // Create new tags first, then strip new_tags from payload unconditionally
      if (payload.new_tags?.length) {
        const newTagRecs = await Promise.all(
          payload.new_tags.map((name) => CmsTagService.create({ name, slug: generateSlug(name) }))
        );
        const createdIds = newTagRecs.map((r) => r.data?.id).filter(Boolean);
        payload.tag_ids = [...(payload.tag_ids ?? []), ...createdIds];
      }
      delete payload.new_tags; // always strip — never reaches the DB column

      const { data, error } = isEdit
        ? await CmsContentService.update(contentId, payload)
        : await CmsContentService.create(payload);

      if (error) throw error;
      toast.success(isEdit ? "Content updated!" : "Content created!");
      onSaved?.(data);
      if (!isEdit && data?.id) {
        router.replace(`/admin/cms/${data.id}/edit`);
      }
    } catch (err) {
      toast.error(friendlyDbError(err));
    } finally {
      setIsSaving(false);
    }
  };

  // ── publish ────────────────────────────────────────────
  const handlePublish = async () => {
    if (!contentId) {
      // save first, then publish
      await handleSave("published");
      return;
    }
    setIsPublishing(true);
    try {
      const { error } = await CmsContentService.publish(contentId);
      if (error) throw error;
      setForm((p) => ({ ...p, status: "published" }));
      toast.success("Content published!");
    } catch (err) {
      toast.error(friendlyDbError(err));
    } finally {
      setIsPublishing(false);
    }
  };

  // ── media select ───────────────────────────────────────
  const handleMediaSelect = (media) => {
    setForm((p) => ({ ...p, cover_image_id: media.id }));
    setCoverPreview(media.public_url);
    setMediaPickerOpen(false);
  };

  const handleOgImageSelect = (media) => {
    setSeo((p) => ({ ...p, og_image_id: media.id }));
    setOgImagePickerOpen(false);
  };

  const handleTwitterImageSelect = (media) => {
    setSeo((p) => ({ ...p, twitter_image_id: media.id }));
    setTwitterImagePickerOpen(false);
  };

  /** Called by MarkdownEditor when user clicks the Image toolbar button.
   *  Stores the insert callback, then opens the body-image media picker. */
  const handlePickImageForBody = (insertFn) => {
    setBodyImageInsertFn(() => insertFn);
    setBodyImagePickerOpen(true);
  };

  const handleBodyImageSelect = (media) => {
    bodyImageInsertFn?.(media.public_url, media.alt_text || media.file_name);
    setBodyImagePickerOpen(false);
  };

  /** Called by MarkdownEditor when user clicks the Layout Image button. */
  const handlePickLayoutImageForBody = (insertFn) => {
    setLayoutImageInsertFn(() => insertFn);
    setLayoutImagePickerOpen(true);
  };

  const handleLayoutImageSelect = (media) => {
    layoutImageInsertFn?.(media.public_url, media.alt_text || media.file_name);
    setLayoutImagePickerOpen(false);
  };

  if (isFetching) {
    return (
      <div className="flex items-center justify-center h-64 gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading content…
      </div>
    );
  }

  // Resolve media preview URLs for OG / Twitter images
  const ogImageUrl = mediaItems.find((m) => m.id === seo.og_image_id)?.public_url ?? null;
  const twitterImageUrl = mediaItems.find((m) => m.id === seo.twitter_image_id)?.public_url ?? null;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* ── Top action bar ─────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10 bg-background/95 backdrop-blur py-3 border-b -mx-4 px-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => router.push("/admin/cms")}>
            ← Back
          </Button>
          <Badge
            className={`capitalize ${
              form.status === "published" ? "bg-green-100 text-green-700" :
              form.status === "draft" ? "bg-yellow-100 text-yellow-700" :
              form.status === "scheduled" ? "bg-blue-100 text-blue-700" :
              "bg-gray-100 text-gray-600"
            }`}
          >
            {STATUS_LABELS[form.status] ?? form.status}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSave()}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
            Save Draft
          </Button>
          {form.status !== "published" && (
            <Button
              size="sm"
              onClick={handlePublish}
              disabled={isPublishing || isSaving}
              className="bg-green-600 hover:bg-green-700"
            >
              {isPublishing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Globe className="h-4 w-4 mr-2" />}
              Publish
            </Button>
          )}
        </div>
      </div>

      {/* ── Layout: editor + sidebar ───────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
        {/* ── Left: main editor ───────────────────────── */}
        <div className="space-y-6">
          {/* Title */}
          <div>
            <Input
              value={form.title}
              onChange={setField("title")}
              placeholder="Post title…"
              className="text-2xl font-bold h-auto py-3 border-0 border-b rounded-none shadow-none focus-visible:ring-0 px-0"
            />
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-muted-foreground">Slug:</span>
              <Input
                value={form.slug}
                onChange={setField("slug")}
                readOnly={autoSlug}
                className={`h-6 text-xs border-0 border-b rounded-none shadow-none focus-visible:ring-0 px-0 w-auto flex-1 ${autoSlug ? "text-muted-foreground" : ""}`}
              />
              <button
                type="button"
                className="text-xs text-primary hover:underline"
                onClick={() => setAutoSlug((v) => !v)}
              >
                {autoSlug ? "Edit" : "Auto"}
              </button>
            </div>
          </div>

          {/* Body editor with SEO tab */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="excerpt">Excerpt</TabsTrigger>
              <TabsTrigger value="seo">SEO</TabsTrigger>
            </TabsList>

            <TabsContent value="content" className="mt-0">
              <MarkdownEditor
                value={form.body}
                onChange={(v) => setForm((p) => ({ ...p, body: v }))}
                placeholder="Write your content here in Markdown…"
                minRows={24}
                onPickImage={handlePickImageForBody}
                onPickLayoutImage={handlePickLayoutImageForBody}
              />
            </TabsContent>

            <TabsContent value="excerpt" className="mt-0">
              <div>
                <Label>Excerpt</Label>
                <Textarea
                  value={form.excerpt}
                  onChange={setField("excerpt")}
                  rows={6}
                  placeholder="A short summary shown in content listings. If blank, auto-generated from body."
                />
              </div>
            </TabsContent>

            <TabsContent value="seo" className="mt-0">
              <SeoPanel
                seo={seo}
                onChange={setSeoField}
                ogImageUrl={ogImageUrl}
                twitterImageUrl={twitterImageUrl}
                onPickOgImage={() => setOgImagePickerOpen(true)}
                onPickTwitterImage={() => setTwitterImagePickerOpen(true)}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* ── Right: sidebar ───────────────────────────── */}
        <div className="space-y-4">
          {/* Publish settings */}
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Publish Settings</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-4">
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={setField("status")}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(CMS_CONTENT_STATUSES).map((s) => (
                      <SelectItem key={s} value={s} className="text-sm capitalize">
                        {STATUS_LABELS[s] ?? s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {form.status === "scheduled" && (
                <div>
                  <Label className="text-xs">Publish At</Label>
                  <Input
                    type="datetime-local"
                    value={form.scheduled_at}
                    onChange={setField("scheduled_at")}
                    className="h-8 text-sm"
                  />
                </div>
              )}

              <div>
                <Label className="text-xs">Content Type</Label>
                <Select value={form.type} onValueChange={setField("type")}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(CMS_CONTENT_TYPES).map((t) => (
                      <SelectItem key={t} value={t} className="text-sm capitalize">
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-xs">Featured</Label>
                <Switch
                  checked={form.is_featured}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, is_featured: v }))}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-xs">Allow Comments</Label>
                <Switch
                  checked={form.allow_comments}
                  onCheckedChange={(v) => setForm((p) => ({ ...p, allow_comments: v }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Category */}
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Category</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <Select
                value={form.category_id || "_none"}
                onValueChange={(v) => setField("category_id")(v === "_none" ? "" : v)}
              >
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">No category</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="text-sm">
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Tags</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <TagsInput
                value={tags}
                onChange={setTags}
                availableTags={availableTags}
              />
            </CardContent>
          </Card>

          {/* Cover Image */}
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Cover Image</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-3">
              {coverPreview ? (
                <div className="relative rounded-lg overflow-hidden">
                  <img
                    src={coverPreview}
                    alt="Cover"
                    className="w-full h-36 object-cover"
                  />
                  <button
                    type="button"
                    className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-0.5 hover:bg-black/80"
                    onClick={() => {
                      setForm((p) => ({ ...p, cover_image_id: null }));
                      setCoverPreview(null);
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="border border-dashed rounded-lg h-28 flex items-center justify-center text-muted-foreground text-sm">
                  <ImageIcon className="h-5 w-5 mr-2" /> No cover selected
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setMediaPickerOpen(true)}
              >
                {coverPreview ? "Change Image" : "Select from Media"}
              </Button>
            </CardContent>
          </Card>

          {/* Metadata JSON */}
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Custom Metadata (JSON)</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <Textarea
                value={form.meta_data}
                onChange={setField("meta_data")}
                rows={4}
                className="font-mono text-xs"
                placeholder='{"key": "value"}'
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Cover Image Picker */}
      <MediaPickerModal
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        mediaItems={mediaItems}
        onRefreshMedia={onRefreshMedia}
        onSelect={handleMediaSelect}
      />

      {/* Body Image Picker */}
      <MediaPickerModal
        open={bodyImagePickerOpen}
        onOpenChange={setBodyImagePickerOpen}
        mediaItems={mediaItems}
        onRefreshMedia={onRefreshMedia}
        onSelect={handleBodyImageSelect}
      />

      {/* Layout Image Picker (Image-Left block) */}
      <MediaPickerModal
        open={layoutImagePickerOpen}
        onOpenChange={setLayoutImagePickerOpen}
        mediaItems={mediaItems}
        onRefreshMedia={onRefreshMedia}
        onSelect={handleLayoutImageSelect}
      />

      {/* OG Image Picker */}
      <MediaPickerModal
        open={ogImagePickerOpen}
        onOpenChange={setOgImagePickerOpen}
        mediaItems={mediaItems}
        onRefreshMedia={onRefreshMedia}
        onSelect={handleOgImageSelect}
      />

      {/* Twitter Image Picker */}
      <MediaPickerModal
        open={twitterImagePickerOpen}
        onOpenChange={setTwitterImagePickerOpen}
        mediaItems={mediaItems}
        onRefreshMedia={onRefreshMedia}
        onSelect={handleTwitterImageSelect}
      />
    </div>
  );
}

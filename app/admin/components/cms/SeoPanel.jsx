"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronDown, X, Image as ImageIcon, AlertCircle } from "lucide-react";
import {
  CMS_OG_TYPES,
  CMS_TWITTER_CARDS,
  CMS_SITEMAP_CHANGEFREQS,
} from "@/lib/schemas/cms-schema";

// ─────────────────────────────────────────────────────────────
// DB VARCHAR limits — keep in sync with 004_cms_seo.sql
// ─────────────────────────────────────────────────────────────
const LIMITS = {
  seo_title:           500,
  seo_description:     500,
  canonical_url:       500,
  focus_keyword:       500,
  og_title:            500,
  og_description:      500,
  twitter_title:       500,
  twitter_description: 500,
  robots_extra:        500,
  meta_title:          500,
  meta_description:    500,
};

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/** Returns an error string if value exceeds the DB limit, else undefined. */
function lengthError(key, value) {
  const max = LIMITS[key];
  if (!max || !value) return undefined;
  return value.length > max
    ? `Too long — ${value.length}/${max} characters (database limit is ${max})`
    : undefined;
}

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="flex items-center gap-1 text-xs text-destructive mt-1 font-medium">
      <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
      {message}
    </p>
  );
}

// ─────────────────────────────────────────────────────────────
// Section accordion
// ─────────────────────────────────────────────────────────────
function Section({ title, children, defaultOpen = false, hasErrors = false }) {
  const [open, setOpen] = useState(defaultOpen || hasErrors);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between py-3 font-semibold text-sm border-b hover:text-primary transition-colors"
      >
        <span className="flex items-center gap-2">
          {title}
          {hasErrors && (
            <span className="inline-flex items-center gap-0.5 text-destructive text-xs font-normal">
              <AlertCircle className="h-3.5 w-3.5" /> has errors
            </span>
          )}
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
          {children}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Field wrapper
// ─────────────────────────────────────────────────────────────
function Field({ label, hint, error, colSpan = 1, children }) {
  return (
    <div className={colSpan === 2 ? "md:col-span-2" : ""}>
      {label && (
        <Label
          className={`text-xs font-medium mb-1.5 block ${
            error ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {label}
        </Label>
      )}
      {children}
      {error ? (
        <FieldError message={error} />
      ) : hint ? (
        <p className="text-xs text-muted-foreground mt-1">{hint}</p>
      ) : null}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Keywords chip input
// ─────────────────────────────────────────────────────────────
function KeywordsInput({ keywords = [], onChange }) {
  const [input, setInput] = useState("");

  const add = (kw) => {
    const trimmed = kw.trim();
    if (!trimmed || keywords.includes(trimmed)) return;
    onChange([...keywords, trimmed]);
    setInput("");
  };

  const remove = (kw) => onChange(keywords.filter((k) => k !== kw));

  const handleKey = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(input);
    } else if (e.key === "Backspace" && !input && keywords.length > 0) {
      remove(keywords[keywords.length - 1]);
    }
  };

  return (
    <div
      className="flex flex-wrap gap-1.5 min-h-9 w-full border rounded-md px-3 py-1.5 bg-background cursor-text"
      onClick={(e) => e.currentTarget.querySelector("input")?.focus()}
    >
      {keywords.map((kw) => (
        <Badge key={kw} variant="secondary" className="flex items-center gap-1 h-6 text-xs">
          {kw}
          <button type="button" onClick={() => remove(kw)} className="ml-0.5 hover:text-destructive">
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => { if (input.trim()) add(input); }}
        placeholder={keywords.length === 0 ? "Type a keyword, then press Enter or comma…" : ""}
        className="flex-1 min-w-[160px] outline-none bg-transparent text-sm placeholder:text-muted-foreground"
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Image picker field
// ─────────────────────────────────────────────────────────────
function ImagePickerField({ imageUrl, onClear, onPick, label, emptyLabel }) {
  return (
    <div className="space-y-2">
      {imageUrl ? (
        <div className="relative">
          <img
            src={imageUrl}
            alt={`${label} preview`}
            className="w-full h-32 object-cover rounded-md border"
          />
          <button
            type="button"
            className="absolute top-1.5 right-1.5 bg-black/60 text-white rounded-full p-0.5 hover:bg-black/80"
            onClick={onClear}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="border border-dashed rounded-lg h-20 flex items-center justify-center text-muted-foreground text-xs gap-1.5">
          <ImageIcon className="h-4 w-4" />
          {emptyLabel}
        </div>
      )}
      <Button type="button" variant="outline" size="sm" className="w-full" onClick={onPick}>
        {imageUrl ? `Change ${label}` : `Select ${label}`}
      </Button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SeoPanel — main export
//
// Props:
//   seo            — object of SEO field values
//   onChange       — (key, value) => void
//   errors         — { [fieldName]: string, _form?: string }
//   ogImageUrl     — string | null
//   twitterImageUrl — string | null
//   onPickOgImage  — () => void
//   onPickTwitterImage — () => void
// ─────────────────────────────────────────────────────────────
export default function SeoPanel({
  seo = {},
  onChange,
  errors = {},
  ogImageUrl = null,
  twitterImageUrl = null,
  onPickOgImage,
  onPickTwitterImage,
}) {
  const set = (key) => (e) =>
    onChange(key, typeof e === "string" ? e : e.target.value);

  /**
   * Derives the error for a field:
   * 1. Explicit error passed in from form submit (Zod / server)
   * 2. Live length check so users see it before submitting
   */
  const err = (key) => errors[key] ?? lengthError(key, seo[key]);

  const errClass = (key) =>
    err(key) ? "border-destructive focus-visible:ring-destructive" : "";

  // Detect which sections have errors so they auto-open and show a badge
  const basicSeoErr = !!(err("seo_title") || err("seo_description") || err("canonical_url") || err("focus_keyword"));
  const ogErr       = !!(err("og_title") || err("og_description"));
  const twitterErr  = !!(err("twitter_title") || err("twitter_description"));
  const robotsErr   = !!(err("robots_extra") || seo._schema_parse_error);

  return (
    <div className="space-y-0 divide-y">

      {/* Top-level form error (e.g. Supabase 22001, network failure) */}
      {errors._form && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errors._form}</AlertDescription>
        </Alert>
      )}

      {/* ── Basic SEO ───────────────────────────────────────────── */}
      <Section title="Basic SEO" defaultOpen hasErrors={basicSeoErr}>
        <Field
          label="SEO Title"
          hint={`${(seo.seo_title ?? "").length} / ${LIMITS.seo_title} characters`}
          error={err("seo_title")}
          colSpan={2}
        >
          <Input
            value={seo.seo_title ?? ""}
            onChange={set("seo_title")}
            maxLength={LIMITS.seo_title}
            placeholder="Leave blank to use post title"
            aria-invalid={!!err("seo_title")}
            className={errClass("seo_title")}
          />
        </Field>

        <Field
          label="Meta Description"
          hint={`${(seo.seo_description ?? "").length} / ${LIMITS.seo_description} characters`}
          error={err("seo_description")}
          colSpan={2}
        >
          <Textarea
            value={seo.seo_description ?? ""}
            onChange={set("seo_description")}
            maxLength={LIMITS.seo_description}
            rows={3}
            placeholder="Short description for search results"
            aria-invalid={!!err("seo_description")}
            className={errClass("seo_description")}
          />
        </Field>

        <Field label="Canonical URL" error={err("canonical_url")} colSpan={2}>
          <Input
            value={seo.canonical_url ?? ""}
            onChange={set("canonical_url")}
            placeholder="https://…"
            aria-invalid={!!err("canonical_url")}
            className={errClass("canonical_url")}
          />
        </Field>

        <Field label="Focus Keyword" error={err("focus_keyword")} colSpan={2}>
          <Input
            value={seo.focus_keyword ?? ""}
            onChange={set("focus_keyword")}
            maxLength={LIMITS.focus_keyword}
            placeholder="Primary keyword you're targeting"
            aria-invalid={!!err("focus_keyword")}
            className={errClass("focus_keyword")}
          />
        </Field>

        <Field label="Keywords" hint="Press Enter or comma to add each keyword" colSpan={2}>
          <KeywordsInput
            keywords={seo.keywords ?? []}
            onChange={(v) => onChange("keywords", v)}
          />
        </Field>
      </Section>

      {/* ── Open Graph ──────────────────────────────────────────── */}
      <Section title="Open Graph (Social Sharing)" hasErrors={ogErr}>
        <Field
          label="OG Title"
          hint={`${(seo.og_title ?? "").length} / ${LIMITS.og_title} characters`}
          error={err("og_title")}
          colSpan={2}
        >
          <Input
            value={seo.og_title ?? ""}
            onChange={set("og_title")}
            maxLength={LIMITS.og_title}
            placeholder="Defaults to SEO title"
            aria-invalid={!!err("og_title")}
            className={errClass("og_title")}
          />
        </Field>

        <Field
          label="OG Description"
          hint={`${(seo.og_description ?? "").length} / ${LIMITS.og_description} characters`}
          error={err("og_description")}
          colSpan={2}
        >
          <Textarea
            value={seo.og_description ?? ""}
            onChange={set("og_description")}
            maxLength={LIMITS.og_description}
            rows={2}
            placeholder="Defaults to meta description"
            aria-invalid={!!err("og_description")}
            className={errClass("og_description")}
          />
        </Field>

        <Field label="OG Image" hint="Recommended: 1200 × 630 px" colSpan={2}>
          <ImagePickerField
            label="OG Image"
            imageUrl={ogImageUrl}
            onClear={() => onChange("og_image_id", null)}
            onPick={onPickOgImage}
            emptyLabel="No image — recommended 1200 × 630 px"
          />
        </Field>

        <Field label="OG Type">
          <Select value={seo.og_type ?? "article"} onValueChange={set("og_type")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CMS_OG_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Section>

      {/* ── Twitter Card ────────────────────────────────────────── */}
      <Section title="Twitter / X Card" hasErrors={twitterErr}>
        <Field label="Card Type">
          <Select
            value={seo.twitter_card ?? "summary_large_image"}
            onValueChange={set("twitter_card")}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CMS_TWITTER_CARDS.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Twitter Title"
          hint={`${(seo.twitter_title ?? "").length} / ${LIMITS.twitter_title} characters`}
          error={err("twitter_title")}
          colSpan={2}
        >
          <Input
            value={seo.twitter_title ?? ""}
            onChange={set("twitter_title")}
            maxLength={LIMITS.twitter_title}
            placeholder="Defaults to OG title"
            aria-invalid={!!err("twitter_title")}
            className={errClass("twitter_title")}
          />
        </Field>

        <Field
          label="Twitter Description"
          hint={`${(seo.twitter_description ?? "").length} / ${LIMITS.twitter_description} characters`}
          error={err("twitter_description")}
          colSpan={2}
        >
          <Textarea
            value={seo.twitter_description ?? ""}
            onChange={set("twitter_description")}
            maxLength={LIMITS.twitter_description}
            rows={2}
            placeholder="Defaults to OG description"
            aria-invalid={!!err("twitter_description")}
            className={errClass("twitter_description")}
          />
        </Field>

        <Field label="Twitter Image" hint="Recommended: 1200 × 628 px" colSpan={2}>
          <ImagePickerField
            label="Twitter Image"
            imageUrl={twitterImageUrl}
            onClear={() => onChange("twitter_image_id", null)}
            onPick={onPickTwitterImage}
            emptyLabel="No image — recommended 1200 × 628 px"
          />
        </Field>
      </Section>

      {/* ── Robots / Indexing ───────────────────────────────────── */}
      <Section title="Robots &amp; Indexing" hasErrors={robotsErr}>
        <Field
          label="Robots directive"
          hint='e.g. "noarchive, nosnippet"'
          error={err("robots_extra")}
          colSpan={2}
        >
          <Input
            value={seo.robots_extra ?? ""}
            onChange={set("robots_extra")}
            maxLength={LIMITS.robots_extra}
            placeholder="noarchive, nosnippet, …"
            aria-invalid={!!err("robots_extra")}
            className={errClass("robots_extra")}
          />
        </Field>

        <Field
          label="Schema.org JSON-LD (raw JSON)"
          error={seo._schema_parse_error}
          colSpan={2}
        >
          <Textarea
            value={seo.schema_markup ? JSON.stringify(seo.schema_markup, null, 2) : ""}
            onChange={(e) => {
              const raw = e.target.value;
              if (!raw.trim()) {
                onChange("schema_markup", null);
                onChange("_schema_parse_error", undefined);
                return;
              }
              try {
                onChange("schema_markup", JSON.parse(raw));
                onChange("_schema_parse_error", undefined);
              } catch {
                // Surface immediately instead of silently failing
                onChange("_schema_parse_error", "Invalid JSON — please fix the syntax above");
              }
            }}
            rows={5}
            className={`font-mono text-xs ${seo._schema_parse_error ? "border-destructive focus-visible:ring-destructive" : ""}`}
            placeholder='{"@context":"https://schema.org","@type":"Article",…}'
            aria-invalid={!!seo._schema_parse_error}
          />
        </Field>
      </Section>

      {/* ── Sitemap ─────────────────────────────────────────────── */}
      <Section title="Sitemap">
        <Field label="Change Frequency">
          <Select
            value={seo.sitemap_changefreq ?? "weekly"}
            onValueChange={set("sitemap_changefreq")}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CMS_SITEMAP_CHANGEFREQS.map((f) => (
                <SelectItem key={f} value={f}>{f}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field
          label="Priority (0.0 – 1.0)"
          hint="0.5 is the default; higher = more important"
          error={
            seo.sitemap_priority != null && (seo.sitemap_priority < 0 || seo.sitemap_priority > 1)
              ? "Priority must be between 0.0 and 1.0"
              : undefined
          }
        >
          <Input
            type="number"
            min={0}
            max={1}
            step={0.1}
            value={seo.sitemap_priority ?? 0.5}
            onChange={(e) => onChange("sitemap_priority", parseFloat(e.target.value))}
          />
        </Field>
      </Section>
    </div>
  );
}
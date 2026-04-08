"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Store,
  Globe,
  Mail,
  Phone,
  MapPin,
  Tag,
  Star,
  Package,
  ShieldCheck,
  Hash,
  ExternalLink,
  FileText,
  BarChart2,
  BadgeCheck,
  Receipt,
} from "lucide-react";

/**
 * UserShopDetails
 *
 * Props:
 *   shop     – currentShop from useShopStore (full shop row from DB)
 *   summary  – shopSummary from useShopStore (view with listing counts/stats)
 *
 * Pass BOTH so we always have the full shop fields (email, phone, etc.)
 * and the aggregated stats (total_active_listings, featured_count, etc.)
 */
export default function UserShopDetails({ shop, summary }) {
  if (!shop) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Store className="h-4 w-4 text-muted-foreground" />
            Shop Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This vendor has not created a shop yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Merge summary stats on top of the full shop object
  // summary fields: total_active_listings, featured_count, avg_rating (may differ from shop.average_rating)
  const merged = { ...shop, ...(summary ?? {}) };

  const categories = Array.isArray(merged.shop_categories)
    ? merged.shop_categories.filter(Boolean)
    : [];

  // Rating: summary may have avg_rating, shop has average_rating (string "0.00")
  const ratingRaw = merged.avg_rating ?? merged.average_rating;
  const rating = ratingRaw ? Number(ratingRaw) : 0;
  const hasStats =
    merged.total_active_listings !== undefined ||
    merged.featured_count !== undefined;

  // Extract owner info from shop_metadata if present
  const meta = merged.shop_metadata ?? {};
  const originalVendor = meta.original_vendor_data ?? meta.original_user_data ?? {};
  const ownerName =
    merged.owner_name ||
    (originalVendor.firstname && originalVendor.lastname
      ? `${originalVendor.firstname} ${originalVendor.lastname}`
      : null);
  const plan = meta.plan ?? null;

  // Tax config
  const taxConfig = merged.tax_configuration ?? {};

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Store className="h-4 w-4 text-muted-foreground" />
          Shop Details
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">

        {/* ── Shop identity ──────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-base font-semibold leading-tight">
                {merged.shop_name}
              </p>
              {merged.verified && (
                <BadgeCheck className="h-4 w-4 text-blue-500 shrink-0" />
              )}
            </div>
            {merged.slug && (
              <p className="text-xs text-muted-foreground font-mono">
                /{merged.slug}
              </p>
            )}
            {ownerName && (
              <p className="text-xs text-muted-foreground">
                Owner: <span className="font-medium text-foreground">{ownerName}</span>
              </p>
            )}
            {plan && (
              <Badge variant="outline" className="text-xs mt-1">
                {plan}
              </Badge>
            )}
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <Badge
              variant={merged.is_active ? "default" : "destructive"}
              className="text-xs"
            >
              {merged.is_active ? "Active" : "Inactive"}
            </Badge>
            {merged.verified && (
              <Badge
                variant="outline"
                className="text-xs text-blue-600 border-blue-300 bg-blue-50 dark:bg-blue-950/30"
              >
                Verified
              </Badge>
            )}
          </div>
        </div>

        {/* Description */}
        {merged.shop_description && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {merged.shop_description}
          </p>
        )}

        {/* Categories */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <Badge key={cat} variant="secondary" className="text-xs gap-1">
                <Tag className="h-2.5 w-2.5" />
                {cat}
              </Badge>
            ))}
          </div>
        )}

        <Separator />

        {/* ── Contact & links ────────────────────────────────────────── */}
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Contact & Links
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
            {merged.shop_email && (
              <DetailItem
                icon={<Mail />}
                label="Email"
                value={merged.shop_email}
              />
            )}
            {merged.shop_phone_number && (
              <DetailItem
                icon={<Phone />}
                label="Phone"
                value={merged.shop_phone_number}
              />
            )}
            {merged.website_url && (
              <DetailItem
                icon={<Globe />}
                label="Website"
                value={
                  <a
                    href={merged.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1 truncate"
                  >
                    {merged.website_url}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                }
              />
            )}
            {merged.shop_currency && (
              <DetailItem
                icon={<Tag />}
                label="Currency"
                value={merged.shop_currency}
              />
            )}
            {merged.canonical_url && (
              <DetailItem
                icon={<Globe />}
                label="Store URL"
                value={
                  <a
                    href={merged.canonical_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1 truncate"
                  >
                    View Store
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                }
              />
            )}
          </div>
        </div>

        {/* ── Stats ──────────────────────────────────────────────────── */}
        {(hasStats || rating > 0 || merged.total_reviews > 0) && (
          <>
            <Separator />
            <div>
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Statistics
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {merged.total_active_listings !== undefined && (
                  <StatTile
                    icon={<Package className="h-4 w-4" />}
                    label="Active Listings"
                    value={merged.total_active_listings}
                    color="text-blue-600"
                    bg="bg-blue-50 dark:bg-blue-950/30"
                  />
                )}
                {merged.featured_count !== undefined && (
                  <StatTile
                    icon={<Star className="h-4 w-4" />}
                    label="Featured"
                    value={merged.featured_count}
                    color="text-yellow-600"
                    bg="bg-yellow-50 dark:bg-yellow-950/30"
                  />
                )}
                <StatTile
                  icon={<BarChart2 className="h-4 w-4" />}
                  label="Avg Rating"
                  value={rating > 0 ? rating.toFixed(1) : "—"}
                  color="text-green-600"
                  bg="bg-green-50 dark:bg-green-950/30"
                />
                {merged.total_reviews !== undefined && (
                  <StatTile
                    icon={<FileText className="h-4 w-4" />}
                    label="Reviews"
                    value={merged.total_reviews ?? 0}
                    color="text-purple-600"
                    bg="bg-purple-50 dark:bg-purple-950/30"
                  />
                )}
              </div>
            </div>
          </>
        )}

        {/* ── Business address ───────────────────────────────────────── */}
        {merged.business_address && hasAddressData(merged.business_address) && (
          <>
            <Separator />
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                Business Address
              </p>
              <AddressBlock address={merged.business_address} />
            </div>
          </>
        )}

        {/* ── Registration & Tax ─────────────────────────────────────── */}
        {(merged.registration_number ||
          merged.tax_id ||
          taxConfig.defaultRate) && (
          <>
            <Separator />
            <div>
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Legal & Tax
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                {merged.legal_name && (
                  <DetailItem
                    icon={<FileText />}
                    label="Legal Name"
                    value={merged.legal_name}
                  />
                )}
                {merged.registration_number && (
                  <DetailItem
                    icon={<Hash />}
                    label="Reg. Number"
                    value={merged.registration_number}
                    mono
                  />
                )}
                {merged.tax_id && (
                  <DetailItem
                    icon={<Receipt />}
                    label="Tax ID"
                    value={merged.tax_id}
                    mono
                  />
                )}
                {taxConfig.defaultRate && (
                  <DetailItem
                    icon={<Receipt />}
                    label="Tax Rate"
                    value={`${(taxConfig.defaultRate * 100).toFixed(0)}% (${taxConfig.mode ?? "inclusive"})`}
                  />
                )}
              </div>
            </div>
          </>
        )}

        {/* ── Meta info ──────────────────────────────────────────────── */}
        <Separator />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
          <DetailItem
            icon={<ShieldCheck />}
            label="Created"
            value={
              merged.created_at
                ? new Date(merged.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "—"
            }
          />
          <DetailItem
            icon={<ShieldCheck />}
            label="Last Updated"
            value={
              merged.updated_at
                ? new Date(merged.updated_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "—"
            }
          />
          {merged.id && (
            <DetailItem
              icon={<Hash />}
              label="Shop ID"
              value={merged.id}
              mono
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Helpers ──────────────────────────────────────────────────────────────── */

function hasAddressData(addr) {
  if (!addr || typeof addr !== "object") return false;
  return Object.values(addr).some(Boolean);
}

function DetailItem({ icon, label, value, mono = false }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground [&>svg]:h-4 [&>svg]:w-4">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {typeof value === "string" || typeof value === "number" ? (
          <p
            className={`break-all font-medium ${
              mono ? "font-mono text-xs" : ""
            }`}
          >
            {value}
          </p>
        ) : (
          <div className="font-medium">{value}</div>
        )}
      </div>
    </div>
  );
}

function AddressBlock({ address }) {
  if (!address) return null;
  const parts = [
    address.address_line_1,
    address.address_line_2,
    address.city,
    address.state,
    address.postal_code,
    address.country,
  ].filter(Boolean);
  if (parts.length === 0)
    return <p className="text-sm text-muted-foreground">Not provided</p>;
  return <p className="text-sm leading-relaxed">{parts.join(", ")}</p>;
}

function StatTile({ icon, label, value, color, bg }) {
  return (
    <div className="rounded-lg border p-3 text-center">
      <div className={`mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-md ${bg}`}>
        <span className={color}>{icon}</span>
      </div>
      <p className="text-lg font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Info, X, Upload, Image as ImageIcon, Facebook, Twitter } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function ShopSEOSection({ 
  formData, 
  onChange, 
  files, 
  previews, 
  onFileChange, 
  onFileRemove,
  uploading 
}) {
  const [keywordInput, setKeywordInput] = useState("");

  const handleFieldChange = (field, value) => {
    onChange({ ...formData, [field]: value });
  };

  const addKeyword = () => {
    const keywords = formData.seo_keywords || [];
    if (keywordInput.trim() && !keywords.includes(keywordInput.trim())) {
      handleFieldChange("seo_keywords", [...keywords, keywordInput.trim()]);
      setKeywordInput("");
    }
  };

  const removeKeyword = (keyword) => {
    const keywords = formData.seo_keywords || [];
    handleFieldChange(
      "seo_keywords",
      keywords.filter((k) => k !== keyword)
    );
  };

  const CharCounter = ({ current, max, className = "" }) => (
    <span
      className={`text-xs ${
        current > max ? "text-red-500" : "text-gray-500"
      } ${className}`}
    >
      {current}/{max}
    </span>
  );

  const AutoGenLabel = () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant="secondary" className="ml-2 text-xs cursor-help">
            Auto-generated
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p>This field is automatically generated if left empty</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <div className="space-y-6">
      {/* Basic SEO */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>Basic SEO</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-gray-400" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p>
                    These fields are automatically generated from your shop name and
                    description. You can override them for better SEO control.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <CardDescription>
            Optimize your shop for search engines (optional - auto-generated if empty)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* SEO Title */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="seo_title">
                SEO Title
                <AutoGenLabel />
              </Label>
              <CharCounter current={formData.seo_title?.length || 0} max={60} />
            </div>
            <Input
              id="seo_title"
              placeholder="Auto-generated from shop name (max 60 chars)"
              value={formData.seo_title || ""}
              onChange={(e) => handleFieldChange("seo_title", e.target.value)}
              maxLength={70}
            />
            <p className="text-xs text-gray-500">
              Best length: 50-60 characters. Shows in search results.
            </p>
          </div>

          {/* SEO Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="seo_description">
                SEO Description
                <AutoGenLabel />
              </Label>
              <CharCounter current={formData.seo_description?.length || 0} max={160} />
            </div>
            <Textarea
              id="seo_description"
              placeholder="Auto-generated from shop description (max 160 chars)"
              rows={3}
              value={formData.seo_description || ""}
              onChange={(e) => handleFieldChange("seo_description", e.target.value)}
              maxLength={170}
            />
            <p className="text-xs text-gray-500">
              Best length: 150-160 characters. Shows in search results preview.
            </p>
          </div>

          {/* SEO Keywords */}
          <div className="space-y-2">
            <Label htmlFor="seo_keywords">SEO Keywords</Label>
            <div className="flex gap-2">
              <Input
                id="seo_keywords"
                placeholder="Add keyword and press Enter"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addKeyword();
                  }
                }}
              />
              <Button
                type="button"
                onClick={addKeyword}
                variant="secondary"
                size="sm"
              >
                Add
              </Button>
            </div>
            {formData.seo_keywords?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.seo_keywords.map((keyword, index) => (
                  <Badge key={index} variant="secondary" className="gap-1">
                    {keyword}
                    <X
                      className="w-3 h-3 cursor-pointer hover:text-red-600"
                      onClick={() => removeKeyword(keyword)}
                    />
                  </Badge>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-500">
              Add relevant keywords for better search visibility (5-10 keywords recommended).
            </p>
          </div>

          {/* Canonical URL */}
          <div className="space-y-2">
            <Label htmlFor="canonical_url">
              Canonical URL
              <AutoGenLabel />
            </Label>
            <Input
              id="canonical_url"
              type="url"
              placeholder="https://sheconomy.in/shops/your-slug (auto-generated)"
              value={formData.canonical_url || ""}
              onChange={(e) => handleFieldChange("canonical_url", e.target.value)}
            />
            <p className="text-xs text-gray-500">
              The official URL for this shop. Auto-generated from slug if empty.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Meta Tags */}
      <Card>
        <CardHeader>
          <CardTitle>Meta Tags</CardTitle>
          <CardDescription>
            HTML meta tags (auto-populated from Basic SEO if empty)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="meta_title">Meta Title</Label>
              <CharCounter current={formData.meta_title?.length || 0} max={60} />
            </div>
            <Input
              id="meta_title"
              placeholder="Copied from SEO title if empty"
              value={formData.meta_title || ""}
              onChange={(e) => handleFieldChange("meta_title", e.target.value)}
              maxLength={70}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="meta_description">Meta Description</Label>
              <CharCounter current={formData.meta_description?.length || 0} max={160} />
            </div>
            <Textarea
              id="meta_description"
              placeholder="Copied from SEO description if empty"
              rows={2}
              value={formData.meta_description || ""}
              onChange={(e) => handleFieldChange("meta_description", e.target.value)}
              maxLength={170}
            />
          </div>
        </CardContent>
      </Card>

      {/* Open Graph (Facebook) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Facebook className="w-5 h-5 text-blue-600" />
            <CardTitle>Open Graph Tags (Facebook)</CardTitle>
          </div>
          <CardDescription>
            How your shop appears when shared on Facebook (auto-populated if empty)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="open_graph_title">OG Title</Label>
              <CharCounter current={formData.open_graph_title?.length || 0} max={60} />
            </div>
            <Input
              id="open_graph_title"
              placeholder="Copied from SEO title if empty"
              value={formData.open_graph_title || ""}
              onChange={(e) => handleFieldChange("open_graph_title", e.target.value)}
              maxLength={70}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="open_graph_description">OG Description</Label>
              <CharCounter
                current={formData.open_graph_description?.length || 0}
                max={160}
              />
            </div>
            <Textarea
              id="open_graph_description"
              placeholder="Copied from SEO description if empty"
              rows={2}
              value={formData.open_graph_description || ""}
              onChange={(e) => handleFieldChange("open_graph_description", e.target.value)}
              maxLength={170}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="open_graph_image">OG Image URL</Label>
            {(previews?.og_image || formData.open_graph_image) ? (
              <div className="relative">
                <img
                  src={previews?.og_image || formData.open_graph_image}
                  alt="OG Preview"
                  className="w-full h-48 object-cover rounded border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => onFileRemove?.("og_image")}
                  disabled={uploading?.og_image}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-400">PNG, JPG, WebP (1200x630px recommended)</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFileChange?.("og_image", e)}
                  disabled={uploading?.og_image}
                />
              </label>
            )}
            {uploading?.og_image && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="animate-spin">⏳</span>
                Uploading OG image...
              </div>
            )}
            <p className="text-xs text-gray-500">
              Custom image for Facebook sharing. Uses shop logo by default.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Twitter Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Twitter className="w-5 h-5 text-sky-500" />
            <CardTitle>Twitter Card Tags</CardTitle>
          </div>
          <CardDescription>
            How your shop appears when shared on Twitter/X (auto-populated if empty)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="twitter_card_type">Card Type</Label>
            <Select
              value={formData.twitter_card_type || "summary_large_image"}
              onValueChange={(value) => handleFieldChange("twitter_card_type", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="summary">Summary</SelectItem>
                <SelectItem value="summary_large_image">Summary with Large Image</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="twitter_title">Twitter Title</Label>
              <CharCounter current={formData.twitter_title?.length || 0} max={60} />
            </div>
            <Input
              id="twitter_title"
              placeholder="Copied from SEO title if empty"
              value={formData.twitter_title || ""}
              onChange={(e) => handleFieldChange("twitter_title", e.target.value)}
              maxLength={70}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="twitter_description">Twitter Description</Label>
              <CharCounter current={formData.twitter_description?.length || 0} max={160} />
            </div>
            <Textarea
              id="twitter_description"
              placeholder="Copied from SEO description if empty"
              rows={2}
              value={formData.twitter_description || ""}
              onChange={(e) => handleFieldChange("twitter_description", e.target.value)}
              maxLength={170}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="twitter_image">Twitter Image URL</Label>
            {(previews?.twitter_image || formData.twitter_image) ? (
              <div className="relative">
                <img
                  src={previews?.twitter_image || formData.twitter_image}
                  alt="Twitter Preview"
                  className="w-full h-48 object-cover rounded border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => onFileRemove?.("twitter_image")}
                  disabled={uploading?.twitter_image}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-400">PNG, JPG, WebP (1200x675px recommended)</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFileChange?.("twitter_image", e)}
                  disabled={uploading?.twitter_image}
                />
              </label>
            )}
            {uploading?.twitter_image && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="animate-spin">⏳</span>
                Uploading Twitter image...
              </div>
            )}
            <p className="text-xs text-gray-500">
              Custom image for Twitter sharing. Uses shop logo by default.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Search Engine Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Search Engine Settings</CardTitle>
          <CardDescription>Control how search engines crawl and index this shop</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Allow Search Engines to Index</Label>
              <p className="text-sm text-gray-500">
                Enable this to appear in search results
              </p>
            </div>
            <Switch
              checked={formData.robots_index ?? true}
              onCheckedChange={(checked) => handleFieldChange("robots_index", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Allow Search Engines to Follow Links</Label>
              <p className="text-sm text-gray-500">
                Enable this to pass SEO value to linked pages
              </p>
            </div>
            <Switch
              checked={formData.robots_follow ?? true}
              onCheckedChange={(checked) => handleFieldChange("robots_follow", checked)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>SEO Priority</Label>
              <span className="text-sm text-gray-600 font-medium">
                {formData.seo_priority?.toFixed(1) || "0.5"}
              </span>
            </div>
            <Slider
              value={[formData.seo_priority || 0.5]}
              onValueChange={(value) => handleFieldChange("seo_priority", value[0])}
              min={0}
              max={1}
              step={0.1}
              className="w-full"
            />
            <p className="text-xs text-gray-500">
              0.0 = Low priority, 0.5 = Normal (default), 1.0 = High priority. Used in XML
              sitemaps.
            </p>
          </div>

          {/* Preview Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
            {/* Facebook Preview */}
            <div className="border rounded-lg p-3 bg-gradient-to-r from-blue-50 to-indigo-50">
              <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                <Facebook className="w-3 h-3" />
                Facebook Preview
              </p>
              <div className="bg-white border rounded overflow-hidden shadow-sm">
                <div className="w-full h-32 bg-gray-200 flex items-center justify-center">
                  {formData.open_graph_image || formData.logo_url ? (
                    <img
                      src={formData.open_graph_image || formData.logo_url}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-10 h-10 text-gray-400" />
                  )}
                </div>
                <div className="p-2 border-t">
                  <p className="text-[10px] text-gray-500 uppercase mb-0.5">sheconomy.in</p>
                  <h4 className="font-semibold text-xs text-gray-900 line-clamp-1">
                    {formData.open_graph_title || formData.seo_title || formData.shop_name || "Shop Name"}
                  </h4>
                  <p className="text-[10px] text-gray-600 line-clamp-2 mt-0.5">
                    {formData.open_graph_description || formData.seo_description || formData.shop_description || "Shop description"}
                  </p>
                </div>
              </div>
            </div>

            {/* Twitter Preview */}
            <div className="border rounded-lg p-3 bg-gradient-to-r from-sky-50 to-cyan-50">
              <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1">
                <Twitter className="w-3 h-3" />
                Twitter/X Preview
              </p>
              <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
                {formData.twitter_card_type === "summary_large_image" && (
                  <div className="w-full h-32 bg-gray-200 flex items-center justify-center">
                    {formData.twitter_image || formData.logo_url ? (
                      <img
                        src={formData.twitter_image || formData.logo_url}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-10 h-10 text-gray-400" />
                    )}
                  </div>
                )}
                <div className="p-2">
                  <p className="text-[10px] text-gray-500 mb-0.5">sheconomy.in</p>
                  <h4 className="font-semibold text-xs text-gray-900 line-clamp-1">
                    {formData.twitter_title || formData.seo_title || formData.shop_name || "Shop Name"}
                  </h4>
                  <p className="text-[10px] text-gray-600 line-clamp-2 mt-0.5">
                    {formData.twitter_description || formData.seo_description || formData.shop_description || "Shop description"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

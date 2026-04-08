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

export default function SEOSection({ 
  formData, 
  onChange, 
  seoFiles, 
  seoPreviews, 
  onSeoFileChange, 
  onSeoFileRemove 
}) {
  const [keywordInput, setKeywordInput] = useState("");

  const handleFieldChange = (field, value) => {
    onChange({ ...formData, [field]: value });
  };

  const addKeyword = () => {
    if (keywordInput.trim() && !formData.seo_keywords.includes(keywordInput.trim())) {
      handleFieldChange("seo_keywords", [...formData.seo_keywords, keywordInput.trim()]);
      setKeywordInput("");
    }
  };

  const removeKeyword = (keyword) => {
    handleFieldChange(
      "seo_keywords",
      formData.seo_keywords.filter((k) => k !== keyword)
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
                    These fields are automatically generated from your program title and
                    description. You can override them for better SEO control.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <CardDescription>
            Optimize your program for search engines (optional - auto-generated if empty)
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
              placeholder="Auto-generated from title (max 60 chars)"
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
              placeholder="Auto-generated from description (max 160 chars)"
              rows={3}
              value={formData.seo_description || ""}
              onChange={(e) => handleFieldChange("seo_description", e.target.value)}
              maxLength={170}
            />
            <p className="text-xs text-gray-500">
              Best length: 150-160 characters. Shows in search results preview.
            </p>
          </div>

          {/* SEO Slug */}
          <div className="space-y-2">
            <Label htmlFor="seo_slug">
              URL Slug
              <AutoGenLabel />
            </Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Sheconomy.in/programs/</span>
              <Input
                id="seo_slug"
                placeholder="auto-generated-from-title"
                value={formData.seo_slug || ""}
                onChange={(e) =>
                  handleFieldChange(
                    "seo_slug",
                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                  )
                }
                className="flex-1"
              />
            </div>
            <p className="text-xs text-gray-500">
              Leave empty for auto-generation. Use lowercase letters, numbers, and hyphens
              only.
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
              <button
                type="button"
                onClick={addKeyword}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors text-sm"
              >
                Add
              </button>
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
              placeholder="https://Sheconomy.in/classes/your-slug (auto-generated)"
              value={formData.canonical_url || ""}
              onChange={(e) => handleFieldChange("canonical_url", e.target.value)}
            />
            <p className="text-xs text-gray-500">
              The official URL for this program. Auto-generated from slug if empty.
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
          <CardTitle>Open Graph Tags (Facebook)</CardTitle>
          <CardDescription>
            How your program appears when shared on Facebook (auto-populated if empty)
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

          {/* OG Image Upload */}
          <div className="space-y-2">
            <Label>OG Image (1200x630px recommended)</Label>
            {seoPreviews.og_image ? (
              <div className="relative">
                <img
                  src={seoPreviews.og_image}
                  alt="OG Preview"
                  className="w-full h-48 object-cover rounded border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => onSeoFileRemove("og_image")}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-400">PNG, JPG, WebP (1200x630px)</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onSeoFileChange("og_image", e)}
                />
              </label>
            )}
            <p className="text-xs text-gray-500">
              Custom image for Facebook sharing. Uses program thumbnail by default.
            </p>
          </div>
        </CardContent>
      </Card>


      {/* Twitter Card */}
      <Card>
        <CardHeader>
          <CardTitle>Twitter Card Tags</CardTitle>
          <CardDescription>
            How your program appears when shared on Twitter/X (auto-populated if empty)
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
                <SelectItem value="player">Player Card</SelectItem>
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

          {/* Twitter Image Upload */}
          <div className="space-y-2">
            <Label>Twitter Image (1200x675px recommended)</Label>
            {seoPreviews.twitter_image ? (
              <div className="relative">
                <img
                  src={seoPreviews.twitter_image}
                  alt="Twitter Preview"
                  className="w-full h-48 object-cover rounded border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => onSeoFileRemove("twitter_image")}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">
                    <span className="font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-400">PNG, JPG, WebP (1200x675px)</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onSeoFileChange("twitter_image", e)}
                />
              </label>
            )}
            <p className="text-xs text-gray-500">
              Custom image for Twitter sharing. Uses program thumbnail by default.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Search Engine Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Search Engine Settings</CardTitle>
          <CardDescription>Control how search engines crawl and index this program</CardDescription>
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
          {/* Social Media Preview Cards - Side by Side */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
  {/* Facebook Preview Card */}
  <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
    <CardHeader>
      <div className="flex items-center gap-2">
        <Facebook className="w-5 h-5 text-blue-600" />
        <CardTitle>Facebook Preview</CardTitle>
      </div>
      <CardDescription>How your program will look on Facebook</CardDescription>
    </CardHeader>
    <CardContent>
      <div className="bg-white border rounded-lg overflow-hidden shadow-sm">
        {/* Image */}
        <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
          {seoPreviews.og_image || formData.open_graph_image ? (
            <img
              src={seoPreviews.og_image || formData.open_graph_image}
              alt="OG Preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-16 h-16 text-gray-400" />
          )}
        </div>
        {/* Content */}
        <div className="p-4 border-t">
          <p className="text-xs text-gray-500 uppercase mb-1">Sheconomy.in</p>
          <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
            {formData.open_graph_title || formData.seo_title || formData.title || "Program Title"}
          </h3>
          <p className="text-sm text-gray-600 line-clamp-2">
            {formData.open_graph_description || formData.seo_description || formData.description || "Program description will appear here"}
          </p>
        </div>
      </div>
    </CardContent>
  </Card>

  {/* Twitter Preview Card */}
  <Card className="bg-gradient-to-r from-sky-50 to-cyan-50">
    <CardHeader>
      <div className="flex items-center gap-2">
        <Twitter className="w-5 h-5 text-sky-500" />
        <CardTitle>Twitter/X Preview</CardTitle>
      </div>
      <CardDescription>How your program will look on Twitter/X</CardDescription>
    </CardHeader>
    <CardContent>
      <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
        {/* Image */}
        {formData.twitter_card_type === "summary_large_image" && (
          <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
            {seoPreviews.twitter_image || formData.twitter_image ? (
              <img
                src={seoPreviews.twitter_image || formData.twitter_image}
                alt="Twitter Preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon className="w-16 h-16 text-gray-400" />
            )}
          </div>
        )}
        {/* Content */}
        <div className="p-4">
          <p className="text-xs text-gray-500 mb-1">Sheconomy.in</p>
          <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1">
            {formData.twitter_title || formData.seo_title || formData.title || "Program Title"}
          </h3>
          <p className="text-sm text-gray-600 line-clamp-2">
            {formData.twitter_description || formData.seo_description || formData.description || "Program description will appear here"}
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
</div>
        </CardContent>
      </Card>
    </div>
  );
}

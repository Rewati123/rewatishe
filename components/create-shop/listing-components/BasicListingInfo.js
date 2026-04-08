"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Sparkles, Tag, FileText, Info } from "lucide-react";

/**
 * BasicListingInfo Component
 * Core fields required for all listing types with AI assistance
 */
const BasicListingInfo = ({
  formData,
  onFieldChange,
  onFieldsChange,
  validationErrors = {},
  isDisabled = false,
}) => {
  const [tagInput, setTagInput] = useState("");

  const handleChange = (field, value) => {
    onFieldChange(field, value);
  };

  const handleTagsInputChange = (e) => {
    const value = e.target.value;
    setTagInput(value);
  };

  const handleTagsKeyDown = (e) => {
    if (e.key === "," || e.key === "Enter") {
      e.preventDefault();

      const newTag = tagInput.trim();
      if (newTag) {
        const currentTags = Array.isArray(formData.tags)
          ? [...formData.tags]
          : [];
        if (!currentTags.includes(newTag)) {
          const updatedTags = [...currentTags, newTag];
          onFieldChange("tags", updatedTags);
        }
        setTagInput("");
      }
    }

    // Remove last tag on backspace when input is empty
    if (
      e.key === "Backspace" &&
      tagInput === "" &&
      formData.tags &&
      formData.tags.length > 0
    ) {
      const currentTags = [...formData.tags];
      currentTags.pop();
      onFieldChange("tags", currentTags);
    }
  };

  const removeTag = (indexToRemove) => {
    const currentTags = Array.isArray(formData.tags) ? [...formData.tags] : [];
    const updatedTags = currentTags.filter(
      (_, index) => index !== indexToRemove,
    );
    onFieldChange("tags", updatedTags);
  };

  const getWordCount = (text) => {
    return text?.split(/\s+/).filter((word) => word.length > 0).length || 0;
  };

  const fieldExamples = {
    title:
      "Make it descriptive and engaging. Example: 'Premium Organic Cotton T-Shirt - Sustainable Fashion'",
    description:
      "Include key features, benefits, and specifications. Example: 'Soft, breathable organic cotton t-shirt perfect for everyday wear. Features reinforced stitching and tagless design for maximum comfort.'",
    tags: "Add relevant keywords separated by commas. Example: organic, cotton, tshirt, sustainable, fashion",
  };

  const InfoTooltip = ({ content, children }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="inline-flex items-center">
            {children}
            <Info className="w-3 h-3 ml-1 text-blue-400 cursor-help" />
          </div>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs p-3 text-sm">
          <p>{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <div className="space-y-6">
      {/* AI Enhancement Banner */}
      {/* <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4">
        <div className="flex items-center space-x-2 mb-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          <h3 className="font-semibold text-purple-900">
            AI-Enhanced Listing Creation
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-purple-700">
          <div className="flex items-center space-x-2">
            <Tag className="w-4 h-4" />
            <span>Title & Tags: Get short, SEO-optimized suggestions</span>
          </div>
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4" />
            <span>Description: Receive comprehensive 500+ word content</span>
          </div>
        </div>
      </div> */}

      {/* Title */}
      <div>
        <label
          htmlFor="title"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          <InfoTooltip content={fieldExamples.title}>
            Listing Title *
          </InfoTooltip>
          {/* <Badge variant="outline" className="ml-2 text-xs">
            <Sparkles className="w-3 h-3 mr-1" />
            AI Suggestions
          </Badge> */}
        </label>
        <Input
          type="text"
          id="title"
          required
          aria-required="true"
          value={formData.title || ""}
          onInvalid={(e) =>
            e.currentTarget.setCustomValidity("Listing title is required")
          }
          onInput={(e) => e.currentTarget.setCustomValidity("")}
          onChange={(e) => handleChange("title", e.target.value)}
          placeholder="Enter a clear, descriptive title for your listing"
          disabled={isDisabled}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.title
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
          maxLength={200}
        />
        {validationErrors.title && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.title}</p>
        )}
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-gray-500">
            💡 Start typing to get SEO-friendly title suggestions
          </p>
          <p className="text-sm text-gray-500">
            {(formData.title || "").length}/200 characters
          </p>
        </div>
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          <div className="flex items-center justify-between">
            <InfoTooltip content={fieldExamples.description}>
              Description
            </InfoTooltip>
            <Badge variant="secondary" className="text-xs">
              {getWordCount(formData.description)} words
            </Badge>
          </div>
          {/* <Badge variant="outline" className="ml-2 text-xs">
            <Sparkles className="w-3 h-3 mr-1" />
            500+ word suggestions
          </Badge> */}
        </label>
        <Textarea
          id="description"
          rows={8}
          value={formData.description || ""}
          onChange={(e) => handleChange("description", e.target.value)}
          placeholder="Describe your product or service in detail..."
          disabled={isDisabled}
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed resize-none ${
            validationErrors.description
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
          maxLength={2000}
        />
        {validationErrors.description && (
          <p className="mt-1 text-sm text-red-600">
            {validationErrors.description}
          </p>
        )}
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <span>💡 AI provides comprehensive product descriptions</span>
            <span>•</span>
            <span>Professional marketing copy</span>
          </div>
          <p className="text-sm text-gray-500">
            {(formData.description || "").length}/2000 characters
          </p>
        </div>
      </div>

      {/* Tags */}
      <div>
        <label
          htmlFor="tags"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          <InfoTooltip content={fieldExamples.tags}>Tags</InfoTooltip>
          {/* <Badge variant="outline" className="ml-2 text-xs">
            <Sparkles className="w-3 h-3 mr-1" />
            Smart Tags
          </Badge> */}
        </label>

        {/* Tags Input */}
        <div
          className={`relative border rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 ${
            validationErrors.tags
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
        >
          {/* Display existing tags */}
          {formData.tags && formData.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 p-3 pb-0">
              {formData.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full group"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(index)}
                    className="ml-1 text-blue-600 hover:text-blue-800 focus:outline-none"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Input field */}
          <input
            type="text"
            id="tags"
            value={tagInput}
            onChange={handleTagsInputChange}
            onKeyDown={handleTagsKeyDown}
            placeholder={
              formData.tags?.length > 0
                ? "Add more tags..."
                : "Enter tags separated by commas (e.g., handmade, vintage, organic)"
            }
            disabled={isDisabled}
            className="w-full px-4 py-3 border-0 rounded-lg focus:ring-0 focus:outline-none disabled:bg-gray-50 disabled:cursor-not-allowed"
          />
        </div>

        {validationErrors.tags && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.tags}</p>
        )}
        <p className="mt-1 text-xs text-gray-500">
          💡 Press comma or enter to add tags. AI suggests relevant SEO tags
          based on your title and description
        </p>
      </div>

      {/* Featured Toggle */}
      <div className="flex items-center">
        <input
          type="checkbox"
          id="is_featured"
          checked={formData.is_featured || false}
          onChange={(e) => handleChange("is_featured", e.target.checked)}
          disabled={isDisabled}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
        />
        <label
          htmlFor="is_featured"
          className="ml-2 block text-sm text-gray-700"
        >
          Feature this listing
        </label>
      </div>
      <p className="text-sm text-gray-500">
        Featured listings get more visibility in search results and category
        pages.
      </p>

      {/* AI Writing Tips */}
      {(formData.title || formData.description) && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h4 className="font-semibold text-green-900 mb-2 flex items-center">
            <Sparkles className="w-4 h-4 mr-2" />
            AI Writing Tips
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-green-800">
            <div>
              <h5 className="font-medium mb-1">For Titles:</h5>
              <ul className="text-xs space-y-1">
                <li>• Include key product features</li>
                <li>• Use searchable keywords</li>
                <li>• Keep it clear and specific</li>
              </ul>
            </div>
            <div>
              <h5 className="font-medium mb-1">For Descriptions:</h5>
              <ul className="text-xs space-y-1">
                <li>• Comprehensive details help sales</li>
                <li>• Include benefits, not just features</li>
                <li>• Address customer concerns</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BasicListingInfo;

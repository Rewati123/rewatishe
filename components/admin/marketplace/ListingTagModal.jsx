"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Tag } from "lucide-react";
import { toast } from "sonner";

const ListingTagModal = ({ isOpen, onClose, onSuccess, listingId, tag = null }) => {
  const [tagName, setTagName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (tag) {
      setTagName(tag.tag_name || "");
    } else {
      setTagName("");
    }
  }, [tag]);

  const validateForm = () => {
    if (!tagName || tagName.trim().length < 2) {
      setError("Tag name must be at least 2 characters long");
      return false;
    }
    setError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fix the validation errors");
      return;
    }

    setIsLoading(true);

    try {
      const url = `/api/admin/listing-tags`;
      const method = tag ? "PUT" : "POST";
      const payload = tag
        ? { id: tag.id, tag_name: tagName.trim() }
        : { listing_id: listingId, tag_name: tagName.trim() };

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to save tag");
      }

      toast.success(tag ? "Tag updated successfully" : "Tag created successfully");
      onSuccess?.(result.data);
      onClose();
    } catch (error) {
      console.error("Error saving tag:", error);
      toast.error(error.message || "Failed to save tag");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5" />
            {tag ? "Edit Tag" : "Add Tag"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tag_name">
              Tag Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="tag_name"
              type="text"
              value={tagName}
              onChange={(e) => {
                setTagName(e.target.value);
                setError("");
              }}
              placeholder="organic, cotton, sustainable..."
              className={error ? "border-red-500" : ""}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <p className="text-xs text-gray-500">
              Tags help customers find your listing through search
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {tag ? "Update Tag" : "Add Tag"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ListingTagModal;

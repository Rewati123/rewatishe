"use client";

import { useState, useCallback } from "react";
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
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Image as ImageIcon,
  File,
  Video,
  Music,
  Upload,
  Search,
  X,
  CheckCircle2,
} from "lucide-react";
import { CmsMediaService } from "@/lib/services/cms-service";
import { toast } from "sonner";

const MEDIA_ICONS = {
  image: ImageIcon,
  video: Video,
  audio: Music,
  document: File,
  other: File,
};

const UPLOAD_LIMITS = {
  image:    10 * 1024 * 1024,   // 10 MB
  video:   100 * 1024 * 1024,   // 100 MB
  audio:    50 * 1024 * 1024,   // 50 MB
  document: 25 * 1024 * 1024,   // 25 MB
  other:    25 * 1024 * 1024,   // 25 MB
};

const LIMIT_LABELS = {
  image: "10 MB", video: "100 MB", audio: "50 MB", document: "25 MB", other: "25 MB",
};

function getMediaCategory(file) {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  if (
    file.type === "application/pdf" ||
    file.type.includes("word") ||
    file.type.includes("document")
  ) return "document";
  return "other";
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

function MediaCard({ item, isSelected, onSelect }) {
  const Icon = MEDIA_ICONS[item.media_type] ?? File;
  const isImage = item.media_type === "image";

  return (
    <div
      onClick={() => onSelect(item)}
      className={`
        relative cursor-pointer rounded-lg border-2 overflow-hidden transition-all
        ${isSelected ? "border-primary shadow-md" : "border-transparent hover:border-muted-foreground/40"}
      `}
    >
      {isImage ? (
        <img
          src={item.public_url}
          alt={item.alt_text ?? item.file_name}
          className="w-full h-24 object-cover bg-muted"
        />
      ) : (
        <div className="w-full h-24 bg-muted flex items-center justify-center">
          <Icon className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <div className="p-1.5">
        <p className="text-xs font-medium line-clamp-1">{item.file_name}</p>
        <p className="text-xs text-muted-foreground">{item.media_type}</p>
      </div>
      {isSelected && (
        <div className="absolute top-1 right-1 bg-primary rounded-full">
          <CheckCircle2 className="h-4 w-4 text-white" />
        </div>
      )}
    </div>
  );
}

export default function MediaPickerModal({
  open,
  onOpenChange,
  mediaItems = [],
  onRefreshMedia,
  onSelect,
  multiple = false,
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = mediaItems.filter((m) => {
    const matchSearch = m.file_name.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || m.media_type === typeFilter;
    return matchSearch && matchType;
  });

  const toggle = (item) => {
    if (!multiple) {
      setSelected([item]);
      return;
    }
    setSelected((prev) =>
      prev.some((s) => s.id === item.id)
        ? prev.filter((s) => s.id !== item.id)
        : [...prev, item]
    );
  };

  const handleConfirm = () => {
    if (!selected.length) return;
    onSelect(multiple ? selected : selected[0]);
    setSelected([]);
    onOpenChange(false);
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    // Validate each file before uploading
    const valid = [];
    for (const file of files) {
      const category = getMediaCategory(file);
      const limit = UPLOAD_LIMITS[category];
      if (file.size > limit) {
        toast.error(
          `"${file.name}" is too large (${formatBytes(file.size)}). ` +
          `Maximum allowed for ${category} files is ${LIMIT_LABELS[category]}.`
        );
        continue;
      }
      valid.push(file);
    }
    if (!valid.length) { e.target.value = ""; return; }

    setIsUploading(true);
    try {
      for (const file of valid) {
        const { error } = await CmsMediaService.upload(file, {
          folder: "uploads",
          alt_text: file.name,
        });
        if (error) {
          const msg = error?.message ?? "";
          if (msg.toLowerCase().includes("payload too large") || msg.includes("413")) {
            toast.error(`"${file.name}": file exceeds server limit. Max size is ${LIMIT_LABELS[getMediaCategory(file)]}.`);
          } else {
            toast.error(`Upload failed for "${file.name}": ${msg || "unknown error"}.`);
          }
        }
      }
      toast.success(`${valid.length} file${valid.length > 1 ? "s" : ""} uploaded successfully.`);
      onRefreshMedia?.();
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Media Library</DialogTitle>
        </DialogHeader>

        {/* Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files…"
              className="pl-8 h-9"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-2.5"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>
          <div className="flex gap-1">
            {["all", "image", "video", "document"].map((t) => (
              <Button
                key={t}
                type="button"
                size="sm"
                variant={typeFilter === t ? "secondary" : "ghost"}
                className="h-9 capitalize"
                onClick={() => setTypeFilter(t)}
              >
                {t}
              </Button>
            ))}
          </div>
          <Label htmlFor="media-upload" className="cursor-pointer">
            <div
              className={`
                flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium
                border border-input hover:bg-muted transition-colors
                ${isUploading ? "opacity-50 pointer-events-none" : ""}
              `}
            >
              <Upload className="h-4 w-4" />
              {isUploading ? "Uploading…" : "Upload"}
            </div>
            <input
              id="media-upload"
              type="file"
              multiple
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
              className="sr-only"
              onChange={handleUpload}
            />
          </Label>
        </div>
        <p className="text-xs text-muted-foreground px-0.5">
          Images up to 10 MB · Videos up to 100 MB · Audio up to 50 MB · Documents up to 25 MB
        </p>

        {/* Grid */}
        <ScrollArea className="flex-1 -mx-1">
          {filtered.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
              {search ? "No results found." : "No media uploaded yet."}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 px-1 pb-2">
              {filtered.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  isSelected={selected.some((s) => s.id === item.id)}
                  onSelect={toggle}
                />
              ))}
            </div>
          )}
        </ScrollArea>

        <DialogFooter>
          <p className="text-xs text-muted-foreground mr-auto self-center">
            {selected.length > 0
              ? `${selected.length} selected`
              : "Click to select"}
          </p>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!selected.length} onClick={handleConfirm}>
            Insert
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

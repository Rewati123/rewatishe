"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Upload,
  Search,
  MoreVertical,
  Trash2,
  Image as ImageIcon,
  File,
  Video,
  Music,
  X,
  RefreshCw,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

import DeleteConfirmDialog from "../../components/cms/DeleteConfirmDialog";
import useCmsStore from "@/stores/cms-store";
import { CmsMediaService } from "@/lib/services/cms-service";

const MEDIA_ICONS = { image: ImageIcon, video: Video, audio: Music, document: File, other: File };

const UPLOAD_LIMITS = {
  image:    10 * 1024 * 1024,
  video:   100 * 1024 * 1024,
  audio:    50 * 1024 * 1024,
  document: 25 * 1024 * 1024,
  other:    25 * 1024 * 1024,
};
const LIMIT_LABELS = { image: "10 MB", video: "100 MB", audio: "50 MB", document: "25 MB", other: "25 MB" };

function getMediaCategory(file) {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type === "application/pdf" || file.type.includes("word") || file.type.includes("document")) return "document";
  return "other";
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

function MediaCard({ item, onDelete }) {
  const Icon = MEDIA_ICONS[item.media_type] ?? File;
  const isImage = item.media_type === "image";
  const sizeKb = item.file_size ? Math.round(item.file_size / 1024) : null;

  return (
    <div className="group relative border rounded-lg overflow-hidden bg-muted/20 hover:shadow-sm transition-shadow">
      {isImage ? (
        <img
          src={item.public_url}
          alt={item.alt_text ?? item.file_name}
          className="w-full h-28 object-cover"
        />
      ) : (
        <div className="w-full h-28 flex items-center justify-center bg-muted">
          <Icon className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <div className="p-2">
        <p className="text-xs font-medium line-clamp-1" title={item.file_name}>
          {item.file_name}
        </p>
        <div className="flex items-center justify-between mt-1">
          <Badge variant="outline" className="text-xs py-0">
            {item.media_type}
          </Badge>
          {sizeKb && <span className="text-xs text-muted-foreground">{sizeKb} KB</span>}
        </div>
      </div>
      {/* Delete btn on hover */}
      <button
        onClick={() => onDelete(item)}
        className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-destructive text-white rounded-full p-1"
        title="Delete"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );
}

export default function CmsMediaPage() {
  const {
    mediaItems,
    isFetching: isFetchingMedia,
    isUploading: isUploadingMedia,
    fetchMedia,
    deleteMedia,
  } = useCmsStore();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => { fetchMedia(); }, []);

  const filtered = mediaItems.filter((m) => {
    const matchSearch = m.file_name.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || m.media_type === typeFilter;
    return matchSearch && matchType;
  });

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    // Validate at select-time — show error immediately, before any upload
    const valid = [];
    for (const file of files) {
      const category = getMediaCategory(file);
      if (file.size > UPLOAD_LIMITS[category]) {
        toast.error(
          `"${file.name}" is too large (${formatBytes(file.size)}). ` +
          `Max allowed for ${category} files is ${LIMIT_LABELS[category]}.`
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
            toast.error(`"${file.name}" exceeds the server limit (${LIMIT_LABELS[getMediaCategory(file)]}).`);
          } else {
            toast.error(`Upload failed for "${file.name}": ${msg || "unknown error"}.`);
          }
        }
      }
      toast.success(`${valid.length} file${valid.length > 1 ? "s" : ""} uploaded.`);
      fetchMedia();
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const { error } = await deleteMedia(deleteTarget.id);
    if (error) toast.error(error.message ?? "Delete failed");
    else toast.success("Deleted");
    setIsDeleting(false);
    setDeleteTarget(null);
  };

  return (
    <div className="p-4 md:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Media Library</h1>
          <p className="text-sm text-muted-foreground">
            {mediaItems.length} file{mediaItems.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Label htmlFor="media-upload-page" className="cursor-pointer">
          <div className={`flex items-center gap-2 h-9 px-3 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors ${isUploading ? "opacity-60 pointer-events-none" : ""}`}>
            <Upload className="h-4 w-4" />
            {isUploading ? "Uploading…" : "Upload"}
          </div>
          <input
            id="media-upload-page"
            type="file"
            multiple
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
            className="sr-only"
            onChange={handleUpload}
          />
        </Label>
      </div>

      {/* Upload tips */}
      <p className="text-xs text-muted-foreground -mt-2">
        Supported formats: JPG, PNG, WebP, GIF, MP4, MOV, MP3, WAV, PDF, DOCX
        &nbsp;&middot;&nbsp;Limits: Images 10 MB &middot; Videos 100 MB &middot; Audio 50 MB &middot; Documents 25 MB
      </p>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files…"
            className="pl-8 w-56"
          />
          {search && (
            <button className="absolute right-2.5 top-2.5" onClick={() => setSearch("")}>
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["all", "image", "video", "audio", "document", "other"].map((t) => (
              <SelectItem key={t} value={t} className="capitalize">
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" size="icon" onClick={fetchMedia} title="Refresh">
          <RefreshCw className={`h-4 w-4 ${isFetchingMedia ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Grid */}
      {isFetchingMedia ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="rounded-lg border overflow-hidden">
              <div className="h-28 bg-muted animate-pulse" />
              <div className="p-2 space-y-1">
                <div className="h-3 bg-muted animate-pulse rounded w-3/4" />
                <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
          <ImageIcon className="h-12 w-12 opacity-30" />
          <p>{search ? "No files match your search." : "No media uploaded yet."}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {filtered.map((item) => (
            <MediaCard key={item.id} item={item} onDelete={setDeleteTarget} />
          ))}
        </div>
      )}

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete media file?"
        description={`"${deleteTarget?.file_name}" will be permanently removed from storage and cannot be recovered.`}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        destructive
      />
    </div>
  );
}

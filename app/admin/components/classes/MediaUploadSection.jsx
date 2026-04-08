"use client";

import { Loader2, Image as ImageIcon, Music, Video } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import FileUploadField from "./FileUploadField";

export default function MediaUploadSection({
  mediaType,
  files,
  previews,
  uploading,
  onFileChange,
  onFileRemove,
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Media Files</CardTitle>
        <CardDescription>
          Upload thumbnail image and program media (audio or video)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Thumbnail Image */}
        <FileUploadField
          label="Thumbnail Image"
          accept="image/*"
          icon={ImageIcon}
          file={files.image}
          preview={previews.image}
          fileType="image"
          onFileChange={(e) => onFileChange("image", e)}
          onRemove={() => onFileRemove("image")}
        />

        {/* Audio File */}
        {mediaType === "audio" && (
          <FileUploadField
            label="Audio File"
            accept="audio/*"
            icon={Music}
            file={files.audio}
            preview={previews.audio}
            fileType="audio"
            onFileChange={(e) => onFileChange("audio", e)}
            onRemove={() => onFileRemove("audio")}
          />
        )}

        {/* Video File */}
        {mediaType === "video" && (
          <FileUploadField
            label="Video File"
            accept="video/*"
            icon={Video}
            file={files.video}
            preview={previews.video}
            fileType="video"
            onFileChange={(e) => onFileChange("video", e)}
            onRemove={() => onFileRemove("video")}
          />
        )}

        {/* Upload Progress Indicator */}
        {Object.values(uploading).some((v) => v) && (
          <div className="flex items-center space-x-2 text-sm text-blue-600">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Uploading files...</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
